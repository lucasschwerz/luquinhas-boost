// fps.js - o que dá FPS em cada tipo de PC: monta o botão de FPS, reconhece quem rouba quadros e compara antes e depois.
// Só lógica, sem Windows e sem tela. Usado pelo main.js e pela interface, e testado em test/fps.test.js.
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.FPS = make(); })(this, function () {
  // ---------- que PC é este ----------
  const IG = /uhd|iris|\bhd graphics|radeon(\(tm\))? (r\d )?graphics|vega \d{1,2} graphics|radeon(\(tm\))? \d{3}m|arc(\(tm\))? (graphics|\d{3}[vt])/i, DG = /rtx|gtx|geforce|quadro|titan|radeon (rx|pro|vii)|\brx \d{3,4}|\barc(\(tm\))? (pro )?[ab]\d{2,3}/i;
  const isD = n => DG.test(n || '') && !IG.test(n || ''), isI = n => IG.test(n || '');
  const LAPC = new Set([8, 9, 10, 11, 12, 14, 18, 21, 30, 31, 32]), DESK = new Set([3, 4, 5, 6, 7, 13, 15, 16, 24, 35]); // com nobreak USB, um PC de mesa também informa bateria
  // 'x3d2' Ryzen X3D de dois chips; 'duo' Ryzen 9000 de dois chips; 'hyb' Intel com núcleos rápidos e econômicos; 'uni' o resto
  function cpuKind(name, pc, th) {
    const n = String(name || '');
    if (/\b(79[05]0X3D|99[05]0X3D2?|7945HX3D|9955HX3D)\b/i.test(n)) return 'x3d2';
    if (/\b99[05]0X\b/i.test(n)) return 'duo';
    if (/intel/i.test(n) && (/ultra/i.test(n) || /i[79]-1[234]\d{3}|i5-12600K|i5-1[34][456]\d{2}/i.test(n) || (pc && th && th !== pc && th !== 2 * pc))) return 'hyb';
    return 'uni';
  }
  function profile(s) {
    s = s || {}; const gs = [].concat(s.gpus || []).filter(g => g && g.Name), d = gs.find(g => isD(g.Name)), g = d ? d.Name : s.gpu || '';
    const ch = [].concat(s.ch || []).map(Number), lap = ch.some(c => LAPC.has(c)) || (+s.bat > 0 && !ch.some(c => DESK.has(c))), kind = cpuKind(s.cpu, +s.pcores || 0, +s.cores || 0);
    return { cpu: s.cpu || '', kind, lap, gpu: g, gv: /nvidia|geforce|rtx|gtx|quadro/i.test(g) ? 'nv' : /amd|radeon/i.test(g) ? 'amd' : /intel|arc/i.test(g) ? 'intel' : '', ded: isD(g), vram: +s.vram || 0, ram: Math.round(parseFloat(s.ram) || 0), power: lap || kind !== 'uni' ? 'pmode' : 'ultimate' };
  }
  // plano Equilibrado puro (sem mexer no modo de energia) nos Ryzen de dois chips: é o que a AMD usa para escolher o chip do jogo
  const plain = kind => kind === 'x3d2' || kind === 'duo';

  // ---------- botão de FPS ----------
  const WP = {
    x3d2: 'O seu Ryzen tem dois chips, e só um deles tem a memória extra que os jogos adoram. O plano Equilibrado é o que deixa o Windows pôr o jogo no chip certo.',
    duo: 'O seu Ryzen tem dois chips. A AMD indica o plano Equilibrado para o Windows manter o jogo inteiro em um só.',
    hyb: 'O seu Intel tem núcleos rápidos e núcleos econômicos. A própria Intel indica o plano Equilibrado com o modo "Melhor desempenho", que manda o jogo para os rápidos.',
    lap: 'Em notebook, o plano mais agressivo esquenta, e com calor o processador baixa o clock. Este modo rende mais com o carregador ligado.',
    uni: 'Os núcleos do seu processador são todos iguais, então o plano mais agressivo não atrapalha.',
  };
  function pack(p) {
    const ids = [p.power], why = { [p.power]: p.lap && p.kind === 'uni' ? WP.lap : WP[p.kind] }, out = [];
    if (p.gv === 'nv') { ids.push('nvidia'); why.nvidia = 'A sua placa é NVIDIA. O driver para de economizar energia no meio da partida.'; }
    ids.push('bgrec'); why.bgrec = 'Gravar o tempo todo é um dos maiores ladrões de FPS. O Win+G continua funcionando.';
    ids.push('gamemode'); why.gamemode = plain(p.kind) ? 'No seu Ryzen, ele é obrigatório: sem ele o jogo pode cair no chip errado.' : 'Impede o Windows Update de trabalhar no meio do jogo.';
    if (p.vram && p.vram <= 4) out.push({ id: 'hags', why: 'Usa um pouco de memória de vídeo, e a sua placa tem pouca.' });
    else { ids.push('hags'); why.hags = 'Tira do processador o trabalho de organizar a fila da placa de vídeo. O ganho é pequeno.'; }
    if (p.ram && p.ram <= 16) { ids.push('storebg'); why.storebg = 'Com até 16 GB de RAM, cada app a menos sobra para o jogo.'; }
    else out.push({ id: 'storebg', why: 'Com a sua quantidade de RAM, não muda o FPS.' });
    if (p.kind === 'x3d2') out.push({ id: 'dvr', why: 'Neste processador, a Game Bar precisa ficar ligada para o jogo ir para o chip certo.' });
    out.push({ id: 'memint', why: 'Costuma render de 2 a 5%, mas desliga uma proteção do Windows, e a FACEIT e o Vanguard podem exigir ela ligada. Por isso o botão não mexe: você decide na aba Hardware.' });
    return { ids, why, out };
  }
  // o que faz mal neste PC, mesmo sendo bom em outros
  function avoid(p) {
    const o = {};
    if (plain(p.kind)) { o.ultimate = 'Neste processador de dois chips, este plano pode tirar FPS: o jogo se espalha pelos dois. Prefira o "Modo de Energia para Jogos".'; o.parking = 'Neste processador de dois chips, isto pode tirar FPS: o Windows precisa pôr um chip para descansar.'; }
    if (p.kind === 'x3d2') o.dvr = o.xbox = 'Neste processador, a Game Bar ajuda o Windows a pôr o jogo no chip certo. Sem ela, alguns jogos perdem FPS.';
    if (p.kind === 'hyb') { o.ultimate = 'O seu Intel tem dois tipos de núcleo, e este plano pode atrapalhar a escolha do Windows. Prefira o "Modo de Energia para Jogos".'; o.parking = 'O seu Intel tem dois tipos de núcleo. Acordar todos pode mandar parte do jogo para os lentos.'; }
    if (p.lap) { if (!o.ultimate) o.ultimate = 'Em notebook, este plano esquenta mais, e com calor o clock cai. Prefira o "Modo de Energia para Jogos".'; if (!o.parking) o.parking = 'Em notebook, isto só gasta bateria e esquenta.'; }
    return o;
  }
  // troca o plano agressivo pelo certo quando um preset pede ele em um PC que perde com isso
  const fit = (ids, p) => { const a = avoid(p), drop = [], r = []; for (const i of ids) if (i === 'ultimate' && a[i]) { if (!r.includes('pmode')) r.push('pmode'); } else if (a[i]) drop.push([i, a[i]]); else if (!r.includes(i)) r.push(i); return { ids: r, drop }; };

  // ---------- ladrões de FPS ----------
  // f: o que o programa leu (null = o Windows não informou). Devolve [{ id, lv: 'bad'|'warn'|'ok'|'ask', t, d, how, fix }], com textos [modelo, ...valores]
  const SAVER = 'a1841308-3541-4fab-bc81-f7155fdcbe64'.slice(0, 8), EFF = '961cc777', FASTP = /^(8c5e7fda|e9a42b02|7c1b5e30)/i;
  function thieves(f, p) {
    f = f || {}; const o = [], add = (id, lv, t, d, how, fix) => o.push({ id, lv, t: [].concat(t), d: d ? [].concat(d) : null, how: how ? [].concat(how) : null, fix: fix || null });
    // tela
    // f.outs: a saída em que cada monitor está ligado (saidas.js). Sem essa leitura, nada é afirmado sobre o cabo
    const outs = [].concat(f.outs || []), oD = outs.filter(o => isD(o.gpu)), oI = outs.filter(o => isI(o.gpu)), dg = [].concat(f.gpus || []).map(g => g && g.Name).find(isD) || (oD[0] || {}).gpu;
    if (dg && !p.lap && oI.length) {
      const m = oI[0];
      if (!oD.length) add('cable', 'bad', 'O cabo do monitor está na placa-mãe', ['A tela está ligada no vídeo do processador ({0}), e não na {1}. O jogo perde quadros, ou roda inteiro na placa fraca.', m.gpu, dg], 'Desligue o PC, tire o cabo da saída da placa-mãe e ligue na placa de vídeo, que fica mais embaixo atrás do gabinete.');
      else add('cable', 'warn', m.n && oI.length === 1 ? ['O monitor {0} está ligado na placa-mãe', m.n] : 'Um dos monitores está ligado na placa-mãe', ['Ele está na saída {0} do vídeo do processador, e outro monitor está na {1}. Se for nele que você joga, você perde quadros.', m.port, dg], 'Ligue todos os monitores na placa de vídeo.');
    } else if (dg && oD.length && !p.lap) add('cable', 'ok', oD.length === 1 ? 'Monitor ligado na placa de vídeo' : 'Monitores ligados na placa de vídeo', oD.length === 1 && oD[0].n ? ['{0}, na saída {1} da {2}.', oD[0].n, oD[0].port, dg] : null);
    if (p.lap && dg && oI.length) add('hybrid', 'warn', 'Notebook em modo híbrido', ['Cada quadro da {0} passa pelo vídeo do processador antes de chegar na tela. Em testes com vários notebooks, usar só a placa dedicada rendeu de 5 a 15%, e mais em alguns jogos.', dg], 'Se o seu notebook tiver a opção, mude para "somente GPU dedicada" (MUX) no programa da marca: Armoury Crate, Lenovo Vantage, Dell/Alienware, Nitro Sense ou MSI Center. A bateria passa a durar menos. Um monitor externo ligado direto na placa dedicada também resolve.');
    else if (p.lap && dg && oD.length) add('hybrid', 'ok', 'A tela está ligada direto na placa dedicada', null);
    // energia
    if (p.lap && f.bat === true) add('unplug', 'bad', 'Notebook fora da tomada', 'Na bateria, o notebook corta a força do processador e da placa de vídeo. Dá para perder de 30 a 50% dos quadros.', 'Ligue o carregador original antes de jogar. Carregador fraco ou por USB-C também limita.');
    else if (p.lap && f.bat === false) add('unplug', 'ok', 'Notebook ligado na tomada', null);
    const pl = String(f.plan || '').slice(0, 8).toLowerCase(), ov = String(f.ov || '').slice(0, 8).toLowerCase();
    if (pl === SAVER) add('plan', 'bad', 'Plano de energia em economia', 'O processador fica preso em clock baixo e o jogo engasga.', null, { k: 'tw', id: p.power });
    else if (FASTP.test(pl) && plain(p.kind)) add('plan', 'bad', 'Plano de energia errado para o seu Ryzen', 'Em Ryzen de dois chips, os planos de alto desempenho acordam os dois e o jogo se espalha. Já mediram perda de até 25% em alguns jogos.', null, { k: 'tw', id: 'pmode' });
    else if (FASTP.test(pl) && p.kind === 'hyb') add('plan', 'warn', 'Plano de energia que não combina com o seu Intel', 'A Intel indica o plano Equilibrado com o modo "Melhor desempenho" em processadores com dois tipos de núcleo. A diferença costuma ser pequena.', null, { k: 'tw', id: 'pmode' });
    else if (ov === EFF && !FASTP.test(pl)) add('plan', 'bad', 'Modo de energia em "Melhor eficiência"', 'O Windows está segurando o processador para gastar menos.', null, { k: 'tw', id: p.power });
    else if (pl) add('plan', 'ok', 'Plano de energia sem problema', null);
    // gravação
    if (f.steam && f.steam.mode === 1) add('steam', 'bad', 'A Steam está gravando tudo em segundo plano', 'Em um teste com o CS2, isso tirou perto de 6% dos quadros.', 'Na Steam: Steam, Configurações, Gravação de jogo, e marque "Gravação desligada" ou "Gravar manualmente".', { k: 'go', id: 'steam', t: 'Abrir a Steam' });
    else if (f.steam && f.steam.inst) add('steam', 'ok', 'A Steam não está gravando em segundo plano', null);
    if (f.dvr === 1) add('dvr', 'bad', 'O Windows está gravando os seus jogos em segundo plano', 'A Game Bar guarda os últimos minutos o tempo todo, e isso ocupa a placa de vídeo e o disco.', null, { k: 'tw', id: 'bgrec' });
    else if (f.dvr === 0) add('dvr', 'ok', 'O Windows não está gravando em segundo plano', null);
    if (p.gv === 'nv') { if (f.nv === 1) add('nv', 'warn', 'O Replay Instantâneo da NVIDIA está ligado', 'Ele grava o tempo todo. O custo é menor que o dos outros, perto de 2%, mas existe. Se você usa para salvar jogadas, pode valer a pena deixar.', 'Aperte Alt+Z e desligue o Replay Instantâneo.'); else if (f.nv === 0) add('nv', 'ok', 'Replay Instantâneo da NVIDIA desligado', null);
      add('filter', 'ask', 'Filtros da NVIDIA dentro do jogo', 'Nitidez, cor e outros filtros costumam tirar de 3 a 10% dos quadros. O driver não deixa o programa ver se há algum ligado.', 'Com o jogo aberto, aperte Alt+F3. Se aparecer algum filtro, remova.'); }
    if (p.gv === 'amd') add('amd', 'ask', 'Opções do AMD Adrenalin', 'O Radeon Chill segura os quadros quando você para de se mexer, e o Radeon Boost borra a imagem quando você vira. O driver não deixa o programa ver se estão ligados.', 'No Adrenalin, em Jogos, Gráficos: desligue Chill, Boost, Enhanced Sync e a sincronização vertical, e deixe a filtragem de textura em Desempenho. Se usa o Instant Replay, ele também grava o tempo todo.');
    // monitor
    const low = [].concat(f.mons || []).filter(m => m && m.low); if (low.length) add('hz', 'bad', low.length === 1 ? ['O monitor está em {0} Hz e aceita {1} Hz', low[0].cur, low[0].max] : ['{0} monitores estão abaixo da taxa máxima', low.length], 'O jogo pode fazer 300 quadros, mas você só vê o que a tela mostra.', null, { k: 'go', id: 'mon', t: 'Mudar a taxa' });
    else if ([].concat(f.mons || []).length) add('hz', 'ok', 'Monitor na taxa máxima', null);
    // memória
    const m = f.mem || {};
    if (m.rated && m.run && m.run < m.rated * .97) add('xmp', 'bad', ['A memória roda a {0} MHz, mas foi feita para {1} MHz', m.run, m.rated], 'Em jogo que depende do processador, como CS2 e VALORANT, a diferença aparece, principalmente nos piores momentos.', 'Ligue o perfil XMP ou EXPO na BIOS. A aba BIOS mostra o caminho.', { k: 'go', id: 'bios', t: 'Ver como ligar' });
    if (m.mods === 1 && !p.lap) add('chan', 'warn', 'Só um pente de memória', 'Com dois pentes iguais, a memória trabalha em dobro. Dependendo do processador, isso rende até 25%.', 'Se for comprar, pegue um igual ao que você tem e use os slots que o manual da placa-mãe indica, normalmente o segundo e o quarto.');
    if (f.ram && f.ram.pct >= 85) add('ram', 'bad', ['A RAM está {0}% cheia', f.ram.pct], f.ram.top && f.ram.top.length ? ['Quando enche, o Windows usa o disco e o jogo engasga. Quem mais usa agora: {0}.', f.ram.top.map(x => `${x.n} (${x.mb >= 1024 ? (x.mb / 1024).toFixed(1) + ' GB' : x.mb + ' MB'})`).join(', ')] : 'Quando enche, o Windows usa o disco e o jogo engasga.', null, { k: 'close' });
    else if (f.ram) add('ram', 'ok', ['RAM com folga ({0}% em uso)', f.ram.pct], null);
    const hot = [].concat(f.cpu || []).filter(x => x.p >= 4); if (hot.length) add('cpu', hot.reduce((s, x) => s + x.p, 0) >= 12 ? 'bad' : 'warn', hot.length === 1 ? ['{0} está usando o processador agora', hot[0].n] : ['{0} programas estão usando o processador agora', hot.length], ['Medido por alguns segundos: {0}. Se continuar durante o jogo, ele perde essa parte.', hot.slice(0, 4).map(x => `${x.n} (${x.p}%)`).join(', ')], null, { k: 'close' });
    else if (f.cpu) add('cpu', 'ok', 'Nenhum programa pesando no processador agora', null);
    // placa no slot errado
    const w = f.pcie; if (w && !p.lap && w.max >= 8 && w.cur > 0 && w.cur <= w.max / 2) add('pcie', w.cur <= 4 ? 'bad' : 'warn', ['A placa de vídeo usa {0} das {1} vias que aceita', w.cur, w.max], w.cur <= 4 ? 'Com tão poucas vias, a placa espera pelos dados e o jogo perde quadros.' : 'A perda costuma ser pequena, mas pode ser sinal de placa mal encaixada ou no slot errado.', 'Com o PC desligado da tomada, encaixe de novo a placa no slot mais perto do processador. Em algumas placas-mãe, um SSD M.2 divide as vias com ela: veja no manual.');
    // mouse, só depois do teste
    if (f.hz) { if (f.hz >= 3000) add('mouse', f.hz >= 6000 ? 'bad' : 'warn', ['O mouse envia cerca de {0} sinais por segundo', f.hz], 'Cada sinal passa pelo processador. Em um teste pesado no CS2, os piores momentos caíram perto de 16% a 8000 Hz e 6% a 4000 Hz. Em processador fraco, dá para sentir.', 'No programa do mouse, use 1000 ou 2000 Hz.'); else add('mouse', 'ok', ['Mouse em cerca de {0} Hz', f.hz], 'Se o programa do mouse mostrar um número maior, vale o dele: o Windows às vezes junta sinais.'); }
    const R = { bad: 0, warn: 1, ask: 2, ok: 3 }; return o.map((x, i) => [x, i]).sort((a, b) => R[a[0].lv] - R[b[0].lv] || a[1] - b[1]).map(x => x[0]);
  }
  // taxa do mouse a partir dos instantes (ms) de cada sinal. Usa o trecho mais rápido: ninguém mexe o mouse rápido o tempo todo.
  // O Windows marca o instante de milissegundo em milissegundo, então vários sinais com o mesmo instante são normais e contam
  const STEP = [125, 250, 500, 1000, 2000, 4000, 8000];
  function mouseHz(ts) {
    const t = [...ts].sort((a, b) => a - b); if (t.length < 60) return null; const W = 200; let best = 0, j = 0;
    for (let i = 0; i < t.length; i++) { while (t[i] - t[j] > W) j++; if (t[i] - t[0] >= W) best = Math.max(best, (i - j) / W * 1000); }
    if (!best) return null; return STEP.reduce((a, b) => Math.abs(Math.log(b / best)) < Math.abs(Math.log(a / best)) ? b : a);
  }

  // ---------- antes e depois ----------
  const num = s => { s = String(s).trim(); if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, ''); const n = parseFloat(s.replace(',', '.')); return n > 0 && n < 5000 ? Math.round(n * 10) / 10 : null; }, N = '(\\d+(?:[.,]\\d+)?)';
  // aceita a linha "[VProf] FPS: Avg=312.4, P1=143.2" do CS2 (uma ou várias) e resumos comuns, como "Average FPS: 312 / 1% Low: 140"
  function parseBench(text) {
    const s = String(text || '').slice(0, 2e5), o = [];
    for (const m of s.matchAll(new RegExp(`avg\\s*[=:]\\s*${N}[^\\n]*?\\bp1\\s*[=:]\\s*${N}`, 'gi'))) { const a = num(m[1]), l = num(m[2]); if (a && l && l <= a) o.push({ avg: a, low: l }); }
    if (o.length) return o.slice(-10);
    const A = s.match(new RegExp(`(?:average|avg\\.?|m[ée]dia|promedio)(?:\\s*fps)?\\s*[=:]?\\s*${N}`, 'i')) || s.match(new RegExp(`${N}\\s*(?:fps\\s*)?(?:average|avg|m[ée]dia)`, 'i')), L = s.match(new RegExp(`(?<![.,\\d])1\\s*%\\s*(?:low|lows|m[íi]nim[ao]|percentil[e]?)?(?:\\s*fps)?\\s*[=:]?\\s*${N}`, 'i')) || s.match(new RegExp(`\\bp1\\s*[=:]?\\s*${N}`, 'i'));
    const a = A && num(A[1]), l = L && num(L[1]); return a ? [{ avg: a, low: l && l <= a ? l : null }] : [];
  }
  const mean = l => l.reduce((s, x) => s + x, 0) / l.length, spread = l => l.length > 1 ? (Math.max(...l) - Math.min(...l)) / mean(l) * 100 : 0;
  // diferença só conta quando passa da variação normal entre rodadas iguais
  function compare(b, a) {
    const one = (k, base) => { const B = b.map(x => x[k]).filter(Boolean), A = a.map(x => x[k]).filter(Boolean); if (!B.length || !A.length) return null; const mb = mean(B), ma = mean(A), noise = Math.max(base, spread(B), spread(A)) + (Math.min(B.length, A.length) < 3 ? 2 : 0), d = (ma - mb) / mb * 100; return { b: Math.round(mb * 10) / 10, a: Math.round(ma * 10) / 10, d: Math.round(d * 10) / 10, noise: Math.round(noise * 10) / 10, v: Math.abs(d) <= noise ? 'same' : d > 0 ? 'up' : 'down' }; };
    const avg = one('avg', 2), low = one('low', 5); if (!avg) return null;
    const vs = [avg.v, low && low.v], v = vs.includes('up') && vs.includes('down') ? 'mix' : vs.includes('up') ? 'up' : vs.includes('down') ? 'down' : 'same';
    return { avg, low, v, few: Math.min(b.length, a.length) < 3 };
  }
  return { profile, cpuKind, plain, pack, avoid, fit, thieves, mouseHz, parseBench, compare, isD, isI };
});
