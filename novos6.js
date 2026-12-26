// novos6.js - 1.4.8: o que cada ajuste muda por baixo, escolhas do perfil da NVIDIA, relatório da partida e texto de ajuda para copiar.
const { ipcMain, Notification } = require('electron'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const Tec = require('./tecnico'), NV = require('./nvidia'), P = require('./partida'), Rel = require('./relatorio');
const Saidas = require('./saidas');
module.exports = ({ T, fala, psx, out, load, save, log, act, engine, svcCapOf, readReg, sys, game, ver, logPath, plan, monitors, isAdmin, win, showWindow, send }) => {
  const on = (ch, f) => ipcMain.handle(ch, async (_e, ...a) => { try { return await f(...a); } catch (e) { log(ch + ': ' + e.message); return { ok: false, err: 'Não foi possível concluir.' }; } });
  const upd = f => { const c = load(); f(c); save(c); }, nvT = () => T.find(t => t.id === 'nvidia');

  // ---------- por baixo de cada ajuste ----------
  on('tec:get', async id => {
    const t = T.find(x => x.id === id); if (!t) return { ok: false }; const c = load(), mine = (c.applied || []).includes(id), orig = (c.orig || {})[id], s = Tec.steps(t), l = s.reg.filter(x => x.v);
    const reg = l.length ? await readReg(l.map(({ k, v }) => ({ k, v }))) : [], svc = s.svc.length ? await svcCapOf(s.svc.map(x => x.s)) : null, d = Tec.detail(t, { reg, svc, orig, mine });
    if (t.pw) { const v = await t.pw.read(), o = mine && orig && orig.x; d.reg.push({ k: 'powercfg ' + t.pw.sub, v: t.pw.set, to: `${t.pw.on} / ${t.pw.on}`, cur: v ? v.join(' / ') : undefined, old: o && o.v ? o.v.join(' / ') : undefined }); }
    if (id === 'nvidia') { d.nv = { cur: await t.read(), old: mine && orig ? orig.x : null, sel: NV.sel(c.nvSel) }; }
    return { ok: true, ...d };
  });

  // ---------- opções da NVIDIA ----------
  const nvOut = async () => { const c = load(), cur = await nvT().read(); return { ok: !!cur, err: cur ? '' : 'Não consegui ler o perfil da NVIDIA, então nada foi mudado.', sel: NV.sel(c.nvSel), on: (c.applied || []).includes('nvidia'), cur }; };
  on('nv:get', nvOut);
  on('nv:set', l => engine.exclusive(async () => {
    if (!Array.isArray(l) || !l.some(k => NV.ALL.includes(k))) return { ok: false, err: 'Marque ao menos uma opção.' };
    const c = load(), was = NV.sel(c.nvSel), now = NV.sel(l), o = (c.orig || {}).nvidia;
    if ((c.applied || []).includes('nvidia')) {
      if (!isAdmin()) return { ok: false, err: 'Abra o programa como administrador para usar isto.' };
      const cur = await nvT().read(); if (!cur) return { ok: false, err: 'Não consegui ler o perfil da NVIDIA, então nada foi mudado.' };
      const x = NV.change(cur, (o && o.x) || {}, was, now); if (Object.keys(x.write).length) { const r = await nvT().write(x.write); if (!r.ok) return r; }
      upd(n => { n.orig = n.orig || {}; n.orig.nvidia = { ...(o || { reg: [] }), x: x.orig }; n.nvSel = now; });
      if (was.join() !== now.join()) act('hw', 'Mudou as opções do perfil da NVIDIA');
    } else upd(n => { n.nvSel = now; });
    return { ok: true, sel: now };
  }));

  // ---------- relatório da partida ----------
  const file = () => path.join(path.dirname(logPath()), 'partidas.json'), list = () => { try { const l = JSON.parse(fs.readFileSync(file(), 'utf8')); return Array.isArray(l) ? l : []; } catch { return []; } }, put = l => { try { fs.writeFileSync(file(), JSON.stringify(l.slice(0, P.LAST))); } catch (e) { log('relatório da partida: ' + e.message); } };
  let cur = null, goTo = null;
  const lines = (p, f) => { let b = ''; p.stdout.on('data', d => { b += d; const l = b.split(/\r?\n/); b = l.pop(); for (const x of l) f(x); }); p.on('error', () => {}); try { os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW); } catch {} return p; };
  const kill = c => { clearInterval(c.iv); for (const p of c.ps) try { p.kill(); } catch {} };
  async function begin(name) {
    const c = cur = { name, at: Date.now(), s: [], ps: [], smi: null, w: null, cpu: os.cpus() }, dead = () => cur !== c;
    let smi = null; for (const x of ['nvidia-smi', 'C:\\Windows\\System32\\nvidia-smi.exe', 'C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe']) if (!smi && P.parseSmi((await out(x, P.SMI.slice(0, 2))).split(/\r?\n/)[0])) smi = x;
    if (dead()) return; const fresh = v => v && Date.now() - v.t < P.EVERY * 2.5 ? v : {};
    let nv = null; if (smi) c.ps.push(nv = lines(spawn(smi, P.SMI, { windowsHide: true }), l => { const v = P.parseSmi(l); if (v) c.smi = { ...v, t: Date.now() }; }));
    c.ps.push(lines(spawn('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(P.script(!smi, process.pid, nv && nv.pid), 'utf16le').toString('base64')], { windowsHide: true }), l => { const v = P.parsePs(l); if (v) c.w = { ...v, t: Date.now() }; }));
    c.iv = setInterval(() => { const n = os.cpus(), u = P.cpuUse(c.cpu, n) || {}, a = fresh(c.smi), w = fresh(c.w), tot = os.totalmem(); c.cpu = n; if (c.s.length > 5000) return; c.s.push({ g: a.g !== undefined ? a.g : w.g, gt: a.gt, vm: a.vm, c: u.c, m: u.m, p: w.p, mhz: w.mhz, r: Math.round(100 * (1 - os.freemem() / tot)) }); }, P.EVERY);
  }
  function finish() {
    const c = cur; cur = null; if (!c) return null; kill(c); if (c.s.length < 6) return null; // menos de um minuto: não era uma partida
    const r = P.summary(c.s, { name: c.name, at: c.at, end: Date.now() }); put([r, ...list()]); send('rep:new', r); return r;
  }
  const SAY = { gpu: 'Quem limitou o FPS foi a placa de vídeo.', cpu: 'Quem limitou o FPS foi o processador.', mix: 'Placa de vídeo e processador se revezaram no limite.', free: 'A placa de vídeo ficou com folga.' };
  // chamado a cada verificação do Modo Jogo (15 s)
  function tick() {
    const s = game.state(), g = s.session, play = g && !g.stuck && g.name && (g.seen || !g.manual) && s.conf.report !== false ? g.name : null;
    if (play && !cur) begin(play).catch(e => log('relatório da partida: ' + e.message));
    else if (!play && cur) {
      const r = finish(); if (!r || r.short) return;
      try { const n = new Notification({ title: 'Luquinhas Boost', body: `${fala('Relatório da partida')}: ${r.name}. ${r.limit ? fala(SAY[r.limit]) + ' ' : ''}${r.notes.includes('hot') ? fala('A placa esquentou demais.') + ' ' : ''}${fala('Clique para ver.')}`.trim() }); n.on('click', () => { goTo = 'rep'; showWindow(); send('go:to', 'rep'); }); n.show(); } catch {}
    }
  }
  on('rep:list', () => list()); on('rep:del', at => { put(list().filter(x => x.at !== at)); return list(); });
  on('go:pend', () => { const g = goTo, c = load(), a = c.after; goTo = null; if (a) upd(n => { delete n.after; }); return g || (a && isAdmin() && Date.now() - a.t < 18e4 ? a.k : null); }); // a janela foi aberta por um aviso: em que tela ela deve começar

  // ---------- texto para pedir ajuda ----------
  const planName = async () => { const g = String(await plan() || '').toLowerCase(), N = { '381b4222': 'Equilibrado', '8c5e7fda': 'Alto desempenho', 'a1841308': 'Economia de energia', 'e9a42b02': 'Desempenho máximo', '7c1b5e30': 'Luquinhas Boost' }; return N[g.slice(0, 8)] || (g ? 'outro (' + g.slice(0, 8) + ')' : ''); };
  async function report(x) {
    x = x || {}; const c = load(), nm = i => (T.find(t => t.id === i) || { n: i }).n, dt = t => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), g = game.state(), m = list()[0];
    let lg = []; try { lg = fs.readFileSync(logPath(), 'utf8').split('\n').filter(Boolean).slice(-40); } catch {}
    const [s, pn, mons, drv, sd] = await Promise.all([sys().catch(() => ({})), planName().catch(() => ''), monitors().catch(() => []), out('nvidia-smi', ['--query-gpu=driver_version', '--format=csv,noheader']).catch(() => ''), psx(Saidas.SCRIPT, 45000).then(r => Saidas.parse(r.out)).catch(() => null)]);
    return Rel.build({ ver, os: os.release(), user: os.userInfo().username, host: os.hostname(), admin: isAdmin(), sys: s, plan: pn, mons, outs: sd, drv: (String(drv).match(/^\d+\.\d+/m) || [''])[0], game: `${g.conf.auto ? 'automático' : 'manual'}, fecha ${g.conf.close.length} programa(s)`,
      tweaks: (c.applied || []).map(i => nm(i) + (i === 'nvidia' && c.nvSel ? ` (${NV.sel(c.nvSel).join(', ')})` : '')), gone: (x.gone || []).map(nm), found: (Array.isArray(x.found) ? x.found : []).slice(0, 40).map(x => String(x).slice(0, 200)),
      match: m ? [`${m.name}, ${Math.round((m.end - m.at) / 60000)} min, limite: ${m.limit || 'não medido'}${m.notes.length ? ', avisos: ' + m.notes.join(', ') : ''}`, m.g && `placa ${m.g.avg}% em média, ${m.g.hi}% do tempo no máximo`, m.gt && `placa até ${m.gt.max} °C`, m.c && `processador ${m.c.avg}% em média`, m.r && `RAM até ${m.r.max}%`].filter(Boolean) : [], acts: (c.acts || []).slice(-25).map(a => dt(a.t) + ' ' + a.m), log: lg });
  }
  on('help:text', async x => ({ ok: true, text: await report(x) }));
  return { start() {}, tick, report, stop() { finish(); } };
};
