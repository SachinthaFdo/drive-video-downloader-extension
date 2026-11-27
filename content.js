// Isolated world: relays hook messages to the background service worker
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data || e.data.__dvd !== true) return;
  chrome.runtime.sendMessage({ type: 'detected', mediaId: e.data.mediaId, formats: e.data.formats }).catch(() => {});
});
