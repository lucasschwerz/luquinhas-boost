const test = require('node:test'), assert = require('node:assert'), S = require('../sensi'), Copia = require('../copia');
const R = o => { const r = S.convert(o); return r && { ...r, m: Object.fromEntries(r.rows.map(x => [x.id, x])) }; };
test('sensibilidade: bate com os valores publicados para a mesma volta', () => { // 0,4 no VALORANT a 800 DPI
  const r = R({ g: 'val', s: '0,4', dpi: 800 }); assert.ok(Math.abs(r.cm - 40.8) < .05); assert.equal(r.edpi, 320); assert.ok(Math.abs(r.m.cs2.v - 1.273) < .001);
  for (const [k, v] of Object.entries({ fn: '5', apex: '1.27', r6: '5', cod: '4.24', ow2: '4.24', pubg: '40', rivals: '1.6', bf6: '14.8', finals: '28', dead: '0.64', eft: '0.22', mc: '29', aim: '0.56', tf2: '1.273' })) assert.equal(r.m[k].txt, v, k);
});
test('sensibilidade: ida e volta em todos os jogos', () => { for (const x of S.G) { const s = x.id === 'mc' ? 50 : x.id === 'pubg' ? 45 : x.max === 100 ? 8 : x.id === 'r6' ? 12 : x.y && x.y < .002 ? 30 : x.y > .1 ? .3 : 1.5, r = R({ g: x.id, s, dpi: 800 }); assert.ok(r, x.id); assert.ok(Math.abs(r.m[x.id].v - s) < 1e-9, x.id + ' ' + r.m[x.id].v); } });
test('sensibilidade: outro DPI, régua e números errados', () => {
  assert.equal(R({ g: 'cs2', s: 2, dpi: 400, dpi2: 800 }).m.cs2.txt, '1'); assert.equal(R({ g: 'cs2', s: 2, dpi: 400, dpi2: 800 }).m.apex.txt, '1'); const c = R({ g: 'cm', s: 40.8, dpi: 800 }); assert.equal(c.m.val.txt, '0.4'); assert.equal(c.edpi, null);
  for (const o of [{ g: 'cs2', s: '', dpi: 800 }, { g: 'cs2', s: 'abc', dpi: 800 }, { g: 'cs2', s: 0, dpi: 800 }, { g: 'cs2', s: 1, dpi: 0 }, { g: 'nada', s: 1, dpi: 800 }, { g: 'cs2', s: 4000, dpi: 32000 }, { g: 'cs2', s: 1, dpi: 800, dpi2: 1 }]) assert.equal(S.convert(o), null, JSON.stringify(o));
  assert.ok(R({ g: 'cs2', s: .06, dpi: 400 }).m.bf6.out); assert.ok(R({ g: 'cs2', s: .06, dpi: 400 }).m.pubg.out); for (const r of S.convert({ g: 'cs2', s: 1.1, dpi: 1600 }).rows) if (!r.out) assert.ok(/^\d+(\.\d+)?$/.test(r.txt) && +r.txt > 0, r.id + r.txt);
  assert.equal(R({ g: 'cs2', s: 1.8, dpi: 800 }).m.fn.txt, '7.1'); assert.equal(R({ g: 'cs2', s: 10.4, dpi: 800 }).m.r6.txt, '40'); // zero do fim de número inteiro não some
});
test('sensibilidade: ids únicos e textos completos', () => { assert.equal(new Set(S.G.map(x => x.id)).size, S.G.length); assert.ok(S.G.length >= 25); for (const x of S.G) assert.ok(x.n && (x.y || (x.f && x.i)) && (x.st || x.d !== undefined), x.id); });
test('sensibilidade: vai no backup conferida', () => { const c = d => Copia.clean({ sn: d }, { tweaks: [], launch: [] }).sn; assert.deepEqual(c({ g: 'cs2', s: '1.27', dpi: '800', dpi2: '' }), { g: 'cs2', s: '1.27', dpi: '800', dpi2: '' }); assert.equal(c({ g: '<b>', s: '1' }), undefined); assert.equal(c({ g: 'cs2', s: 'x' }), undefined); });
