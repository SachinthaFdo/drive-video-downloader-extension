# Drive Video Fast Downloader

A personal-use Chrome extension (Manifest V3) for downloading Google Drive videos
you already have access to, much faster than the normal single-stream download.

## How it works
- Hooks `fetch`/XHR on Drive pages to read the `/drive/media/<id>/playback` response
- Picks the itag 37 (1080p MP4) stream, with fallback to the best available quality
- Downloads it in chunks over multiple parallel connections using HTTP Range requests
- Writes each chunk to its correct offset in a temporary file (OPFS), so the video
  is reassembled in order with low RAM usage
- Saves the finished file to `Downloads/<folder>/<title>.mp4`

## Features
- Auto-download when a Drive video is detected (toggle on/off)
- Manual download button in the popup, with a quality picker
- Configurable connections (1–32) and chunk size
- Live progress, speed and ETA
- No third-party servers: everything runs locally in your browser using your own session

## Install
1. Go to `chrome://extensions` and enable **Developer mode**
2. Click **Load unpacked** and select this folder
3. Open a Drive video, play it, then use the extension popup

## Notes
- Stream links expire after about 3 hours. Reload the video page to get a fresh one.
- Intended for personal use on content you are authorized to access. Not for production
  or redistribution.
- Not affiliated with Google.
