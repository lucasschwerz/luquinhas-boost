const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const O = require('../opcoes'), Mon = require('../monitor'), Copia = require('../copia'), M = require('../miras');
const OPT = { tweaks: ['telemetry', 'visualfx', 'defender'], launch: O.LOPT.map(o => o.id) }, NOW = Date.UTC(2026, 11, 23, 21);

test('opções de inicialização: só sai o que está ligado, com o +exec no fim e sem comando que não existe no CS2', () => {
  assert.equal(O.loLine({}, 'lucas'), '+fps_max 0 -fullscreen -novid -nojoy -forcenovsync +exec lucas');
  assert.equal(O.loLine({ exec: false, fps: false, fs: false, novid: false, nojoy: false, vsync: false }, 'x'), '');
  const all = O.loLine(Object.fromEntries(O.LOPT.map(o => [o.id, true])), 'x'); for (const o of O.LOPT) assert.ok(all.split(' ').includes(o.c.split(' ')[0])); assert.doesNotMatch(all, /fps_max_menu/);
  assert.equal(new Set(O.LOPT.map(o => o.id)).size, O.LOPT.length); assert.equal(O.LOPT.filter(o => !o.old).length % 2, 0); assert.equal(O.LOPT.filter(o => o.old).length % 2, 0); // grade de duas colunas sem buraco
  assert.equal(O.LOPT.find(o => o.id === 'third').on, 0); for (const o of O.LOPT) assert.ok(o.n && o.d, o.id);
});

const OUT = ['\\\\.\\DISPLAY1|\\\\?\\DISPLAY#AOC2402#5&2a&0&UID4352#{e6f07b5f-ee97-4a90-b076-33f57bf4eaa7}|1920|1080|60|1|59,60,119,120,143,144', '\\\\.\\DISPLAY2|\\\\?\\DISPLAY#GSM5B09#5&2a&0&UID4353#{e6f07b5f}|2560|1440|143|0|59,60,143,144', '\\\\.\\DISPLAY5||1280|720|64|0|64', 'NAME|DISPLAY\\AOC2402\\5&2a&0&UID4352_0|24G2|W1', 'NAME|DISPLAY\\GSM5B09\\5&2a&0&UID4353_0|'].join('\r\n');
test('monitor: junta 143/144, acha o nome certo e só avisa quando falta taxa de verdade', () => {
  const [a, b, c] = Mon.parse(OUT); assert.deepEqual([a.n, a.cur, a.max, a.low, a.main], ['24G2|W1', 60, 144, true, true]); assert.deepEqual(a.rates, [60, 120, 144]);
  assert.deepEqual([b.n, b.cur, b.max, b.low], ['', 144, 144, false]); assert.deepEqual([c.cur, c.max, c.low], [64, 64, false]); assert.equal(Mon.parse(''), null); assert.equal(Mon.parse('erro qualquer'), null);
  assert.equal(Mon.parse('\\\\.\\DISPLAY1||3840|2160|60|1|')[0].low, false); assert.equal(Mon.parse('\\\\.\\DISPLAY1||1920|1080|60|1|60,65')[0].low, false);
});
test('monitor: o comando só aceita um monitor e uma taxa de verdade', () => {
  assert.match(Mon.setScript('\\\\.\\DISPLAY1', 144, false), /\[LBMon\]::Set\('\\\\\.\\DISPLAY1',144,\$false\)/); assert.match(Mon.setScript('\\\\.\\DISPLAY1', 144, true), /\$true\)/);
  for (const [d, h] of [["\\\\.\\DISPLAY1');calc", 144], ['\\\\.\\DISPLAY1', '144'], ['\\\\.\\DISPLAY1', 5], ['', 60]]) assert.throws(() => Mon.setScript(d, h)); assert.throws(() => Mon.backScript('x')); assert.equal(Mon.code('lixo\nR=-2'), -2); assert.equal(Mon.code('R=0'), 0); assert.equal(Mon.code(''), null);
});

