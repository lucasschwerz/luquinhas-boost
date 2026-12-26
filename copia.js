// copia.js - o arquivo de backup: junta as escolhas da pessoa e, na volta, só aceita o que reconhece. Testado em test/, sem depender do Electron.
// O arquivo pode vir de um amigo, então nada dele é usado sem conferir, e os ajustes do Windows voltam apenas como uma lista para a pessoa ativar.
const V = 1, APP = 'luquinhas-boost', obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, txt = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '', arr = x => Array.isArray(x) ? x : [];
const KEY = /^([a-z0-9`\-=[\]',./\\]|f([1-9]|1[0-9]|2[0-4])|mouse[1-5]|mwheel(up|down)|space|tab|capslock|enter|backspace|(up|down|left|right)arrow|del|ins|home|end|pgup|pgdn|r?shift|r?ctrl|r?alt|semicolon)$/, HEX = /^#[0-9a-f]{6}$/i;
const BINDS = ['console', 'molotov', 'he', 'smoke', 'flash', 'radar', 'voice', 'jumpup', 'jumpdown'], TB = ['noclip', 'rethrow', 'timescale'];
const keys = (o, ids) => { const r = {}; for (const k of ids) if (typeof obj(o)[k] === 'string' && KEY.test(o[k])) r[k] = o[k]; return r; }, flags = (o, ids) => { const r = {}; for (const k of ids) if (typeof obj(o)[k] === 'boolean') r[k] = o[k]; return r; };
const Fechar = require('./fechar'), NV = require('./nvidia'), pct = x => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x < 1e5 ? Math.round(x * 10) / 10 : null;
const exe = e => typeof e === 'string' && /^[^\\/:*?"<>|]{1,80}\.exe$/i.test(e);

function clean(d, { tweaks, launch }) {
  d = obj(d); const p = obj(d.prefs), m = obj(d.mira), t = obj(p.theme), g = obj(d.game), a = obj(d.auto), r = {};
  const theme = { mode: t.mode === 'light' ? 'light' : 'dark' }; if (HEX.test(t.hex)) theme.hex = t.hex.toLowerCase(); else { theme.h = Number.isFinite(t.h) ? Math.min(360, Math.max(0, t.h)) : 271; theme.s = Number.isFinite(t.s) ? Math.min(100, Math.max(0, t.s)) : 91; }
  if (d.prefs) {
    r.look = { nick: txt(p.nick, 24), lang: ['pt', 'en', 'es'].includes(p.lang) ? p.lang : 'pt', theme, calm: d.calm === true, cols: arr(d.cols).filter(h => typeof h === 'string' && HEX.test(h)).map(h => h.toLowerCase()).slice(0, 8) };
    const nm = x => typeof x === 'string' ? x.replace(/[^\w-]/g, '').slice(0, 30) : '', s = String(p.sens || '');
    r.cs2 = { cfgName: nm(p.cfgName), tName: nm(p.tName), binds: keys(p.binds, BINDS), tbinds: keys(p.tbinds, TB), opts: flags(p.opts, ['jump', 'radar']), lo: flags(p.lo, launch) }; if (/^\d+(\.\d+)?$/.test(s) && +s > 0 && +s <= 100) r.cs2.sens = s.slice(0, 10);
    const fav = k => [...new Set(arr(obj(m.fav)[k]).map(x => txt(x, 24)).filter(Boolean))].slice(0, 200);
    r.mira = { cs2: txt(p.mira, 24), val: txt(m.val, 24), fav: { cs2: fav('cs2'), val: fav('val') } };
  }
  const known = l => [...new Set(arr(l).filter(i => typeof i === 'string' && tweaks.includes(i)))];
  r.presets = arr(d.presets).map(x => ({ n: txt(obj(x).n, 40), d: txt(obj(x).d, 120), ids: known(obj(x).ids) })).filter(x => x.n && x.ids.length).slice(0, 50);
  r.tweaks = known(d.tweaks);
  if (d.game) r.game = { ...flags(g, ['auto', 'power', 'bg', 'search', 'update', 'report']), extra: arr(g.extra).filter(x => x && exe(x.exe)).map(x => ({ exe: x.exe, n: txt(x.n, 60) || x.exe })).slice(0, 30), ...(Array.isArray(g.close) ? { close: Fechar.clean(arr(g.close).filter(x => x && exe(x.exe)).map(x => ({ exe: x.exe, n: txt(x.n, 60) || x.exe, back: x.back !== false, force: x.force === true }))) } : {}) }; // arquivo antigo não traz a lista: a que já está no PC fica
  if (d.auto) r.auto = { freq: ['never', 'daily', 'd3', 'weekly', 'd15'].includes(a.freq) ? a.freq : 'never', items: arr(a.items).filter(i => ['temp', 'wer', 'dopt'].includes(i)), ...flags(a, ['background']) }; // a Lixeira automática não volta: cada PC autoriza a sua
  if (Array.isArray(d.nv)) { const l = NV.ALL.filter(k => d.nv.includes(k)); if (l.length) r.nv = l; }
  // guias marcados e comparações do Antes e depois
  const id = k => /^[a-z0-9]{1,12}$/.test(k), gd = {}; for (const [k, v] of Object.entries(obj(d.guides))) if (id(k)) { const o = {}; for (const [i, x] of Object.entries(obj(v)).slice(0, 60)) if (id(i) && x) o[i] = 1; if (Object.keys(o).length) gd[k] = o; }
  if (Object.keys(gd).length) r.guides = gd;
  const sn = obj(d.sn), nu = (x, n) => typeof x === 'string' && /^\d{1,5}(\.\d{1,5})?$/.test(x) ? x.slice(0, n) : ''; if (id(sn.g) && nu(sn.s, 8)) r.sn = { g: sn.g, s: nu(sn.s, 8), dpi: nu(sn.dpi, 5) || '800', dpi2: nu(sn.dpi2, 5) };
  const c = obj(d.cmp), run = l => arr(l).map(x => ({ avg: pct(obj(x).avg), low: pct(obj(x).low) })).filter(x => x.avg !== null).slice(0, 10), dif = x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e4 ? x : null;
  const hist = arr(c.hist).map(h => ({ w: txt(obj(h).w, 60), g: id(obj(h).g) ? h.g : '', t: Number.isFinite(obj(h).t) ? h.t : 0, v: ['up', 'down', 'mix', 'same'].includes(obj(h).v) ? h.v : 'same', d: dif(obj(h).d), l: dif(obj(h).l) })).filter(h => h.d !== null).slice(0, 30);
  if (hist.length || arr(c.b).length || arr(c.a).length) r.cmp = { g: id(c.g) ? c.g : 'cs2', b: run(c.b), a: run(c.a), w: txt(c.w, 60), hist };
  return r;
}
const pack = (d, ver, now) => JSON.stringify({ app: APP, v: V, ver, at: new Date(now).toISOString(), ...d }, null, 1);
function open(text, opt) {
  if (typeof text !== 'string' || text.length > 1e6) return { ok: false, err: 'Este arquivo é grande demais para ser um backup do programa.' };
  let j; try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return { ok: false, err: 'Não consegui ler este arquivo. Ele não é um backup do programa ou está estragado.' }; }
  if (obj(j).app !== APP || !Number.isInteger(j.v)) return { ok: false, err: 'Este arquivo não é um backup do programa.' };
  if (j.v > V) return { ok: false, err: 'Este backup foi feito em uma versão mais nova. Atualize o programa e tente de novo.' };
  const at = Date.parse(j.at); return { ok: true, at: Number.isFinite(at) ? at : null, ver: txt(j.ver, 12), data: clean(j, opt) };
}
module.exports = { pack, open, clean };
