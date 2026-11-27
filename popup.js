const $ = (s) => document.querySelector(s);
const DEF = { auto: false, conns: 16, chunkMB: 8, folder: 'DriveVideos', autoClose: true };
let tab;

(async () => {
  const s = { ...DEF, ...(await chrome.storage.local.get(Object.keys(DEF))) };
  for (const k of Object.keys(DEF)) {
    const el = document.getElementById(k);
    if (typeof DEF[k] === 'boolean') { el.checked = s[k]; el.onchange = () => chrome.storage.local.set({ [k]: el.checked }); }
    else { el.value = s[k]; el.onchange = () => chrome.storage.local.set({ [k]: el.type === 'number' ? Math.min(32, Math.max(1, +el.value || 16)) : el.value }); }
  }
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  $('#url').textContent = tab?.url || '';
  renderDet(); renderJobs(); setInterval(renderJobs, 1000);
})();

async function renderDet() {
  if (!tab) return;
  const det = (await chrome.storage.session.get(`det:${tab.id}`))[`det:${tab.id}`];
  if (!det) return;
  const list = det.formats.filter(f => !(f.mime || '').startsWith('audio')).sort((a, b) => (b.height || 0) - (a.height || 0));
  const box = $('#det'); box.textContent = '';
  const idEl = document.createElement('div'); idEl.className = 'url'; idEl.textContent = 'media id: ' + det.mediaId; box.append(idEl);
  for (const f of list) {
    const row = document.createElement('div'); row.className = 'row';
    const label = document.createElement('span');
    label.textContent = `${f.height ? f.height + 'p' : '?'} · itag ${f.itag}${f.itag === '37' ? ' (recommended)' : ''}`;
    const b = document.createElement('button'); b.textContent = 'Download';
    if (f.itag === '37') b.className = 'rec';
    b.onclick = async () => {
      const r = await chrome.runtime.sendMessage({ type: 'download', tabId: tab.id, itag: f.itag });
      $('#msg').textContent = r.ok ? '' : r.error;
      if (r.ok) b.textContent = 'Started ✓';
    };
    row.append(label, b); box.append(row);
  }
}

async function renderJobs() {
  const all = await chrome.storage.session.get(null);
  const jobs = Object.entries(all).filter(([k]) => k.startsWith('status:')).map(([, v]) => v).sort((a, b) => b.time - a.time).slice(0, 5);
  const box = $('#jobs'); box.textContent = '';
  if (!jobs.length) { box.textContent = '—'; return; }
  for (const j of jobs) {
    const d = document.createElement('div'); d.className = 'job';
    const t = document.createElement('div');
    t.textContent = `${j.title || ''} — ${j.state}${j.state === 'downloading' ? ' ' + (j.pct * 100).toFixed(1) + '% · ' + ((j.speed || 0) / 1e6).toFixed(1) + ' MB/s' : ''}${j.error ? ': ' + j.error : ''}`;
    const bar = document.createElement('div'); bar.className = 'bar';
    const f = document.createElement('div'); f.style.width = (j.pct * 100) + '%'; bar.append(f);
    d.append(t, bar); box.append(d);
  }
}
