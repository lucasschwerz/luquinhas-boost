// engine.js - aplica e desfaz ajustes. Sem dependência do Electron: tudo que toca o Windows entra por "io" (testado em test/).
const { regTargets, restoreArgs } = require('./undo');
const NO_SNAP = 'Não consegui guardar o valor original, então nada foi alterado.';

const PLAN = i => i === 'ultimate' || i === 'pmode' ? 1 : 0;
const nice = e => /acesso negado|access is denied|acceso denegado|0x80070005/i.test(e) ? 'O Windows protege essa configuração e não deixa programas mudarem. Nada mudou nela.' : e;
module.exports = function ({ T, RISK, load, save, log, io }) {
  // relê o arquivo antes de gravar: outras telas também salvam nele
  const update = f => { const c = load(); c.applied = c.applied || []; c.orig = c.orig || {}; f(c); save(c); };
  const targets = t => regTargets(t.on).concat(t.keys || []);
  const runAll = async list => {
    let err = '';
    for (const c of list) {
      let x; try { x = typeof c === 'function' ? await c() : await io.run(c); } catch (e) { x = { ok: false, err: String(e.message || e) }; }
      if (!x || !x.ok) err = err || nice((x && x.err) || 'Falhou');
    }
    return err;
  };
  // devolve '' se tudo voltou ao original, ou a mensagem de erro
  async function restore(t, o) {
    let err = '';
    for (const s of o.reg) { const r = await io.reg(restoreArgs(s)); if (!r.ok && s.t) err = err || nice(r.err || 'Falhou'); }
    if (o.reg.length && !err) { // confere lendo de novo (apagar um valor que já não existe não é erro)
      const now = await io.read(o.reg.map(({ k, v }) => ({ k, v })));
      if (!now) err = 'Não consegui confirmar se o valor original voltou.';
      else if (now.some((n, i) => n.t !== o.reg[i].t || n.d !== o.reg[i].d)) err = 'O Windows não aceitou o valor original.';
    }
    if (t.res && o.x !== undefined) err = err || await runAll([() => t.res(o.x)]);
    return err || await runAll(t.offMore || []);
  }
  const same = (a, b) => a.k.toLowerCase() === b.k.toLowerCase() && a.v.toLowerCase() === b.v.toLowerCase();
  // valor original de um ajuste ativado antes da 1.4.0, que não guardava nada: usa o padrão do Windows escrito no "off" dele
  const guess = t => {
    const reg = targets(t).map(({ k, v }) => { const m = (t.off || []).map(c => typeof c === 'string' && c.match(/^reg add "([^"]+)" \/v "([^"]+)" \/t (\S+) \/d "?(.*?)"? \/f/)).find(m => m && same({ k: m[1], v: m[2] }, { k, v })); return m ? { k, v, t: m[3], d: m[4] } : { k, v, t: null }; });
    let x; if (t.svcs) { x = {}; for (const c of t.off || []) { const m = typeof c === 'string' && c.match(/^sc config (\S+) start= (\S+)/); if (m) x[m[1]] = m[2]; } }
    return { reg, ...(x ? { x } : {}) };
  };
  // Um ajuste novo pode mexer em algo que um ajuste de versão antiga já mudou. Em vez de recusar, o novo herda o valor original
  // que o antigo guardou, e o antigo deixa de cuidar daquele valor. Assim desfazer continua devolvendo o que o PC tinha.
  function adopt(t, old, o, c) {
    const oo = (c.orig || {})[old.id] || guess(old);
    if (t.takes === old.id) { const g = oo.x || (String((old.off || [])[0]).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [])[0]; if (g) o.x = o.x && typeof o.x === 'object' && 'g' in o.x ? { ...o.x, g: typeof g === 'object' ? g.g : g } : g; return { id: old.id, orig: null }; } // plano de energia: volta ao que havia antes do antigo
    o.reg = o.reg.map(r => { const h = oo.reg.find(z => same(z, r)); return h ? { ...r, t: h.t, d: h.d } : r; });
    oo.reg = oo.reg.filter(r => !o.reg.some(z => same(z, r)));
    if (t.svcs && oo.x) for (const s of Object.keys(oo.x)) if (o.x && s in o.x) { o.x[s] = oo.x[s]; delete oo.x[s]; }
    const left = oo.reg.length || (oo.x && (typeof oo.x !== 'object' || Object.keys(oo.x).length)); // sobrou algo para o antigo cuidar?
    return { id: old.id, orig: left ? oo : null };
  }
  // dois ajustes que escolhem o plano de energia não convivem: o que estava ligado é desfeito antes, e volta se o novo falhar
  async function enable(t) {
    const riv = t.group && (load().applied || []).map(i => T.find(x => x.id === i)).find(x => x && x.id !== t.id && x.group === t.group); if (!riv) return turnOn(t);
    const e = await disable(riv); if (e) return `Não consegui desfazer "${riv.n}" antes: ${e}`;
    const r = await turnOn(t); if (r) await turnOn(riv); return r;
  }
  async function turnOn(t) {
    const c = load(), list = targets(t); let was = (c.applied || []).includes(t.id);
    if (was && !(c.orig || {})[t.id] && await io.state(t) === false) was = false; // marca de versão antiga que não vale mais
    let o = (c.orig || {})[t.id];
    // dois ajustes no mesmo valor quebrariam o desfazer: o segundo guardaria como "original" o que o primeiro escreveu
    let olds = [];
    if (!was) {
      const hits = (c.applied || []).filter(i => i !== t.id).map(i => T.find(x => x.id === i)).filter(x => x && (targets(x).some(a => list.some(b => same(a, b))) || t.takes === x.id || (t.svcs && x.svcs && x.svcs.some(s => t.svcs.includes(s)))));
      olds = hits.filter(x => x.old); const hit = hits.find(x => !x.old);
      if (hit) return `"${hit.n}" mexe na mesma configuração. Desfaça esse ajuste em Restaurar antes.`;
    }
    // "was" sem valor salvo = ativado por uma versão antiga: o valor atual já é o do ajuste, não o original
    if (!o && !was && (list.length || t.cap)) {
      const reg = list.length ? await io.read(list) : [];
      let x; if (t.cap) { try { x = await t.cap(); } catch { x = null; } }
      if (!reg || x === null) return NO_SNAP;
      o = { reg, x }; const c2 = load(), ad = olds.map(h => adopt(t, h, o, c2));
      update(c => { c.orig[t.id] = o; for (const a of ad) if (a.orig) c.orig[a.id] = a.orig; else { delete c.orig[a.id]; c.applied = c.applied.filter(i => i !== a.id); } });
    }
    const err = await runAll(t.on);
    if (!err) { update(c => { if (!c.applied.includes(t.id)) c.applied.push(t.id); }); return ''; }
    if (!was && o) { // falhou no meio: volta o que chegou a mudar
      const back = await restore({ ...t, offMore: [] }, o);
      update(c => { if (back) c.applied.push(t.id); else delete c.orig[t.id]; });
      return err + (back ? ' Parte do ajuste ficou aplicada; use a aba Restaurar.' : ' Nada ficou alterado.');
    }
    return err;
  }
  async function disable(t) {
    const o = (load().orig || {})[t.id], err = o ? await restore(t, o) : await runAll(t.off);
    if (!err) update(c => { c.applied = c.applied.filter(i => i !== t.id); delete c.orig[t.id]; });
    return err;
  }
  async function apply(ids, on) {
    const r = {}, e = {}, s = {}, many = ids.length > 1;
    if (on) ids = [...ids].sort((a, b) => PLAN(b) - PLAN(a)); // o plano de energia vem antes das opções que ficam dentro dele
    for (const id of ids) {
      const t = T.find(x => x.id === id); if (!t) continue;
      const err = on && many && RISK[id].lv === 'r' ? 'Ajuste de risco: ative sozinho, na aba dele.' : await (on ? enable(t) : disable(t));
      r[id] = !err; if (err) { e[id] = err; log(`${id} ${on ? 'aplicar' : 'reverter'} FALHOU: ${err}`); }
      s[id] = await io.state(t);
    }
    return { r, e, s, mine: load().applied || [] };
  }
  async function revertAll() {
    const ids = (load().applied || []).filter(id => T.some(t => t.id === id)).reverse(); // do último para o primeiro: o valor mais antigo é o que fica
    const x = await apply(ids, false), rest = ids.filter(i => !x.r[i]);
    // alguns só voltam depois de outro (a compressão de memória precisa do SysMain religado): tenta mais uma vez
    if (rest.length && rest.length < ids.length) { const y = await apply(rest, false); Object.assign(x.r, y.r); for (const i of rest) if (y.r[i]) delete x.e[i]; else x.e[i] = y.e[i]; x.mine = y.mine; }
    return { ok: ids.every(i => x.r[i]), total: ids.length, failed: ids.filter(i => !x.r[i]).map(i => ({ id: i, n: T.find(t => t.id === i).n, err: x.e[i] })), mine: x.mine };
  }
  // quem pediu depois espera quem pediu antes: dois pedidos ao mesmo tempo leriam e gravariam por cima um do outro
  let q = Promise.resolve(); const seq = f => (...a) => (q = q.then(() => f(...a), () => f(...a)));
  return { apply: seq(apply), revertAll: seq(revertAll), exclusive: f => seq(f)() };
};
