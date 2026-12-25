// game.js - Modo Jogo: uma sessão temporária que devolve tudo ao terminar. Sem dependência do Electron (testado em test/).
// Nunca toca no processo nem nos arquivos do jogo: só na energia, em programas de fundo, em serviços do Windows e nos programas que a pessoa escolheu fechar.
const Fechar = require('./fechar');
const HIGH = '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c', FAST = [HIGH, '7c1b5e30-1b5f-4b1e-9c55-1cc5b0057a11', 'e9a42b02-d5df-448d-aa00-03f14749eb61']; // Alto Desempenho, Luquinhas Boost e o Desempenho Máximo do Windows
const GAMES = { 'cs2.exe': 'Counter-Strike 2', 'valorant-win64-shipping.exe': 'VALORANT', 'fortniteclient-win64-shipping.exe': 'Fortnite', 'r5apex.exe': 'Apex Legends', 'r5apex_dx12.exe': 'Apex Legends', 'league of legends.exe': 'League of Legends', 'rocketleague.exe': 'Rocket League', 'rainbowsix.exe': 'Rainbow Six Siege', 'overwatch.exe': 'Overwatch 2', 'tslgame.exe': 'PUBG', 'dota2.exe': 'Dota 2',
  'rainbowsix_dx12.exe': 'Rainbow Six Siege', 'rainbowsix_vulkan.exe': 'Rainbow Six Siege', 'cod.exe': 'Call of Duty', 'cod23-cod.exe': 'Call of Duty', 'cod24-cod.exe': 'Call of Duty', 'cod25-cod.exe': 'Call of Duty', 'cod26-cod.exe': 'Call of Duty' };
// Navegadores, lojas e sincronização. Discord, música, OBS e programas de trabalho ficam de fora de propósito.
const BG = new Set(['chrome.exe', 'msedge.exe', 'firefox.exe', 'brave.exe', 'opera.exe', 'vivaldi.exe', 'msedgewebview2.exe', 'steamwebhelper.exe', 'epicgameslauncher.exe', 'epicwebhelper.exe', 'eadesktop.exe', 'battle.net.exe', 'onedrive.exe', 'dropbox.exe', 'googledrivefs.exe', 'phoneexperiencehost.exe', 'widgets.exe', 'searchhost.exe']);
const SERVICES = { search: 'WSearch', update: 'wuauserv' };
const DEFAULTS = { auto: false, power: true, bg: true, search: false, update: false, report: true, extra: [], close: [] };

// "nome","pid",... -> [{ name, pid }]; null se a leitura falhou
function parseTasks(csv) {
  const l = [...String(csv || '').matchAll(/^"([^"]+)","(\d+)"/gm)].map(m => ({ name: m[1].toLowerCase(), pid: +m[2] }));
  return l.length ? l : null;
}

