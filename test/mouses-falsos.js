// mouses-falsos.js - mouses de mentira que respondem byte a byte como os de verdade: Logitech com fio e sem fio, Razer com fio, sem fio e CompX sem fio.
// Usado pelo teste no Windows (windows.js) e pela conferência das telas.
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.FALSOS = m; })(typeof self !== 'undefined' ? self : this, () => {
  const u8 = d => d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength), col = (usagePage, usage, x = {}) => ({ usagePage, usage, children: [], inputReports: [], outputReports: [], featureReports: [], ...x });
  class Dev { constructor(vid, pid, name, cols) { this.vendorId = vid; this.productId = pid; this.productName = name; this.collections = cols; this.opened = false; this.L = new Set(); this.sent = []; this.mute = false; this.busy = false; } async open() { if (this.busy) throw Object.assign(new Error('Failed to open the device.'), { name: 'NotAllowedError' }); this.opened = true; } async close() { this.opened = false; } addEventListener(t, f) { if (t === 'inputreport') this.L.add(f); } removeEventListener(t, f) { this.L.delete(f); } emit(id, b) { const data = new DataView(Uint8Array.from(b).buffer); setTimeout(() => { for (const f of [...this.L]) f({ device: this, reportId: id, data }); }, 0); } async sendFeatureReport() { throw new Error('Failed to write the feature report.'); } async receiveFeatureReport() { throw new Error('Failed to receive the feature report.'); } }

  // Logitech HID++ 2.0. o: { pid, name, fmt, slot, wired, stages, hzW, hzC, rates, legacy, bat, mode, refuse }
  function logitech(L, o) {
    const T = L.teste, d = new Dev(0x046d, o.pid, o.usb || 'USB Receiver', [col(0xff00, 1), col(0xff00, 2)]), HZ = [125, 250, 500, 1000, 2000, 4000, 8000], F = [0, 5, 3, ...(o.bat == null ? [] : [0x1004]), o.legacy ? 0x2201 : 0x2202, o.legacy ? 0x8060 : 0x8061, ...(o.fmt ? [0x8100] : [])], S = {};
    const cap = o.fmt ? L.capabilitiesForFormat(o.fmt).dpiStages : null, mkS = () => { let b = new Uint8Array(255).fill(0xff); b = T.encodeDpiStages(b, o.fmt, { stages: o.stages.map(x => ({ x, y: x, lod: 2 })), defaultIndex: 1 }, cap, true); b = T.encodeReportRate(b, o.fmt, 'wired', o.hzC || 1000); if (o.fmt >= 6) b = T.encodeReportRate(b, o.fmt, 'wireless', o.hzW || 1000); T.applyCrc(b); return b; };
    if (o.fmt) { S[1] = mkS(); S[2] = mkS(); const dir = new Uint8Array(255).fill(0xff); dir.set([0, 1, 1, 0xff, 0, 2, 0, 0xff]); T.applyCrc(dir); S[0] = dir; }
    const st = { S, writes: 0, mode: o.mode || 1, cur: 1, dpi: o.stages[1], lod: 2, hz: o.hzW || o.hzC || 1000, sel: 1 }; d.st = st; let wr = null; const idx = o.wired ? 0xff : o.slot || 1;
    const u16 = (b, i) => b[i] | b[i + 1] << 8, load = () => { const b = S[st.cur], base = o.fmt < 6 ? 1 : 2, i = b[base]; st.sel = i; st.dpi = o.fmt < 6 ? u16(b, base + 2 + i * 2) : u16(b, base + 2 + i * 5); if (o.fmt >= 6) st.lod = b[base + 2 + i * 5 + 4]; const rb = b[o.fmt < 6 ? 0 : o.wired ? 1 : 0]; st.hz = o.fmt < 6 ? 1000 / rb : HZ[rb]; };
    if (o.fmt && st.mode === 1) load();
    d.sendReport = async (id, data) => {
      const q = [...u8(data)]; d.sent.push(q); if (d.mute) return; const ok = (...p) => { const r = new Uint8Array(19); r.set([q[0], q[1], q[2], ...p]); d.emit(0x11, r); }, bad = c => { const r = new Uint8Array(19); r.set([q[0], 0xff, q[1], q[2], c]); d.emit(0x11, r); };
      if (q[0] !== idx) { if (o.wired) return; const r = new Uint8Array(6); r.set([q[0], 0x8f, q[1], q[2], q[0] === 0xff ? 1 : 8]); return d.emit(0x10, r); }
      const f = F[q[1]], fn = q[2] & 0xf0, p = q.slice(3);
      if (q[1] === 0) { if (fn === 0x10) return ok(4, 2, p[2]); const w = p[0] << 8 | p[1], i = F.indexOf(w); return ok(i > 0 ? i : 0, 0, 1); }
      if (f === undefined) return bad(6);
      if (f === 5) { const n = [...o.name].map(c => c.charCodeAt(0)); return fn === 0 ? ok(n.length) : fn === 0x10 ? ok(...n.slice(p[0], p[0] + 16)) : bad(7); }
      if (f === 3) { if (fn === 0) return ok(1, 1, 2, 3, 4, 0, o.wired ? 8 : 0x0c, ...(o.wired ? [o.pid >> 8, o.pid & 255] : [0x40, 0xa9, (o.uid || 0xc09b) >> 8, (o.uid || 0xc09b) & 255]), 0, 0, 0, 0); return ok(0, 77, 80, 77, 0x32, 1, 0, 0); }
      if (f === 0x1004) return fn === 0x10 ? ok(o.bat, 8, 0) : ok(15, 3);
      if (f === 0x2201) { if (fn === 0x10) return ok(0, 0, 200, 0xe0, 50, o.max >> 8, o.max & 255, 0, 0); if (fn === 0x20) return ok(0, st.dpi >> 8, st.dpi & 255, 3, 32); if (fn === 0x30) { st.dpi = p[1] << 8 | p[2]; return ok(0, p[1], p[2]); } return bad(7); }
      if (f === 0x2202) { if (fn === 0x10) return ok(0, 0, 3); if (fn === 0x20) return p[2] === 0 ? ok(0, 0, 0, 0, 100, 0xe0, 50, o.max >> 8, o.max & 255, 0, 0) : ok(0, 0, 0, 0, 0); if (fn === 0x50) return ok(0, st.dpi >> 8, st.dpi & 255, 0, 0, st.dpi >> 8, st.dpi & 255, 0, 0, st.lod); if (fn === 0x60) { st.dpi = p[1] << 8 | p[2]; st.lod = p[5]; return ok(...p.slice(0, 6)); } return ok(0); }
      if (f === 0x8060) { if (fn === 0) return ok(0b10001011); if (fn === 0x10) return ok(1000 / st.hz); if (o.refuse) return bad(2); st.hz = 1000 / p[0]; return ok(0); }
      if (f === 0x8061) { const m = o.rates.reduce((a, h) => a | 1 << HZ.indexOf(h), 0); if (fn === 0 || fn === 0x10) return ok(m >> 8, m & 255); if (fn === 0x20) return ok(HZ.indexOf(st.hz)); if (o.refuse) return bad(2); st.hz = HZ[p[0]]; ok(0); const r = new Uint8Array(19); r.set([q[0], q[1], 0, 1, p[0]]); return d.emit(0x11, r); }
      if (f === 0x8100) {
        if (fn === 0) return ok(1, o.fmt, 1, 2, 1, 5, 16, 0, 255); if (fn === 0x10) { st.mode = p[0]; if (st.mode === 1) load(); return ok(0); } if (fn === 0x20) return ok(st.mode); if (fn === 0x30) { st.cur = p[0] << 8 | p[1]; if (st.mode === 1) load(); return ok(0); } if (fn === 0x40) return ok(0, st.cur);
        if (fn === 0x50) { const b = S[p[0] << 8 | p[1]], a = p[2] << 8 | p[3]; return b ? ok(...b.slice(a, a + 16)) : bad(2); } if (fn === 0x60) { wr = { s: p[0] << 8 | p[1], n: p[4] << 8 | p[5], b: [] }; return ok(0); } if (fn === 0x70) { wr.b.push(...p.slice(0, 16)); return ok(0); } if (fn === 0x80) { if (!d.stuck) S[wr.s] = Uint8Array.from(wr.b.slice(0, wr.n)); st.writes++; return ok(0); }
        if (fn === 0xb0) return ok(st.sel); if (fn === 0xc0) { st.sel = p[0]; return ok(0); }
      }
      bad(7);
    };
    return d;
  }

  // CompX (Lamzu, Scyrox, Attack Shark e várias marcas menores): memória lida e gravada pelo relatório 8
  function compx(L, o = {}) {
    const T = L.teste, A = T.FLASH, d = new Dev(o.vid || 0x3554, o.pid || 0xf50f, o.name || 'LAMZU Atlantis Pro', [col(0xff02, 2, { inputReports: [{ reportId: 8, items: [] }], outputReports: [{ reportId: 8, items: [] }] })]), m = new Uint8Array(512), put = (a, v) => m.set(T.sela(v), a); d.mem = m; let prof = 0;
    put(A.reportRate, [1]); put(A.dpiStageCount, [3]); put(A.currentDpi, [1]); put(A.liftOffDistance, [1]); put(A.debounceTime, [4]); put(A.sleepTime, [6]); put(A.motionSync, [0]); put(A.angleSnapping, [0]); put(A.rippleControl, [0]); put(A.performanceState, [1]); put(A.highPerformance, [0]); [400, 800, 1600, 3200].forEach((x, i) => { m.set(T.dpi(x), A.dpiValues + 4 * i); put(A.dpiStageColors + 4 * i, [255, 0, i * 40]); });
    d.sendReport = async (id, data) => { const b = [...u8(data)], r = new Uint8Array(16); d.sent.push(b); if (d.mute) return; r.set(b.slice(0, 5)); const a = b[2] << 8 | b[3], n = b[4]; if (b[0] === 8) r.set(m.subarray(a, a + n), 5); else if (b[0] === 7) { if (!d.stuck) m.set(b.slice(5, 5 + n), a); } else if (b[0] === 14) { r[4] = 1; r[5] = prof; } else if (b[0] === 15) prof = b[5]; else if (b[0] === 4) { r[4] = 2; r.set([o.bat == null ? 82 : o.bat, 0, 0x10, 0x82], 5); } else if (b[0] === 18) { r[4] = 2; r.set([1, 0x24], 5); } else r[1] = 1; let s = 8; for (let i = 0; i < 15; i++) s += r[i]; r[15] = 0x55 - (s & 255) & 255; d.emit(8, r); };
    return d;
  }

  // Endgame Gear OP1 8K v2 (com fio): a configuração inteira vai e volta de uma vez, pelos relatórios 0xa0 e 0xa1
  function endgame(o = {}) {
    const d = new Dev(0x3367, o.pid || 0x1978, 'OP1 8k v2 Gaming Mouse', [col(0xff01, 2, { featureReports: [{ reportId: 0xa0, items: [{ reportSize: 8, reportCount: 1040 }] }, { reportId: 0xa1, items: [{ reportSize: 8, reportCount: 63 }] }] })]), c = new Uint8Array(1041), w = (i, v) => { c[i] = v & 255; c[i + 1] = v >> 8; };
    c[1] = 1; c[21] = 8; c[22] = 1; c[24] = 1; c[25] = 3; c[28] = 1; c[30] = 4; [800, 1600, 3200, 6400].forEach((x, i) => { w(52 + i * 5, x); w(54 + i * 5, x); }); let r = new Uint8Array(63); d.mem = c; d.stores = 0; // botões: função do esquerdo e, a cada 7 bytes, o filtro de clique e a função do botão seguinte
    c.set([0, 1, 0, 0, 0, 0, 8, 0, 2, 0, 0, 0, 0, 8, 0, 4, 0, 0, 0, 0, 8, 0, 16, 0, 0, 0, 0, 8, 0, 8, 0, 0, 0, 0, 8, 9, 0xf1, 0, 0, 0, 0, 8, 1, 1, 0, 0, 0, 0, 8, 1, 0xff, 0, 0, 0, 0], 71);
    d.sendFeatureReport = async (id, data) => { const b = [...u8(data)]; d.sent.push([id, ...b.slice(0, 8)]); if (!d.opened) throw new Error('The device must be opened first.'); if (d.mute) throw new Error('Failed to write the feature report.'); r = new Uint8Array(63); if (id === 0xa0) { if (b[0] !== 0x11) { r[0] = 7; return; } d.stores++; if (!d.stuck) { c.set(b.slice(0, 1040), 1); c[1] = 1; } r[0] = 1; return; } r[0] = 1; if (b[0] === 2) r.set([0x20, 0x01], 16); };
    d.receiveFeatureReport = async id => new DataView(id === 0xa1 ? r.slice().buffer : c.slice(1).buffer); return d;
  }

  // SteelSeries com fio: aceita gravação, mas nunca informa o que usa
  function rival3() { const d = new Dev(0x1038, 0x1824, 'SteelSeries Rival 3', [col(0xffc0, 1, { inputReports: [{ reportId: 0, items: [] }], outputReports: [{ reportId: 0, items: [] }] })]); d.sendReport = async (id, data) => { const b = [...u8(data)]; d.sent.push(b); if (b[0] === 0x10 && !d.mute) d.emit(0, [0x25, 0]); }; return d; }

  // Razer, pelo acesso nativo: a mesma resposta que o hidnativo.js daria. l: [{ pid, name, stages, act, hz, wireless }]
  function razer(l) {
    const U = l.map((o, i) => ({ o, id: 'h' + (i + 1), dpi: o.stages ? o.stages[o.act] : o.dpi, st: o.stages ? [...o.stages] : null, act: o.act || 0, hz: o.hz || 1000, sleep: 300, pend: null, open: false, sent: [] })), by = id => U.find(x => x.id === id);
    const reply = (q, st, args) => { const r = new Uint8Array(90); r[0] = st; r[1] = q[1]; r[5] = q[5]; r[6] = q[6]; r[7] = q[7]; r.set(args.slice(0, 80), 8); let c = 0; for (let i = 2; i < 88; i++) c ^= r[i]; r[88] = c; return r; };
    return {
      U, mice: [], gone: false, async hidList() { return { ok: true, razer: this.gone ? [] : U.flatMap(u => [{ id: u.id + 'k', vid: 0x1532, pid: u.o.pid, name: u.o.name, page: 12, usage: 1 }, { id: u.id, vid: 0x1532, pid: u.o.pid, name: u.o.name, page: 1, usage: 2 }]), mice: this.mice }; },
      async hidOpen(id) { const u = by(id); if (!u) return { ok: true }; if (u.o.busy) return { ok: false, err: 'cannot open device' }; u.open = true; return { ok: true }; }, async hidClose(id) { const u = by(id); if (u) u.open = false; return { ok: true }; },
      async hidSet(id, rid, q) {
        const u = by(id); if (!u) return { ok: false, err: 'could not send feature report to device' }; if (!u.open) return { ok: false, err: 'The device must be opened first.' }; u.sent.push(q); const c = q[6], k = q[7], a = q.slice(8), hi = x => x >> 8 & 255, OK = x => { u.pend = reply(q, 2, x); }, NO = () => { u.pend = reply(q, 5, []); };
        if (u.o.mute) { u.pend = reply(q, 4, []); return { ok: true }; }
        if (c === 0 && k === 0x81) OK([1, 5]); else if (c === 0 && k === 0x82) OK([...'XX2234H0000000'].map(x => x.charCodeAt(0)));
        else if (c === 4 && (k === 0x85 || k === 5)) { if (k === 5) u.dpi = a[1] << 8 | a[2]; OK([a[0], hi(u.dpi), u.dpi & 255, hi(u.dpi), u.dpi & 255, 0, 0]); }
        else if (c === 4 && (k === 0x86 || k === 6)) { if (!u.st) NO(); else { if (k === 6) { u.act = a[1] - 1; u.st = Array.from({ length: a[2] }, (_, i) => a[4 + i * 7] << 8 | a[5 + i * 7]); u.dpi = u.st[u.act]; } OK([a[0], u.act + 1, u.st.length, ...u.st.flatMap((x, i) => [i + 1, hi(x), x & 255, hi(x), x & 255, 0, 0])]); } }
        else if (c === 0 && (k === 0x85 || k === 5)) { if (u.o.ext) NO(); else { if (k === 5) u.hz = 1000 / a[0]; OK([1000 / u.hz]); } } else if (c === 0 && (k === 0xc0 || k === 0x40)) { if (!u.o.ext) NO(); else { if (k === 0x40) u.hz = 8000 / a[1]; OK([a[0], 8000 / u.hz]); } }
        else if (c === 7 && u.o.wireless) { if (k === 0x80) OK([0, 200]); else if (k === 0x84) OK([0, 0]); else if (k === 0x83 || k === 3) { if (k === 3) u.sleep = a[0] << 8 | a[1]; OK([hi(u.sleep), u.sleep & 255]); } else OK([0x26, 0]); } else NO();
        return { ok: true };
      },
      mouseProgs: async () => [], async mouseAbrir(u) { (this.links = this.links || []).push(u); }, async hidGet(id) { const u = by(id); return u && u.pend ? { ok: true, data: [...u.pend] } : { ok: false, err: 'could not get feature report from device' }; },
    };
  }
  const hid = l => ({ l, ev: {}, async getDevices() { return this.l; }, addEventListener(t, f) { (this.ev[t] = this.ev[t] || []).push(f); }, removeEventListener() {}, fire(t) { for (const f of this.ev[t] || []) f({}); } });
  const G502 = L => logitech(L, { pid: 0xc08b, name: 'G502 HERO Gaming Mouse', usb: 'G502 HERO Gaming Mouse', wired: true, fmt: 2, legacy: true, stages: [400, 800, 1600, 3200], max: 25600 });
  const GPX2 = (L, x = {}) => logitech(L, { pid: 0xc54d, name: 'PRO X 2', slot: 1, fmt: 7, stages: [800, 1600, 3200], max: 44000, rates: [125, 250, 500, 1000, 2000, 4000, 8000], hzW: 1000, hzC: 1000, bat: 76, ...x });
  return { Dev, logitech, compx, endgame, rival3, razer, hid, G502, GPX2 };
});
