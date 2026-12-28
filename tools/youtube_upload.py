#!/usr/bin/env python3
"""Channel-locked YouTube Data API v3 uploader with dry-run support and EN CC attachment."""

import argparse
import json
import os
import sys

try:
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
except ImportError:
    for p in (
        "/mnt/disks/gcloud/opt/google-cloud-sdk/lib/third_party",
        "/mnt/disks/gcloud/opt/google-cloud-sdk/platform/bq/third_party",
    ):
        if p not in sys.path and os.path.isdir(p):
            sys.path.insert(0, p)
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

EXPECTED_CHANNEL_ID = "UCnW_plgD5sX_QHu4f4uhlCw"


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
            print("ERROR: Credentials invalid and cannot refresh.", file=sys.stderr)
            sys.exit(1)
    return creds


def verify_channel(youtube, expected_channel_id: str) -> dict:
    resp = youtube.channels().list(part="snippet", mine=True).execute()
    items = resp.get("items", [])
    if not items:
        print("ERROR: No YouTube channel returned for authorized token.", file=sys.stderr)
        sys.exit(1)
    ch = items[0]
    ch_id = ch.get("id")
    if ch_id != expected_channel_id:
        print(
            f"ABORT: Channel lock mismatch! Expected {expected_channel_id}, got {ch_id} "
            f"({ch.get('snippet', {}).get('title')}).",
            file=sys.stderr,
        )
        sys.exit(1)
    return {
        "channel_id": ch_id,
        "channel_title": ch.get("snippet", {}).get("title"),
        "channel_handle": ch.get("snippet", {}).get("customUrl"),
    }


def upload_thumbnail(youtube, video_id: str, thumb_path: str) -> dict:
    ext = os.path.splitext(thumb_path)[1].lower()
    mime = "image/png" if ext == ".png" else "image/jpeg"
    media = MediaFileUpload(thumb_path, mimetype=mime)
    resp = youtube.thumbnails().set(videoId=video_id, media_body=media).execute()
    return {"thumbnail_set": True, "items": len(resp.get("items", []))}


