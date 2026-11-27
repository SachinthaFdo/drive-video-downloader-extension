const DEF = { auto: false, conns: 16, chunkMB: 8, folder: 'DriveVideos', autoClose: true };
const getSettings = async () => ({ ...DEF, ...(await chrome.storage.local.get(Object.keys(DEF))) });
const allowed = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(google\.com|googleusercontent\.com|googlevideo\.com)$/.test(x.hostname); } catch { return false; } };
const pending = new Set();

// Make the extension's own range requests look like they come from Drive
chrome.declarativeNetRequest.updateDynamicRules({
  removeRuleIds: [1],
  addRules: [{
    id: 1, priority: 1,
    action: { type: 'modifyHeaders', requestHeaders: [
      { header: 'Referer', operation: 'set', value: 'https://drive.google.com/' },
      { header: 'Origin', operation: 'set', value: 'https://drive.google.com' } ] },
    condition: { initiatorDomains: [chrome.runtime.id], regexFilter: '^https://[^/]+/videoplayback', resourceTypes: ['xmlhttprequest'] }
  }]
}).catch(() => {});

function pickFormat(formats) {
  const v = formats.filter(f => !(f.mime || '').startsWith('audio'));
  return v.find(f => f.itag === '37') || v.slice().sort((a, b) => (b.height || 0) - (a.height || 0))[0];
}

function cleanName(title, mediaId) {
  let n = (title || '').replace(/\s*-\s*Google Drive\s*$/i, '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim();
  n = n.replace(/[. ]+$/, '');
  if (!n) n = 'drive-' + mediaId;
  if (!/\.(mp4|mkv|mov|webm|m4v)$/i.test(n)) n += '.mp4';
  return n;
}

async function onDetected(tab, msg) {
  const key = `det:${tab.id}`;
  await chrome.storage.session.set({ [key]: { mediaId: msg.mediaId, formats: msg.formats, pageUrl: tab.url, time: Date.now() } });
  chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#1a73e8' });
  chrome.action.setBadgeText({ tabId: tab.id, text: '1' });
  const s = await getSettings();
  if (s.auto) {
    const { started = {} } = await chrome.storage.session.get('started');
    if (!started[msg.mediaId]) startDownload(tab.id, null);
  }
}

async function startDownload(tabId, itag) {
  const det = (await chrome.storage.session.get(`det:${tabId}`))[`det:${tabId}`];
  if (!det) return { ok: false, error: 'No video detected on this tab. Open/play the video first.' };
  const f = itag ? det.formats.find(x => x.itag === String(itag)) : pickFormat(det.formats);
  if (!f || !allowed(f.url)) return { ok: false, error: 'No usable stream URL found.' };
  const exp = Number(new URL(f.url).searchParams.get('expire'));
  if (exp && exp * 1000 < Date.now()) return { ok: false, error: 'Stream link expired. Reload the video page.' };

  if (pending.has(det.mediaId)) return { ok: false, error: 'Already starting this download.' };
  pending.add(det.mediaId);
  try {
    let { active = {}, started = {} } = await chrome.storage.session.get(['active', 'started']);
    if (active[det.mediaId]) {
      const alive = await chrome.tabs.get(active[det.mediaId].tabId).then(() => true).catch(() => false);
      if (alive) return { ok: false, error: 'This video is already downloading.' };
    }
    const s = await getSettings();
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    const folder = (s.folder || '').replace(/\\/g, '/').split('/').map(p => p.replace(/[:*?"<>|]/g, '_').trim()).filter(p => p && p !== '..' && p !== '.').join('/');
    const name = cleanName(tab?.title, det.mediaId);
    const jobId = crypto.randomUUID();
    await chrome.storage.session.set({ ['job:' + jobId]: {
      url: f.url, filename: (folder ? folder + '/' : '') + name, title: name, mediaId: det.mediaId,
      conns: Math.min(32, Math.max(1, +s.conns || 16)), chunkMB: Math.max(1, +s.chunkMB || 8), autoClose: !!s.autoClose } });
    const dl = await chrome.tabs.create({ url: chrome.runtime.getURL('downloader.html#' + jobId), active: false });
    active[det.mediaId] = { tabId: dl.id, jobId };
    started[det.mediaId] = Date.now();
    await chrome.storage.session.set({ active, started });
    return { ok: true, name, itag: f.itag };
  } finally { pending.delete(det.mediaId); }
}

chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (msg.type === 'detected' && sender.tab) onDetected(sender.tab, msg);
  else if (msg.type === 'download') { startDownload(msg.tabId, msg.itag).then(send); return true; }
  else if (msg.type === 'jobEnded') {
    chrome.storage.session.get('active').then(({ active = {} }) => { delete active[msg.mediaId]; chrome.storage.session.set({ active }); });
  }
});

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === 'loading' && info.url) chrome.storage.session.remove(`det:${tabId}`);
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await chrome.storage.session.remove(`det:${tabId}`);
  const { active = {} } = await chrome.storage.session.get('active');
  for (const [mid, a] of Object.entries(active)) {
    if (a.tabId === tabId) {
      delete active[mid];
      try { await (await navigator.storage.getDirectory()).removeEntry(a.jobId + '.part'); } catch (e) {}
    }
  }
  await chrome.storage.session.set({ active });
});
