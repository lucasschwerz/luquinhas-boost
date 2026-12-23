// vigia.js - percebe quando um ajuste ligado pelo programa voltou ao normal (atualização do Windows, outro programa ou a própria pessoa).
// Só avisa: quem decide religar é a pessoa. Sem dependência do Electron (testado em test/).
module.exports = function ({ load, save, state, ids, build }) {
  const upd = f => { const c = load(); f(c); save(c); };
  let last = null, busy = null;
  async function run() {
    const c = load(), on = (c.applied || []).filter(i => ids().includes(i)), st = {}; for (const i of on) st[i] = await state(i);
    // só conta como "desfeito" o que já foi visto funcionando: um ajuste que espera reiniciar não é falha
    const first = !c.watchOk, seen = new Set(c.watchOk || []), gone = on.filter(i => st[i] === false && (seen.has(i) || (first && (c.orig || {})[i])));
    const b = build(), win = !!(c.watchB && b && c.watchB !== b);
    upd(n => { n.watchOk = [...new Set([...on.filter(i => st[i] === true), ...gone])]; if (gone.length) { if (win) n.watchWin = 1; } else { delete n.watchWin; } n.watchB = b; });
    last = { t: Date.now(), n: on.length, gone, win: !!load().watchWin }; return last;
  }
  return {
    check: () => busy || (busy = run().finally(() => { busy = null; })), // duas checagens juntas viram uma
    last: () => last,
    // "deixar assim": o programa para de cuidar desses ajustes e esquece o valor antigo deles
    forget: l => { upd(c => { c.applied = (c.applied || []).filter(i => !l.includes(i)); for (const i of l) if (c.orig) delete c.orig[i]; c.watchOk = (c.watchOk || []).filter(i => !l.includes(i)); }); if (last) last = { ...last, gone: last.gone.filter(i => !l.includes(i)) }; },
  };
};
