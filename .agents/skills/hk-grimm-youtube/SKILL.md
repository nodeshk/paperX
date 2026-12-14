---
name: hk-grimm-youtube
description: Self-bootstrapping autonomous pipeline for Hong Kong Cantonese dark Grimm & Twelfth Night YouTube stories. Forks limin112/paperX, pitches 3 daily story ideas at 15:30 HKT, and upon selection renders 16:9 Long + 9:16 Short videos with multi-character HK Cantonese TTS and English CC, backs up to Google Drive, and auto-publishes to YouTube.
---

# HK Cantonese Dark Fairy-Tale YouTube Factory (`paperX`)

**EXECUTION DIRECTIVE:**
- During **Pitch Mode (15:30 Routine)**, present 3 story options and pause **only once** for the user's `1`, `2`, or `3` selection.
- During **Production Mode (after user selection)**, run **100% AUTONOMOUSLY — DO NOT PAUSE OR ASK FOR HUMAN APPROVAL** until both videos are uploaded to YouTube and backed up to Google Drive.

---

## Phase 0: Auto-Fork & Workspace Bootstrap

1. **Ensure Forked Repository Exists:**
   - Check if `package.json` for `paperX` exists in the current directory.
   - If not present, use the connected GitHub CLI (`gh repo fork limin112/paperX --clone=true --remote=true`) or GitHub tool to fork `https://github.com/limin112/paperX` to the user's GitHub account, clone it locally, and `cd paperX`.
   - If already in `paperX` but `origin` still points to `limin112/paperX`, run `gh repo fork limin112/paperX --remote=true` so pushes go to the user's fork.
2. **Persist Skill Inside the Fork:**
   - Ensure `.agents/skills/hk-grimm-youtube/SKILL.md` is saved inside the repository so future sessions inherit it automatically.
3. **Read Engine Rules:**
   - Read `.opencode/skills/paper-theatre/SKILL.md` and `universe/GUIDE.md` to follow all `paperX` schemas, puppet rigs, and camera rules.

---

## Phase 1: Daily 15:30 HKT Story Pitch & Selection

1. **YouTube Niche & Content Opportunity Research (`trend-opportunity-radar`) — MANDATORY GATE:**
   - **Before generating any video ideas, titles, or scripts**, invoke `trend-opportunity-radar` (`lookup_skill("trend-opportunity-radar")` / `.agents/skills/trend-opportunity-radar/`) to research our niche on **YouTube** (`platform: youtube`, target audience: Hong Kong Cantonese viewers ages 20–40, niche: dark Brothers Grimm × Shakespeare *Twelfth Night* Cantonese stories / 廣東話暗黑童話・格林童話・粵語故事).
   - Execute the skill's full evidence-backed workflow with artifacts saved under `trend-research/<YYYY-MM-DD>/` (never inside `.agents/skills/` or `~/.gemini/antigravity/skills/`):
     - Collect 3-layer YouTube signals (`platform_baseline`, `category`, `subject_bridge`) using `tools/youtube_trend_collect.py` with `youtube_token.json` (`authorized_api`).
     - Review signal semantics and counterexamples, and run the full pipeline (`normalize_signals.py`, `prepare_comment_review.py`, `calculate_evidence_index.py`, `audit_clusters.py`, `validate_profile_decisions.py`, `generate_profile_report.py`).
   - Read the generated `trend-research/<YYYY-MM-DD>/trend-report.md` and `opportunities.json`. Use their **prioritized content angles worth testing** and **recurring audience questions** as the strict foundation for all 3 pitches, titles, and scripts.
2. **Check Google Drive Seeds & Past Episodes:**
   - Use the **Google Drive tool** to check the user's story folder for any seed notes or topic requests.
   - Inspect `universe/stories/` in the repo to ensure no past plotlines are repeated.
3. **Source Juicy Public-Domain Twists Online:**
   - Search the internet for high-tension, dramatic public-domain story tropes—blending **dark Brothers Grimm fairy tales** (curses, poisoned bargains, betrayal, grim revenge) with the **mistaken identity, gender disguise, love triangles, and dramatic irony of Shakespeare's *Twelfth Night***—aligned with the prioritized content angles and audience questions from `trend-report.md` and `opportunities.json`.
