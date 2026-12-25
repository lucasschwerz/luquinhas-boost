// achados.js - junta tudo o que as análises acharam em uma lista só, do que mais pesa para o que menos pesa, sem repetir assunto.
// Só decide; não lê nem muda nada. Testado em test/.
(function (g, f) { if (typeof module !== 'undefined') module.exports = f(); else g.ACH = f(); })(this, () => {
  // peso de cada achado: [quando é grave, quando é só para conferir]
  const W = { stability: [100, 100], unplug: [97, 97], cable: [94, 60], hz: [90, 90], tw: [88, 88], xmp: [85, 85], pcie: [80, 45], plan: [78, 50], steam: [76, 76], dvr: [76, 76], ram: [74, 74], cpu: [70, 48], hybrid: [62, 62], mouse: [60, 46], chan: [58, 58], rebar: [44, 44], nv: [42, 42], gm: [40, 40], ac: [35, 35] };
  const l1 = x => [].concat(x);
  // th: ladrões de FPS. health: itens da análise do Windows. tw: [{ id, n }] ajustes de FPS desligados. bios: itens do anti-cheat
  function merge({ th, health, tw, gmAuto, bios } = {}) {
    const o = [], ask = [], ok = [], only = [], H = Object.fromEntries((health || []).map(x => [x.id, x])), ids = new Set((tw || []).map(t => t.id)), T = Object.fromEntries((th || []).map(x => [x.id, x]));
    const add = (id, lv, t, d, how, fix) => o.push({ id, lv, t: l1(t), d: d ? l1(d) : null, how: how ? l1(how) : null, fix: fix || null });
    for (const x of th || []) {
      if (x.lv === 'ok') { ok.push({ id: x.id, t: x.t, d: x.d }); continue; } if (x.lv === 'ask') { ask.push(x); continue; }
      if (x.fix && x.fix.k === 'tw' && ids.has(x.fix.id)) continue; // já está dentro de "ajustes de FPS desligados"
      o.push(x);
    }
    const n = (tw || []).length; if (n) add('tw', 'bad', n === 1 ? '1 ajuste de FPS desligado' : ['{0} ajustes de FPS desligados', n], tw.map(t => t.n).join(', '), null, { k: 'rec', t: 'Ver e ativar' });
    if (H.stability && H.stability.state === 'off') add('stability', 'bad', 'O Windows registrou erros de hardware', H.stability.ev, H.stability.adv);
    if (H.xmp && H.xmp.state === 'off' && !T.xmp) add('xmp', 'bad', 'A memória está abaixo da velocidade dela', H.xmp.ev, H.xmp.adv, { k: 'go', id: 'bios', t: 'Ver como ligar' });
    if (H.rebar && H.rebar.state === 'off') add('rebar', 'warn', 'Resizable BAR desligado', 'Ele deixa o processador enxergar a memória da placa de vídeo inteira. Em muitos jogos o ganho é pequeno, em alguns passa de 10%.', 'Fica na BIOS. A aba BIOS mostra o caminho.', { k: 'go', id: 'bios', t: 'Ver como ligar' });
    const miss = (bios || []).filter(x => x.need === 'all' && x.state === 'bad').map(x => x.t); if (!miss.length && H.secureboot && H.secureboot.state === 'off') miss.push('Secure Boot');
    if (miss.length) add('ac', 'warn', ['Falta para o anti-cheat: {0}', miss.join(', ')], 'Não muda o FPS. Só importa se você joga na FACEIT, na Gamers Club ou VALORANT, que podem não abrir sem isso.', null, { k: 'go', id: 'ver', t: 'Ver o que falta' });
    if (gmAuto === false) add('gm', 'warn', 'O Modo Jogo está desligado', 'Ele prepara o PC quando o jogo abre e devolve tudo quando ele fecha.', null, { k: 'gm', t: 'Ligar' });
    for (const x of health || []) {
      if (x.state === 'on' && !T[x.id] && !['faststart', 'memint', 'refresh', 'power', 'channels', 'above4g'].includes(x.id)) ok.push({ id: x.id, t: [x.title], d: x.ev ? [x.ev] : null });
      if (x.id === 'stability' && x.state === 'unknown') ok.push({ id: x.id, t: ['Nenhum erro de hardware nos últimos 30 dias'], d: null });
      if (x.state === 'unknown' && (x.src === 'bios' || (x.id === 'rebar' && x.adv) || (x.id === 'xmp' && x.src === 'estimate'))) only.push({ id: x.id, t: [x.title], d: [x.adv || x.ev] });
    }
    const w = x => (W[x.id] || [50, 30])[x.lv === 'bad' ? 0 : 1];
    return { todo: o.map((x, i) => [x, i]).sort((a, b) => w(b[0]) - w(a[0]) || a[1] - b[1]).map(x => x[0]), ask, ok, bios: only };
  }
  return { merge, W };
});
