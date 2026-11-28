/* MetaPeek — video metadata (MP4 / MOV / 3GP). Reads only the 'moov' box, never the whole file.
 * Finds: GPS (ISO 6709, iPhone + Android), make/model/software, creation time, duration, size, codec. */
(function () {
  'use strict';
  const MP = window.MP;

  const VIDEO_EXT = /\.(mp4|m4v|mov|qt|3gp|3g2)$/i;
  MP.isVideoFile = (f) => (f.type && f.type.startsWith('video/')) || VIDEO_EXT.test(f.name || '');
  MP.isMediaFile = (f) => MP.isImageFile(f) || MP.isVideoFile(f);

  const MAX_MOOV = 64 * 1024 * 1024; // safety cap
  const fourcc = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
  const u64 = (dv, o) => dv.getUint32(o) * 4294967296 + dv.getUint32(o + 4);
  const MAC_EPOCH = 2082844800; // seconds between 1904-01-01 and 1970-01-01

  /** Walk top-level boxes by reading 16-byte headers, then load 'moov' only. */
  async function findMoov(file) {
    let off = 0;
    for (let guard = 0; guard < 10000 && off + 8 <= file.size; guard++) {
      const hdr = new DataView(await file.slice(off, off + 16).arrayBuffer());
      let size = hdr.getUint32(0);
      const type = fourcc(hdr, 4);
      let head = 8;
      if (size === 1) { if (hdr.byteLength < 16) return null; size = u64(hdr, 8); head = 16; }
      else if (size === 0) size = file.size - off;
      if (size < head) return null;
      if (type === 'moov') {
        if (size > MAX_MOOV) return null;
        return new DataView(await file.slice(off + head, off + size).arrayBuffer());
      }
      off += size;
    }
    return null;
  }

  function* boxes(dv, start, end) {
    let o = start;
    while (o + 8 <= end) {
      let size = dv.getUint32(o);
      const type = fourcc(dv, o + 4);
      let head = 8;
      if (size === 1) { size = u64(dv, o + 8); head = 16; } else if (size === 0) size = end - o;
      if (size < head || o + size > end) return;
      yield { type, start: o + head, end: o + size };
      o += size;
    }
  }

  const utf8 = (dv, s, e) => { try { return new TextDecoder('utf-8').decode(new Uint8Array(dv.buffer, dv.byteOffset + s, Math.max(0, e - s))).replace(/\0+$/, '').trim(); } catch { return ''; } };

  /** "+23.7806+090.4070+012.000/" (decimal) or "+2346.836+09024.420/" (DDMM / DDDMM). */
  MP.parseISO6709 = function (s) {
    const m = String(s || '').match(/([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)?/);
    if (!m) return null;
    const conv = (str, degDigits) => {
      const sign = str[0] === '-' ? -1 : 1;
      const [ip, fp = ''] = str.slice(1).split('.');
      if (ip.length <= degDigits) return sign * parseFloat(str.slice(1));
      const deg = +ip.slice(0, degDigits), rest = parseFloat(ip.slice(degDigits) + (fp ? '.' + fp : ''));
      return sign * (deg + rest / 60);
    };
    const lat = conv(m[1], 2), lon = conv(m[2], 3);
    if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return { lat, lon, alt: m[3] ? parseFloat(m[3]) : null };
  };

  function parseMoov(dv) {
    const out = { tags: {}, tracks: [] };
    const tags = out.tags;

    function readData(b) { // ilst item -> first 'data' child
      for (const d of boxes(dv, b.start, b.end)) {
        if (d.type !== 'data' || d.end - d.start < 8) continue;
        const kind = dv.getUint32(d.start) & 0xffffff;
        const s = d.start + 8;
        if (kind === 1 || kind === 0) return utf8(dv, s, d.end);
        if (kind === 21 && d.end - s <= 4) { const n = d.end - s; return n === 1 ? dv.getInt8(s) : n === 2 ? dv.getInt16(s) : dv.getInt32(s); }
        if (kind === 23 && d.end - s === 4) return dv.getFloat32(s);
        return null;
      }
      return null;
    }

    function parseMeta(b) {
      // ISO 'meta' is a full box (4 bytes version/flags); QuickTime 'meta' is not.
      let s = b.start;
      if (b.end - s >= 8 && fourcc(dv, s + 4) !== 'hdlr') s += 4;
      let keys = [];
      for (const c of boxes(dv, s, b.end)) {
        if (c.type === 'keys') {
          const n = dv.getUint32(c.start + 4);
          let o = c.start + 8;
          for (let i = 0; i < n && o + 8 <= c.end; i++) {
            const ks = dv.getUint32(o);
            if (ks < 8) break;
            keys.push(utf8(dv, o + 8, o + ks));
            o += ks;
          }
        } else if (c.type === 'ilst') {
          for (const it of boxes(dv, c.start, c.end)) {
            const idx = dv.getUint32(it.start - 4);
            const name = idx >= 1 && idx <= keys.length && keys[idx - 1] ? keys[idx - 1] : it.type;
            const v = readData(it);
            if (v !== null && v !== '') tags[name] = v;
          }
        }
      }
    }

    function parseUdta(b) {
      for (const c of boxes(dv, b.start, b.end)) {
        if (c.type === 'meta') { parseMeta(c); continue; }
        if (c.type === 'loci' && c.end - c.start > 20) { // 3GPP location: ver/flags, lang, name\0, role, lon, lat, alt (16.16)
          let o = c.start + 6;
          while (o < c.end && dv.getUint8(o) !== 0) o++;
          o += 2; // terminator + role
          if (o + 12 <= c.end) {
            const lon = dv.getInt32(o) / 65536, lat = dv.getInt32(o + 4) / 65536, alt = dv.getInt32(o + 8) / 65536;
            if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) tags.loci = `${lat >= 0 ? '+' : ''}${lat.toFixed(5)}${lon >= 0 ? '+' : ''}${lon.toFixed(5)}${alt >= 0 ? '+' : ''}${alt.toFixed(1)}/`;
          }
          continue;
        }
        if (c.type.charCodeAt(0) === 0xa9 && c.end - c.start > 4) { // ©xyz ©mak ©mod ©swr ©day …
          const len = dv.getUint16(c.start);
          const str = len && c.start + 4 + len <= c.end ? utf8(dv, c.start + 4, c.start + 4 + len) : utf8(dv, c.start, c.end);
          if (str) tags[c.type] = str;
        }
      }
    }

    function parseTrak(b) {
      const tr = {};
      for (const c of boxes(dv, b.start, b.end)) {
        if (c.type === 'tkhd') {
          const v = dv.getUint8(c.start);
          const base = c.start + (v === 1 ? 4 + 32 : 4 + 20) + 8 + 2 + 2 + 2 + 2 + 36;
          if (base + 8 <= c.end) { tr.width = Math.round(dv.getUint32(base) / 65536); tr.height = Math.round(dv.getUint32(base + 4) / 65536); }
          const mOff = c.start + (v === 1 ? 4 + 32 : 4 + 20) + 8 + 8;
          if (mOff + 16 <= c.end) { const a = dv.getInt32(mOff), bb = dv.getInt32(mOff + 4); tr.rotation = Math.round(Math.atan2(bb, a) * 180 / Math.PI); }
        } else if (c.type === 'mdia') {
          for (const m of boxes(dv, c.start, c.end)) {
            if (m.type === 'hdlr' && m.start + 12 <= m.end) tr.handler = fourcc(dv, m.start + 8);
            if (m.type === 'minf') for (const n of boxes(dv, m.start, m.end)) if (n.type === 'stbl') for (const s of boxes(dv, n.start, n.end)) {
              if (s.type === 'stsd' && s.start + 16 <= s.end) tr.codec = fourcc(dv, s.start + 12).trim();
            }
          }
        } else if (c.type === 'udta') parseUdta(c);
      }
      out.tracks.push(tr);
    }

    for (const b of boxes(dv, 0, dv.byteLength)) {
      if (b.type === 'mvhd') {
        const v = dv.getUint8(b.start);
        let ct, ts, dur;
        if (v === 1) { ct = u64(dv, b.start + 4); ts = dv.getUint32(b.start + 20); dur = u64(dv, b.start + 24); }
        else { ct = dv.getUint32(b.start + 4); ts = dv.getUint32(b.start + 12); dur = dv.getUint32(b.start + 16); }
        if (ct > MAC_EPOCH) out.createdUtc = new Date((ct - MAC_EPOCH) * 1000);
        if (ts) out.duration = dur / ts;
      } else if (b.type === 'trak') parseTrak(b);
      else if (b.type === 'udta') parseUdta(b);
      else if (b.type === 'meta') parseMeta(b);
    }
    return out;
  }

  /** Returns exifr-like segments so the rest of the app treats videos like photos. */
  MP.videoMeta = async function (file) {
    const dv = await findMoov(file);
    if (!dv) return null;
    const m = parseMoov(dv);
    const t = m.tags;
    const pick = (...ks) => { for (const k of ks) if (t[k] !== undefined && t[k] !== '') return t[k]; return undefined; };
    const vtrack = m.tracks.find((x) => x.handler === 'vide') || m.tracks.find((x) => x.width) || {};
    const segs = { quicktime: Object.assign({}, t) };
    if (m.duration) segs.quicktime.Duration = `${m.duration.toFixed(2)} s`;
    if (m.createdUtc) segs.quicktime.CreationTimeUTC = m.createdUtc;
    if (vtrack.codec) segs.quicktime.VideoCodec = vtrack.codec;
    if (vtrack.rotation) segs.quicktime.Rotation = vtrack.rotation;

    const ifd0 = {};
    const make = pick('com.apple.quicktime.make', 'com.android.manufacturer', '©mak');
    const model = pick('com.apple.quicktime.model', 'com.android.model', '©mod');
    const sw = pick('com.apple.quicktime.software', 'com.android.version', '©swr', '©too');
    if (make) ifd0.Make = String(make); if (model) ifd0.Model = String(model); if (sw) ifd0.Software = String(sw);
    if (Object.keys(ifd0).length) segs.ifd0 = ifd0;

    const loc = MP.parseISO6709(pick('com.apple.quicktime.location.ISO6709', '©xyz', 'location', 'loci'));
    if (loc) {
      segs.gps = { latitude: loc.lat, longitude: loc.lon };
      if (loc.alt !== null && isFinite(loc.alt)) { segs.gps.GPSAltitude = Math.abs(loc.alt); segs.gps.GPSAltitudeRef = loc.alt < 0 ? 1 : 0; }
      const acc = parseFloat(pick('com.apple.quicktime.location.accuracy.horizontal'));
      if (isFinite(acc)) segs.gps.GPSHPositioningError = acc;
    }
    return {
      segs,
      localDate: pick('com.apple.quicktime.creationdate', '©day'),
      createdUtc: m.createdUtc || null,
      duration: m.duration || null,
      width: vtrack.width || null, height: vtrack.height || null,
      codec: vtrack.codec || null
    };
  };

  /** "2026-11-28T19:24:00+0600" -> wall-clock Date + offset minutes. */
  MP.parseLocalStamp = function (s) {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?/);
    if (!m) return null;
    const date = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    let offsetMin = null;
    if (m[7] === 'Z') offsetMin = 0;
    else if (m[7]) { const z = m[7].replace(':', ''); offsetMin = (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(3, 5)); }
    return isNaN(date) ? null : { date, offsetMin };
  };

  /** Grab a frame for the thumbnail. */
  MP.videoThumb = function (file, maxSide) {
    return new Promise((resolve, reject) => {
      const v = document.createElement('video');
      const url = URL.createObjectURL(file);
      let settled = false;
      const finish = (fn, val) => { if (settled) return; settled = true; clearTimeout(timer); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); fn(val); };
      const timer = setTimeout(() => finish(reject, new Error('video decode timeout')), 10000);
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('playsinline', '');
      v.onerror = () => finish(reject, new Error('video not decodable'));
      v.onloadedmetadata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); } catch (e) { finish(reject, e); } };
      v.onseeked = () => {
        try {
          const w0 = v.videoWidth, h0 = v.videoHeight;
          if (!w0 || !h0) return finish(reject, new Error('no video frame'));
          const scale = Math.min(1, maxSide / Math.max(w0, h0));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w0 * scale)); c.height = Math.max(1, Math.round(h0 * scale));
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          const dur = v.duration;
          c.toBlob((b) => finish(resolve, { url: b ? URL.createObjectURL(b) : null, width: w0, height: h0, duration: isFinite(dur) ? dur : null }), 'image/jpeg', 0.8);
        } catch (e) { finish(reject, e); }
      };
      v.src = url;
    });
  };
})();