test('backup: vai e volta igual', () => {
  const d = { prefs: { nick: 'Lucas', lang: 'en', cfgName: 'lucas', sens: '0.9', binds: { he: 'g', flash: 'mouse5' }, tName: 'treino', tbinds: { noclip: 'x' }, opts: { jump: false }, lo: { high: true }, mira: 'ropz', theme: { mode: 'light', hex: '#AABBCC' } }, mira: { val: 'aspas', fav: { cs2: ['donk', 'donk'], val: [] } }, cols: ['#112233'], presets: [{ n: 'Meu', d: '', ids: ['telemetry'] }], calm: true, tweaks: ['telemetry', 'visualfx'], game: { auto: true, extra: [{ exe: 'jogo.exe', n: 'Jogo' }] }, auto: { freq: 'weekly', items: ['temp', 'bin'], background: true } };
  const r = Copia.open(Copia.pack(d, '1.4.6', NOW), OPT); assert.ok(r.ok); assert.equal(r.at, NOW); assert.equal(r.ver, '1.4.6'); const x = r.data;
  assert.deepEqual(x.look, { nick: 'Lucas', lang: 'en', theme: { mode: 'light', hex: '#aabbcc' }, calm: true, cols: ['#112233'] }); assert.deepEqual(x.cs2, { cfgName: 'lucas', tName: 'treino', binds: { he: 'g', flash: 'mouse5' }, tbinds: { noclip: 'x' }, opts: { jump: false }, lo: { high: true }, sens: '0.9' });
  assert.deepEqual(x.mira, { cs2: 'ropz', val: 'aspas', fav: { cs2: ['donk'], val: [] } }); assert.deepEqual(x.presets, [{ n: 'Meu', d: '', ids: ['telemetry'] }]); assert.deepEqual(x.tweaks, ['telemetry', 'visualfx']);
  assert.deepEqual(x.auto, { freq: 'weekly', items: ['temp'], background: true }); // a Lixeira nunca volta sozinha
});
test('backup: arquivo de outra pessoa não traz comando, tecla nem ajuste estranho', () => {
  const evil = { prefs: { nick: '<img src=x onerror=1>', cfgName: '../../x"; quit', sens: '1"; quit', binds: { he: '"; quit; "', voice: 'v', outro: 'v' }, theme: { hex: 'red;}', h: 'a' }, lo: { high: 'sim', x: true }, lang: 'xx' }, cols: ['red', 5], presets: [{ n: 'a', ids: ['naoexiste'] }, null, { n: '<b>b</b>', ids: ['telemetry', 7] }], tweaks: ['format', 'telemetry', 'telemetry'], game: { auto: 'x', extra: [{ exe: '..\\cmd.exe' }, { exe: 'a.exe', n: '<i>' }] } };
  const x = Copia.open(Copia.pack(evil, 'x', NOW), OPT).data; assert.doesNotMatch(JSON.stringify(x), /; quit|[<>]|naoexiste|format|cmd\.exe/); assert.deepEqual(x.cs2.binds, { voice: 'v' }); assert.equal(x.cs2.sens, undefined); assert.equal(x.cs2.cfgName, 'xquit'); assert.deepEqual(x.cs2.lo, {}); assert.deepEqual(x.tweaks, ['telemetry']); assert.equal(x.look.lang, 'pt'); assert.deepEqual(x.game, { extra: [{ exe: 'a.exe', n: 'i' }] });
});
test('backup: recusa o que não é backup, o que é grande demais e o de versão mais nova', () => {
  for (const t of ['', '{', '[]', '{"app":"x","v":1}', 'null', 'x'.repeat(1000001)]) assert.equal(Copia.open(t, OPT).ok, false); assert.match(Copia.open('{"app":"luquinhas-boost","v":2}', OPT).err, /mais nova/); assert.equal(Copia.open('\uFEFF{"app":"luquinhas-boost","v":1}', OPT).ok, true);
});

test('miras.txt: todas as linhas valem, e uma linha errada não derruba a lista', () => {
  const t = fs.readFileSync(path.join(__dirname, '..', 'miras.txt'), 'utf8'), r = M.parseMiras(t); assert.deepEqual(r.bad, []); assert.ok(M.mirasOk(r)); assert.match(r.date, /^\d\d\/\d\d\/\d{4}$/);
  const [a, b] = r.cs2, L = l => M.parseMiras('Atualizada: 31/02/2026\r\n[CS2]\r\n' + l.join('\r\n')), x = L([`${a.n} | ${a.c}`, `${a.n.toUpperCase()}|${b.c}`, 'sem codigo', `X | ${a.c.slice(0, -1)}`, `<b> | ${a.c}`, `${b.n}   |  ${b.c}  `, '[OUTRO]', `Y | ${a.c}`]);
  assert.deepEqual(x.cs2, [a, b]); assert.deepEqual(x.bad.map(i => i.line), [1, 4, 5, 6, 7, 9, 10]); assert.equal(x.date, ''); assert.equal(M.mirasOk(x), false); assert.equal(M.setPro(x), false); assert.equal(M.mirasDay({ date: '23/12/2026' }), '20261223');
});
