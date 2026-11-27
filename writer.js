// Single writer: random-access writes into an OPFS file so chunks land in the right order
let handle;
onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'open') {
      const root = await navigator.storage.getDirectory();
      const fh = await root.getFileHandle(m.name, { create: true });
      handle = await fh.createSyncAccessHandle();
      handle.truncate(0);
      handle.truncate(m.size);
      postMessage({ type: 'opened' });
    } else if (m.type === 'write') {
      let off = m.offset, a = new Uint8Array(m.buf);
      while (a.length) { const n = handle.write(a, { at: off }); off += n; a = a.subarray(n); }
      postMessage({ type: 'ack', idx: m.idx });
    } else if (m.type === 'close') {
      handle.flush(); handle.close();
      postMessage({ type: 'closed' });
    }
  } catch (err) { postMessage({ type: 'error', message: String(err && err.message || err) }); }
};
