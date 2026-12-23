const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const Bios = require('../bios'), J = require('../jogos'), Limpeza = require('../limpeza'), Extras = require('../extras'), { regTargets } = require('../undo'), RISK = require('../risk');
const R = (k, v, t, d) => `reg add "${k}" /v "${v}" /t ${t} /d ${d} /f`, D = (k, v) => `reg delete "${k}" /v "${v}" /f & exit 0`;
test('extras: ids únicos, textos completos e todo valor alterado pode ser desfeito', () => {
  const CAT = require('../catalogo'), l = Extras({ R, D, plan: async () => null, svc: { cap() {}, res() {} }, ps: async () => ({ out: '' }), wt: { get() {}, set() {}, ps: async () => ({ out: '' }) }, mine: () => false }), ids = new Set(Object.keys(RISK)); assert.ok(l.length >= 60);
  for (const t of l) { assert.ok(!ids.has(t.id), t.id); ids.add(t.id); const x = CAT.TXT[t.id] || [t.n, t.d, t.c]; assert.ok(x[0] && x[1] && t.win && x[2].length, t.id); if (t.ask) assert.ok(t.lose, t.id); assert.ok('gyr'.includes(t.lv)); if (t.lv !== 'g') assert.ok(t.lose, t.id); assert.ok(t.on.length && t.off.length && (t.chk || t.chkFn), t.id);
    const cmds = t.on.filter(c => typeof c === 'string' && c.startsWith('reg ')); assert.equal(regTargets(t.on).length, cmds.length, t.id); if (!cmds.length) assert.ok(t.cap && t.res, t.id); }
});
const full = { boardMaker: 'ASUSTeK COMPUTER INC.', cpuMaker: 'AuthenticAMD', build: 26200, fw: 2, tpm: '2.0, 0, 1.59', tpmOn: true, sb: 1, virt: true, iommu: true, vbs: 2 };
test('verificador: vereditos', () => {
  assert.equal(Bios.check(full).verdict, 'full'); assert.equal(Bios.check({ ...full, vbs: 0 }).verdict, 'base'); assert.equal(Bios.check({ ...full, sb: 0 }).verdict, 'no'); assert.equal(Bios.check({ ...full, tpm: '1.2' }).verdict, 'no');
  assert.equal(Bios.check({ ...full, tpm: null }).verdict, 'unknown', 'sem administrador não inventa resposta'); assert.equal(Bios.check({}).verdict, 'unknown'); assert.equal(Bios.check(null).verdict, 'unknown');
  assert.match(Bios.check(full).items.find(i => i.id === 'virt').at, /SVM/); assert.equal(Bios.maker('Micro-Star International Co., Ltd.'), 'msi'); assert.equal(Bios.check({ ...full, boardMaker: 'Dell' }).items[2].at, '');
});
test('ajustes por jogo não mexem nas outras opções', () => {
  let v = J.setFlag('~ RUNASADMIN', 'HIGHDPIAWARE', true); assert.equal(v, '~ RUNASADMIN HIGHDPIAWARE'); assert.equal(J.setFlag(v, 'HIGHDPIAWARE', true), v); assert.equal(J.setFlag(v, 'HIGHDPIAWARE', false), '~ RUNASADMIN'); assert.equal(J.setFlag('~ HIGHDPIAWARE', 'HIGHDPIAWARE', false), '');
  assert.equal(J.setGpu('AutoHDREnable=1;GpuPreference=1;', true), 'AutoHDREnable=1;GpuPreference=2;'); assert.equal(J.setGpu('GpuPreference=2;', false), ''); assert.deepEqual(J.state(v, 'GpuPreference=2;'), { fse: false, dpi: true, gpu: true });
});
test('biblioteca: lê a Steam, ignora utilitários e acha o executável', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lb-')), w = (p, t) => { fs.mkdirSync(path.dirname(path.join(d, p)), { recursive: true }); fs.writeFileSync(path.join(d, p), t); };
  const acf = (id, n, dir) => w(`steamapps/appmanifest_${id}.acf`, `"AppState"\n{\n"appid" "${id}"\n"name" "${n}"\n"installdir" "${dir}"\n"LastPlayed" "1700000000"\n"SizeOnDisk" "500"\n}`);
  acf(730, 'Counter-Strike 2', 'CS'); acf(228980, 'Steamworks Common Redistributables', 'X'); acf(10, 'Sumiu', 'nada'); w('steamapps/common/CS/game/bin/win64/cs2.exe', 'x'); w('steamapps/common/X/a', '1');
  const l = J.steamGames(d); assert.deepEqual(l.map(g => g.n), ['Counter-Strike 2']); assert.ok(fs.existsSync(l[0].exe));
  w('g/UnityCrashHandler64.exe', 'x'.repeat(900)); w('g/Jogo.exe', 'x'.repeat(50)); w('g/_CommonRedist/big.exe', 'x'.repeat(5000)); assert.equal(path.basename(J.mainExe(path.join(d, 'g'))), 'Jogo.exe');
  w('appcache/librarycache/730/abc/library_600x900.jpg', 'x'.repeat(600)); assert.match(J.steamCover(d, '730'), /^data:image/); fs.rmSync(d, { recursive: true });
});
test('limpeza avançada: só caches; senhas, cookies e histórico ficam', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lb-')), mk = p => fs.mkdirSync(path.join(d, p), { recursive: true }), U = 'Google/Chrome/User Data/'; for (const p of ['Default/Cache', 'Default/Network', 'Profile 2/Code Cache', 'System Profile/Cache']) mk(U + p); fs.writeFileSync(path.join(d, U, 'Default/Login Data'), 'x');
  const l = Limpeza({ local: d, roaming: path.join(d, 'r'), win: path.join(d, 'w'), data: path.join(d, 'p') }); assert.deepEqual(l.map(i => i.id), ['chrome']); assert.deepEqual(l[0].dirs.map(x => path.relative(path.join(d, U), x).replaceAll(path.sep, "/")).sort(), ['Default/Cache', 'Profile 2/Code Cache']);
  fs.rmSync(d, { recursive: true });
});
