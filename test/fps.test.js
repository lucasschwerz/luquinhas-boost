const Saidas = require('../saidas');
const test = require('node:test'), assert = require('node:assert');
const FPS = require('../fps'), Fe = require('../fechar'), La = require('../ladroes'), En = require('../energia'), CAT = require('../catalogo'), RISK = require('../risk'), Engine = require('../engine'), Game = require('../game'), { GUIAS, COMP, compOf } = require('../guias'), fs = require('fs'), path = require('path');
const pc = (cpu, pcores, cores, x = {}) => FPS.profile({ cpu, pcores, cores, gpus: [{ Name: 'NVIDIA GeForce RTX 4070' }], ram: '31.9', vram: 12, ch: [3], ...x });
test('reconhece o tipo de processador', () => {
  const k = (n, p, t) => FPS.cpuKind(n, p, t);
  for (const n of ['AMD Ryzen 9 7950X3D 16-Core Processor', 'AMD Ryzen 9 7900X3D 12-Core Processor', 'AMD Ryzen 9 9950X3D 16-Core Processor', 'AMD Ryzen 9 9955HX3D 16-Core Processor', 'AMD Ryzen 9 9950X3D2 16-Core Processor']) assert.equal(k(n, 16, 32), 'x3d2', n);
  for (const n of ['AMD Ryzen 7 7800X3D 8-Core Processor', 'AMD Ryzen 7 9800X3D 8-Core Processor', 'AMD Ryzen 7 5800X3D 8-Core Processor', 'AMD Ryzen 5 5600X 6-Core Processor', 'AMD Ryzen 7 9700X 8-Core Processor']) assert.equal(k(n, 8, 16), 'uni', n);
  assert.equal(k('AMD Ryzen 9 9950X 16-Core Processor', 16, 32), 'duo'); assert.equal(k('AMD Ryzen 9 5900X 12-Core Processor', 12, 24), 'uni');
  for (const [n, p, t] of [['12th Gen Intel(R) Core(TM) i5-12600K', 10, 16], ['13th Gen Intel(R) Core(TM) i5-13400F', 10, 16], ['Intel(R) Core(TM) i7-14700K', 20, 28], ['Intel(R) Core(TM) Ultra 7 265K', 20, 20], ['13th Gen Intel(R) Core(TM) i7-13620H', 10, 16], ['Intel(R) Core(TM) 7 240H', 10, 16], ['Intel(R) Core(TM) i9-13900K', 24, 24]]) assert.equal(k(n, p, t), 'hyb', n);
  for (const [n, p, t] of [['12th Gen Intel(R) Core(TM) i5-12400F', 6, 12], ['12th Gen Intel(R) Core(TM) i3-12100F', 4, 8], ['Intel(R) Core(TM) i7-9700K CPU @ 3.60GHz', 8, 8], ['Intel(R) Core(TM) i5-10400F CPU @ 2.90GHz', 6, 12], ['11th Gen Intel(R) Core(TM) i7-11700K @ 3.60GHz', 8, 16], ['Intel(R) Xeon(R) CPU E5-2650 v2 @ 2.60GHz', 8, 16]]) assert.equal(k(n, p, t), 'uni', n);
  assert.equal(k(undefined), 'uni');
});
test('placa dedicada ou integrada, e notebook', () => {
  for (const n of ['NVIDIA GeForce RTX 4070', 'AMD Radeon RX 7800 XT', 'Intel(R) Arc(TM) B580 Graphics', 'NVIDIA GeForce GTX 1650', 'Intel(R) Arc(TM) A750 Graphics', 'AMD Radeon RX 580 2048SP']) assert.ok(FPS.isD(n), n);
  for (const n of ['AMD Radeon(TM) Graphics', 'Intel(R) UHD Graphics 770', 'AMD Radeon 780M Graphics', 'Intel(R) Iris(R) Xe Graphics', 'AMD Radeon(TM) Vega 8 Graphics', 'Intel(R) Arc(TM) Graphics', 'Intel(R) Arc(TM) 140V GPU (16GB)', 'AMD Radeon(TM) RX Vega 11 Graphics']) { assert.ok(!FPS.isD(n), n); assert.ok(FPS.isI(n), n); }
  assert.equal(FPS.profile({ cpu: 'x', gpus: [{ Name: 'AMD Radeon(TM) Graphics' }, { Name: 'NVIDIA GeForce RTX 4090' }] }).gv, 'nv'); assert.equal(FPS.profile({ ch: [10] }).lap, true); assert.equal(FPS.profile({ ch: [3], bat: 1 }).lap, false, 'nobreak USB não vira notebook'); assert.equal(FPS.profile({ bat: 1 }).lap, true); FPS.profile(undefined);
});
test('botão de FPS: escolhe pela máquina, nunca inclui risco, e todo item tem motivo', () => {
  const T = require('../extras')({ R: () => '', D: () => '', svc: { cap() {}, res() {} }, plan() {}, ps() {}, wt: { get() {}, set() {}, ps() {} }, mine() {} }), LV = Object.fromEntries([...Object.entries(RISK).map(([k, v]) => [k, v.lv]), ...T.map(t => [t.id, t.lv])]);
  const l = [pc('AMD Ryzen 7 7800X3D', 8, 16), pc('AMD Ryzen 9 7950X3D', 16, 32), pc('Intel(R) Core(TM) i7-14700K', 20, 28), pc('AMD Ryzen 7 7840HS', 8, 16, { ch: [10] }), pc('AMD Ryzen 5 3600', 6, 12, { ram: '15.9', vram: 4, gpus: [{ Name: 'AMD Radeon RX 6400' }] }), FPS.profile({})];
  for (const p of l) { const k = FPS.pack(p); assert.ok(k.ids.length >= 3); for (const i of k.ids) { assert.equal(LV[i], 'g', i); assert.ok(k.why[i], i); assert.ok(CAT.TXT[i], i); } for (const o of k.out) assert.ok(CAT.TXT[o.id] && o.why); assert.ok(!k.ids.some(i => ['memint', 'defender', 'mouse', 'visualfx', 'ipv4', 'netopt', 'dvr'].includes(i))); for (const i of k.ids) assert.ok(!FPS.avoid(p)[i], i); }
  assert.deepEqual(FPS.pack(l[0]).ids, ['ultimate', 'nvidia', 'bgrec', 'gamemode', 'hags']); assert.equal(FPS.pack(l[1]).ids[0], 'pmode'); assert.equal(FPS.pack(l[2]).ids[0], 'pmode'); assert.equal(FPS.pack(l[3]).ids[0], 'pmode');
  assert.ok(!FPS.pack(l[4]).ids.includes('nvidia') && !FPS.pack(l[4]).ids.includes('hags') && FPS.pack(l[4]).ids.includes('storebg'));
});
test('preset em PC que perde com ele: troca o plano e tira o que atrapalha', () => {
  const p = pc('AMD Ryzen 9 9950X3D', 16, 32), f = FPS.fit(['ultimate', 'dvr', 'mouse', 'parking', 'pmode'], p); assert.deepEqual(f.ids, ['pmode', 'mouse']); assert.deepEqual(f.drop.map(x => x[0]), ['dvr', 'parking']);
  assert.deepEqual(FPS.fit(['ultimate', 'dvr'], pc('AMD Ryzen 7 9800X3D', 8, 16)), { ids: ['ultimate', 'dvr'], drop: [] });
});
const ids = (f, p, lv) => FPS.thieves(f, p).filter(i => i.lv === lv).map(i => i.id);
test('ladrões: PC em ordem não acusa nada, e o que não foi lido não vira acusação', () => {
  const p = pc('AMD Ryzen 7 7800X3D', 8, 16), ok = { gpus: [{ Name: 'NVIDIA GeForce RTX 4070' }, { Name: 'AMD Radeon(TM) Graphics' }], outs: [{ n: 'AOC', port: 'HDMI', gpu: 'NVIDIA GeForce RTX 4070' }], plan: '381b4222-f694-41f0-9685-ff5bb260df2e', ov: En.MID, steam: { inst: true, mode: 0 }, dvr: 0, nv: 0, mons: [{ cur: 240, max: 240, low: false }], mem: { run: 6000, rated: 6000, mods: 2 }, ram: { pct: 40, top: [] }, cpu: [], pcie: { cur: 16, max: 16 }, bat: false };
  assert.deepEqual(ids(ok, p, 'bad'), []); assert.deepEqual(ids(ok, p, 'warn'), []); assert.deepEqual(FPS.thieves({}, p).filter(i => i.lv !== 'ask'), []); assert.deepEqual(FPS.thieves(null, FPS.profile({})), []);
});
test('ladrões: acha cada um', () => {
  const p = pc('AMD Ryzen 9 7950X3D', 16, 32), g = n => ({ Name: n });
  const f = { gpus: [g('NVIDIA GeForce RTX 4070'), g('AMD Radeon(TM) Graphics')], outs: [{ n: 'AOC', port: 'HDMI', gpu: 'AMD Radeon(TM) Graphics' }], plan: '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c', steam: { inst: true, mode: 1 }, dvr: 1, nv: 1, mons: [{ cur: 60, max: 165, low: true }], mem: { run: 4800, rated: 6000, mods: 1 }, ram: { pct: 91, top: [{ n: 'Google Chrome', mb: 4096 }] }, cpu: [{ n: 'Google Chrome', p: 18 }], pcie: { cur: 4, max: 16 }, hz: 8000 };
  assert.deepEqual(ids(f, p, 'bad'), ['cable', 'plan', 'steam', 'dvr', 'hz', 'xmp', 'ram', 'cpu', 'pcie', 'mouse']); assert.deepEqual(ids(f, p, 'warn'), ['nv', 'chan']);
  const l = pc('AMD Ryzen 7 7840HS', 8, 16, { ch: [10] }), n = { gpus: [g('NVIDIA GeForce RTX 4070 Laptop GPU'), g('AMD Radeon 780M Graphics')], outs: [{ n: '', port: 'tela', gpu: 'AMD Radeon 780M Graphics' }], bat: true, plan: '381b4222', ov: '961cc777-2547-4f9d-8174-7d86181b8a7a', mem: { mods: 1 } }; assert.deepEqual(ids(n, l, 'bad'), ['unplug', 'plan']); assert.deepEqual(ids(n, l, 'warn'), ['hybrid']);
  assert.deepEqual(ids({ plan: '7c1b5e30-1b5f-4b1e-9c55-1cc5b0057a11' }, pc('AMD Ryzen 7 7800X3D', 8, 16), 'ok'), ['plan'], 'o plano do programa é bom em processador de um chip');
  for (const i of FPS.thieves(f, p)) if (i.fix && i.fix.k === 'tw') assert.ok(CAT.TXT[i.fix.id]);
});
test('taxa do mouse', () => {
  const mk = hz => Array.from({ length: hz * 2 }, (_, i) => Math.round(i * 1e4 / hz) / 10); for (const h of [125, 500, 1000, 2000, 4000, 8000]) assert.equal(FPS.mouseHz(mk(h)), h); assert.equal(FPS.mouseHz([1, 2, 3]), null); assert.equal(FPS.mouseHz([]), null);
  assert.equal(FPS.mouseHz(mk(8000).map(Math.floor)), 8000, 'instantes repetidos contam: o Windows arredonda para milissegundo');
  assert.equal(FPS.mouseHz([...mk(1000).map(x => x + 5000), ...Array.from({ length: 40 }, (_, i) => i * 50)]), 1000, 'usa o trecho mais rápido');
});
test('antes e depois: lê os resultados', () => {
  assert.deepEqual(FPS.parseBench('12/25 10:00:01 [VProf] FPS: Avg=312.4, P1=143.2\nlixo\n[VProf] FPS: Avg=300,1, P1=140'), [{ avg: 312.4, low: 143.2 }, { avg: 300.1, low: 140 }]);
  assert.deepEqual(FPS.parseBench('Average FPS: 312\n1% Low: 140\n0.1% Low: 80'), [{ avg: 312, low: 140 }]); assert.deepEqual(FPS.parseBench('Média: 240,5\n1% mínimo: 120'), [{ avg: 240.5, low: 120 }]); assert.deepEqual(FPS.parseBench('0.1% low 80'), []); assert.deepEqual(FPS.parseBench('oi'), []); assert.deepEqual(FPS.parseBench(null), []);
  assert.deepEqual(FPS.parseBench('Avg=100, P1=300'), [{ avg: 100, low: null }], '1% maior que a média é lido errado e não entra');
});
test('antes e depois: só diz que ganhou quando passa da variação', () => {
  const r = (a, l) => ({ avg: a, low: l }), c = FPS.compare;
  assert.equal(c([r(300, 120), r(303, 122), r(298, 119)], [r(302, 121), r(304, 123), r(299, 120)]).v, 'same'); assert.equal(c([r(300, 120), r(303, 122), r(298, 119)], [r(330, 140), r(333, 141), r(328, 139)]).v, 'up'); assert.equal(c([r(300, 120)], [r(270, 90)]).v, 'down');
  assert.equal(c([r(300, 120), r(360, 90)], [r(340, 110), r(338, 100)]).v, 'same', 'testes que variam muito não provam nada'); assert.equal(c([r(300, 100)], [r(330, 80)]).v, 'mix'); assert.equal(c([], [r(1, 1)]), null); assert.equal(c([r(300)], [r(340)]).low, null); assert.equal(c([r(300)], [r(340)]).few, true);
});
test('guias: sete jogos, ordem do mais pesado para o mais leve, e toda opção diz o que se perde', () => {
  assert.deepEqual(COMP.map(c => c.id), ['cs2', 'val', 'fn', 'apex', 'r6', 'pubg', 'cod']);
  for (const c of COMP) { const l = GUIAS[c.id]; assert.ok(l.length >= 7, c.id); assert.equal(new Set(l.map(o => o[0])).size, l.length); assert.equal(l[0][1], 3); for (const o of l) { assert.ok([1, 2, 3].includes(o[1]) && 'gcb'.includes(o[2]) && o[3] && o[4] && o[5], c.id + o[0]); } }
  const n = x => (compOf(x) || {}).id; assert.equal(n({ n: "Tom Clancy's Rainbow Six® Siege X" }), 'r6'); assert.equal(n({ n: 'Call of Duty®' }), 'cod'); assert.equal(n({ n: 'Call of Duty®: Black Ops 7' }), 'cod'); assert.equal(n({ n: 'PUBG: BATTLEGROUNDS' }), 'pubg'); assert.equal(n({ n: 'x', app: '730' }), 'cs2'); assert.equal(n({ n: 'Apex Legends™' }), 'apex'); for (const x of ['Counter-Strike', 'Call of Duty 4: Modern Warfare', 'Rainbow Six Extraction', 'Dota 2', 'Siege Survival']) assert.notEqual(n({ n: x }), 'cs2', x); assert.equal(n({ n: 'Rainbow Six Extraction' }), undefined);
});
test('fechar programas: nunca o Windows, loja, anti-cheat, antivírus ou jogo', () => {
  for (const e of ['explorer.exe', 'steam.exe', 'EpicGamesLauncher.exe', 'RiotClientServices.exe', 'vgc.exe', 'vgtray.exe', 'FACEITClient.exe', 'EasyAntiCheat_EOS.exe', 'BEService_x64.exe', 'MsMpEng.exe', 'cs2.exe', 'VALORANT-Win64-Shipping.exe', 'r5apex_dx12.exe', 'cod25-cod.exe', 'nvcontainer.exe', 'svchost.exe', 'Luquinhas Boost.exe', 'upc.exe', 'EADesktop.exe', 'Battle.net.exe', 'audiodg.exe', 'core.exe', 'voicemeeterpro.exe', 'a\\b.exe', 'x', '', null]) assert.equal(Fe.can(e), false, String(e));
  for (const e of ['chrome.exe', 'Discord.exe', 'Spotify.exe', 'opera.exe', 'WINWORD.EXE', 'obs64.exe', 'Code.exe', 'lghub.exe']) assert.equal(Fe.can(e), true, e);
  assert.equal(Fe.can('foo.exe', 'C:\\Windows\\System32\\foo.exe'), false); assert.equal(Fe.can('foo.exe', 'C:\\Windowsapps\\foo.exe'), true); assert.equal(Fe.can('chrome.exe', 'C:\\x\\mal.exe'), false, 'caminho de outro programa'); assert.equal(Fe.can('jogo.exe', 'D:\\Steam\\steamapps\\common\\x\\jogo.exe'), false);
  assert.deepEqual(Fe.clean([{ exe: 'Chrome.exe', n: '<b>Chrome' }, { exe: 'chrome.exe' }, { exe: 'steam.exe' }, null, { exe: 'a.exe', back: false, force: true }]), [{ exe: 'chrome.exe', n: 'bChrome'.replace('b', 'b'), back: true, force: false }, { exe: 'a.exe', n: 'a.exe', back: false, force: true }]);
});
test('fechar programas: lista, caminhos e como abrir de volta', () => {
  const l = Fe.parse(JSON.stringify([{ p: 'C:\\Program Files\\Google\\Chrome\\chrome.exe', d: 'Google Chrome', w: 1, m: 900 }, { p: 'C:\\Windows\\explorer.exe', d: 'x', w: 1, m: 1 }, { p: 'C:\\U\\Discord.exe', d: '', w: 0, m: 300 }]), 'C:\\Windows'); assert.deepEqual(l.map(x => [x.exe, x.n, x.w]), [['chrome.exe', 'Google Chrome', true], ['discord.exe', 'discord', false]]); assert.ok(l[1].hint); assert.equal(Fe.parse('erro'), null);
  const P = Fe.parsePaths(JSON.stringify([{ p: 'C:\\Program Files\\WindowsApps\\SpotifyAB.SpotifyMusic_1.2_x64__zpdnekdrzrea0\\Spotify.exe', u: 'SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify' }, { p: 'C:\\C\\chrome.exe', u: '' }])); assert.equal(Fe.openArg(P['spotify.exe']), 'shell:AppsFolder\\SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify'); assert.equal(Fe.openArg(P['chrome.exe']), 'C:\\C\\chrome.exe');
  assert.equal(Fe.openArg({ path: 'C:\\Program Files\\WindowsApps\\x\\a.exe' }), null); assert.equal(Fe.openArg({ path: 'C:\\a.exe" & calc.exe' }), null); assert.equal(Fe.openArg({ path: '\\\\srv\\a.exe' }), null); assert.equal(Fe.openArg({ aumid: 'x & calc', path: '' }), null);
  assert.ok(Fe.PATHS(["a'b.exe"]).includes("'a''b'")); assert.ok(!/-Name ,|x\\y/.test(Fe.PATHS(['ok.exe', 'x\\y.exe']))); assert.deepEqual(Fe.parseWins('W|chrome|winword'), ['chrome.exe', 'winword.exe']); assert.deepEqual(Fe.parseWins('W|'), []); assert.equal(Fe.parseWins(''), null);
});
test('leitura dos ladrões', () => {
  const j = La.parse(JSON.stringify({ gpus: { Name: 'x' }, h: 1, ac: 1, nv: 1, u: 1001, ms: 2500, p: [{ n: 'chrome', c: 100, m: 300, d: 'Google Chrome' }, { n: 'chrome', c: 200, m: 200, d: '' }, { n: 'dwm', c: 9999, m: 1 }, { n: 'cs2', c: 9999, m: 1 }] })); assert.equal(j.dvr, 1); assert.equal(j.nv, 1); assert.equal(j.steamUser, 1001); assert.deepEqual(La.top(j.procs, x => x.m), [{ exe: 'chrome.exe', n: 'Google Chrome', v: 500 }]);
  assert.equal(La.parse(''), null); assert.equal(La.parse('{"ms":2500,"h":1,"ac":0}').dvr, 0, 'captura desligada não grava'); assert.equal(La.parse('{"ms":2500}').nv, null);
  assert.equal(La.steamMode('"UserLocalConfigStore"\n{\n"GameRecording"\n{\n"BackgroundRecordPath" "D:\\\\x"\n"BackgroundRecordMode"\t\t"1"\n}\n}'), 1); assert.equal(La.steamMode('"GameRecording"\n{\n"x" "2"\n}\n"Outro"\n{\n"BackgroundRecordMode" "1"\n}'), null); assert.equal(La.steamMode(''), null);
});
test('modo de energia toma o lugar do plano da 1.3.3 e guarda o plano de antes', async () => {
  let c = { applied: ['power'], orig: { power: { reg: [], x: 'meu' } } }, got; const T = [{ id: 'power', old: 1, n: 'p', cap: async () => 0, res: async () => ({ ok: true }), on: [], off: [] }, { id: 'pmode', n: 'm', group: 'plan', takes: 'power', cap: async () => ({ g: 'agora', ov: 'x' }), res: async x => { got = x; return { ok: true }; }, on: [async () => ({ ok: true })], off: [] }];
  const E = Engine({ T, RISK: { pmode: { lv: 'g' } }, load: () => JSON.parse(JSON.stringify(c)), save: x => { c = x; }, log() {}, io: { state: async () => true, run: async () => ({ ok: true }) } }); await E.apply(['pmode'], true); assert.deepEqual(c.applied, ['pmode']); await E.apply(['pmode'], false); assert.deepEqual(got, { g: 'meu', ov: 'x' });
});
test('energia: alvo por processador e identificadores do Windows', () => {
  assert.equal(En.MAX, 'ded574b5-45a0-4f42-8737-46345c09c238'); assert.equal(En.goal({ kind: 'uni' }), null); assert.deepEqual(En.goal({ kind: 'x3d2' }), { g: En.BAL, force: true }); assert.equal(En.goal({ kind: 'hyb' }).ov, En.MAX); assert.equal(En.goal({ kind: 'uni', lap: true }).ov, En.MAX); assert.equal(En.norm(null), En.MID); assert.equal(En.norm('{DED574B5-45A0-4F42-8737-46345C09C238}'), En.MAX); assert.equal(En.fine('GUID: ' + En.BAL + ' (x)', En.MAX, 'hyb'), true); assert.equal(En.fine(En.BAL, null, 'hyb'), false); assert.equal(En.fine(En.BAL, null, 'x3d2'), true); assert.equal(En.fine(Game.HIGH, null, 'x3d2'), false); assert.equal(En.fine(Game.HIGH, null, 'hyb'), true); assert.throws(() => En.script("x'; calc"));
});
test('dois planos de energia não convivem: o novo desfaz o antigo, e volta se falhar', async () => {
  let c = {}, plan = 'orig', bad = false; const mk = (id, g) => ({ id, n: id, group: 'plan', cap: async () => plan, res: async x => { plan = x; return { ok: true }; }, on: [async () => { if (bad && id === 'b') return { ok: false, err: 'não' }; plan = g; return { ok: true }; }], off: [] }), T = [mk('a', 'A'), mk('b', 'B')];
  const E = Engine({ T, RISK: { a: { lv: 'g' }, b: { lv: 'g' } }, load: () => JSON.parse(JSON.stringify(c)), save: x => { c = x; }, log() {}, io: { state: async t => plan === t.id.toUpperCase(), run: async () => ({ ok: true }) } });
  await E.apply(['a'], true); assert.equal(plan, 'A'); await E.apply(['b'], true); assert.equal(plan, 'B'); assert.deepEqual(c.applied, ['b']); assert.equal(c.orig.b.x, 'orig', 'guarda o plano de verdade, não o do outro ajuste'); await E.apply(['b'], false); assert.equal(plan, 'orig');
  await E.apply(['a'], true); bad = true; const r = await E.apply(['b'], true); assert.equal(r.r.b, false); assert.equal(plan, 'A'); assert.deepEqual(c.applied, ['a']); assert.equal(c.orig.a.x, 'orig');
});
function world(close, goal, over = {}) {
  let cfg = { game: { auto: true, power: true, bg: false, close } }; const w = { plan: 'orig', ov: En.MID, up: new Set(['chrome.exe', 'discord.exe', 'winword.exe']), win: new Set(['winword.exe']), kill: [], opened: [], boot: 0, t: 1e6, cfg: () => cfg, play: false };
  const io = { now: () => w.t, admin: () => true, tasks: async () => [...w.up, ...(w.play ? ['cs2.exe'] : []), 'x.exe'].map((name, pid) => ({ name, pid })), plan: async () => w.plan, setPlan: async g => { w.plan = g; return true; }, powerTweak: () => false, getPrio: () => 1, setPrio: () => true, svcRunning: async () => false, svcStop: async () => true, svcStart: async () => true, goal: async () => goal, ov: async () => w.ov, setOv: async g => { w.ov = g; return true; }, boot: () => w.boot, wait: async () => {}, wins: async l => l.filter(e => w.win.has(e)),
    paths: async l => Object.fromEntries(l.map(e => [e, { path: 'C:\\P\\' + e }])), quit: async (e, f) => { w.kill.push((f ? '!' : '') + e); if (f || e === 'chrome.exe') w.up.delete(e); }, open: async x => { w.opened.push(x.exe); w.up.add(x.exe); return x.exe !== w.noOpen; }, ...over };
  w.g = Game({ load: () => JSON.parse(JSON.stringify(cfg)), save: c => { cfg = JSON.parse(JSON.stringify(c)); }, log() {}, io }); return w;
}
const L3 = [{ exe: 'chrome.exe', n: 'Chrome' }, { exe: 'discord.exe', n: 'Discord' }, { exe: 'winword.exe', n: 'Word' }];
test('Modo Jogo fecha o escolhido, respeita quem pergunta se quer salvar, e abre tudo de volta', async () => {
  const w = world(L3); w.play = true; await w.g.tick(); assert.deepEqual(w.kill, ['chrome.exe', 'discord.exe', 'winword.exe', '!discord.exe']); const s = w.cfg().gameSession; assert.deepEqual(s.closed.map(x => x.exe), ['chrome.exe', 'discord.exe']); assert.deepEqual(s.stay, ['Word']);
  w.play = false; await w.g.tick(); await w.g.tick(); assert.deepEqual(w.opened, ['chrome.exe', 'discord.exe']); assert.equal(w.cfg().gameSession, undefined); assert.equal(w.plan, 'orig');
});
test('Modo Jogo: forçar, não abrir de volta, já aberto pela pessoa, e falha ao abrir', async () => {
  const w = world([{ exe: 'chrome.exe', n: 'Chrome', back: false }, { exe: 'discord.exe', n: 'Discord' }, { exe: 'winword.exe', n: 'Word', force: true }]); w.play = true; await w.g.tick(); assert.ok(w.kill.includes('!winword.exe')); w.up.add('discord.exe'); w.noOpen = 'winword.exe'; w.play = false; await w.g.tick(); await w.g.tick(); assert.deepEqual(w.opened, ['winword.exe']); assert.deepEqual(w.cfg().gameLast.lost, ['Word']);
});
test('Modo Jogo: o PC reiniciou no meio, então nada abre sozinho; e sem saber das janelas, não força ninguém', async () => {
  const w = world(L3); w.play = true; await w.g.tick(); w.play = false; w.boot = w.t + 6e4; await w.g.tick(); await w.g.tick(); assert.deepEqual(w.opened, []); assert.equal(w.cfg().gameSession, undefined);
  const v = world(L3, null, { wins: async () => null }); v.play = true; await v.g.tick(); assert.deepEqual(v.kill, ['chrome.exe', 'discord.exe', 'winword.exe']); assert.deepEqual(v.cfg().gameSession.stay, ['Discord', 'Word']);
});
test('Modo Jogo: energia certa por processador, e devolve', async () => {
  const a = world([], { g: En.BAL, force: true }); a.plan = Game.HIGH; a.play = true; await a.g.tick(); assert.equal(a.plan, En.BAL, 'Ryzen de dois chips sai do Alto desempenho'); a.play = false; await a.g.tick(); await a.g.tick(); assert.equal(a.plan, Game.HIGH);
  const b = world([], { g: En.BAL, ov: En.MAX }); b.play = true; await b.g.tick(); assert.equal(b.plan, En.BAL); assert.equal(b.ov, En.MAX); assert.equal(b.g.originalOv(), En.MID); b.play = false; await b.g.tick(); await b.g.tick(); assert.equal(b.ov, En.MID); assert.equal(b.plan, 'orig');
  const c = world([], { g: En.BAL, ov: En.MAX }); c.plan = Game.HIGH; c.play = true; await c.g.tick(); assert.equal(c.plan, Game.HIGH, 'em Intel, respeita o plano rápido que a pessoa escolheu'); assert.equal(c.ov, En.MID);
});
test('a lista de fechar passa por conferência ao salvar', () => { const w = world([]); w.g.set({ close: [{ exe: 'steam.exe' }, { exe: 'chrome.exe', n: 'Chrome' }, { exe: '..\\x.exe' }] }); assert.deepEqual(w.cfg().game.close.map(x => x.exe), ['chrome.exe']); });

