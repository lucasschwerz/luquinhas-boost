const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { regTargets, readScript, parseRead, mergeDx, writeCfg } = require('../undo'), Engine = require('../engine');

const R = (k, v, t, d) => `reg add "${k}" /v "${v}" /t ${t} /d ${d} /f`;
function world(reg = {}, extra = {}) {
  let cfg = { applied: [], other: 1 }; const w = { reg, fail: new Set(), cfg: () => cfg };
  const put = (k, v, t, d) => { reg[k + '|' + v] = { t, d: String(d) }; };
  w.T = [
    { id: 'a', on: [R('HKCU\\A B', 'X', 'REG_DWORD', 1), R('HKCU\\A B', 'Y', 'REG_SZ', 0)], off: [R('HKCU\\A B', 'X', 'REG_DWORD', 0)] },
    { id: 'plan', on: [() => { w.plan = 'high'; return { ok: true }; }], cap: () => w.plan, res: x => { w.plan = x; return { ok: true }; }, off: [() => { w.plan = 'balanced'; return { ok: true }; }] },
    { id: 'red', on: [() => { w.red = true; return { ok: true }; }], off: [() => { w.red = false; return { ok: true }; }] },
    ...(extra.T || [])];
  w.plan = 'ryzen';
  const io = {
    run: async c => { if (w.fail.has(c)) return { ok: false, err: 'negado' }; const m = c.match(/^reg add "([^"]+)" \/v "([^"]+)" \/t (\w+) \/d (.+) \/f$/); put(m[1], m[2], m[3], m[4]); return { ok: true }; },
    reg: async a => { if (w.denied) return { ok: false, err: 'negado' }; const key = a[1] + '|' + a[3]; if (a[0] === 'delete') { const had = key in reg; delete reg[key]; return { ok: had, err: 'inexistente' }; } put(a[1], a[3], a[5], a[7]); return { ok: true }; },
    read: async l => w.blind ? null : l.map(x => { const h = reg[x.k + '|' + x.v]; return h ? { ...x, t: h.t, d: h.d } : { ...x, t: null }; }),
    state: async () => null,
  };
  w.e = Engine({ T: w.T, RISK: { a: { lv: 'g' }, plan: { lv: 'y' }, red: { lv: 'r' } }, load: () => JSON.parse(JSON.stringify(cfg)), save: c => { cfg = c; }, log() {}, io });
  return w;
}
test('desfazer devolve o valor que estava antes, e apaga o que não existia', async () => {
  const w = world({ 'HKCU\\A B|X': { t: 'REG_DWORD', d: '7' } });
  assert.ok((await w.e.apply(['a'], true)).r.a);
  assert.equal(w.reg['HKCU\\A B|X'].d, '1');
  assert.ok((await w.e.apply(['a'], false)).r.a);
  assert.deepEqual(w.reg, { 'HKCU\\A B|X': { t: 'REG_DWORD', d: '7' } });
  assert.deepEqual(w.cfg(), { applied: [], other: 1, orig: {} });
});
test('plano de energia volta ao que a pessoa usava, não ao Equilibrado', async () => {
  const w = world(); await w.e.apply(['plan'], true); await w.e.apply(['plan'], false); assert.equal(w.plan, 'ryzen');
});
test('reativar não troca o original pelo valor do ajuste', async () => {
  const w = world({ 'HKCU\\A B|X': { t: 'REG_DWORD', d: '7' } });
  await w.e.apply(['a'], true); await w.e.apply(['a'], true); await w.e.apply(['a'], false);
  assert.equal(w.reg['HKCU\\A B|X'].d, '7');
});
test('ajuste ativado por versão antiga usa o padrão do Windows', async () => {
  const w = world({ 'HKCU\\A B|X': { t: 'REG_DWORD', d: '1' } }); w.cfg().applied.push('a');
  await w.e.apply(['a'], true); await w.e.apply(['a'], false); assert.equal(w.reg['HKCU\\A B|X'].d, '0');
});
test('falha no meio desfaz o que já tinha mudado', async () => {
  const w = world({ 'HKCU\\A B|X': { t: 'REG_DWORD', d: '7' } }); w.fail.add(w.T[0].on[1]);
  const x = await w.e.apply(['a'], true);
  assert.equal(x.r.a, false); assert.match(x.e.a, /Nada ficou alterado/); assert.equal(w.reg['HKCU\\A B|X'].d, '7'); assert.deepEqual(w.cfg().applied, []);
});
test('sem conseguir ler o original, não altera nada', async () => {
  const w = world(); w.blind = true; assert.equal((await w.e.apply(['a'], true)).r.a, false); assert.deepEqual(w.reg, {});
});
test('vermelho é recusado em lote e aceito sozinho', async () => {
  const w = world(); const x = await w.e.apply(['a', 'red'], true);
  assert.equal(x.r.red, false); assert.ok(!w.red); assert.ok(x.r.a);
  assert.ok((await w.e.apply(['red'], true)).r.red); assert.ok(w.red);
});
test('Reverter tudo conta a verdade quando algo falha', async () => {
  const w = world({ 'HKCU\\A B|X': { t: 'REG_DWORD', d: '7' } }); await w.e.apply(['a', 'plan'], true); w.denied = true;
  const x = await w.e.revertAll(); assert.equal(x.ok, false); assert.deepEqual(x.failed.map(f => f.id), ['a']); assert.deepEqual(w.cfg().applied, ['a']);
});
test('leitura do registro: tipos, -1 e valor ausente', () => {
  const l = [{ k: 'HKLM\\A', v: 'n' }, { k: 'HKCU\\B', v: 'm' }];
  assert.deepEqual(parseRead(l, '[{"t":"DWord","d":"-1"},{"t":"missing","d":""}]').map(x => [x.t, x.d]), [['REG_DWORD', '4294967295'], [null, undefined]]);
  assert.equal(parseRead(l, ''), null); assert.equal(parseRead(l, '[{"t":"Binary","d":"1"},{"t":"missing","d":""}]'), null);
  assert.match(readScript(l), /Registry::HKEY_LOCAL_MACHINE\\A/);
});
test('regTargets entende add e delete', () => {
  assert.deepEqual(regTargets([R('HKCU\\Control Panel\\Mouse', 'MouseSpeed', 'REG_SZ', 0), 'reg delete "HKCU\\Run" /v "Steam" /f & exit 0', 'powercfg /h off']), [{ k: 'HKCU\\Control Panel\\Mouse', v: 'MouseSpeed' }, { k: 'HKCU\\Run', v: 'Steam' }]);
});
test('jogos em janela preserva VRR e HDR automático', () => {
  assert.equal(mergeDx('VRROptimizeEnable=1;SwapEffectUpgradeEnable=0;AutoHDREnable=1;', 'SwapEffectUpgradeEnable', 1), 'VRROptimizeEnable=1;AutoHDREnable=1;SwapEffectUpgradeEnable=1;');
  assert.equal(mergeDx(null, 'SwapEffectUpgradeEnable', 1), 'SwapEffectUpgradeEnable=1;');
});
test('cfg do CS2: backup só quando o conteúdo muda, sem sobrescrever backups', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lb-')), t = new Date();
  assert.equal(writeCfg(d, 'eu', 'um', t), null); assert.equal(writeCfg(d, 'eu', 'um', t), null);
  const a = writeCfg(d, 'eu', 'dois', t), b = writeCfg(d, 'eu', 'tres', t);
  assert.equal(fs.readFileSync(a, 'utf8'), 'um'); assert.equal(fs.readFileSync(b, 'utf8'), 'dois'); assert.notEqual(a, b);
  fs.rmSync(d, { recursive: true });
});
test('nomes de valor com espaço são guardados inteiros', () => {
  assert.deepEqual(regTargets([R('HKLM\\Games', 'GPU Priority', 'REG_DWORD', 8)]), [{ k: 'HKLM\\Games', v: 'GPU Priority' }]);
});
test('todo ajuste do programa tem nível e consequências, e todo valor que ele muda é guardado', () => {
  const src = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8'), RISK = require('../risk');
  const ids = [...src.slice(src.indexOf('const T = ['), src.indexOf('let sysCache')).matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]);
  assert.deepEqual([...ids].sort(), Object.keys(RISK).sort());
  for (const id of ids) { const k = RISK[id]; assert.ok('gyr'.includes(k.lv)); if (k.lv !== 'g') assert.ok(k.lose, id); for (const f of ['win', 'lose', 'undo']) if (k[f]) assert.ok(k[f].pt && k[f].en && k[f].es, id); }
});