4. **Present 3 Pitches & Wait for Reply:**
   - Present **3 numbered story pitches (1, 2, 3)** tailored for **Hong Kong Cantonese viewers (ages 20–40)**, each explicitly mapped to a prioritized content angle and audience question from `trend-report.md` / `opportunities.json`:
     - Catchy Hong Kong Cantonese title (地道廣東話標題) + English subtitle
     - 2-sentence juicy hook
     - Grounded content angle & audience question addressed (from `trend-report.md`)
     - Proposed cast mapping from `tools/paper/cast/`
   - Ask: *"Reply `1`, `2`, or `3` (or type a custom twist) to start autonomous rendering & YouTube upload."*
   - **Stop here and wait for the user's reply.**

---

## Phase 2: Linux Environment & Multi-Character HK Cantonese TTS Setup

*(Execute immediately once the user replies with their story choice)*

1. **Verify System Dependencies:**
   - Ensure `node` (v22+), `ffmpeg`, and `chromium` are installed (`npm install` if `node_modules` is missing).
   - Install Python packages: `pip install edge-tts google-api-python-client google-auth-oauthlib`.
2. **Upgrade `tools/voice.mjs` for Multi-Character HK Cantonese:**
   - If `tools/voice.mjs` still uses macOS `say`, rewrite it to use Python `edge-tts` + `ffmpeg` (generating `.mp3` and converting to mono `22050Hz` `.wav` via `ffmpeg -y -i temp.mp3 -ar 22050 -ac 1 out.wav` so exact audio-duration calculations and subtitle syncing work natively).
   - Map each line's speaker tag (`narrator`, `female_young`, `female_old_villain`, `male_young`, `male_old_villain`) to distinct Hong Kong Cantonese neural voices based on gender, age, and personality:

| Speaker Tag | Role / Archetype | `edge-tts` Voice | Pitch & Rate Flags |
| :--- | :--- | :--- | :--- |
| `narrator` | Storyteller / Host | `zh-HK-HiuGaaiNeural` | `--rate=+5% --pitch=+0Hz` |
| `female_young` | Young Heroine / Disguised Lead | `zh-HK-HiuMaanNeural` | `--rate=+5% --pitch=+6Hz` |
| `female_old_villain` | Evil Queen / Witch / Schemer | `zh-HK-HiuMaanNeural` | `--rate=-8% --pitch=-12Hz` |
| `male_young` | Young Prince / Romantic Lead | `zh-HK-WanLungNeural` | `--rate=+5% --pitch=+4Hz` |
| `male_old_villain` | Ruthless King / Dark Villain / Elder | `zh-HK-WanLungNeural` | `--rate=-10% --pitch=-14Hz` |

---

## Phase 3: Write Dual Scripts, Cast, Verify & Render Both Videos

1. **Write Dual HK Cantonese Scripts + English CC Translations:**
   - **Research Grounding:** Strictly ground the Cantonese/English titles, the 3-second Short hook, narrative twists, and video synopsis in today's `trend-research/<YYYY-MM-DD>/trend-report.md` and `opportunities.json` prioritized content angles and recurring audience questions.
   - **Language Style:** Natural, colloquial **Hong Kong Cantonese (地道廣東話口語)** written in Traditional Chinese characters with authentic HK phrasing and rhythm (avoid stiff written Mandarin).
   - **Bilingual Pairing:** Generate a line-by-line **English translation** alongside every Cantonese spoken line for Closed Captions (CC).
   - **Two Tailored Versions:**
     - `<story-id>-long` (**2 to 3 minutes, 16:9**): Complete dramatic narrative arc with multi-character dialogue, plot reversals, and atmospheric pacing.
     - `<story-id>-short` (**45 to 58 seconds, 9:16**): Fast-paced vertical cut opening with a shocking 3-second hook/cliffhanger, rapid scene cuts, and an end call-to-action pointing viewers to the full story.

2. **Cast & Build in `paperX`:**
   - Inspect `tools/paper/cast/` and `tools/paper/sets/`. Map all roles strictly to existing humanoid/mermaid puppets (no four-legged animals) and moody castles, night rooms, or dark forest sets.
   - Create both story definitions in `universe/stories/` and `universe/films/` following `universe/GUIDE.md`, using **`gouache`** or **`paper`** visual style.

