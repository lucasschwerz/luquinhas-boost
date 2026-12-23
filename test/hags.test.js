const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('../hags'), P = o => H.parse(o);
test('HAGS: ligado de fábrica, sem valor no registro, aparece ligado (caso da RTX 5070)', () => {
  const s = H.decide(null, P('A|1|1|1\r\nA|0|0|0\r\n'), false); assert.deepEqual([s.sup, s.on, s.wait], [true, true, false]); assert.equal(H.why(s), null); assert.equal(H.text(s), 'Ligado pelo padrão do Windows.');
});
test('HAGS: só diz que não aceita quando o Windows diz isso', () => {
  assert.match(H.why(H.decide(null, P('A|0|0|0'))), /não aceita/); assert.match(H.why(H.decide(2, P('A|0|0|0'))), /não aceita/);
  for (const o of ['', 'X|-1', 'E|-1073741811', 'erro']) { assert.equal(P(o), null); assert.match(H.why(H.decide(null, P(o))), /não informou/); assert.equal(H.decide(null, null).on, null); }
  assert.deepEqual([H.decide(2, null).on, H.why(H.decide(2, null)), H.decide(1, null).on], [true, null, false]); // sem resposta, vale o que está escrito
});
test('HAGS: ligar, desligar e desfazer mostram o estado certo antes de reiniciar', () => {
  const on = P('A|1|1|1'), off = P('A|1|0|0'); assert.deepEqual([H.decide(2, off).on, H.decide(2, off).wait], [true, true]); assert.match(H.text(H.decide(2, off)), /reiniciar/); assert.deepEqual([H.decide(1, on).on, H.decide(1, on).wait], [false, true]);
  assert.equal(H.decide(null, on, true).on, true); assert.equal(H.decide(null, P('A|1|1|0'), true).on, false); assert.equal(H.decide(null, off).on, false); assert.equal(H.why(H.decide(null, off)), null);
});
