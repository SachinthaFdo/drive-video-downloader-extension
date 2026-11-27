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

## Installation (step by step)

> Works on Google Chrome and Chromium-based browsers (Edge, Brave). Chrome 111 or newer.

### 1. Get the extension

Choose **one** of the two methods.

#### Option A: Download as ZIP
1. On this GitHub page, click the green **Code** button, then **Download ZIP**.
2. Find the downloaded `.zip` file (usually in your Downloads folder).
3. **Extract it**: right-click the ZIP and choose **Extract All** (Windows) or
   double-click it (Mac). You'll get a normal folder.
4. Open the extracted folder and check that you can see `manifest.json` inside it.
   If you only see another folder, open that one. The folder you load in step 3 must be
   the one that contains `manifest.json`.

> Chrome can't load a `.zip` file directly. You must extract it first.

#### Option B: Clone with Git
1. Make sure [Git](https://git-scm.com/downloads) is installed.
2. Open a terminal (Command Prompt, PowerShell, or Terminal) in the folder where you
   want to keep the extension.
3. Run:
   ```bash
   git clone https://github.com/SachinthaFdo/drive-video-downloader-extension.git
   ```
4. This creates a folder named `drive-video-downloader-extension`. That is the folder
   you'll load in step 3. It must contain `manifest.json`.

> Cloning makes updating easier later, because you can just run `git pull`.

### 2. Turn on Developer mode
1. Open a new tab and go to `chrome://extensions`
   (Edge: `edge://extensions`, Brave: `brave://extensions`).
2. Switch on **Developer mode** (toggle in the top-right corner).

### 3. Load the extension
1. Click **Load unpacked** (top-left).
2. Select the extension folder that contains `manifest.json`, then click **Select Folder**.
3. "Drive Video Fast Downloader (Personal)" should now appear in your extensions list,
   turned on.

### 4. Pin it to the toolbar (recommended)
1. Click the puzzle-piece icon next to your address bar.
2. Click the pin icon beside **Drive Video Fast Downloader**.

### 5. First-time setup
1. Click the extension icon to open its popup.
2. In **Settings**, choose:
   - **Auto-download when video detected**: ON downloads automatically as soon as a video
     is detected. OFF means you click the Download button yourself.
   - **Parallel connections**: start with 16. Lower it to 8 if the speed drops or
     errors appear.
   - **Chunk size**: 8 MB is a good default.
   - **Folder**: the subfolder inside your Downloads folder where videos are saved
     (default `DriveVideos`).
   - **Close progress tab when finished**: tidies up after each download.

## How to download a video

1. **Reload your Google Drive tab** once after installing. Tabs that were already open
   won't be detected until they're reloaded.
2. Open the video in Google Drive and **press play**. The extension can only detect the
   video after the player has started.
3. A blue **1** badge appears on the extension icon when a video is detected.
4. Click the extension icon. Under **Detected video** you'll see the available qualities.
5. Click **Download** next to **1080p · itag 37 (recommended)**.
   - If **Auto-download** is on, this happens automatically and you can skip this step.
6. A new background tab opens showing progress, speed and ETA. You can keep using
   other tabs. **Don't close the progress tab** until it finishes.
7. When it reaches 100%, the file is saved to
   `Downloads/DriveVideos/<video title>.mp4`, and the progress tab closes itself.

## Troubleshooting

| Problem | Fix |
|---|---|
| Nothing detected / no badge | Reload the Drive tab, then press play on the video |
| "Stream link expired" | Reload the video page and press play, then download again |
| HTTP 403 error | Reload the video page, then retry with fewer connections (8) |
| Slow speed | Try 8 to 16 connections and an 8 MB chunk size |
| Stuck at "Saving to disk" | Check your Downloads folder: the file may already be saved |
| File has the wrong extension | Update to the latest version, or rename it to `.mp4` |
| Extension disappeared after restart | Developer-mode extensions stay installed, but Chrome may show a warning. Dismiss it or re-load the folder |

## Updating

Choose whichever matches how you installed it.

### Option A: Downloaded as ZIP
1. On the GitHub page, click **Code**, then **Download ZIP**.
2. Extract the new ZIP.
3. Replace the contents of your old extension folder with the new files
   (or delete the old folder and load the new one with **Load unpacked**).

### Option B: Cloned with Git
1. Open a terminal in the extension folder.
2. Run:
   ```bash
   git pull
   ```

### After either option
1. Go to `chrome://extensions`.
2. Click the **reload** icon (circular arrow) on **Drive Video Fast Downloader**.
3. **Reload your Google Drive tab** so the updated detection script is loaded.

> If you loaded a new folder from a different location, remove the old copy of the
> extension first so you don't end up with two.
> Your settings are kept when updating, since they're stored in Chrome.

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
