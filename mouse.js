// mouse.js - conversa com o mouse usando a biblioteca do OpenMouse (mouse-lib.js). Lê, mostra só o que o modelo aceita, grava, lê de novo e confere.
// Nada roda sozinho: só com a aba Mouse aberta. Sem depender da tela (testado em test/).
(function (root, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else root.MOUSE = m; })(typeof self !== 'undefined' ? self : this, () => {
  const LODS = ['Low', 'Medium', 'High'], HZ = [125, 250, 500, 1000, 2000, 4000, 8000], RAZER = 0x1532, wait = ms => new Promise(r => setTimeout(r, ms));
  const has = (c, m) => !!c && typeof c[m] === 'function', num = v => typeof v === 'number' && Number.isFinite(v), asc = l => [...new Set(l)].filter(num).sort((a, b) => a - b), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const near = (l, v) => { let b = null; for (const x of l) if (b === null || Math.abs(x - v) < Math.abs(b - v)) b = x; return b; };
  const limit = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('tempo esgotado'), { k: 'time' })), ms); })]).finally(() => clearTimeout(t)); };

  // Razer: o Chromium não deixa a página falar com a parte protegida do mouse. O acesso é do programa (hidnativo.js), com a mesma cara de um HIDDevice
  class Nat {
    constructor(api, d) { this.api = api; this.id = d.id; this.vendorId = d.vid; this.productId = d.pid; this.productName = d.name || ''; this.opened = false; this.collections = [{ usagePage: d.page, usage: d.usage, inputReports: [], outputReports: [], featureReports: [{ reportId: 0, items: [{ reportSize: 8, reportCount: 90 }] }], children: [] }]; }
    async open() { if (this.opened) return; const r = await this.api.hidOpen(this.id); if (!r || !r.ok) throw new Error((r && r.err) || 'Failed to open the device.'); this.opened = true; }
    async close() { if (!this.opened) return; this.opened = false; await this.api.hidClose(this.id); }
    async sendReport() { throw new Error('Failed to write the report.'); }
    async sendFeatureReport(id, data) { const b = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength), r = await this.api.hidSet(this.id, id, [...b]); if (!r || !r.ok) throw new Error((r && r.err) || 'Failed to write the feature report.'); }
    async receiveFeatureReport(id) { const r = await this.api.hidGet(this.id, id); if (!r || !r.ok) throw new Error((r && r.err) || 'Failed to receive the feature report.'); return new DataView(Uint8Array.from(r.data).buffer); }
    addEventListener() {} removeEventListener() {}
  }

  // o que este mouse aceita, a partir da leitura. Um controle só aparece se o mouse informou o valor e a biblioteca sabe gravar
  function view(s, c, opts, lg, L, no) {
    const ui = s.ui || {}, bt = /bluetooth/i.test(s.connectionDetail || ''), v = { brand: s.brand, name: s.name, conn: bt ? 'bt' : s.connectionType === 'Wired' ? 'wd' : s.connectionType === 'Wireless' ? 'wl' : '', fw: [].concat(s.firmware || []).filter(Boolean).map(String).slice(0, 4), bat: num(s.batteryPercent) && s.batteryPercent >= 0 && s.batteryPercent <= 100 ? { p: Math.round(s.batteryPercent), ch: /^(Charging|Almost)/.test(s.batteryState || ''), full: s.batteryState === 'Full' } : null };
    v.asleep = ui.receiverOnly === true; v.ready = ui.settingsReady !== false && !v.asleep; v.known = ui.valuesVerified !== false; v.keep = lg ? 'profile' : s.brand === 'Logitech' ? 'temp' : 'mouse'; v.host = !!lg && s.deviceMode === 'Host';
    if (!v.ready) return v;
    // DPI
    if (lg) { const p = lg.p, l = lg.lim; v.dpi = { mode: 'st', st: p.dpiStages.map(x => x.x), act: Math.min(p.defaultDpiIndex || 0, p.dpiStages.length - 1), pick: true, start: true, count: l.maxStages > 1 ? l.maxStages : 0 }; }
    else {
      const ax = has(c, 'setDpiStageAxes') ? 'setDpiStageAxes' : has(c, 'setLunaFuryDpiStageAxes') ? 'setLunaFuryDpiStageAxes' : '', axes = ax && (ui.family !== 'mchose' || s.supportsSeparateDpiAxes === true) ? ax : '', st = Array.isArray(s.dpiStages) ? s.dpiStages.filter(num) : [], ed = ui.dpiStageEditor;
      if (st.length && st.length === s.dpiStages.length && (axes || has(c, 'setDpiStageValue'))) v.dpi = { mode: 'st', st, act: num(s.activeDpiStage) && s.activeDpiStage >= 0 && s.activeDpiStage < st.length ? s.activeDpiStage : null, pick: has(c, 'setActiveDpiStage'), axes, count: ed && ed.countEditable === true && ed.maxStages > 1 && has(c, 'setDpiStageCount') ? ed.maxStages : 0 };
      else if (has(c, 'setDpi') && ui.hideSingleDpi !== true && num(s.dpi) && s.dpi > 0) v.dpi = { mode: 'one', cur: s.dpi };
    }
    if (v.dpi) { if (!opts.length) v.dpi = null; else { v.dpi.min = opts[0]; v.dpi.max = opts.at(-1); if (num(s.dpiY) && s.dpiY > 0 && s.dpiY !== s.dpi && v.dpi.mode === 'one') v.dpi.y = s.dpiY; } }
    // taxa
    const egg = s.brand === 'Endgame Gear' && Array.isArray(s.eggCpiStages);
    if (lg && lg.hz.length) v.hz = { cur: lg.cur, list: lg.hz };
    else if (has(c, 'setPollingRate') && ui.hidePollingCard !== true && ui.family !== 'finalmouse-slx' && num(s.pollingRateHz) && s.pollingRateHz > 0) { const l = asc(s.supportedPollingRates && s.supportedPollingRates.length ? s.supportedPollingRates : [125, 250, 500, 1000]).filter(h => HZ.includes(h) && !(egg && h < 1000)); if (l.length) v.hz = { cur: s.pollingRateHz, list: l, ro: ui.pollingReadOnly === true }; }
    // LOD: em nível (baixo, médio, alto) ou em altura
    if (lg) { if (lg.lods.length) v.lod = { cur: LODS.find(k => lg.enc[k] === (lg.p.dpiStages[v.dpi ? v.dpi.act : 0] || {}).lod) || null, list: lg.lods }; }
    else if (s.liftOffScale && has(c, 'setLiftOffScale') && num(s.liftOffScale.value) && s.liftOffScale.max > s.liftOffScale.min) { const q = s.liftOffScale; v.lodN = { cur: q.value, min: q.min, max: q.max, mm: Array.from({ length: q.max - q.min + 1 }, (_, i) => q.millimetresByCode && num(q.millimetresByCode[i]) ? q.millimetresByCode[i] : q.minMillimetres + (q.maxMillimetres - q.minMillimetres) * i / (q.max - q.min)) }; }
    else if (has(c, 'setLiftOffDistance')) { const kn = L.lods ? L.lods(c) : null, l = (Array.isArray(s.supportedLiftOffDistances) ? s.supportedLiftOffDistances : s.liftOffDistance != null ? kn || LODS : []).filter(k => LODS.includes(k) && !(k === 'Low' && ui.hideLodLow === true) && !(no && no.has('lod:' + k))); if (l.length > 1) v.lod = { cur: s.asymmetricLiftOff && s.asymmetricLiftOff.enabled ? null : s.liftOffDistance || null, list: LODS.filter(k => l.includes(k)), off: ui.lodRequiresSurface === true && s.gamingSurfaceMode === 'Off' }; }
    // liga e desliga
    v.tg = {}; for (const [k, m, h] of [['motionSync', 'setMotionSync', 'hideMotionSync'], ['angleSnapping', 'setAngleSnapping', 'hideAngleSnapping'], ['rippleControl', 'setRippleControl', 'hideRippleControl']]) if (typeof s[k] === 'boolean' && has(c, m) && ui[h] !== true && ui.hideProcessingCard !== true) v.tg[k] = s[k];
    if (num(s.debounceMs) && has(c, 'setDebounceTime')) { const o = has(c, 'getDebounceOptions') ? [...c.getDebounceOptions()] : null, mx = has(c, 'getDebounceMaxMs') ? c.getDebounceMaxMs() : null, l = asc(o && o.length ? o : num(mx) ? Array.from({ length: mx + 1 }, (_, i) => i) : []); if (l.length > 1) v.deb = { cur: s.debounceMs, list: l }; }
    if (num(s.sleepTimeout) && has(c, 'setSleepTimeout') && has(c, 'getSleepOptions') && ui.hideSleepCard !== true && v.conn !== 'wd') { const l = asc([...c.getSleepOptions()]).filter(x => x < 65535); if (l.length > 1) v.slp = { cur: s.sleepTimeout, list: l }; }
    return v;
  }
  // o estado que a tela edita: um objeto simples, fácil de comparar, guardar e regravar
  const pick = v => { const o = {}; if (v.dpi) { if (v.dpi.mode === 'st') { o.st = [...v.dpi.st]; if (v.dpi.act != null) o.act = v.dpi.act; } else o.dpi = v.dpi.cur; } if (v.hz) o.hz = v.hz.cur; if (v.lod && v.lod.cur) o.lod = v.lod.cur; if (v.lodN) o.lodN = v.lodN.cur; Object.assign(o, v.tg || {}); if (v.deb) o.deb = v.deb.cur; if (v.slp) o.slp = v.slp.cur; return o; };
  const diff = (a, b) => Object.keys(b).filter(k => b[k] !== undefined && !eq(a[k], b[k]));
  // tira de um estado guardado o que este mouse não aceita agora (outra conexão pode ter outras taxas, por exemplo)
  function fit(v, w) {
    const o = pick(v), r = { ...o }; if (!w) return r;
    if (v.dpi && v.dpi.mode === 'st' && Array.isArray(w.st) && w.st.length) { r.st = v.dpi.count ? w.st.slice(0, v.dpi.count) : v.dpi.st.map((x, i) => num(w.st[i]) ? w.st[i] : x); if (v.dpi.pick && num(w.act)) r.act = Math.min(w.act, r.st.length - 1); }
    if (v.dpi && v.dpi.mode === 'one' && num(w.dpi)) r.dpi = w.dpi;
    if (v.hz && !v.hz.ro && v.hz.list.includes(w.hz)) r.hz = w.hz; if (v.lod && v.lod.list.includes(w.lod)) r.lod = w.lod; if (v.lodN && num(w.lodN) && w.lodN >= v.lodN.min && w.lodN <= v.lodN.max) r.lodN = w.lodN;
    for (const k of Object.keys(v.tg || {})) if (typeof w[k] === 'boolean') r[k] = w[k]; if (v.deb && v.deb.list.includes(w.deb)) r.deb = w.deb; if (v.slp && v.slp.list.includes(w.slp)) r.slp = w.slp; return r;
  }
  // mouse que não informa os valores: mostra os últimos que o programa enviou, e não o padrão de fábrica
  const put = (v, w) => { const o = fit(v, w); if (v.dpi) { if (v.dpi.mode === 'st') { v.dpi.st = o.st; if (o.act != null) v.dpi.act = o.act; } else v.dpi.cur = o.dpi; } if (v.hz) v.hz.cur = o.hz; if (v.lod && o.lod) v.lod.cur = o.lod; if (v.lodN) v.lodN.cur = o.lodN; for (const k in v.tg) v.tg[k] = o[k]; if (v.deb) v.deb.cur = o.deb; if (v.slp) v.slp.cur = o.slp; return v; };
  // mensagem para gente, não para programador
  function why(e) {
    const m = String((e && e.message) || e); if (e && e.name === 'NotAMouseError') return ['not', 'Este aparelho não é um mouse.'];
    if ((e && e.k === 'time') || /no reply|did not answer|did not respond|timed out|timeout|asleep|wake the|no mouse|not answer|silent/i.test(m)) return ['sleep', 'O mouse não respondeu. Mexa nele para acordar, confira se está ligado e tente de novo.'];
    if (/NotAllowed|failed to open|failed to write|failed to receive|could not write|feature report|access|denied|holds the/i.test(m + ' ' + ((e && e.name) || ''))) return ['busy', 'Outro programa está usando o mouse, ou o Windows não deu acesso. Feche o programa da marca, tire e coloque o cabo ou o receptor e tente de novo.'];
    if (/disconnect|gone|not found|no longer|must be opened|closed/i.test(m)) return ['gone', 'O mouse foi desconectado.'];
    return ['fail', 'O mouse não aceitou esta operação.'];
  }

  function make({ lib, hid, api, log = () => {} }) {
    const L = lib; let cur = null, q = Promise.resolve(); const line = f => { const p = q.then(f, f); q = p.catch(() => {}); return p; }; // um pedido por vez: o mouse não responde dois juntos
    const mk = d => { try { return L.createSupportedClient(d); } catch { return null; } };
    // a tabela diz se alguém já confirmou o modelo num mouse de verdade. Pelo nome que o mouse informa; sem nome igual, pelo número USB dele. O número de um receptor não serve: vários mouses usam o mesmo
    const slim = s => String(s || '').toLowerCase().replace(/\(.*?\)|wireless|wired|edition|gaming|mouse/g, '').replace(/[^a-z0-9+]+/g, ''), best = l => l.find(m => m[2]) || l[0] || null;
    const model = (pids, brand, name) => { const b = slim(brand), t = slim(name), l = L.MODELOS.filter(m => slim(m[0]) === b); return best(l.filter(m => t && (slim(m[1]) === t || t === b + slim(m[1])))) || best(l.filter(m => m[3].some(p => pids.includes(p)))); };
    const RX = /receiver|dongle|receptor/i, rcv = g => RX.test(g.raw) || (g.vid === 0x046d && g.pid >= 0xc500 && g.pid <= 0xc5ff), full = m => { const n = m[1].replace(/\s*\(.*?\)/g, ''); return n.toLowerCase().startsWith(m[0].toLowerCase()) ? n : m[0] + ' ' + n; };

    async function scan() {
      const web = hid ? await hid.getDevices().catch(() => []) : [], nat = api ? await api.hidList().catch(() => null) : null, out = new Map();
      const list = L.collapseBoltPeers(L.eggWeMergeLogicalDevices(web.filter(d => d.vendorId !== RAZER), d => mk(d) !== null));
      for (const d of list) { const c = mk(d); if (!c || L.teclado(c)) continue; const k = `${d.vendorId}:${d.productId}:${d.productName || ''}`, g = out.get(k) || { key: k, vid: d.vendorId, pid: d.productId, brand: L.deviceBrand(c), raw: d.productName || '', devs: [] }; g.devs.push([L.clientSupportScore(d), d]); out.set(k, g); }
      for (const d of (nat && nat.razer) || []) { const p = L.RAZER_PRODUCTS.get(d.pid), k = `${d.vid}:${d.pid}:razer`; if (!p && !L.razerClient(new Nat(api, d))) continue; const g = out.get(k) || { key: k, vid: d.vid, pid: d.pid, brand: 'Razer', raw: p ? 'Razer ' + p.model.replace(/ \(Wired\)$/i, '') : d.name || 'Razer', conn: p ? p.wireless ? 'wl' : 'wd' : '', nat: true, devs: [] }; g.devs.push([d.page === 1 && d.usage === 2 ? 9 : d.page === 12 ? 5 : 3, d]); out.set(k, g); }
      for (const g of out.values()) { g.devs.sort((a, b) => b[0] - a[0]); g.devs = g.devs.map(x => x[1]); g.rec = rcv(g); const m = g.rec ? null : model([g.pid], g.brand, g.raw); g.name = g.nat ? g.raw : m ? full(m) : g.raw && !/^(usb|2\.4g?|wireless|hid)?[\s-]*(receiver|dongle|device|mouse)?$/i.test(g.raw.trim()) ? g.raw : g.brand; }
      const ids = new Set([...out.values()].map(g => g.vid + ':' + g.pid)), other = ((nat && nat.mice) || []).filter(m => !ids.has(m.vid + ':' + m.pid)); return { list: [...out.values()], other };
    }

    async function read() {
      const c = cur.c; let s = await limit(c.readStatus(), 25000), late = null;
      if (has(c, 'readX11Configuration') && s.ui && s.ui.x11ConfigurationAvailable && !s.dpiStages) try { s = await limit(c.readX11Configuration(), 20000); } catch (e) { late = e; log('leitura completa: ' + e.message); } // Attack Shark X11: a primeira leitura traz só o básico
      cur.s = s; if (!cur.opts || !cur.opts.length) { const e = s.ui && s.ui.dpiStageEditor, o = has(c, 'getDpiOptions') ? asc([...await limit(Promise.resolve(c.getDpiOptions()), 15000)]) : []; cur.opts = o.length ? o : e && e.stepDpi > 0 && e.maxDpi > e.minDpi ? Array.from({ length: Math.floor((e.maxDpi - e.minDpi) / e.stepDpi) + 1 }, (_, i) => e.minDpi + i * e.stepDpi) : []; }
      let lg = null; const f = s.onboardProfileFormat;
      if (c instanceof L.LogitechHidppClient && f && f.verified && f.writable) try { lg = await profile(c, s, f.id); } catch (e) { log('perfil do mouse: ' + e.message); }
      cur.lg = lg; cur.v = view(s, c, cur.opts, lg, L, cur.no); if (late && !cur.v.dpi && !cur.v.hz) throw late; return cur.v;
    }
    // Logitech guarda DPI, LOD e taxa num perfil dentro do mouse. Gravar ali é o que faz a mudança continuar depois de desligar
    async function profile(c, s, id) {
      const all = await limit(c.readOnboardProfiles(), 30000), p = all.find(x => x.isCurrent && x.crcValid) || all.find(x => x.enabled && x.crcValid); if (!p || !p.dpiStages.length) return null;
      const cap = L.capabilitiesForFormat(id), lim = L.dpiStageCapabilitiesForOptions(cap.dpiStages, cur.opts); if (!lim) return null;
      const shared = id < 6, link = shared || s.connectionType === 'Wired' ? 'wired' : 'wireless', hz = asc(L.reportRatesForDevice(L.reportRateCapabilitiesFor(id, s.transportIds && s.transportIds.USB), link, s.supportedPollingRates || [], s.connectionType === 'Wired' ? 'wired' : 'wireless', shared)), per = !shared && L.isLodWritableForProduct(id, cur.c.device.productId) && cap.supportedLods.length > 1 && p.dpiStages.every(x => x.lod >= 1 && x.lod <= 3);
      return { id, p, lim, link, hz, cur: p[link === 'wired' ? 'reportRateWired' : 'reportRateWireless'] || s.pollingRateHz, lods: per ? LODS.filter(k => cap.supportedLods.includes(k)) : [], enc: cap.lodEncoding };
    }

    async function shut() { const o = cur; cur = null; if (o) await limit(Promise.resolve(o.c.close && o.c.close()), 4000).catch(() => {}); }
    const open = g => line(async () => {
      await shut(); let err = null;
      for (const d of g.devs.slice(0, 5)) {
        const dev = g.nat ? new Nat(api, d) : d, c = g.nat ? L.razerClient(dev) || new L.RazerHidClient(dev) : mk(dev); if (!c) continue; cur = { c, g, no: new Set() };
        try { if (!g.nat) await limit(L.abrir(c), 15000); await read(); const usb = parseInt((cur.s.transportIds || {}).USB, 16), m = model([...(g.rec ? [] : [g.pid]), ...(usb ? [usb] : [])], cur.s.brand, cur.s.name); cur.v.tested = !!(m && m[2]); cur.tested = cur.v.tested; return cur.v; }
        catch (e) { log(`mouse ${g.brand} ${g.vid.toString(16)}:${g.pid.toString(16)}: ${e.name}: ${e.message}`); if (!err || why(err)[0] !== 'sleep') err = e; await shut(); }
      }
      const [k, t] = why(err || new Error('sem interface')); throw Object.assign(new Error(t), { k, raw: err && err.message });
    });
    const again = () => line(async () => { if (!cur) throw Object.assign(new Error('O mouse foi desconectado.'), { k: 'gone' }); try { const v = await read(); v.tested = cur.tested; return v; } catch (e) { const [k, t] = why(e); throw Object.assign(new Error(t), { k, raw: e.message }); } });

    // valor que o mouse aceita, mais perto do digitado. Alguns têm limites diferentes em cada nível
    const snap = (n, i) => { if (!cur || !num(n)) return null; const ed = cur.s.ui && cur.s.ui.dpiStageEditor, lm = ed && ed.stageLimits && num(i) ? ed.stageLimits[i] || ed : null, o = lm ? cur.opts.filter(x => x >= lm.minDpi && x <= lm.maxDpi && (x - lm.minDpi) % lm.stepDpi === 0) : cur.opts; return near(o, n); };

    // grava só o que mudou (all: tudo o que está na tela, para mouse que não informa os valores), em ordem, e confere lendo de volta. A taxa vai por último: em mouse sem fio ela refaz a conexão
    const apply = (w, all) => line(async () => {
      if (!cur) throw Object.assign(new Error('O mouse foi desconectado.'), { k: 'gone' });
      const { c, v, lg } = cur, was = pick(v), d = all ? Object.keys(w).filter(k => k in was) : diff(was, w), done = []; if (!d.length) return { v, done, miss: [] };
      const steps = [], add = (k, f) => steps.push([k, f]), d8 = k => d.includes(k);
      if (lg) {
        const prof = d.filter(k => ['st', 'act', 'hz', 'lod'].includes(k)); if (prof.length) add(prof, async () => {
          const old = lg.p.dpiStages, val = { sector: lg.p.sector };
          if (d8('st') || d8('act') || d8('lod')) { const st = w.st || was.st; val.dpiStages = { stages: st.map((x, i) => { const o = old[i] || old.at(-1), keep = old[i] && old[i].x === x; return { x, y: keep ? old[i].y : x, lod: d8('lod') ? lg.enc[w.lod] : o.lod }; }), defaultIndex: Math.min(w.act == null ? was.act || 0 : w.act, st.length - 1) }; }
          if (d8('hz')) val[lg.link === 'wired' ? 'reportRateWiredHz' : 'reportRateWirelessHz'] = w.hz;
          await c.writeActiveProfile(val); if (cur.s.deviceMode === 'Host') await c.setOnboardMode('Onboard'); await c.setCurrentProfile(lg.p.sector).catch(e => log('usar o perfil gravado: ' + e.message)); await wait(200);
        });
      } else {
        if (d8('dpi')) add(['dpi'], () => c.setDpi(w.dpi));
        if (d8('st') || d8('act')) {
          const a = was.st, b = w.st || a, grow = b.length > a.length, one = (i, x) => v.dpi.axes ? c[v.dpi.axes](i, x, x) : c.setDpiStageValue(i, x);
          if (grow || (all && v.dpi.count && b.length === a.length)) add(['st'], () => c.setDpiStageCount(b.length));
          b.forEach((x, i) => { if (all || x !== a[i]) add(['st'], () => one(i, x)); });
          const act = w.act == null ? was.act : w.act; if (v.dpi.pick && act != null && (all || act !== was.act || (b.length < a.length && was.act >= b.length))) add(['act'], () => c.setActiveDpiStage(Math.min(act, b.length - 1)));
          if (b.length < a.length) add(['st'], () => c.setDpiStageCount(b.length));
        }
        if (d8('lod')) add(['lod'], () => c.setLiftOffDistance(w.lod)); if (d8('lodN')) add(['lodN'], () => c.setLiftOffScale(w.lodN));
        if (d8('hz')) steps.hz = () => c.setPollingRate(w.hz);
      }
      for (const [k, m] of [['motionSync', 'setMotionSync'], ['angleSnapping', 'setAngleSnapping'], ['rippleControl', 'setRippleControl']]) if (d8(k)) add([k], () => c[m](w[k]));
      if (d8('deb')) add(['deb'], () => c.setDebounceTime(w.deb)); if (d8('slp')) add(['slp'], () => c.setSleepTimeout(w.slp)); if (steps.hz) add(['hz'], steps.hz);
      let err = null; for (const [k, f] of steps) { try { await limit(Promise.resolve(f()), 30000); done.push(...k); await wait(k[0] === 'hz' ? 500 : 70); } catch (e) { log(`gravar ${k}: ${e.name}: ${e.message}`); err = err || e; if (why(e)[0] !== 'fail') break; /* sem resposta: para. Só recusou este valor: segue com os outros */ if (k[0] === 'lod' && /support|available|offers|has no/i.test(e.message)) cur.no.add('lod:' + w.lod); } }
      let nv = null; for (const t of [0, 700, 1800]) { await wait(t); try { nv = await read(); nv.tested = cur.tested; break; } catch (e) { log('conferir: ' + e.message); if (!err) nv = null; } }
      if (!nv) { const x = why(err || new Error('timeout')); throw Object.assign(new Error(err ? x[1] : 'O valor foi enviado, mas o mouse não respondeu para conferir. Mexa nele e clique em Tentar de novo.'), { k: x[0], done: [...new Set(done)] }); }
      const now = pick(nv), miss = d.filter(k => !eq(now[k], w[k])); return { v: nv, done: [...new Set(done)].filter(k => !miss.includes(k)), miss, err: err ? why(err)[1] : '', raw: err ? err.message : '' };
    });
    const close = () => line(shut); return { scan, open, again, apply, snap, close, get on() { return !!cur; }, get v() { return cur && cur.v; }, get g() { return cur && cur.g; } };
  }
  return { make, view, pick, diff, fit, put, why, near, Nat, LODS, HZ };
});
