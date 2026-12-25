const test = require('node:test'), assert = require('node:assert');
const ACH = require('../achados'), P = require('../partida'), Tec = require('../tecnico'), Rel = require('../relatorio'), NV = require('../nvidia'), Copia = require('../copia'), Drv = require('../drivers'), CAT = require('../catalogo'), Engine = require('../engine');
const it = (id, state, src = 'windows', x = {}) => ({ id, title: id, state, src, ev: 'e', adv: 'a', ...x });
test('análise única: ordem por peso, sem repetir assunto', () => {
  const th = [{ id: 'nv', lv: 'warn', t: ['nv'] }, { id: 'plan', lv: 'bad', t: ['plano'], fix: { k: 'tw', id: 'ultimate' } }, { id: 'hz', lv: 'bad', t: ['hz'], fix: { k: 'go', id: 'mon' } }, { id: 'filter', lv: 'ask', t: ['f'] }, { id: 'ram', lv: 'ok', t: ['ram'] }];
  const health = [it('power', 'off'), it('refresh', 'off'), it('stability', 'off'), it('rebar', 'off'), it('pbo', 'unknown', 'bios'), it('xmp', 'on', 'estimate'), it('faststart', 'unknown')];
  const r = ACH.merge({ th, health, tw: [{ id: 'ultimate', n: 'Plano' }, { id: 'hags', n: 'HAGS' }], gmAuto: false, bios: [{ need: 'all', state: 'bad', t: 'TPM 2.0' }, { need: 'part', state: 'bad', t: 'VBS' }] });
  assert.deepEqual(r.todo.map(x => x.id), ['stability', 'hz', 'tw', 'rebar', 'nv', 'gm', 'ac']); assert.deepEqual(r.todo[2].t, ['{0} ajustes de FPS desligados', 2]); assert.deepEqual(r.todo[6].t, ['Falta para o anti-cheat: {0}', 'TPM 2.0']); assert.deepEqual(r.ask.map(x => x.id), ['filter']); assert.deepEqual(r.bios.map(x => x.id), ['pbo']); assert.deepEqual(r.ok.map(x => x.id), ['ram', 'xmp']);
  assert.deepEqual(ACH.merge({ th: [th[1]], health: [], tw: [] }).todo.map(x => x.id), ['plan']); assert.deepEqual(ACH.merge({}).todo, []); assert.equal(ACH.merge({ health: [it('secureboot', 'off')] }).todo[0].t[1], 'Secure Boot');
});
const mk = (n, f) => Array.from({ length: n }, (_, i) => ({ g: 97, gt: 70, vm: 60, c: 40, m: 60, p: 120, mhz: 4400, r: 50, ...f(i) })), sum = l => P.summary(l, { name: 'CS2', at: 0, end: 6e5 });
test('partida: quem segurou os quadros', () => {
  assert.equal(sum(mk(60, () => ({}))).limit, 'gpu'); assert.equal(sum(mk(60, () => ({ g: 60, m: 98 }))).limit, 'cpu'); assert.equal(sum(mk(60, () => ({ g: 60 }))).limit, 'free'); assert.equal(sum(mk(60, i => ({ g: i % 2 ? 97 : 80 }))).limit, 'mix');
  const menu = sum(mk(60, i => ({ g: i < 30 ? 5 : 97 }))); assert.equal(menu.limit, 'gpu'); assert.equal(menu.act, 30); // menu não conta
  const z = sum(mk(60, () => ({ g: 0 }))); assert.equal(z.g, null); assert.equal(z.act, 60); assert.equal(z.c.avg, 40); const leve = sum(mk(60, () => ({ g: 18 }))); assert.equal(leve.act, 60); assert.equal(leve.limit, 'free');
  const s = sum(mk(10, () => ({}))); assert.ok(s.short && s.limit === null); const no = sum(mk(60, () => ({ g: null, gt: null, vm: null }))); assert.equal(no.limit, null); assert.equal(no.g, null); assert.equal(sum(mk(60, () => ({ g: undefined, m: 99 }))).limit, 'cpu');
});
test('partida: avisos de calor, clock e memória', () => {
  assert.deepEqual(sum(mk(60, () => ({}))).notes, []); assert.ok(sum(mk(60, i => ({ gt: i > 40 ? 87 : 70 }))).notes.includes('hot')); assert.ok(sum(mk(60, () => ({ p: 80 }))).notes.includes('slow')); assert.ok(sum(mk(60, i => ({ p: i < 25 ? 130 : 105 }))).notes.includes('drop')); assert.ok(sum(mk(60, () => ({ r: 95 }))).notes.includes('ram')); assert.ok(sum(mk(60, () => ({ vm: 99 }))).notes.includes('vram'));
  assert.equal(sum(mk(400, () => ({}))).ser.g.length, 72); assert.equal(sum([]).n, 0);
});
test('partida: leitura das duas fontes', () => {
  assert.deepEqual(P.parseSmi('97, 70, 6144, 8192, 1905'), { g: 97, gt: 70, vm: 75, gc: 1905 }); assert.equal(P.parseSmi('[N/A], x'), null); assert.equal(P.parseSmi('97, [N/A], 1, 8192, 1905').gt, null); assert.deepEqual(P.parsePs('P|120|3700|'), { p: 120, mhz: 4440, g: null }); assert.equal(P.parsePs('P|||140').g, 100); assert.equal(P.parsePs('erro'), null);
  const c = (u, i) => ({ times: { user: u, idle: i } }); assert.deepEqual(P.cpuUse([c(0, 0), c(0, 0)], [c(100, 0), c(0, 100)]), { c: 50, m: 100 }); assert.equal(P.cpuUse(null, []), null);
});
test('por baixo dos ajustes: lê dos próprios comandos', () => {
  const t = { id: 'x', on: ['reg add "HKCU\\A" /v "B" /t REG_DWORD /d 1 /f', 'reg add "HKCU\\A" /v "C" /t REG_SZ /d "a b" /f', 'reg delete "HKCU\\A" /v "D" /f & exit 0', 'sc config S1 start= disabled & exit 0', 'net stop S1 /y & exit 0'], svcs: ['S1'] }, s = Tec.steps(t);
  assert.deepEqual(s, { reg: [{ k: 'HKCU\\A', v: 'B', to: '1' }, { k: 'HKCU\\A', v: 'C', to: 'a b' }, { k: 'HKCU\\A', v: 'D', to: null }], svc: [{ s: 'S1', to: 'disabled' }], cmd: ['net stop S1 /y'] });
  const d = Tec.detail(t, { mine: true, reg: [{ k: 'HKCU\\A', v: 'B', t: 'REG_DWORD', d: '1' }, { k: 'HKCU\\A', v: 'C', t: null }], svc: { S1: 'disabled' }, orig: { reg: [{ k: 'hkcu\\a', v: 'b', t: 'REG_DWORD', d: '0' }], x: { S1: 'auto' } } }); assert.equal(d.reg[0].cur, '1'); assert.equal(d.reg[0].old, '0'); assert.equal(d.reg[1].cur, null); assert.equal(d.svc[0].old, 'auto');
});
test('NVIDIA: cada opção à parte, e trocar devolve o que saiu', () => {
  assert.deepEqual(NV.sel(null), NV.ALL); assert.deepEqual(NV.sel(['cap', 'x']), ['cap']); assert.deepEqual(NV.need({}, ['cap']), { 277041154: 0 }); assert.deepEqual(NV.need({ 277041154: 'd' }, ['cap']), {});
  assert.ok(NV.same({ 274197361: '1' }, ['pow'])); assert.ok(!NV.same({ 274197361: '1' }));
  const r = NV.change({ 274197361: '1', 277041154: '237' }, { 274197361: '5' }, ['pow'], ['cap']); assert.deepEqual(r.write, { 274197361: '5', 277041154: 0 }); assert.equal(r.orig[277041154], '237'); assert.equal(Object.keys(NV.only(NV.WANT, NV.ALL)).length, 8);
});
test('relatório de ajuda não leva nada pessoal', () => {
  const t = Rel.build({ ver: '1', user: 'Lucas', host: 'PC-LUCAS', sys: { cpu: 'Ryzen' }, log: ['C:\\Users\\Lucas\\x', 'a@b.com 203.0.113.7 76561197960266729', 'Lucasfilm 32.0.16.1086'], tweaks: ['Mouse'] }); assert.ok(!/Lucas\\|a@b|203\.0|7656|PC-LUCAS/.test(t)); assert.match(t, /Lucasfilm 32\.0\.16\.1086/); assert.match(t, /- Mouse/); assert.match(Rel.hide('eu', { user: 'eu' }), /eu/);
});
test('backup: lista de fechar, guias e comparações voltam conferidos', () => {
  const o = { tweaks: ['a'], launch: [] }, c = d => Copia.clean(d, o); const r = c({ game: { close: [{ exe: 'chrome.exe', n: 'C' }, { exe: 'steam.exe' }, { exe: '..\\x.exe' }] }, guides: { cs2: { msaa: 1, 'x y': 1 }, '<b>': { a: 1 } }, cmp: { g: 'cs2', b: [{ avg: 300, low: 100 }, { avg: 'x' }], hist: [{ w: '<b>oi', g: 'cs2', t: 1, v: 'up', d: 5 }, { d: 'x' }] }, nv: ['cap', 'rm'], auto: { items: ['prefetch', 'temp'] } });
  assert.deepEqual(r.game.close.map(x => x.exe), ['chrome.exe']); assert.deepEqual(r.guides, { cs2: { msaa: 1 } }); assert.equal(r.cmp.b.length, 1); assert.equal(r.cmp.hist.length, 1); assert.equal(r.cmp.hist[0].w, 'boi'); assert.deepEqual(r.nv, ['cap']); assert.deepEqual(r.auto.items, ['temp']);
  assert.ok(!('close' in c({ game: { auto: true } }).game)); assert.ok(!c({}).guides && !c({}).cmp && !c({}).nv);
});
test('drivers: componentes do Windows não contam como importantes', () => { const l = Drv.parseScan(JSON.stringify([{ n: 'Voice Clarity', c: 'SOFTWARECOMPONENT', v: '1.0.0.1' }, { n: 'AMD PCI', c: 'SYSTEM', v: '1.0' }, { n: 'RTX', c: 'DISPLAY', m: 'NVIDIA', v: '1.0' }])); assert.ok(!Drv.main(l.find(d => /Voice/.test(d.n)).cls)); assert.equal(l.filter(d => Drv.main(d.cls)).length, 2); });
test('motor: dois pedidos ao mesmo tempo entram em fila', async () => {
  let c = {}, run = 0, max = 0; const e = Engine({ T: [{ id: 'a', n: 'A', on: ['x'], off: [] }, { id: 'b', n: 'B', on: ['x'], off: [] }], RISK: { a: { lv: 'g' }, b: { lv: 'g' } }, load: () => JSON.parse(JSON.stringify(c)), save: x => { c = x; }, log() {}, io: { run: async () => { max = Math.max(max, ++run); await new Promise(r => setTimeout(r, 15)); run--; return { ok: true }; }, state: async () => true, read: async () => [], reg: async () => ({ ok: true }) } });
  await Promise.all([e.apply(['a'], true), e.apply(['b'], true), e.revertAll()]); assert.equal(max, 1); assert.deepEqual(c.applied, []);
});
test('presets: um só caminho para FPS', () => { assert.ok(!CAT.PRESETS.some(p => /Gaming/.test(p.n))); });