3. **Generate Multi-Character Voiceovers & Visually Self-Verify:**
   - Run `node tools/voice.mjs <story-id>-long` and `node tools/voice.mjs <story-id>-short`.
   - Run `node tools/stills.mjs` across key timestamps for both versions and inspect the rendered still images yourself to ensure clean composition, no overlapping sprites, proper 9:16 Shorts safe-zone subtitle framing (~74% height), and dark-mood expression alignment (never let villains smile cheerfully during dark/menacing scenes). Fix any staging bugs automatically before rendering.

4. **Render Dual MP4s, Custom 16:9 Thumbnail & Synced English `.srt` Files:**
   - Render Long (16:9): `node tools/film.mjs story:<story-id>-long gouache 1920`
   - Render Short/Reel (9:16): `node tools/film.mjs story:<story-id>-short gouache 1080 --ratio 9:16`
   - Generate a high-contrast 1280×720 custom thumbnail for the 16:9 Long video using `python3 tools/make_thumbnail.py --video out/<story-id>-long-gouache.mp4 --timestamp <dramatic_sec> --top "<top_hk_hook>" --bottom "<bottom_hk_hook>" --output out/<story-id>-long-thumb.jpg`, and visually inspect it before upload.
   - Using the exact `.wav` durations produced by `tools/voice.mjs`, generate time-synced English Closed Caption files: `out/<story-id>-long-en.srt` and `out/<story-id>-short-en.srt`.

---

## Phase 4: Backup to Google Drive & Auto-Publish to YouTube

1. **Sync Credentials & Backup to Google Drive:**
   - Download `youtube_token.json` from the user's **Google Drive** folder (`Grimm_Story_Drafts/`, ID: `1fapG2P6G_5XsQD2Yt2s6gV-czPlsatrR`) if not already present locally (ensure `youtube_token.json` and `out/*.mp4` are in `.gitignore`).
   - Upload both `.mp4` videos, the custom `-long-thumb.jpg`, both `-en.srt` caption files, and the bilingual script document back into the user's **Google Drive** folder (`Grimm_Story_Drafts/`, ID: `1fapG2P6G_5XsQD2Yt2s6gV-czPlsatrR`) via the Google Drive tool.

2. **Auto-Publish Both Videos to YouTube (Using Built-in Channel Watermark):**
   - **Channel Lock (MANDATORY):** Before uploading, verify via YouTube Data API (`channels.list(part="snippet", mine=True)`) that `youtube_token.json` authenticates strictly to **`詭頁` (`@grimmpage`, Channel ID: `UCnW_plgD5sX_QHu4f4uhlCw`)**. Abort immediately if the channel ID does not match—NEVER upload to any other channel.
   - Rely on the channel's built-in YouTube Studio Branding Watermark (do not burn a duplicate watermark via `ffmpeg`).
   - Authenticate via `tools/youtube_upload.py` (`youtube_token.json`) and upload both videos:
     - **Long Video (`16:9`):** Punchy Hong Kong Cantonese title (≤32 chars, avoiding sensitive/taboo phrasing that triggers reach throttling), engaging story synopsis, hashtags (`#廣東話故事 #暗黑童話 #Grimm #TwelfthNight #粵語配音 #詭頁`), attach `out/<story-id>-long-en.srt` as the official **English (`en`)** Closed Caption track, and attach `out/<story-id>-long-thumb.jpg` via `--thumbnail`.
     - **Short/Reel Video (`9:16`):** Hook-driven Cantonese title with `#Shorts` (≤30 chars, Shorts-feed safe), link to the full story in the description (plus remind the user to link the 16:9 video in YouTube Studio's **Related video** field), and attach `out/<story-id>-short-en.srt` as the **English (`en`)** Closed Caption track.

3. **Commit & Push to GitHub Fork:**
   - `git add`, `git commit`, and `git push` the new story files (`universe/`), updated `tools/voice.mjs`, and `.agents/skills/hk-grimm-youtube/SKILL.md` to the user's GitHub fork.
   - Return a final report with both live **YouTube URLs**, **Google Drive links**, the **GitHub fork URL**, and the story synopsis.
