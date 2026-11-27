# Drive Video Fast Downloader

A Chrome extension (Manifest V3) for downloading Google Drive videos you already
have access to, much faster than the normal single-stream download.

> **Personal and educational use only.** Do not use this tool for redistribution,
> commercial use, or on content you are not authorized to access.

## Supported content
- **Videos only.** The extension works only with Google Drive video files that can be
  played in Drive's built-in video player.
- **View-only videos are supported.** It should work on any video you can play in the
  Drive viewer, including view-only videos where the Download option is disabled.
- Documents, PDFs, images, folders and other file types are not supported.
- If a video isn't played in the Drive viewer, there's nothing for the extension to detect.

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
- Download restrictions on a Drive file are set by its owner. Only use this on videos
  you have permission to keep offline, such as lecture recordings your institution
  provides for you to watch.
- Not affiliated with, endorsed by, or sponsored by Google.

## Disclaimer
This project is provided for **personal and educational purposes only**. You are
responsible for complying with Google's Terms of Service, your institution's policies,
and the copyright and licensing terms of any content you download. The author accepts
no liability for misuse.
