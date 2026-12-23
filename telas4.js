// telas4.js - telas da 1.4.3: Jogos (biblioteca e página do jogo), Inicialização, Conexão, vigia de ajustes e cor do programa.

// ---------- vigia de ajustes ----------
const _warn4 = renderWarn; renderWarn = function () {
  _warn4(); const w = S.watch, l = w && w.on ? w.gone.map(byId).filter(Boolean) : [], e = $('#warn'); if (!e || !l.length) return;
  e.insertAdjacentHTML('beforeend', `<div class="warn wat"><span class="bwi">${ico('refresh')}</span><span class="wtx"><b>${l.length === 1 ? '1 ajuste voltou ao normal' : tf('{0} ajustes voltaram ao normal', l.length)}</b><small>${w.win ? 'O Windows foi atualizado e isso costuma desfazer ajustes.' : 'Uma atualização, outro programa ou você mudou de volta.'}</small></span><button class="lnk" id="waver">Ver quais</button><button class="btn" id="wafix">${l.length === 1 ? 'Religar' : 'Religar todos'}</button></div>`); i18n(e);
};
const setWatch = w => { if (!w || !Array.isArray(w.gone)) return; S.watch = w; renderWarn(); if (page === 'cfg') redraw('cfg'); };
async function watchFix(btn) {
  await busy(btn, async () => { const r = await api.watchFix(); if (r.applied) setMine(r.applied); const bad = Object.entries(r.res || {}).filter(x => x[1]); setWatch(r); await refreshState(); if (bad.length) failList('Nem todos religaram', 'O resto já está ligado de novo.', bad.map(([i, e]) => ({ n: (byId(i) || {}).n || i, err: e }))); else toast('Tudo ligado de novo'); }); redraw(page);
}
async function watchSee() {
  const l = S.watch.gone.map(byId).filter(Boolean), m = ovl('', []);
  m.set(`<h3>Ajustes que voltaram ao normal</h3><p>Você ligou estes ajustes pelo programa, mas hoje eles estão desligados no Windows.</p><ul>${l.map(t => `<li><span>${esc(t.n)}</span></li>`).join('')}</ul>`, [{ t: 'Fechar', cls: 'alt', f: () => m.close() }, { t: 'Deixar assim', cls: 'alt', f: async () => { m.close(); const r = await api.watchForget(); if (r.applied) setMine(r.applied); setWatch(r); await refreshState(); redraw(page); toast('Certo, não aviso mais sobre eles'); } }, { t: l.length === 1 ? 'Religar' : 'Religar todos', f: () => { m.close(); watchFix($('#wafix')); } }]);
}