module.exports = function ({ load, save, log, io }) {
  const update = f => { const c = load(); f(c); save(c); };
  const conf = () => ({ ...DEFAULTS, ...(load().game || {}) });
  const session = () => load().gameSession || null;
  // conhecidos + os da biblioteca + os adicionados, menos os que a pessoa tirou
  const games = () => { const o = { ...(load().gameLib || {}), ...GAMES, ...Object.fromEntries((conf().extra || []).map(x => [x.exe.toLowerCase(), x.n])) }; for (const e of conf().off || []) delete o[e]; return o; };
  let miss = 0, lock = Promise.resolve();
  const seq = f => (lock = lock.then(f, f)); // uma operação por vez

  async function lower(procs) { // só mexe em quem está em prioridade normal, e guarda quem mexeu
    const s = session(); if (!s || !s.bg) return;
    const seen = new Set(s.bg.map(b => b.pid + b.name)), add = [];
    for (const p of procs) if (BG.has(p.name) && !seen.has(p.pid + p.name) && io.getPrio(p.pid) === 0 && io.setPrio(p.pid, 10)) add.push(p);
    if (add.length) update(c => { if (c.gameSession) c.gameSession.bg.push(...add); });
  }
  // fecha o que a pessoa escolheu. Pede para fechar, como o X da janela: quem tem trabalho aberto pergunta se quer salvar e continua aberto.
  // Quem ficou sem janela nenhuma (bandeja, navegador em segundo plano) é encerrado; quem ainda tem janela só com a chave "Forçar". O caminho é guardado antes, para abrir de volta depois
  async function shut(list, procs) {
    const run = new Set(procs.map(p => p.name)), l = Fechar.clean(list).filter(x => run.has(x.exe)); if (!l.length) return;
    const at = await io.paths(l.map(x => x.exe)).catch(() => ({})), w = l.filter(x => at[x.exe] && Fechar.can(x.exe, at[x.exe].path)); if (!w.length) return;
    update(c => { if (c.gameSession) c.gameSession.closed = w.map(x => ({ exe: x.exe, n: x.n, back: x.back, ...at[x.exe] })); });
    for (const x of w) await io.quit(x.exe, false);
    let left = new Set(w.map(x => x.exe)); const look = async n => { for (let i = 0; i < n && left.size; i++) { await io.wait(500); const now = new Set((await io.tasks() || []).map(p => p.name)); if (now.size) left = new Set([...left].filter(e => now.has(e))); } };
    await look(6); const open = left.size ? await io.wins([...left]).catch(() => null) : [], f = w.filter(x => left.has(x.exe) && (x.force || (open && !open.includes(x.exe)))); for (const x of f) await io.quit(x.exe, true); if (f.length) await look(6);
    if (left.size) update(c => { const s = c.gameSession; if (s) { s.stay = s.closed.filter(x => left.has(x.exe)).map(x => x.n); s.closed = s.closed.filter(x => !left.has(x.exe)); } });
  }
  // abre de volta. Se o PC reiniciou no meio, não abre nada: ninguém espera programas abrindo sozinhos no dia seguinte
  async function reopen(s) {
    const l = (s.closed || []).filter(x => x.back !== false); if (!l.length || !io.open || (io.boot && s.at < io.boot() - 5000)) return [];
    const now = new Set((await io.tasks() || []).map(p => p.name)), bad = []; for (const x of l) if (!now.has(x.exe) && Fechar.can(x.exe, x.path) && !(await io.open(x))) bad.push(x.n); return bad;
  }
  async function begin(name, manual, procs, wait) {
    const o = conf(), adm = io.admin(), s = { name, manual, ...(wait ? { wait: 1 } : {}), at: io.now(), svc: [], skipped: [] };
    if (o.bg) s.bg = [];
    update(c => { c.gameSession = s; }); // salvo antes de mudar qualquer coisa: se o PC cair, dá para devolver depois
    const put = f => update(c => { if (c.gameSession) f(c.gameSession); });
    if (o.power) {
      const cur = await io.plan(), to = io.goal ? await io.goal().catch(() => null) : null;
      if (!cur) put(x => x.skipped.push('power'));
      else if (to) { // processador que rende mais no Equilibrado
        const c = cur.toLowerCase(); let ok = true;
        if (c !== to.g && (to.force || !FAST.includes(c))) { put(x => { x.power = cur; x.to = to.g; }); if (!(await io.setPlan(to.g))) { ok = false; put(x => { delete x.power; delete x.to; x.skipped.push('power'); }); } }
        if (ok && to.ov && (await io.plan() || '').toLowerCase() === to.g) { const v = await io.ov(); if (v !== to.ov) { put(x => { x.ov = v; x.ovTo = to.ov; }); if (!(await io.setOv(to.ov))) put(x => { delete x.ov; delete x.ovTo; x.skipped.push('power'); }); } }
      }
      else if (!FAST.includes(cur.toLowerCase())) { put(x => { x.power = cur; }); if (!(await io.setPlan(HIGH))) put(x => { delete x.power; x.skipped.push('power'); }); }
    }
    for (const k of ['search', 'update']) if (o[k]) {
      if (!adm) { put(x => x.skipped.push(k)); continue; }
      if (!(await io.svcRunning(SERVICES[k]))) continue; // já estava parado: não é nosso para religar
      put(x => x.svc.push(k)); if (!(await io.svcStop(SERVICES[k]))) put(x => { x.svc = x.svc.filter(i => i !== k); x.skipped.push(k); });
    }
    if (o.close.length && io.quit) await shut(o.close, procs || []);
    await lower(procs || []); log('Modo Jogo ligado: ' + name);
  }
  async function end() {
    const s = session(); if (!s) return { ok: true, failed: [] };
    const failed = [];
    if (s.power && !io.powerTweak()) { const cur = await io.plan(); if (cur && cur.toLowerCase() === (s.to || HIGH) && !(await io.setPlan(s.power))) failed.push('power'); } // se a pessoa trocou o plano no meio, respeita
    if (s.ov && !io.powerTweak() && await io.ov() === s.ovTo && !(await io.setOv(s.ov)) && !failed.includes('power')) failed.push('power');
    for (const k of s.svc || []) if (!(await io.svcRunning(SERVICES[k])) && !(await io.svcStart(SERVICES[k]))) failed.push(k);
    if (s.bg && s.bg.length) { const now = new Set((await io.tasks() || []).map(p => p.pid + p.name)); for (const p of s.bg) if (now.has(p.pid + p.name) && io.getPrio(p.pid) === 10) io.setPrio(p.pid, 0); }
    const lost = await reopen(s);
    update(c => {
      if (s.name && !s.stuck && (s.seen || !s.manual)) { const p = c.plays || (c.plays = {}), x = p[s.name] || { ms: 0, n: 0 }; p[s.name] = { ms: x.ms + Math.max(0, io.now() - (s.t0 || s.at)), n: x.n + 1, last: io.now() }; }
      delete c.gameSession; c.gameLast = { name: s.name, at: s.at, end: io.now(), failed, ...(lost.length ? { lost } : {}) };
      if (failed.length) c.gameSession = { ...s, power: failed.includes('power') ? s.power : undefined, ov: failed.includes('power') ? s.ov : undefined, closed: undefined, stay: undefined, svc: (s.svc || []).filter(k => failed.includes(k)), bg: undefined, stuck: true };
    });
    miss = 0; log('Modo Jogo desligado' + (failed.length ? ', sem devolver: ' + failed : '')); return { ok: !failed.length, failed, lost };
  }
  const tick = () => seq(async () => {
    const s = session(), auto = conf().auto; if (!s && !auto) return false;
    const procs = await io.tasks(); if (!procs) return false; // leitura falhou: não conclui nada
    const map = games(), hit = procs.find(p => map[p.name]);
    if (hit) {
      miss = 0;
      if (!s || s.stuck) { if (!auto) return false; if (s) await end(); await begin(map[hit.name], false, procs); return true; }
      if (s.manual && !s.seen) { update(c => { c.gameSession.seen = true; c.gameSession.t0 = io.now(); c.gameSession.name = map[hit.name]; }); await lower(procs); return true; }
      await lower(procs); return false;
    }
    if (s && s.stuck) { await end(); return true; }
    if (s && s.wait && !s.seen && io.now() - s.at > 6e5) { await end(); return true; } // aberto pela biblioteca, mas o jogo não apareceu em 10 minutos
    if (s && (!s.manual || s.seen) && ++miss >= 2) { await end(); return true; } // duas leituras seguidas sem o jogo
    if (s) await lower(procs);
    return false;
  });
  return {
    tick, end: () => seq(end),
    start: o => seq(async () => { if (session()) return; const procs = await io.tasks() || [], map = games(), hit = procs.find(p => map[p.name]); await begin(hit ? map[hit.name] : (o && o.name) || '', true, procs, o && o.wait); if (hit) update(c => { c.gameSession.seen = true; }); }),
    state: () => ({ conf: conf(), session: session(), last: load().gameLast || null, games: [...new Set(Object.values(GAMES))] }),
    set: p => { update(c => { const g = { ...DEFAULTS, ...(c.game || {}) }; for (const k of ['auto', 'power', 'bg', 'search', 'update', 'report']) if (p && typeof p[k] === 'boolean') g[k] = p[k]; if (p && Array.isArray(p.extra)) g.extra = p.extra.filter(x => x && /^[^\\/:*?"<>|]{1,80}\.exe$/i.test(x.exe)).map(x => ({ exe: x.exe, n: String(x.n || x.exe).slice(0, 60) })).slice(0, 30); if (p && Array.isArray(p.close)) g.close = Fechar.clean(p.close); c.game = g; }); },
    known: e => !!games()[String(e).toLowerCase()], isOff: e => (conf().off || []).includes(String(e).toLowerCase()),
    setOff: (e, n, off) => update(c => { const g = { ...DEFAULTS, ...(c.game || {}) }; e = String(e).toLowerCase(); g.off = (g.off || []).filter(x => x !== e); if (off) g.off.push(e); else if (!GAMES[e] && !(c.gameLib || {})[e] && !g.extra.some(x => x.exe.toLowerCase() === e)) g.extra = g.extra.concat({ exe: e, n: String(n || e).slice(0, 60) }).slice(-60); c.game = g; }),
    originalPlan: () => { const s = session(); return s && s.power ? s.power : null; },
    originalOv: () => { const s = session(); return s && s.ov ? s.ov : null; },
    active: () => !!session(),
  };
};
Object.assign(module.exports, { parseTasks, HIGH, BG });
