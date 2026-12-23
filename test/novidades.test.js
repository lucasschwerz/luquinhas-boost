const test = require('node:test'), assert = require('node:assert');
const Game = require('../game'), V = require('../video');
const HIGH = Game.HIGH;
function world(conf = {}, cfg0) {
  let cfg = cfg0 || { game: { auto: true, power: true, bg: true, search: true, update: true, ...conf }, keep: 1 };
  const w = { plan: 'ryzen', prio: { 1: 0, 2: 0, 3: 10, 4: 0, 9: 0 }, svc: { WSearch: true, wuauserv: false }, adm: true, tasks: [], cfg: () => cfg, tweak: false };
  w.base = [{ name: 'chrome.exe', pid: 1 }, { name: 'discord.exe', pid: 2 }, { name: 'chrome.exe', pid: 3 }, { name: 'winword.exe', pid: 4 }];
  w.tasks = w.base; w.play = () => { w.tasks = [...w.base, { name: 'cs2.exe', pid: 9 }]; }; w.quit = () => { w.tasks = w.base; };
  w.g = Game({ load: () => JSON.parse(JSON.stringify(cfg)), save: c => { cfg = JSON.parse(JSON.stringify(c)); }, log() {}, io: { now: () => 5, admin: () => w.adm, tasks: async () => w.tasks, plan: async () => w.plan, setPlan: async p => { if (w.noPlan) return false; w.plan = p; return true; }, powerTweak: () => w.tweak, getPrio: p => w.prio[p], setPrio: (p, v) => { w.prio[p] = v; return true; }, svcRunning: async s => w.svc[s], svcStop: async s => { w.svc[s] = false; return true; }, svcStart: async s => { if (w.noStart) return false; w.svc[s] = true; return true; } } });
  return w;
}
const off = w => { assert.equal(w.plan, 'ryzen'); assert.deepEqual(w.prio, { 1: 0, 2: 0, 3: 10, 4: 0, 9: 0 }); assert.deepEqual(w.svc, { WSearch: true, wuauserv: false }); assert.equal(w.cfg().gameSession, undefined); };
test('liga com o jogo, não toca no jogo/Discord/Word, e devolve tudo ao fechar', async () => {
  const w = world(); await w.g.tick(); off(w);
  w.play(); await w.g.tick(); assert.equal(w.plan, HIGH); assert.deepEqual(w.prio, { 1: 10, 2: 0, 3: 10, 4: 0, 9: 0 }); assert.equal(w.svc.WSearch, false);
  w.quit(); await w.g.tick(); assert.equal(w.plan, HIGH, 'espera a segunda leitura'); await w.g.tick(); off(w); assert.equal(w.cfg().keep, 1);
});
test('leitura de processos que falha não encerra a sessão', async () => { const w = world(); w.play(); await w.g.tick(); w.tasks = null; for (let i = 0; i < 4; i++) await w.g.tick(); assert.equal(w.plan, HIGH); });
test('programa fechado no meio: ao reabrir sem o jogo, devolve', async () => {
  const w = world(); w.play(); await w.g.tick(); w.quit();
  const w2 = world({}, w.cfg()); Object.assign(w2, { plan: w.plan, prio: w.prio, svc: w.svc }); await w2.g.tick(); await w2.g.tick(); off(w2);
});
test('sem administrador, pula os serviços e registra', async () => { const w = world(); w.adm = false; w.play(); await w.g.tick(); assert.equal(w.svc.WSearch, true); assert.deepEqual(w.cfg().gameSession.skipped, ['search', 'update']); });
test('respeita plano trocado no meio e ajuste permanente de energia', async () => {
  const w = world(); w.play(); await w.g.tick(); w.plan = 'outro'; await w.g.end(); assert.equal(w.plan, 'outro');
  const x = world(); x.play(); await x.g.tick(); x.tweak = true; await x.g.end(); assert.equal(x.plan, HIGH);
});
test('manual fica ligado sem jogo e desliga depois que o jogo aberto fecha', async () => {
  const w = world({ auto: false }); await w.g.start(); for (let i = 0; i < 4; i++) await w.g.tick(); assert.equal(w.plan, HIGH);
  w.play(); await w.g.tick(); w.quit(); await w.g.tick(); await w.g.tick(); off(w);
});
test('o que não voltou fica guardado para tentar de novo', async () => {
  const w = world(); w.play(); await w.g.tick(); w.noStart = true; assert.deepEqual((await w.g.end()).failed, ['search']); assert.ok(w.cfg().gameSession.stuck);
  w.noStart = false; w.quit(); await w.g.tick(); assert.equal(w.svc.WSearch, true); assert.equal(w.cfg().gameSession, undefined);
});
test('plano indisponível não vira promessa', async () => { const w = world(); w.noPlan = true; w.play(); await w.g.tick(); assert.equal(w.cfg().gameSession.power, undefined); assert.ok(w.cfg().gameSession.skipped.includes('power')); });
test('jogo adicionado pela pessoa', async () => { const w = world(); w.g.set({ extra: [{ exe: 'MeuJogo.exe', n: 'Meu jogo' }, { exe: '..\\mal.exe' }] }); assert.equal(w.cfg().game.extra.length, 1); w.tasks = [{ name: 'meujogo.exe', pid: 7 }]; await w.g.tick(); assert.equal(w.cfg().gameSession.name, 'Meu jogo'); });
test('tasklist', () => { assert.deepEqual(Game.parseTasks('"cs2.exe","1234","Console","1","9 K"\r\n"League of Legends.exe","5","Console","1","1 K"'), [{ name: 'cs2.exe', pid: 1234 }, { name: 'league of legends.exe', pid: 5 }]); assert.equal(Game.parseTasks('ERRO'), null); });

const FILE = '"video.cfg"\r\n{\r\n\t"setting.defaultres"\t\t"1280"\r\n\t"setting.mat_vsync"\t\t"1"\r\n\t"setting.videocfg_shadow_quality"\t\t"2"\r\n\t"setting.videocfg_ao_detail"\t\t"2"\r\n\t"setting.videocfg_hdr_detail"\t\t"-1"\r\n\t"setting.r_csgo_cmaa_enable"\t\t"0"\r\n\t"Autoconfig"\t\t"1"\r\n\t"setting.shaderquality"\t\t"1"\r\n\t"setting.msaa_samples"\t\t"8"\r\n}\r\n';
test('vídeo: muda só o pedido, preserva resolução e formato, e volta igual', () => {
  const r = V.change(FILE, { vsync: '0', dyn: '1', ao: '0', part: '0', shader: '0', msaa: '0', cmaa: '1', shadow: '0', tex: '0', filter: '0', hdr: '3' });
  assert.deepEqual(r.prev, { vsync: '1', ao: '2', shader: '1', msaa: '8', cmaa: '0', shadow: '2', hdr: '-1', auto: '1' });
  assert.match(r.txt, /"setting\.defaultres"\t\t"1280"\r\n/); assert.match(r.txt, /"Autoconfig"\t\t"2"/); assert.ok(!/texture/.test(r.txt), 'não inventa chaves');
  assert.equal(V.change(r.txt, r.prev).txt, FILE);
  assert.equal(V.change(FILE, { shadow: '9"\n"x' }).txt, FILE);
});