def main():
    parser = argparse.ArgumentParser(description="Upload or update video + EN captions + thumbnail on locked YouTube channel.")
    parser.add_argument("--token", default="youtube_token.json")
    parser.add_argument("--video", default=None, help="Path to MP4 file (required unless --update-video-id is set)")
    parser.add_argument("--update-video-id", default=None, help="Existing YouTube video ID to update metadata and/or thumbnail")
    parser.add_argument("--caption-en", default=None)
    parser.add_argument("--thumbnail", default=None, help="Optional custom 1280x720 JPEG/PNG thumbnail (<2MB)")
    parser.add_argument("--title", default=None)
    parser.add_argument("--description", default=None)
    parser.add_argument("--tags", default=None)
    parser.add_argument("--privacy", default="public", choices=["public", "private", "unlisted"])
    parser.add_argument("--expected-channel-id", default=EXPECTED_CHANNEL_ID)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if not args.update_video_id and not args.video:
        print("ERROR: Either --video or --update-video-id is required.", file=sys.stderr)
        sys.exit(1)

    video_bytes = 0
    if args.video:
        if not os.path.isfile(args.video) or os.path.getsize(args.video) == 0:
            print(f"ERROR: Video file missing or empty: {args.video}", file=sys.stderr)
            sys.exit(1)
        video_bytes = os.path.getsize(args.video)

    caption_bytes = 0
    if args.caption_en:
        if not os.path.isfile(args.caption_en) or os.path.getsize(args.caption_en) == 0:
            print(f"ERROR: Caption file missing or empty: {args.caption_en}", file=sys.stderr)
            sys.exit(1)
        caption_bytes = os.path.getsize(args.caption_en)

    thumb_bytes = 0
    if args.thumbnail:
        if not os.path.isfile(args.thumbnail) or os.path.getsize(args.thumbnail) == 0:
            print(f"ERROR: Thumbnail file missing or empty: {args.thumbnail}", file=sys.stderr)
            sys.exit(1)
        thumb_bytes = os.path.getsize(args.thumbnail)
        if thumb_bytes > 2 * 1024 * 1024:
            print(f"ERROR: Thumbnail exceeds 2MB YouTube limit ({thumb_bytes} bytes).", file=sys.stderr)
            sys.exit(1)

    creds = load_credentials(args.token)
    youtube = build("youtube", "v3", credentials=creds)
    ch_info = verify_channel(youtube, args.expected_channel_id)

    tags_list = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else None

    if args.update_video_id:
        vid = args.update_video_id
        existing = youtube.videos().list(part="snippet,status", id=vid).execute()
        items = existing.get("items", [])
        if not items:
            print(f"ERROR: Video not found: {vid}", file=sys.stderr)
            sys.exit(1)
        cur = items[0]
        if cur["snippet"].get("channelId") != args.expected_channel_id:
            print(f"ABORT: Video {vid} does not belong to locked channel {args.expected_channel_id}.", file=sys.stderr)
            sys.exit(1)

        if args.dry_run:
            print(json.dumps({
                "dry_run": True,
                "mode": "update",
                **ch_info,
                "video_id": vid,
                "title": args.title or cur["snippet"].get("title"),
                "thumbnail": args.thumbnail,
                "thumbnail_bytes": thumb_bytes,
            }, indent=2, ensure_ascii=False))
            return

        updated_meta = False
        if args.title is not None or args.description is not None or tags_list is not None:
            snippet = dict(cur["snippet"])
            if args.title is not None:
                snippet["title"] = args.title
            if args.description is not None:
                snippet["description"] = args.description
            if tags_list is not None:
                snippet["tags"] = tags_list
            snippet.setdefault("categoryId", "24")
            youtube.videos().update(part="snippet", body={"id": vid, "snippet": snippet}).execute()
            updated_meta = True

        thumb_res = None
        if args.thumbnail:
            thumb_res = upload_thumbnail(youtube, vid, args.thumbnail)

        print(json.dumps({
            "dry_run": False,
            "mode": "update",
            **ch_info,
            "video_id": vid,
            "url": f"https://www.youtube.com/watch?v={vid}",
            "metadata_updated": updated_meta,
            "thumbnail": thumb_res,
        }, indent=2, ensure_ascii=False))
        return

    if not args.title or not args.description:
        print("ERROR: --title and --description are required for new uploads.", file=sys.stderr)
        sys.exit(1)

    if args.dry_run:
        summary = {
            "dry_run": True,
            **ch_info,
            "video": args.video,
            "video_bytes": video_bytes,
            "caption_en": args.caption_en,
            "caption_bytes": caption_bytes,
            "thumbnail": args.thumbnail,
            "thumbnail_bytes": thumb_bytes,
            "title": args.title,
            "privacy": args.privacy,
            "tags": tags_list or [],
        }
        print(json.dumps(summary, indent=2, ensure_ascii=False))
        return

    body = {
        "snippet": {
            "title": args.title,
            "description": args.description,
            "categoryId": "24",
            "defaultLanguage": "zh-HK",
            "defaultAudioLanguage": "zh-HK",
        },
        "status": {
            "privacyStatus": args.privacy,
            "selfDeclaredMadeForKids": False,
        },
    }
    if tags_list:
        body["snippet"]["tags"] = tags_list

    media = MediaFileUpload(args.video, mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True)
    insert_req = youtube.videos().insert(part="snippet,status", body=body, media_body=media)
    response = None
    while response is None:
        _, response = insert_req.next_chunk()

    video_id = response["id"]
    caption_id = None
    if args.caption_en:
        cap_body = {
            "snippet": {
                "videoId": video_id,
                "language": "en",
                "name": "English",
                "isDraft": False,
            }
        }
        cap_media = MediaFileUpload(args.caption_en, mimetype="application/x-subrip")
        cap_resp = youtube.captions().insert(part="snippet", body=cap_body, media_body=cap_media).execute()
        caption_id = cap_resp.get("id")

    thumb_res = None
    if args.thumbnail:
        thumb_res = upload_thumbnail(youtube, video_id, args.thumbnail)

    print(
        json.dumps(
            {
                "dry_run": False,
                **ch_info,
                "video_id": video_id,
                "url": f"https://www.youtube.com/watch?v={video_id}",
                "caption_id": caption_id,
                "thumbnail": thumb_res,
                "privacy": args.privacy,
            },
            indent=2,
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