// ---------- Jogos ----------
const hrs = ms => { const m = Math.round(ms / 6e4); return m < 1 ? '' : m < 60 ? tf('{0} min', m) : tf('{0} h {1} min', Math.floor(m / 60), m % 60); };
const GPUN = () => /nvidia|geforce|rtx|gtx/i.test((S.sys || {}).gpu || '') ? 'nv' : /amd|radeon/i.test((S.sys || {}).gpu || '') ? 'amd' : '';
// opções de dentro do jogo que mais mexem em quadros e atraso. [título, explicação]
const T_VS = ['V-Sync desligado', 'Ele segura os quadros e soma atraso no mouse.'], T_RX = ['NVIDIA Reflex em "Ligado + Boost"', 'Corta a fila entre processador e placa de vídeo. Vale mais que o modo de latência baixa do driver.'], T_FS = ['Tela cheia, na resolução do monitor', 'Janela sem bordas pode somar atraso em alguns PCs.'];
const GUIDE = [
  [/fortnite/i, [['Modo de renderização: Desempenho', 'É o que mais aumenta os quadros no Fortnite. O jogo fica com visual mais simples.'], T_RX, T_VS, ['Sombras e iluminação global desligadas', 'São os itens que mais pesam quando muita gente constrói perto.'], ['Limite de quadros: a taxa do seu monitor ou um pouco acima', 'Sem limite, a placa trabalha no máximo e a partida oscila mais.']]],
  [/valorant/i, [['Renderização multithread ligada', 'Usa mais núcleos do processador. Costuma ser o maior ganho em PCs com 4 núcleos ou mais.'], T_RX, T_VS, ['Materiais, texturas e detalhes no baixo', 'O jogo já é leve; no baixo a imagem também fica mais limpa.'], ['Limite de quadros só nos menus e em segundo plano', 'A placa descansa fora da partida sem perder nada nela.']]],
  [/apex legends/i, [T_RX, T_VS, ['Orçamento de textura de acordo com a memória da placa', 'Passar do que a placa tem causa engasgos.'], ['Sombras, efeitos e ragdolls no baixo', 'É o que mais pesa no meio das lutas.']]],
  [/league of legends/i, [['Limite de quadros em 144 ou 240', 'Sem limite, o jogo gasta mais e pode ficar menos estável.'], T_VS, ['Sombras desligadas', 'O maior ganho nas lutas de equipe, principalmente em PC mais antigo.']]],
  [/rocket league/i, [T_VS, ['Limite de quadros sem limite ou bem acima do monitor', 'Quanto mais quadros, menor o atraso do controle.'], ['Desfoque de movimento e clima desligados', 'A bola fica mais fácil de seguir.']]],
  [/rainbow six|siege/i, [T_RX, T_VS, ['Escala de renderização em 100%', 'Abaixo disso, os inimigos longe ficam borrados.'], ['Sombras e reflexos no baixo ou médio', 'Sombras muito baixas escondem a sombra dos inimigos.']]],
  [/pubg/i, [T_VS, ['Escala de renderização em 100', 'Mexer nela borra quem está longe.'], ['Sombras, efeitos e vegetação no muito baixo', 'Mais quadros e menos lugar para alguém se esconder.'], ['Texturas e anti-aliasing no médio ou alto', 'Pesam pouco e ajudam a enxergar de longe.']]],
  [/overwatch/i, [T_RX, T_VS, ['Escala de renderização fixa em 100%', 'No automático, a nitidez muda no meio da luta.'], ['Sombras e reflexos desligados', 'São os que mais pesam nas lutas de equipe.']]],
  [/ea sports fc|^fc ?2\d|fifa/i, [T_VS, ['Mechas de cabelo desligadas', 'É o item mais pesado e quase não aparece durante o jogo.'], ['Escala dinâmica de resolução desligada', 'Evita que a imagem borre em lances rápidos.']]],
  [/roblox/i, [['Qualidade gráfica no manual', 'No automático ela muda sozinha no meio do jogo.'], ['Taxa máxima de quadros igual à do monitor', 'Fica nas configurações do próprio Roblox. O padrão é 60.']]],
  [/minecraft/i, [['Distância de renderização entre 8 e 12', 'É o que mais pesa no processador.'], T_VS, ['Máximo de quadros um pouco acima do monitor', 'Sem limite, a placa esquenta à toa.']]],
];
const GDEF = [T_VS, T_FS, ['Sombras primeiro, texturas por último', 'Sombras pesam muito e quase não ajudam. Texturas só pesam se a memória da placa encher.'], ['Reflex ou Anti-Lag ligado, se o jogo tiver', 'Corta a fila entre processador e placa de vídeo.']];
const gKey = () => S.gv && S.gv.startsWith('g:') ? S.gv.slice(2) : null, gOf = k => (S.lib || []).find(x => x.key === k);
const pgMode = PG.games;
PG.games = () => {
  if (S.gv === 'mode') return pgMode(); const k = gKey(); if (k && gOf(k)) return gamePage(gOf(k)); if (k) S.gv = null;
  const g = S.gm || { conf: { extra: [] } }, s = g.session, l = S.lib, stores = l ? ['Todos', ...new Set(l.map(x => x.store))] : [], f = S.lst && stores.includes(S.lst) ? S.lst : 'Todos';
  return head('game', 'Jogos', 'Clique em um jogo para abrir, ajustar e ver o que melhora ele', `<span class="lab"><button class="obtn" id="lbre" title="Procurar de novo" aria-label="Procurar de novo">${ico('refresh')}</button><button class="obtn" id="lbadd">${ico('plus')}Adicionar jogo</button></span>`)
    + `<div class="card gmb st ${s ? 'on' : ''}"><span class="ptile">${ico('bolt')}</span><div class="gmt"><b>${s ? (s.name ? tf('Modo Jogo ligado: {0}', esc(s.name)) : 'Modo Jogo ligado') : 'Modo Jogo'}</b><small>${s ? 'Tudo volta ao que era quando o jogo fechar.' : 'Energia no máximo e programas de fundo atrás do jogo, só enquanto você joga.'}</small></div><span class="lab"><span>Ligar sozinho quando um jogo abrir</span>${swi(g.conf.auto, 'data-gk="auto"')}</span><button class="btn alt sm" data-gv="mode">Configurar</button>${s ? '<button class="btn sm" id="gmgo">Desligar</button>' : ''}</div>`
    + (!l ? '<div class="big">Procurando seus jogos...</div>' : `<div class="opbar st gfl"><label class="osr">${ico('search')}<input id="lq" placeholder="Buscar jogo..." value="${esc(S.lq || '')}"></label><span class="osp"></span><div class="chips" style="margin:0">${stores.map(x => `<button class="chip ${x === f ? 'on' : ''}" data-lst="${esc(x)}">${esc(x)}<em>${x === 'Todos' ? l.length : l.filter(y => y.store === x).length}</em></button>`).join('')}</div></div><div class="lib" id="lib">${libHtml(f, (S.lq || '').toLowerCase())}</div>`);
};
const gRow = (t, d, c) => `<div class="srw"><div><b>${t}</b><small>${d}</small></div><div class="src">${c}</div></div>`;
function gamePage(x) {
  const i = S.gi && S.gi.key === x.key ? S.gi : null, c = S.cov && S.cov[x.key], s = S.gm && S.gm.session, isCs = x.app === '730', dk = (S.dsk || []).find(d => d.l.includes(x.drive)), size = (i && i.size) || x.size;
  const hdd = dk && /hdd/i.test(dk.m), low = i && i.total && i.free / i.total < .1, tips = (GUIDE.find(([r]) => r.test(x.n)) || [0, GDEF])[1].filter(t => t !== T_RX || GPUN() !== 'amd');
  const meta = [tg(x.store, '', 'grid4'), size > 5e7 ? tg(fmtG(size), 'n', 'disk') : '', x.last || (i && i.last) ? tg(tf('Jogado em {0}', new Date(Math.max(x.last, (i && i.last) || 0)).toLocaleDateString(LOC())), 'n', 'clock') : '', i && i.ms ? tg(tf('{0} de jogo', hrs(i.ms)), 'n', 'play') : ''].join('');
  const chks = [
    dk ? (hdd ? ['y', 'Está em um HD', 'Carrega devagar e pode engasgar ao trocar de área. Num SSD melhora bastante.'] : ['g', 'Está em um SSD', 'Bom para carregar rápido e sem engasgos.']) : null,
    i && i.total ? (low ? ['y', tf('Pouco espaço no disco {0}: {1} livres', x.drive, fmtG(i.free)), 'Com menos de 10% livre, atualizações do jogo falham e o SSD fica mais lento.'] : ['g', tf('{0} livres no disco {1}', fmtG(i.free), x.drive), 'Espaço de sobra para as atualizações do jogo.']) : null,
    S.tst ? (S.tst.ultimate === true || S.tst.power === true ? ['g', 'Plano de energia em desempenho', 'O processador não baixa o clock no meio da partida.'] : ['n', 'Plano de energia comum', 'O Modo Jogo troca só enquanto você joga.']) : null].filter(Boolean);
  return `<div class="opH st"><div class="opT"><button class="ibk" data-bk="games" title="Voltar" aria-label="Voltar">${ico('back')}</button><div><h1>${esc(x.n)}</h1><p class="mu">O que dá para fazer por este jogo</p></div></div></div>`
    + `<div class="bhero hx1 gph st"><span class="cv">${c ? `<img src="${c.u}" class="${c.kind === 'icon' ? 'ic' : ''}" alt="">` : `<b>${esc(x.n[0])}</b>`}</span><div class="bhx"><div class="meta">${meta}</div><h2>${s ? 'Modo Jogo ligado' : 'Jogue com o PC focado'}</h2><p>${s ? 'O PC já está preparado. Tudo volta ao que era quando o jogo fechar.' : 'O programa põe a energia no máximo, deixa navegadores e lojas atrás do jogo e abre ele. Ao fechar, tudo volta como estava.'}</p><div class="acts">${s ? `<button class="btn" data-gpl="0">${ico('play')}Abrir jogo</button>` : `<button class="btn" data-gpl="1">${ico('play')}Preparar e jogar</button><button class="obtn" data-gpl="0">Só abrir</button>`}<button class="obtn" id="gfold">${ico('folder')}Abrir pasta</button></div></div></div>`
    + `<div class="g2 mtop gpg"><div><div class="card sgr st"><h3 class="gh">Só para este jogo</h3>`
    + gRow('Reconhecer no Modo Jogo', i && !i.exe ? 'Escolha o .exe do jogo primeiro.' : 'O Modo Jogo automático liga quando este jogo abrir.', swi(i && i.know && !i.off, 'data-gmo'))
    + LGT.map(([id, t, d]) => gRow(t, d, swi(x.st && x.st[id], `data-gt="${id}"`))).join('')
    + `<div class="exe">${esc(x.exe || (S.giB ? 'Procurando o executável...' : 'Nenhum executável escolhido'))}</div><button class="btn alt sm" id="gexe">Trocar .exe</button></div></div>`
    + `<div>${isCs ? `<div class="card sgr st"><h3 class="gh">Dentro do jogo</h3><p class="sub1">A aba CS2 tem a autoexec, a mira e as opções de inicialização.</p><button class="btn alt sm" data-go="cs2" style="margin:12px 0 14px">Abrir a aba CS2</button></div>` : `<div class="card sgr st"><h3 class="gh">Dentro do jogo</h3><p class="sub1">O que mais mexe em quadros e atraso. Você muda no menu do próprio jogo.</p>${tips.map(([t, d]) => `<div class="gtp"><span class="gdt">${ico('check')}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>`}`
    + (chks.length ? `<div class="card sgr st mtop"><h3 class="gh">Neste PC</h3>${chks.map(([lv, t, d]) => `<div class="gtp"><span class="gdt ${lv}">${ico(lv === 'y' ? 'warn' : lv === 'g' ? 'check' : 'info')}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>` : '') + '</div></div>';
}
async function gameLoad(k) {
  if (S.giB === k || (S.gi && S.gi.key === k)) return; S.giB = k; const x = gOf(k); if (!x) return;
  const paint = i => { S.gi = { ...i, key: k }; if (gKey() === k) redraw('games'); };
  try { if (!x.exe) { const r = await api.libExe(k, false); if (r.ok) { x.exe = r.exe; x.st = r.st || x.st; } } const i = await api.libInfo(k); S.giB = null; if (i.ok) paint(i); if (!S.dsk) { const d = await api.diskList(); S.dsk = Array.isArray(d) ? d : []; if (gKey() === k) redraw('games'); } if (!S.tst) refreshState(); if (i.ok && !i.size) { x.size = await api.libSize(k); if (S.gi && S.gi.key === k) paint({ ...S.gi, size: x.size }); } } finally { S.giB = null; }
}

// ---------- Inicialização ----------
const STK = { ok: ['Pode desligar', 'g'], sync: ['Sincroniza arquivos', 'n'], drv: ['Som ou toque', 'y'], sec: ['Proteção', 'y'], ac: ['Anti-cheat', 'y'], me: ['Este programa', 'n'] };
const STW = { sec: 'Ele faz parte da proteção do PC. Desligado, você pode ficar sem aviso de vírus.', ac: 'O anti-cheat precisa abrir com o Windows. Desligado, o jogo pode pedir para reiniciar o PC antes de jogar.', drv: 'Ele cuida do som, do microfone ou do touchpad. Desligado, parte dessas funções pode parar.', sync: 'Seus arquivos param de sincronizar até você abrir o programa.' };
const stRow = e => `<div class="dvr str"><span class="ico" ${S.stic && S.stic[e.id] ? '' : 'data-n'}>${S.stic && S.stic[e.id] ? `<img src="${S.stic[e.id]}" alt="">` : `<b>${esc(e.n[0].toUpperCase())}</b>`}</span><div><b>${esc(e.n)}</b><small>${esc(e.p || (e.s === 'app' ? 'App da Microsoft Store' : e.raw || ''))}</small></div>${e.miss ? tg('Arquivo não existe mais', 'y') : STK[e.k] ? tg(...STK[e.k]) : ''}${e.adm && !S.admin ? tg('Pede administrador', 'n') : ''}${swi(e.on, `data-sts="${esc(e.id)}" aria-label="${esc(e.n)}"`)}</div>`;
const stList = () => { const q = (S.stq || '').toLowerCase(), l = S.sta.filter(e => (e.n + ' ' + e.p).toLowerCase().includes(q)); return l.length ? `<div class="card sgr st np">${l.map(stRow).join('')}</div>` : '<div class="big">Nenhum programa encontrado.</div>'; };
const stSug = () => (S.sta || []).filter(e => e.on && e.k === 'ok' && !(e.adm && !S.admin));
PG.start = () => {
  const l = S.sta, on = l ? l.filter(e => e.on).length : 0, g = l ? stSug().length : 0;
  return head('power', 'Inicialização', 'Escolha o que abre junto com o Windows')
    + heroB('PROGRAMAS DA INICIALIZAÇÃO', 'O PC liga mais rápido com menos coisa abrindo', 'Desligar aqui não desinstala nada: o programa só deixa de abrir sozinho. É a mesma chave do Gerenciador de Tarefas.', l ? tg(on === 1 ? '1 abre com o Windows' : tf('{0} abrem com o Windows', on), '', 'power') + (g ? tg(g === 1 ? '1 pode ser desligado' : tf('{0} podem ser desligados', g), 'g', 'check') : '') : tg('Lendo...', 'n'), `${g ? '<button class="btn" id="stgo">Desligar os que não fazem falta</button>' : ''}<button class="obtn" id="stre">${ico('refresh')}Atualizar</button>`, 'power')
    + `<div class="opbar b2 st"><b class="obt">Todos os programas</b><label class="osr">${ico('search')}<input id="stq" placeholder="Buscar programa..." value="${esc(S.stq || '')}"></label></div><div id="stl">${S.staE ? `<div class="big">${esc(S.staE)}</div>` : l ? stList() : '<div class="big">Lendo os programas da inicialização...</div>'}</div>`;
};
async function staLoad(force) { if ((S.sta && !force) || S.staB) return; S.staB = 1; try { const r = await api.startList(); S.staE = r.ok ? '' : r.err; if (r.ok) S.sta = r.list; redraw('start'); if (r.ok) { S.stic = { ...S.stic, ...(await api.startIcons(S.sta.map(e => e.id))) }; redraw('start'); } } finally { S.staB = 0; } }
const staKeep = l => { const m = new Map(l.map(e => [e.id, e])), o = S.sta.map(e => m.get(e.id)).filter(Boolean); S.sta = o.concat(l.filter(e => !S.sta.some(x => x.id === e.id))); }; // mantém a ordem na tela: nada pula de lugar ao clicar
async function staSet(id, el) {
  const e = S.sta.find(x => x.id === id), want = !e.on; if (e.adm && !needAdm()) return; if (!want && STW[e.k] && !(await modal({ title: tf('Desligar {0}?', esc(e.n)), html: `<p>${STW[e.k]}</p>`, ok: 'Desligar', danger: e.k !== 'sync' }))) return;
  el.classList.add('ld'); const r = await api.startSet(id, want); if (r.list) staKeep(r.list); say(r, want ? 'Vai abrir com o Windows' : 'Não abre mais com o Windows'); redraw('start');
}
async function staMany() {
  const l = stSug(), ids = await modal({ title: 'Desligar da inicialização', html: `<p>Estes programas só precisam abrir quando você for usar. Desmarque os que quer manter.</p>${l.map(e => `<label class="rkp"><input type="checkbox" data-stm="${esc(e.id)}" checked><span><b>${esc(e.n)}</b><small>${esc(e.p)}</small></span></label>`).join('')}`, ok: 'Desligar marcados', get: m => { const x = [...m.querySelectorAll('[data-stm]:checked')].map(i => i.dataset.stm); return x.length ? x : (toast('Marque ao menos um programa.', 'err'), null); } });
  if (!ids) return; let ok = 0; await busy($('#stgo'), async () => { for (const i of ids) { const r = await api.startSet(i, false); if (r.list) staKeep(r.list); if (r.ok) ok++; } }); toast(ok === ids.length ? (ok === 1 ? '1 programa desligado' : tf('{0} programas desligados', ok)) : tf('{0} de {1} desligados', ok, ids.length), ok < ids.length ? 'err' : ''); redraw('start');
}

// ---------- Conexão ----------
const NV = {
  ok: ['Sua conexão está boa', 'Ping estável e sem perda. Se o jogo travar, o motivo não é a internet: olhe quadros e temperatura.', 'g', []],
  wifi: ['O problema está no seu Wi-Fi', 'A oscilação já começa entre o PC e o roteador, antes de chegar à internet.', 'y', ['Use cabo de rede para jogar. É o que mais resolve.', 'Sem cabo: rede de 5 GHz, roteador perto e sem parede no meio.', 'Desligue o Bluetooth do PC para testar: ele divide a mesma faixa do Wi-Fi de 2,4 GHz.']],
  local: ['O problema está dentro da sua casa', 'A oscilação já começa entre o PC e o roteador.', 'y', ['Troque o cabo de rede e a porta do roteador.', 'Reinicie o roteador.', 'Veja se outro aparelho da casa está baixando ou enviando arquivos.']],
  isp: ['O problema está no provedor', 'Até o roteador está tudo certo. A oscilação começa depois dele.', 'y', ['Teste de novo com ninguém mais usando a internet. Se melhorar, é a sua banda que está cheia.', 'Se continuar, mande este resultado para o suporte do provedor.', 'Teste em outro horário: se só piora à noite, é a rede do provedor lotada.']],
  route: ['O problema está no caminho até o jogo', 'Sua internet está boa, mas a rota até os servidores do jogo oscila.', 'y', ['Costuma passar sozinho em algumas horas.', 'Se acontece todo dia, peça ao provedor para ver a rota até os servidores.']],
  mixed: ['Só uma parte oscilou', 'Pode ter sido passageiro. Rode o teste longo para ter certeza.', '', []],
  nonet: ['Sem resposta da internet', 'O roteador responde, mas nada depois dele.', 'y', ['Reinicie o modem e o roteador.', 'Se já reiniciou e não voltou, fale com o provedor.']],
  noping: ['Sua rede bloqueia este teste', 'A internet funciona, mas nenhum servidor respondeu ao ping. Assim não dá para medir a oscilação.', 'y', ['Costuma ser VPN, firewall, antivírus ou rede de escola e empresa.', 'Desligue a VPN, se usar uma, e teste de novo.']],
  off: ['Sem conexão', 'O PC não encontrou o roteador nem a internet.', 'y', ['Confira o cabo ou o Wi-Fi.']],
};
const NN = r => ({ gw: 'Seu roteador', cf: 'Internet (Cloudflare)', gg: 'Internet (Google)', fn: 'Fortnite (Brasil)', val: 'VALORANT (São Paulo)', ...(r && r.pop ? { [Object.keys(r.s || {}).find(k => k.startsWith('cs2:')) || 'x']: `CS2 (${tr(r.pop)})` } : {}) }), NO = ['gw', 'cf', 'gg', 'cs2', 'val', 'fn'], nIx = k => NO.indexOf(k.split(':')[0]);
const NC = { gw: 'c0', cf: 'c1', cs2: 'c2', val: 'c4', fn: 'c3' };
function netGraph() {
  const d = S.nd || {}, ks = Object.keys(d).filter(k => NC[k.split(':')[0]]).sort((a, b) => nIx(a) - nIx(b)); if (!ks.length) return ''; const W = 760, H = 170, n = 75, all = ks.flatMap(k => d[k].slice(-n)).filter(v => v >= 0), top = Math.max(40, Math.ceil(Math.max(...all, 1) / 20) * 20);
  const nk = k => k === 'val' ? 38 : n, y = v => H - 8 - v / top * (H - 22), ln = k => { let p = '', pen = false; d[k].slice(-nk(k)).forEach((v, i) => { if (v < 0) { pen = false; return; } p += `${pen ? 'L' : 'M'}${(i / (nk(k) - 1) * W).toFixed(1)} ${y(v).toFixed(1)}`; pen = true; }); return `<path class="${NC[k.split(':')[0]]}" d="${p}"/>`; };
  return `<div class="ngr"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${[.25, .5, .75, 1].map(f => `<line x1="0" x2="${W}" y1="${y(top * f)}" y2="${y(top * f)}"/>`).join('')}${ks.map(ln).join('')}</svg><span class="ngm">${top} ms</span></div><div class="ngl">${ks.map(k => `<span class="${NC[k.split(':')[0]]}"><i></i>${k.startsWith('cs2') ? 'CS2' : NN()[k]}<b>${(v => v == null ? '—' : v < 0 ? 'perdeu' : v + ' ms')(d[k].at(-1))}</b></span>`).join('')}</div>`;
}
const nGood = (k, x) => x.dead ? '' : x.loss >= 2 || x.jit > (k === 'gw' ? 6 : 13) ? 'y' : 'g';
PG.net = () => {
  const r = S.nr, run = S.nrun, v = r && NV[r.code], N = NN(r), ms = x => dcm(x);
  return head('wifi', 'Conexão', 'Descubra se o lag vem da sua casa, do provedor ou do servidor')
    + (run || !r ? heroB('TESTE DE CONEXÃO', run ? (run.st === 'find' ? 'Procurando os servidores mais perto...' : 'Medindo a sua conexão...') : 'De onde vem o seu lag?', run ? 'Deixe a internet como você usa ao jogar. Pode continuar usando o PC.' : 'O programa mede ping, oscilação e perda de pacotes até o roteador, a internet e os servidores do CS2, do VALORANT e do Fortnite. O teste não baixa o ping: ele mostra onde está o problema.', run ? `<div class="prog npg"><i style="width:${run.rounds ? Math.round(run.i / run.rounds * 100) : 3}%"></i></div>` : '', run ? '<button class="btn alt" id="nstop">Parar</button>' : `<button class="btn" data-ngo="0">${ico('play')}Testar agora</button><button class="obtn" data-ngo="1">Teste longo (2 min)</button>`, 'wifi')
      : `<div class="bhero hx1 nvd ${v[2]} st"><div class="bhx"><div class="meta">${tg(when(r.t), 'n', 'clock')}${r.gw && r.gw.name ? tg(`${esc(r.gw.name)}${r.gw.speed ? ', ' + esc(r.gw.speed) : ''}`, 'n', r.gw.wifi ? 'wifi' : 'net') : ''}</div><h2>${v[0]}</h2><p>${v[1]}</p>${v[3].length ? `<ul class="ntp">${v[3].map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<div class="acts"><button class="btn" data-ngo="0">${ico('refresh')}Testar de novo</button><button class="obtn" data-ngo="1">Teste longo (2 min)</button></div></div><span class="ptile nvi">${ico(v[2] === 'g' ? 'check' : v[2] ? 'warn' : 'info')}</span></div>`)
    + `<div id="ngb">${run || S.nd ? `<div class="card sgr st mtop"><h3 class="gh">Ping ao vivo</h3>${netGraph() || '<p class="sub1" style="padding-bottom:14px">Esperando a primeira resposta...</p>'}</div>` : ''}</div>`
    + (r && !run ? `<div class="card sgr st mtop"><h3 class="gh">Resultado por trecho</h3><div class="ntb"><div class="nth"><span>Trecho</span><span>Ping</span><span>Oscilação</span><span>Perda</span><span></span></div>${Object.entries(r.s).sort((a, b) => nIx(a[0]) - nIx(b[0])).map(([k, x]) => `<div class="ntr"><b>${N[k] || k}</b>${x.dead ? '<span class="nna">Não responde a este tipo de teste</span>' : `<span>${ms(x.avg)} ms</span><span>${ms(x.jit)} ms</span><span>${ms(x.loss)}%</span><span>${nGood(k, x) === 'g' ? tg('Estável', 'g') : tg('Oscilando', 'y')}</span>`}</div>`).join('')}</div>${r.s.val && !r.s.val.dead ? '<p class="sub1 nvn">O VALORANT é uma estimativa. A Riot não responde a este teste, então o programa mede a Amazon de São Paulo, empresa que hospeda a maioria dos servidores dela.</p>' : ''}</div>`
      + (r.near && r.near.length ? `<div class="card sgr st mtop"><h3 class="gh">Servidores do CS2 mais perto de você</h3><div class="nnr">${r.near.map((p, i) => `<span class="${i ? '' : 'on'}"><b>${p.ms} ms</b><small>${p.n}</small></span>`).join('')}</div></div>` : '') : '')
    + (S.nh && S.nh.length > 1 && !run ? acc('n:h', 'clock', 'Testes anteriores', S.nh.length === 1 ? '1 teste' : tf('{0} testes', S.nh.length), S.nh.slice().reverse().map(x => { const c = Object.entries(x.s).find(([k, y]) => k.startsWith('cs2') && !y.dead) || Object.entries(x.s).find(([k, y]) => k === 'cf' && !y.dead); return `<div class="dvr"><div><b>${NV[x.code][0]}</b><small>${when(x.t)}</small></div>${c ? tg(`${ms(c[1].avg)} ms`, 'n') + tg(tf('{0}% de perda', ms(c[1].loss)), c[1].loss >= 2 ? 'y' : 'n') : ''}</div>`; }).join('')) : '');
};
async function netGo(long) {
  if (S.nrun) return; S.nrun = { st: 'find' }; S.nd = {}; go('net'); $('#main').scrollTop = 0;
  const r = await api.netTest(long).catch(() => ({ ok: false })); S.nrun = null; if (r.ok) { S.nr = r.res; S.nd = r.d; S.nh = await api.netHist(); } else { S.nd = null; if (!r.cancel) toast(r.err || 'O teste falhou.', 'err'); } redraw('net');
}
const netTick = x => { if (!S.nrun) return; if (x.st === 'find') { S.nrun = { st: 'find' }; return; } const f = S.nrun.st !== 'run'; S.nrun = x; for (const [k, v] of Object.entries(x.last || {})) (S.nd[k] = S.nd[k] || []).push(...v); if (page !== 'net') return; if (f) return redraw('net'); const p = $('.npg i'), b = $('#ngb .card'); if (p) p.style.width = Math.round(x.i / x.rounds * 100) + '%'; if (b) { b.innerHTML = '<h3 class="gh">Ping ao vivo</h3>' + netGraph(); i18n(b); } };

// ---------- cor do programa ----------
const myCols = () => { try { const l = JSON.parse(localStorage.getItem('lbCols') || '[]'); return Array.isArray(l) ? l.filter(isHex).slice(0, 8) : []; } catch { return []; } }, setCols = l => { try { localStorage.setItem('lbCols', JSON.stringify(l.slice(0, 8))); } catch {} };
colorBox = () => {
  const cur = themeHex(S.theme), v = Math.round(rgb2hsv(hex2rgb(cur))[2] * 100), mine = myCols(), sw = (n, h, x = '') => `<button class="swc ${h === cur ? 'on' : ''}" title="${n}" aria-label="${n}" data-thx="${h}" style="background:${h}">${x}</button>`;
  return `<div class="srw col"><div><b>Cor do programa</b><small>Escolha uma pronta, arraste no círculo ou digite o código da cor.</small></div><div class="thm"><div class="wheel" id="wheel" style="filter:brightness(${Math.max(.35, v / 100)})"><div class="thumb" id="thumb"></div></div><div class="thr"><div class="sws">${SWS.map(([n, h]) => sw(n, h)).join('')}</div>
<label class="thl"><span>Brilho</span><input type="range" id="thv" min="30" max="100" value="${Math.max(30, v)}"></label>
<div class="thc"><label class="tpk" title="Abrir o seletor de cor"><input type="color" id="thp" value="${cur}"><i style="background:${cur}"></i></label><input class="inp" id="thx" maxlength="7" spellcheck="false" value="${cur}" aria-label="Código da cor"><button class="btn alt sm" id="thsv">Guardar cor</button><button class="btn alt sm" id="thr">Voltar para o roxo</button></div>
${mine.length ? `<div class="thy"><span class="sub1">Suas cores. Clique com o botão direito para apagar.</span><div class="sws">${mine.map(h => sw(h, h)).join('')}</div></div>` : ''}</div></div></div>`;
};
const setHex = (h, full) => { S.theme = { mode: S.theme.mode, hex: h }; applyTheme(S.theme); savePrefs(); syncBar(); if (full) return redraw('cfg'); thumbPos(); const a = $('#thx'), b = $('#thp'), c = $('.tpk i'); if (a && document.activeElement !== a) a.value = h; if (b) b.value = h; if (c) c.style.background = h; document.querySelectorAll('.swc').forEach(e => e.classList.toggle('on', e.dataset.thx === h)); };
colorDrag = h => setHex(h);

// ---------- navegação e cliques ----------
const _go4 = go; go = function (p) {
  if (S.lang !== S._lg) { S._lg = S.lang; document.documentElement.lang = LOC(); api.cfgSet({ lang: S.lang }).catch(() => {}); } // a bandeja e os avisos do Windows também mudam
  const r = _go4(p); if (p === 'games' && gKey()) gameLoad(gKey()).catch(() => {}); if (p === 'start') staLoad().catch(() => {});
  if (p === 'net' && !S.nh) api.netHist().then(l => { S.nh = Array.isArray(l) ? l : []; if (!S.nr && S.nh.length) S.nr = S.nh.at(-1); redraw('net'); }).catch(() => {}); return r;
};
const _ui4 = ui2Init; ui2Init = async function () { api.onWatch(setWatch); api.onNet(netTick); api.watchGet().then(setWatch).catch(() => {}); return _ui4(); };
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'stq') { S.stq = t.value; const l = $('#stl'); if (l && S.sta) l.innerHTML = stList(); }
  if (t.id === 'thv') { const [h, s] = rgb2hsv(hex2rgb(themeHex(S.theme))); $('#wheel').style.filter = `brightness(${Math.max(.35, t.value / 100)})`; setHex(toHex(hsv2rgb(h, s, t.value / 100))); }
  if (t.id === 'thp') setHex(t.value); if (t.id === 'thx') { const v = t.value.trim().replace(/^#?/, '#').toLowerCase(), f = /^#[0-9a-f]{3}$/.test(v) ? '#' + [...v.slice(1)].map(c => c + c).join('') : v; if (isHex(f)) setHex(f); }
});
document.addEventListener('contextmenu', e => { const s = e.target.closest('.thy .swc'); if (s) { e.preventDefault(); setCols(myCols().filter(h => h !== s.dataset.thx)); redraw('cfg'); } });
document.addEventListener('click', async e => {
  const c = s => e.target.closest(s); let el;
  if (el = c('#wafix')) return watchFix(el); if (c('#waver')) return watchSee();
  if (c('[data-waon]')) { setWatch(await api.watchSet(!(S.watch && S.watch.on))); return; }
  if (el = c('#wachk')) return busy(el, async () => { const r = await api.watchCheck(); setWatch(r); toast(r.gone.length ? (r.gone.length === 1 ? '1 ajuste voltou ao normal' : tf('{0} ajustes voltaram ao normal', r.gone.length)) : 'Todos os seus ajustes continuam ligados'); });
  if (el = c('#lbre')) { S.gi = null; return busy(el, async () => { await libLoad(true); toast(S.lib.length === 1 ? '1 jogo encontrado' : tf('{0} jogos encontrados', S.lib.length)); }); }
  const k = gKey();
  if (el = c('[data-gpl]')) { const b = el.dataset.gpl === '1'; return busy(el, async () => { const r = await api.libPlay(k, b); say(r, b ? 'PC pronto. Abrindo o jogo...' : 'Abrindo o jogo...'); }); }
  if (c('#gfold')) return api.libFolder(k);
  if (c('#gexe')) { const x = gOf(k), r = await api.libExe(k, true); if (r.ok) { x.exe = r.exe; x.st = r.st || {}; S.gi = null; return go('games'); } if (r.err) toast(r.err, 'err'); return; }
  if (el = c('[data-gmo]')) { const i = S.gi, on = !(i && i.know && !i.off), r = await api.libMode(k, on); if (say(r, on ? 'O Modo Jogo reconhece este jogo' : 'O Modo Jogo vai ignorar este jogo')) { S.gi = null; await gameLoad(k); } return; }
  if (el = c('[data-gt]')) { if (el.classList.contains('ld')) return; const x = gOf(k), i = el.dataset.gt; el.classList.add('ld'); const r = await api.libTweak(k, i, !(x.st && x.st[i])); if (r.st) x.st = r.st; if (r.ok) toast(x.st[i] ? 'Ajuste ativado' : 'Ajuste desativado'); else toast(r.err || 'Não foi possível aplicar.', 'err'); return redraw('games'); }
  if (el = c('[data-sts]')) return el.classList.contains('ld') ? 0 : staSet(el.dataset.sts, el); if (c('#stgo')) return staMany(); if (el = c('#stre')) return busy(el, () => staLoad(true));
  if (el = c('[data-ngo]')) return netGo(el.dataset.ngo === '1'); if (c('#nstop')) return api.netStop();
  if (el = c('[data-thx]')) return setHex(el.dataset.thx, true); if (c('#thsv')) { const h = themeHex(S.theme), l = myCols().filter(x => x !== h); setCols([h, ...l]); toast('Cor guardada'); return redraw('cfg'); }
});
gameModal = async key => { S.gv = 'g:' + key; go('games'); };