test('cabo do monitor: vale a saída em que ele está, não o que a placa diz da resolução', () => {
  const NV = 'PCI\\VEN_10DE&DEV_2F04&SUBSYS_89F41043&REV_A1\\4&2283F625&0&0019', IG = 'PCI\\VEN_1002&DEV_13C0&SUBSYS_88771043&REV_C5\\4&1D9C2D3F&0&0041', dp = p => '\\\\?\\' + p.replace(/\\/g, '#').toLowerCase() + '#{5b45201d-f2f2-4f3b-85bb-30ff1f953599}';
  const gp = `GPU|${NV}|NVIDIA GeForce RTX 5070\nGPU|${IG}|AMD Radeon(TM) Graphics`, out = (n, tech, pnp, name, edid = 1, on = 1) => `OUT|\\\\.\\DISPLAY${n}|${tech}|${on}|${edid}|${dp(pnp)}|${name}`, p = pc('AMD Ryzen 7 9800X3D', 8, 16, { gpus: [{ Name: 'NVIDIA GeForce RTX 5070' }, { Name: 'AMD Radeon(TM) Graphics' }] });
  const run = (l, q = p) => { const o = Saidas.parse([...l, gp].join('\r\n')); return FPS.thieves({ gpus: [{ Name: 'NVIDIA GeForce RTX 5070', CurrentHorizontalResolution: 2560 }, { Name: 'AMD Radeon(TM) Graphics', CurrentHorizontalResolution: 2560 }], outs: o && Saidas.real(o) }, q).filter(i => i.id === 'cable' || i.id === 'hybrid'); };
  // o caso relatado: RTX 5070, um monitor só nela, e o Windows dando resolução também ao vídeo do processador
  let r = run([out(1, 10, NV, 'AOC 24G2W1G4')]); assert.deepEqual(r.map(i => i.lv), ['ok']); assert.deepEqual(r[0].d, ['{0}, na saída {1} da {2}.', 'AOC 24G2W1G4', 'DisplayPort', 'NVIDIA GeForce RTX 5070']);
  // tela virtual, saída vazia e saída desligada no vídeo do processador não são monitor
  for (const x of [out(2, 17, IG, 'Virtual'), out(2, 16, IG, 'USB'), out(2, 5, IG, '', 0), out(2, 5, IG, 'LG', 1, 0), out(2, 5, 'ROOT\\DISPLAY\\0000', 'Parsec')]) assert.deepEqual(run([out(1, 5, NV, 'AOC'), x]).map(i => i.lv), ['ok'], x);
  r = run([out(1, 5, NV, 'AOC'), out(2, 5, IG, 'LG FULL HD')]); assert.equal(r[0].lv, 'warn'); assert.deepEqual(r[0].t, ['O monitor {0} está ligado na placa-mãe', 'LG FULL HD']); assert.equal(r[0].d[1], 'HDMI');
  r = run([out(1, 5, IG, 'AOC')]); assert.equal(r[0].lv, 'bad'); assert.equal(r[0].d[2], 'NVIDIA GeForce RTX 5070');
  assert.deepEqual(run([out(1, 5, NV, 'A'), out(2, 10, NV, 'B')])[0].t, ['Monitores ligados na placa de vídeo']);
  // sem resposta do Windows, o programa não afirma nada
  for (const x of ['ERR|5', 'ERR|50', '']) assert.deepEqual(run([x]), []); assert.equal(Saidas.parse(''), null); assert.equal(Saidas.parse(null), null); assert.deepEqual(Saidas.real(null), []);
  // notebook: tela embutida no vídeo do processador, ou direto na dedicada
  const l = pc('AMD Ryzen 7 7840HS', 8, 16, { ch: [10] }); assert.deepEqual(run([out(1, -2147483648, IG, '', 0)], l).map(i => i.id + i.lv), ['hybridwarn']); assert.deepEqual(run([out(1, 11, NV, '')], l).map(i => i.id + i.lv), ['hybridok']);
  assert.ok(!/CurrentHorizontalResolution/.test(['ladroes.js', 'main.js', 'novos5.js', 'fps.js', 'saidas.js'].map(f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8')).join('')), 'essa leitura engana e não volta');
});
