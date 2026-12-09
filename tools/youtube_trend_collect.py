#!/usr/bin/env python3
"""Lawful YouTube Data API v3 signal collector for trend-opportunity-radar (authorized_api mode)."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import os
import sys
from typing import Any

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def load_credentials(token_path: str) -> Credentials:
    if not os.path.isfile(token_path):
        print(f"ERROR: Token file not found: {token_path}", file=sys.stderr)
        sys.exit(1)
    creds = Credentials.from_authorized_user_file(token_path)
    if not creds.valid:
        if creds.expired and creds.refresh_token:
            creds.refresh(Request())
            with open(token_path, "w", encoding="utf-8") as f:
                f.write(creds.to_json())
            os.chmod(token_path, 0o600)
        else:
            print("ERROR: YouTube credentials invalid and cannot refresh.", file=sys.stderr)
            sys.exit(1)
    return creds


def load_queries(query_plan_path: str | None, cli_queries: list[str]) -> tuple[list[dict[str, str]], str]:
    queries: list[dict[str, str]] = []
    mode = "standard"
    if query_plan_path:
        with open(query_plan_path, "r", encoding="utf-8") as f:
            plan = json.load(f)
        if isinstance(plan, dict):
            mode = str(plan.get("mode") or plan.get("research_mode") or "standard")
            raw_list = plan.get("queries") or plan.get("query_plan") or []
        elif isinstance(plan, list):
            raw_list = plan
        else:
            raw_list = []
        for idx, item in enumerate(raw_list, start=1):
            if not isinstance(item, dict):
                continue
            term = str(item.get("query_term") or item.get("query") or item.get("term") or "").strip()
            layer = str(item.get("query_layer") or item.get("layer") or "category").strip()
            qid = str(item.get("query_id") or f"q{idx}")
            if term:
                queries.append({"query_id": qid, "query_term": term, "query_layer": layer})
    for idx, raw_q in enumerate(cli_queries, start=len(queries) + 1):
        if ":" in raw_q:
            layer, term = raw_q.split(":", 1)
            layer = layer.strip() or "category"
            term = term.strip()
        else:
            layer = "category"
            term = raw_q.strip()
        if term:
            queries.append({"query_id": f"q{idx}", "query_term": term, "query_layer": layer})
    if not queries:
        print("ERROR: Provide --query-plan or at least one --query 'layer:term'.", file=sys.stderr)
        sys.exit(1)
    return queries, mode


def as_int_or_none(val: Any) -> int | None:
    if val is None or val == "":
        return None
    try:
        return int(val)
    except (TypeError, ValueError):
        return None


def fetch_comments(youtube, video_id: str, max_comments: int) -> tuple[list[dict[str, Any]], str]:
    if max_comments <= 0:
        return [], "unavailable"
    try:
        resp = youtube.commentThreads().list(
            part="snippet",
            videoId=video_id,
            maxResults=min(max_comments, 20),
            order="relevance",
            textFormat="plainText",
        ).execute()
    except HttpError:
        return [], "unavailable"
    comments: list[dict[str, Any]] = []
    for item in resp.get("items", [])[:max_comments]:
        top = (item.get("snippet") or {}).get("topLevelComment") or {}
        csnip = top.get("snippet") or {}
        text = str(csnip.get("textDisplay") or csnip.get("textOriginal") or "").strip()
        if not text:
            continue
        comments.append(
            {
                "comment_id": str(top.get("id") or item.get("id") or ""),
                "author_name": str(csnip.get("authorDisplayName") or "").strip(),
                "author_id": str(((csnip.get("authorChannelId") or {}).get("value")) or "").strip(),
                "text": text[:1000],
                "likes": as_int_or_none(csnip.get("likeCount")),
                "reply_count": as_int_or_none((item.get("snippet") or {}).get("totalReplyCount")),
                "observed_time_label": str(csnip.get("publishedAt") or ""),
            }
        )
    return comments, "complete"


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Collect YouTube signals via Data API v3 for trend-opportunity-radar."
    )
    parser.add_argument("--token", default="youtube_token.json")
    parser.add_argument("--query-plan", default=None)
    parser.add_argument("--query", action="append", default=[], help="Repeatable 'layer:term' query.")
    parser.add_argument("--max-per-query", type=int, default=12)
    parser.add_argument("--max-comments", type=int, default=10)
    parser.add_argument("--region", default="HK")
    parser.add_argument("--relevance-lang", default="zh-Hant")
    parser.add_argument("--mode", default=None, choices=["quick", "standard", "deep"])
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    queries, plan_mode = load_queries(args.query_plan, args.query)
    mode = args.mode or plan_mode
    creds = load_credentials(args.token)
    youtube = build("youtube", "v3", credentials=creds)

    captured_at = now_iso()
    query_runs: list[dict[str, Any]] = []
    raw_hits: list[dict[str, Any]] = []
    video_cache: dict[str, dict[str, Any]] = {}
    comment_cache: dict[str, tuple[list[dict[str, Any]], str]] = {}

    for q in queries:
        term = q["query_term"]
        layer = q["query_layer"]
        search_resp = youtube.search().list(
            part="snippet",
            q=term,
            type="video",
            maxResults=min(max(args.max_per_query, 1), 50),
            regionCode=args.region,
            relevanceLanguage=args.relevance_lang,
            order="relevance",
        ).execute()

        items = search_resp.get("items", [])
        total_results = as_int_or_none((search_resp.get("pageInfo") or {}).get("totalResults"))
        vid_ids = [
            str((it.get("id") or {}).get("videoId") or "")
            for it in items
            if (it.get("id") or {}).get("videoId")
        ]

        missing_ids = [vid for vid in vid_ids if vid not in video_cache]
        for start in range(0, len(missing_ids), 50):
            batch = missing_ids[start : start + 50]
            if not batch:
                continue
            v_resp = youtube.videos().list(
                part="snippet,statistics,contentDetails",
                id=",".join(batch),
            ).execute()
            for v in v_resp.get("items", []):
                video_cache[v["id"]] = v

        retained_here = 0
        for rank, vid in enumerate(vid_ids, start=1):
            v = video_cache.get(vid)
            if not v:
                continue
            if vid not in comment_cache:
                comment_cache[vid] = fetch_comments(youtube, vid, min(args.max_comments, 10))
            comments, comment_status = comment_cache[vid]
            vsnip = v.get("snippet") or {}
            vstats = v.get("statistics") or {}
            vcontent = v.get("contentDetails") or {}

            signal = {
                "signal_id": f"youtube-{vid}",
                "platform": "youtube",
                "source_mode": "authorized_api",
                "source_type": "direct_post",
                "detail_captured": True,
                "content_id": vid,
                "canonical_url": f"https://www.youtube.com/watch?v={vid}",
                "query_term": term,
                "query_layer": layer,
                "query_terms": [term],
                "query_layers": [layer],
                "semantic_relevance": "unreviewed",
                "title": str(vsnip.get("title") or "").strip(),
                "summary": str(vsnip.get("description") or "").strip()[:4000],
                "published_at": str(vsnip.get("publishedAt") or ""),
                "captured_at": captured_at,
                "metrics_captured_at": captured_at,
                "metrics": {
                    "views": as_int_or_none(vstats.get("viewCount")),
                    "likes": as_int_or_none(vstats.get("likeCount")),
                    "saves": None,
                    "comments": as_int_or_none(vstats.get("commentCount")),
                    "shares": None,
                },
                "author": {
                    "id": str(vsnip.get("channelId") or ""),
                    "name": str(vsnip.get("channelTitle") or "").strip(),
                    "type": "creator",
                    "follower_count": None,
                    "verified": None,
                },
                "discovery": {
                    "search_rank": rank,
                    "search_result_count": total_results,
                    "observed_content_count": total_results,
                },
                "platform_facts": {
                    "duration": str(vcontent.get("duration") or ""),
                    "tags": list(vsnip.get("tags") or [])[:20],
                    "representative_comments": comments,
                    "representative_comment_count": len(comments),
                    "comment_sample_limit": min(args.max_comments, 10),
                    "comment_capture_status": comment_status,
                },
                "permission_scope": "user_authorized",
            }
            raw_hits.append(signal)
            retained_here += 1

        observed_count = len(vid_ids)
        query_runs.append(
            {
                "query_id": q["query_id"],
                "query_term": term,
                "query_layer": layer,
                "observed_result_count": observed_count,
                "retained_signal_count": retained_here,
                "detail_open_count": retained_here,
                "discarded_result_count": max(0, observed_count - retained_here),
                "stop_reason": "verified_zero_results" if observed_count == 0 else "",
                "outcome": "completed_with_zero_results" if observed_count == 0 else "completed",
            }
        )

    snapshot = {
        "schema_version": "trend-signal-snapshot-v0.4",
        "platform": "youtube",
        "adapter": "youtube_data_api_v3",
        "research_mode": mode,
        "generated_at": captured_at,
        "collection": {
            "mode": mode,
            "query_runs": query_runs,
            "counts": {
                "query_count": len(query_runs),
                "observed_result_count": sum(r["observed_result_count"] for r in query_runs),
                "detail_open_count": len(raw_hits),
                "counter_signal_count": 0,
            },
            "stop_reason": "",
            "limitations": [
                "Collected via authorized YouTube Data API v3 (search + videos + commentThreads).",
                "YouTube Data API v3 does not expose video save/bookmark or share counts.",
            ],
        },
        "signals": raw_hits,
    }

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(
        json.dumps(
            {
                "output": args.output,
                "queries": len(query_runs),
                "observed": snapshot["collection"]["counts"]["observed_result_count"],
                "signals": len(raw_hits),
                "unique_videos": len(video_cache),
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
