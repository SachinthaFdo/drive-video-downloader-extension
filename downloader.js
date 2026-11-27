const jobId = location.hash.slice(1);
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const partName = jobId + '.part';
let job, total = 0, bytes = 0, state = 'starting', cancelled = false, failed = false;
const ctrls = new Set();
const fmt = (n) => n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : (n / 1e6).toFixed(1) + ' MB';
const fmtT = (s) => !isFinite(s) ? '--' : [Math.floor(s / 3600), Math.floor(s % 3600 / 60), Math.floor(s % 60)].map(x => String(x).padStart(2, '0')).join(':');

function setStatus(extra = {}) {
  chrome.storage.session.set({ ['status:' + jobId]: { title: job?.title, state, pct: total ? bytes / total : 0, total, time: Date.now(), ...extra } });
}
function fail(e) {
  if (failed) return; failed = true; state = 'error';
  ctrls.forEach(c => c.abort());
  $('msg').textContent = 'Error: ' + (e.message || e); $('msg').className = 'err';
  document.title = '✗ Error';
  setStatus({ error: String(e.message || e) });
  chrome.runtime.sendMessage({ type: 'jobEnded', mediaId: job?.mediaId });
  navigator.storage.getDirectory().then(r => r.removeEntry(partName)).catch(() => {});
}
$('cancel').onclick = () => { cancelled = true; fail(new Error('Cancelled')); };

const writer = new Worker('writer.js');
const waiters = {}; const pend = new Map();
writer.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'ack') { pend.get(m.idx)?.(); pend.delete(m.idx); }
  else if (m.type === 'error') fail(new Error('Disk write: ' + m.message));
  else waiters[m.type]?.();
};
const once = (t) => new Promise(r => waiters[t] = r);
const write = (idx, offset, buf) => new Promise((res) => { pend.set(idx, res); writer.postMessage({ type: 'write', idx, offset, buf: buf.buffer }, [buf.buffer]); });

async function probe() {
  const r = await fetch(job.url, { headers: { Range: 'bytes=0-0' }, credentials: 'include' });
  if (r.status !== 206) { r.body?.cancel(); throw new Error('HTTP ' + r.status + ' (link expired, no access, or server ignores Range). Reload the video page and retry.'); }
  const t = Number((r.headers.get('Content-Range') || '').split('/')[1]);
  r.body?.cancel();
  if (!t) throw new Error('Could not read file size');
  return t;
}

async function getChunk(i, CH) {
  const start = i * CH, end = Math.min(total - 1, start + CH - 1), len = end - start + 1;
  let lastErr;
  for (let a = 0; a < 6 && !failed; a++) {
    const ac = new AbortController(); ctrls.add(ac);
    let got = 0, timer;
    const bump = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), 30000); };
    try {
      bump();
      const r = await fetch(job.url, { headers: { Range: `bytes=${start}-${end}` }, credentials: 'include', signal: ac.signal });
      if (r.status !== 206) throw new Error('HTTP ' + r.status);
      const buf = new Uint8Array(len), rd = r.body.getReader();
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        if (got + value.length > len) throw new Error('Overflow');
        buf.set(value, got); got += value.length; bytes += value.length; bump();
      }
      if (got !== len) throw new Error('Short read');
      clearTimeout(timer); ctrls.delete(ac);
      return buf;
    } catch (e) {
      clearTimeout(timer); ctrls.delete(ac); bytes -= got; lastErr = e;
      if (failed) throw e;
      await sleep(500 * 2 ** a);
    }
  }
  throw lastErr || new Error('Failed');
}

(async () => {
  try {
    job = (await chrome.storage.session.get('job:' + jobId))['job:' + jobId];
    if (!job) throw new Error('Job not found');
    $('title').textContent = job.title;
    total = await probe();
    const CH = job.chunkMB * 1024 * 1024, n = Math.ceil(total / CH);
    writer.postMessage({ type: 'open', name: partName, size: total });
    await once('opened');
    state = 'downloading';

    let last = 0, lastT = performance.now(), speed = 0;
    const tick = setInterval(() => {
      const now = performance.now(), inst = (bytes - last) / ((now - lastT) / 1000);
      speed = speed ? speed * 0.7 + inst * 0.3 : inst; last = bytes; lastT = now;
      const p = bytes / total;
      $('fill').style.width = (p * 100).toFixed(1) + '%';
      $('msg').textContent = `${(p * 100).toFixed(1)}%  ·  ${fmt(bytes)} / ${fmt(total)}\n${fmt(speed)}/s  ·  ETA ${fmtT((total - bytes) / speed)}  ·  ${job.conns} connections × ${job.chunkMB} MB chunks`;
      document.title = (p * 100).toFixed(0) + '% ' + job.title;
      setStatus({ speed });
    }, 500);

    let next = 0;
    const worker = async () => { for (;;) { const i = next++; if (i >= n || failed) return; const buf = await getChunk(i, CH); await write(i, i * CH, buf); } };
    await Promise.all(Array.from({ length: Math.min(job.conns, n) }, () => worker().catch(fail)));
    clearInterval(tick);
    if (failed) return;

    state = 'saving'; setStatus(); $('msg').textContent = 'Saving file to disk…';
    const step = (t) => { $('msg').textContent = t; };
    step('Finalizing temp file…');
    writer.postMessage({ type: 'close' }); await once('closed');
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(partName)).getFile();
    if (file.size !== total) throw new Error(`Size mismatch (${file.size} vs ${total})`);
    step('Handing file to Chrome downloads…');
    const blobUrl = URL.createObjectURL(file.slice(0, file.size, 'video/mp4')); // typed blob so Chrome doesn't treat it as text
    const id = await chrome.downloads.download({ url: blobUrl, filename: job.filename, conflictAction: 'uniquify', saveAs: false });
    // Poll instead of relying on onChanged (which can be missed if the download finishes quickly)
    for (;;) {
      const [d] = await chrome.downloads.search({ id });
      if (!d) throw new Error('Download entry disappeared');
      if (d.state === 'complete') break;
      if (d.state === 'interrupted') throw new Error('Save interrupted: ' + d.error);
      step(`Saving to disk… ${fmt(d.bytesReceived || 0)} / ${fmt(d.totalBytes > 0 ? d.totalBytes : total)}`);
      await sleep(500);
    }
    URL.revokeObjectURL(blobUrl);
    await root.removeEntry(partName).catch(() => {});
    state = 'done'; $('fill').style.width = '100%'; $('msg').textContent = 'Done ✓ Saved as ' + job.filename;
    document.title = '✓ ' + job.title; setStatus({ pct: 1 });
    chrome.runtime.sendMessage({ type: 'jobEnded', mediaId: job.mediaId });
    if (job.autoClose) { await sleep(1500); const t = await chrome.tabs.getCurrent(); if (t) chrome.tabs.remove(t.id); }
  } catch (e) { fail(e); }
})();
