// novos3.js - funções da 1.4.3 no processo principal: vigia de ajustes, programas da inicialização e teste de conexão.
const { app, ipcMain, net } = require('electron'), { spawn } = require('child_process'), os = require('os');
const Inicio = require('./inicio'), Con = require('./conexao'), Vigia = require('./vigia');

module.exports = function ({ T, psx, load, save, log, act, engine, stateOf, isAdmin, win, notify }) {
  const upd = f => { const c = load(); f(c); save(c); }, send = (ch, d) => { const w = win(); if (w && !w.isDestroyed()) w.webContents.send(ch, d); };
  const on = (ch, f) => ipcMain.handle(ch, async (_e, ...a) => { try { return await f(...a); } catch (e) { log(ch + ': ' + e.message); return { ok: false, err: 'Algo falhou. Veja o log do programa.' }; } });
  const NEED = { ok: false, err: 'Abra o programa como administrador para usar isto.' };

  // ---------- Vigia ----------
  const vigia = Vigia({ load, save, build: () => os.release(), ids: () => T.map(t => t.id), state: async id => { const t = T.find(x => x.id === id); try { return await (t.watch ? t.watch() : stateOf(t)); } catch { return null; } } });
  const out = () => { const l = vigia.last(); return { ok: true, on: load().watch !== false, t: l && l.t, n: l ? l.n : 0, gone: l ? l.gone : [], win: !!(l && l.win) }; };
  let told = '';
  async function round(quiet) { // avisa uma vez por conjunto de ajustes, não a cada checagem
    if (load().watch === false || load().gameSession) return; await vigia.check(); const l = vigia.last(), k = l.gone.slice().sort().join(); send('watch:change', out());
    if (k && k !== told) { told = k; const w = win(); if (!quiet && !(w && !w.isDestroyed() && w.isVisible())) notify(l.gone.length); } if (!k) told = '';
  }
  on('watch:get', out);
  on('watch:check', async () => { await vigia.check(); return out(); });
  on('watch:set', v => { upd(c => { c.watch = !!v; }); if (v) round(true); return out(); });
  on('watch:fix', async () => { const l = vigia.last(), r = {}; if (!l) return out(); const ids = l.gone.slice(); for (const i of ids) { const x = await engine.apply([i], true); r[i] = x.r[i] ? '' : (x.e && x.e[i]) || 'Falhou'; } const ok = ids.filter(i => !r[i]).length; if (ok) act('opt', ok === 1 ? 'Religou 1 ajuste que tinha voltado ao normal' : `Religou ${ok} ajustes que tinham voltado ao normal`); await vigia.check(); return { ...out(), res: r, applied: load().applied || [] }; });
  on('watch:forget', () => { const l = vigia.last(); if (l) vigia.forget(l.gone); return { ...out(), applied: load().applied || [] }; });
  let t1, t2;

  // ---------- Inicialização ----------
  let items = [];
  const scan = async () => { const l = Inicio.parse((await psx(Inicio.SCAN, 60000)).out); if (l) items = l; return l; };
  const pub = l => l.map(({ raw, c, ...x }) => ({ ...x, c }));
  on('start:list', async () => { const l = await scan(); return l ? { ok: true, admin: isAdmin(), list: pub(l) } : { ok: false, err: 'Não consegui ler a lista do Windows.' }; });
  on('start:icons', async ids => { const o = {}; for (const i of ids || []) { const e = items.find(x => x.id === i); if (!e || !e.x) continue; try { const m = await app.getFileIcon(e.x, { size: 'normal' }); if (!m.isEmpty()) o[i] = m.toDataURL(); } catch {} } return o; });
  on('start:set', async (id, want) => {
    const e = items.find(x => x.id === id); if (!e) return { ok: false, err: 'Esse programa não está mais na lista.' }; if (e.adm && !isAdmin()) return NEED; if (e.lock) return { ok: false, err: 'Este item é controlado pelo Windows.' };
    const r = await psx(Inicio.setScript(e, !!want)), l = await scan(), n = (l || []).find(x => x.id === id);
    if (!/OK/.test(r.out) || !n || n.on !== !!want) return { ok: false, err: 'O Windows não aceitou a mudança.', list: l && pub(l) };
    act('utils', `${want ? 'Ligou' : 'Desligou'} "${e.n}" na inicialização do Windows`); return { ok: true, list: pub(l) };
  });

  // ---------- Teste de conexão ----------
  let proc = null, pops = null;
  const getPops = async () => { if (pops) return pops; try { const r = await net.fetch(Con.SDR, { signal: AbortSignal.timeout(8000) }); pops = Con.pops(await r.json()); } catch (e) { log('servidores do CS2: ' + e.message); } return pops || []; };
  // rede que bloqueia ping não é falta de internet: antes de dizer que caiu, tenta abrir uma página
  const online = async () => { try { await net.fetch(Con.SDR, { cache: 'no-store', signal: AbortSignal.timeout(6000) }); return true; } catch { return false; } };
  const ping = (list, rounds, gap, cb) => new Promise(res => {
    const d = {}, g = {}; let buf = ''; const enc = Buffer.from("$ProgressPreference='SilentlyContinue';" + Con.script(list, rounds, gap), 'utf16le').toString('base64');
    const p = proc = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc], { windowsHide: true }), end = () => { clearTimeout(tm); if (proc === p) proc = null; res({ d, g, stopped: !!p._stop }); };
    const tm = setTimeout(() => { try { p.kill(); } catch {} }, rounds * 1600 + 30000); p.on('error', end); p.on('close', end);
    p.stdout.on('data', b => { buf += b; const l = buf.split(/\r?\n/); buf = l.pop(); for (const s of l) { const x = s.trim().split('|'); if (x[0] === 'g') { g.gw = x[1] || ''; g.name = x[2] || ''; g.wifi = /802\.11|wireless|wi-?fi/i.test((x[3] || '') + ' ' + (x[2] || '')); g.speed = x[4] || ''; } else if (x[0] === 'p') (d[x[1]] = d[x[1]] || []).push(+x[2]); else if (x[0] === 'r' && cb) cb(+x[1], d); } });
  });
  on('net:test', async long => {
    if (proc) return { ok: false, err: 'O teste já está rodando.' }; proc = { kill() {} }; // reserva a vez enquanto busca os servidores
    try {
      send('net:tick', { st: 'find' }); const all = await getPops(); let near = [];
      if (all.length) { const q = await ping(all, 3, 100); if (q.stopped) return { ok: false, cancel: true }; near = all.map(p => ({ ...p, ms: Math.min(...(q.d[p.id] || []).filter(v => v >= 0), Infinity) })).filter(p => p.ms < Infinity).sort((a, b) => a.ms - b.ms); }
      const nt = require('net'), vip = await require('dns').promises.lookup(Con.TCP.h, { family: 4 }).then(x => x.address).catch(() => null), val = [], wait = [];
      const probe = () => { if (!vip) return; const at = val.push(null) - 1, t0 = process.hrtime.bigint(); wait.push(new Promise(ok => { const s = nt.connect({ host: vip, port: Con.TCP.p }), end = v => { if (val[at] === null) val[at] = v; s.destroy(); ok(); }; s.setTimeout(1000, () => end(-1)); s.once('error', () => end(-1)); s.once('connect', () => end(Math.round(Number(process.hrtime.bigint() - t0) / 1e6))); })); };
      const list = [...Con.FIXED, ...near.slice(0, 1)], rounds = long ? 480 : 75;
      const r = await ping(list, rounds, 200, (i, d) => { if (i % 2) probe(); if (i % 2 === 0 || i === rounds) send('net:tick', { st: 'run', i, rounds, last: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice(-2)]).concat(vip && val.length > 1 ? [['val', val.slice(-2, -1).map(v => v === null ? -1 : v)]] : [])) }); });
      if (r.stopped) return { ok: false, cancel: true }; await Promise.all(wait); if (val.length) r.d.val = val; if (!Object.keys(r.d).length) return { ok: false, err: 'O Windows não deixou rodar o teste.' };
      const s = Object.fromEntries(Object.entries(r.d).map(([k, v]) => [k, Con.stats(v)])), o = { t: Date.now(), long: !!long, s, code: Con.diag(s, r.g.wifi), gw: r.g, near: near.slice(0, 5).map(({ id, n, ms }) => ({ id, n, ms })), pop: near[0] ? near[0].n : '' };
      if (['off', 'nonet'].includes(o.code) && await online()) o.code = 'noping';
      upd(c => { c.net = (c.net || []).concat(o).slice(-12); }); act('utils', 'Testou a conexão'); return { ok: true, res: o, d: r.d };
    } finally { proc = null; }
  });
  on('net:stop', () => { if (proc) { proc._stop = 1; try { proc.kill(); } catch {} } return { ok: true }; });
  on('net:hist', () => load().net || []);
  return { start: () => { t1 = setTimeout(() => round(false).catch(e => log('vigia: ' + e.message)), 25000); t2 = setInterval(() => round(false).catch(e => log('vigia: ' + e.message)), 6 * 36e5); }, stop: () => { clearTimeout(t1); clearInterval(t2); if (proc) try { proc.kill(); } catch {} } };
};
