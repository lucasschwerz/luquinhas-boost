const { test } = require('node:test'), assert = require('node:assert/strict'), { PRO, Mira } = require('../miras'), B = require('../bios'), C = require('../conexao');
test('miras: todo código é válido, sem nome repetido, e desenha algo que cabe na miniatura', () => {
  assert.ok(PRO.cs2.length >= 90 && PRO.val.length >= 80);
  for (const g of ['cs2', 'val']) { assert.equal(new Set(PRO[g].map(x => x.n.toLowerCase())).size, PRO[g].length); for (const x of PRO[g]) { const l = Mira.layers(g, x.c); assert.ok(l && l.some(y => y.l.length), g + ' ' + x.n); assert.ok(Mira.reach(l) <= 16, x.n); assert.match(Mira.svg(g, x.c, 32, 2), /<(rect|circle|path) /); assert.doesNotMatch(Mira.svg(g, x.c, 32, 2), /NaN|undefined/); } }
});
test('miras: código do CS2 com uma letra trocada, ou do formato antigo, é recusado', () => {
  const c = PRO.cs2[0].c; assert.equal(Mira.dec('cs2', c.slice(0, -1) + (c.endsWith('G') ? 'H' : 'G')), null); assert.equal(Mira.dec('cs2', 'CSGO-xmhFf-OsHJc-KZnPO-Kb6h6-bSC6Q'), null);
  const d = Mira.dec('cs2', 'CSh8xJcZtF9GSATDmbp2UF4AQBanbPLzz4k2cwxDGYXaRe'); assert.deepEqual([d.len, d.gap, d.th], [8, 4, 3]);
});
test('miras: VALORANT sai nos mesmos pixels da prévia do vcrdb', () => {
  const px = n => { const m = {}; for (const l of Mira.layers('val', PRO.val.find(x => x.n === n).c)) for (const s of l.l) for (let y = s[2]; y < s[2] + s[4]; y++) for (let x = s[1]; x < s[1] + s[3]; x++) m[(y + 64) + ',' + (x + 64)] = l.col.join('.'); return Object.keys(m).filter(k => m[k] !== '0.0.0').sort().join(' '); };
  const w = t => t.split(' ').flatMap(r => { const [y, a, b] = r.split(',').map(Number), o = []; for (let x = a; x <= b; x++) o.push(y + ',' + x); return o; }).sort().join(' ');
  assert.equal(px('TenZ'), w('58,63,64 59,63,64 60,63,64 61,63,64 63,58,61 63,66,69 64,58,61 64,66,69 66,63,64 67,63,64 68,63,64 69,63,64'));
  assert.equal(px('Lakia'), w('60,61,65 61,60,60 61,66,66 62,60,60 62,66,66 63,60,60 63,66,66 64,60,60 64,66,66 65,60,60 65,66,66 66,61,65'));
  assert.equal(px('rhyme'), w('57,63,64 58,62,64 59,62,64 60,63,64 61,63,64 62,58,59 62,67,68 63,57,61 63,63,63 63,66,70 64,57,61 64,66,70 66,63,64 67,62,64 68,62,64 69,63,64 70,63,64'));
});
test('Vanguard: Windows 11 e 10, itens que faltam e o modo só durante o jogo', () => {
  const ok = { build: 26200, fw: 2, sb: 1, tpm: '2.0, 0, 1.59', tpmOn: true, virt: true, iommu: true, vbs: 2, hvci: true }, v = o => B.check({ ...ok, ...o }).van;
  assert.equal(v({}).verdict, 'full'); assert.equal(v({}).od, true); assert.equal(v({ build: 26100 }).od, false); assert.equal(v({ sb: 0 }).verdict, 'no'); assert.equal(v({ hvci: false }).verdict, 'base'); assert.equal(v({ hvci: false }).od, false);
  assert.equal(v({ build: 22631 }).verdict, 'base'); assert.equal(v({ build: 19045 }).w11, false); assert.equal(v({ build: 19041 }).verdict, 'no'); assert.equal(v({ tpm: null }).verdict, 'unknown'); assert.equal(v({ hvci: null, vbs: 0 }).verdict, 'base');
  const c = B.VAN.flatMap(x => x.c); assert.equal(new Set(c).size, c.length); for (const x of B.VAN) assert.match(x.u, /^(client|penalties|performance)\/error-van-[a-z0-9-]+$/);
});
test('conexão: VALORANT entra na conta do caminho até o jogo', () => { const g = { n: 38, avg: 9, jit: 1, loss: 0 }, b = { n: 38, avg: 60, jit: 30, loss: 5 }; assert.equal(C.diag({ gw: g, cf: g, gg: g, val: g }), 'ok'); assert.equal(C.diag({ gw: g, cf: g, gg: g, val: b }), 'route'); assert.match(C.TCP.h, /sa-east-1/); });
test('BIOS: modo UEFI vem da função do Windows, do Secure Boot ligado ou fica em aberto', () => {
  const st = o => B.check({ build: 26200, ...o }).items.find(i => i.id === 'uefi').state;
  assert.equal(st({ fw: 2 }), 'ok'); assert.equal(st({ fw: 1 }), 'bad'); assert.equal(st({ fw: null }), 'unknown'); assert.equal(st({ fw: 0 }), 'unknown'); assert.equal(st({ fw: null, sb: 1 }), 'ok'); assert.match(B.SCRIPT, /GetFirmwareType/); assert.doesNotMatch(B.SCRIPT, /PEFirmwareType/);
});
