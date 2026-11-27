INSTALL
1. Chrome -> chrome://extensions -> enable Developer mode
2. Load unpacked -> select this folder
3. Open a Drive video and press play (the hook needs to see the "playback" request).
   Reload the Drive tab once after installing the extension.
4. Click the extension icon -> Download (or turn on auto-download).

NOTES
- Stream links expire after ~3 hours. If expired, reload the video page.
- Tune "Parallel connections" (8-32) and chunk size for your max speed.
- Files are assembled on disk (OPFS) then saved to Downloads/<folder>/<video title>.mp4
