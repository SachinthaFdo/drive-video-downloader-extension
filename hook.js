// Runs in the PAGE context: watches fetch/XHR responses of .../drive/media/<id>/playback
(() => {
  if (window.__dvdHooked) return;
  window.__dvdHooked = true;
  const RE = /^https:\/\/[^/]*\.google\.com\/.*drive\/media\/([^/?#]+)\/playback/;

  function collect(o, out) {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(x => collect(x, out)); return; }
    if (o.itag !== undefined && typeof o.url === 'string' && o.url.startsWith('http')) {
      const t = o.transcodeMetadata || {};
      out.push({ itag: String(o.itag), url: o.url, mime: t.mimeType || '', width: t.width || 0, height: t.height || 0, duration: t.approxDuration || '' });
    }
    for (const k in o) collect(o[k], out);
  }

  function handle(mediaId, body) {
    try {
      let data = body;
      if (body instanceof ArrayBuffer) body = new TextDecoder().decode(body);
      if (typeof body === 'string') {
        const i = body.indexOf('{');           // strips )]}' style prefixes
        if (i < 0) return;
        data = JSON.parse(body.slice(i));
      }
      const all = []; collect(data, all);
      const seen = new Set(), formats = [];
      for (const f of all) if (!seen.has(f.itag)) { seen.add(f.itag); formats.push(f); }
      if (formats.length) window.postMessage({ __dvd: true, mediaId, formats }, '*');
    } catch (e) {}
  }

  const of = window.fetch;
  window.fetch = function (...a) {
    const p = of.apply(this, a);
    try {
      const u = a[0] instanceof Request ? a[0].url : String(a[0]);
      const m = RE.exec(u);
      if (m) p.then(r => r.clone().text()).then(t => handle(m[1], t)).catch(() => {});
    } catch (e) {}
    return p;
  };

  const oo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...r) {
    this.__dvdUrl = String(url);
    return oo.call(this, method, url, ...r);
  };
  const os = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (...a) {
    const m = RE.exec(this.__dvdUrl || '');
    if (m) this.addEventListener('load', () => {
      try { handle(m[1], (this.responseType === '' || this.responseType === 'text') ? this.responseText : this.response); } catch (e) {}
    });
    return os.apply(this, a);
  };
})();
