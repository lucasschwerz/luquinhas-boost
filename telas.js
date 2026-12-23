// telas.js - telas da 1.4.0, com os componentes visuais da 1.3.3 (opH, bhero, csum, card, tw). A aba CS2 é a original.
Object.assign(IC, {
  power: 'M12 3v9M6.600 6.800a8 8 0 1 0 10.800 0', wifi: 'M2.500 9.500a14 14 0 0 1 19 0M5.800 13a9.300 9.300 0 0 1 12.400 0M9 16.400a4.500 4.500 0 0 1 6 0M12 19.800h.01',
  game: 'M7 7h10a5 5 0 0 1 5 5.5c0 3-1 5.5-3 5.5-1.6 0-2.4-2-3.5-2h-7c-1.1 0-1.9 2-3.5 2-2 0-3-2.5-3-5.5A5 5 0 0 1 7 7zM7.5 10v4M5.5 12h4M16 11h.01M18.5 13h.01', undo: 'M4 9h10a6 6 0 0 1 0 12h-3M4 9l4-4M4 9l4 4', check: 'M5 12.5l4.5 4.5L19 7.5',
  heart: 'M12 20S3.5 15 3.5 8.8A4.6 4.6 0 0 1 12 6.5a4.6 4.6 0 0 1 8.5 2.3C20.5 15 12 20 12 20zM6.5 12h3l1.5-3 2 5 1.5-2h3', tool: 'M14.5 6.5a4 4 0 0 0 5 5l-8.500 8.500a2.500 2.500 0 0 1-3.500-3.500L16 8M14.500 6.500L17 4a4 4 0 0 1 3 3l-2.500 2.500', mon: 'M3 5h18v11H3zM8 20h8M12 16v4', mouse: 'M12 3a6 6 0 0 0-6 6v6a6 6 0 0 0 12 0V9a6 6 0 0 0-6-6zM12 7v3', grid4: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', bt: 'M7 8l10 8-5 4V4l5 4L7 16', term: 'M4 5h16v14H4zM7.500 9.500l3 2.500-3 2.500M12.500 15H16',
});
const swi = (on, attr) => `<div class="sw ${on ? 'on' : ''}" role="switch" tabindex="0" aria-checked="${!!on}" ${attr}></div>`;
const head = (ic, t, d, right = '') => `<div class="opH st"><div class="opT"><span class="ptile">${ic === 'cs' ? '<span class="cs2i"></span>' : ico(ic)}</span><div><h1>${t}</h1><p class="mu">${d}</p></div></div>${right}</div>`;
const tg = (t, c = '', ic = '') => `<span class="tg2 ${c}">${ic ? ico(ic) : ''}<span>${t}</span></span>`;
const heroB = (kick, t, d, meta, acts, ic) => `<div class="bhero hx1 st"><div class="bhx"><span class="bkick"><i></i>${kick}</span><h2>${t}</h2><p>${d}</p>${meta ? `<div class="meta">${meta}</div>` : ''}<div class="acts">${acts}</div></div><div class="orb"><i></i><i></i><i></i><span class="oc">${ico(ic)}</span></div></div>`;
const osec = (ic, t, n, right = '') => `<div class="osec st"><span class="oh">${ico(ic)}${t}${n != null ? ` <em>${n}</em>` : ''}</span>${right}</div>`;
const say = (r, ok) => { toast(r && r.ok ? ok : (r && r.err) || 'Não foi possível concluir.', r && r.ok ? '' : 'err'); return r && r.ok; };

// ---------- menu ----------
const MENU = [
  ['GERAL', [['home', 'Início', 'home'], ['health', 'Análise do PC', 'heart'], ['cs2', 'CS2', 'cs'], ['val', 'VALORANT', 'va']]],
  ['DESEMPENHO', [['opt', 'Ajustes', 'bolt'], ['hw', 'Hardware', 'mon'], ['bios', 'BIOS', 'chip'], ['clean', 'Limpeza', 'trash'], ['games', 'Jogos', 'game']]],
  ['FERRAMENTAS', [['drivers', 'Drivers', 'refresh'], ['rest', 'Restaurar', 'undo'], ['start', 'Inicialização', 'power'], ['net', 'Conexão', 'wifi'], ['utils', 'Utilitários', 'tool'], ['apps', 'Aplicativos', 'grid4']]]];
renderNav = function () {
  const b = ([p, l, i]) => `<button class="nv" data-p="${p}">${i === 'cs' ? '<span class="cs2i"></span>' : i === 'va' ? '<span class="cs2i vali"></span>' : ico(i)}<span class="nl">${l}</span>${p === 'games' ? `<i class="nd" ${S.gm && S.gm.session ? '' : 'hidden'}></i>` : ''}</button>`;
  $('#nav').innerHTML = '<span id="pill"></span><span id="ind"></span>' + MENU.map(([t, l]) => `<span class="ng">${t}</span>` + l.map(b).join('')).join('') + `<div class="nbot">${b(['cfg', 'Configurações', 'sl'])}</div>`; i18n($('#nav'));
};

// ---------- nota da análise: 60% itens lidos do PC, 40% ajustes sem perda ----------
const GOOD = new Set(['xmp', 'channels', 'rebar', 'gamemode', 'power', 'secureboot', 'stability', 'hags']);
function score() {
  const r = S.hres; if (!r) return null; const k = r.items.filter(x => GOOD.has(x.id) && x.state !== 'unknown'), ok = k.filter(x => x.state === 'on').length;
  return { n: Math.round((k.length ? ok / k.length : 1) * 60 + lvl() * .4), ok, tot: k.length };
}
const sWord = n => n >= 85 ? ['Ótimo', 'g'] : n >= 60 ? ['Dá para melhorar', ''] : ['Pede atenção', 'y'];
const sText = n => n >= 85 ? 'Ótimo. Quase nada a melhorar.' : n >= 60 ? 'Bom, mas dá para melhorar.' : 'Pede atenção. Veja o que mudar.';
// medidor da nota: arco de 240 graus com o brilho em outra camada, marcas em volta e um ponto na ponta
const gauge = s => {
  const p = s ? s.n : 0, A = 'M15.36 70a40 40 0 1 1 69.28 0', T = Array.from({ length: 25 }, (_, i) => `<line x1="50" y1="${i % 6 ? 1.6 : .2}" x2="50" y2="4" transform="rotate(${-120 + i * 10} 50 50)" ${s && i / 24 * 100 <= p + .01 ? `data-gt1 style="transition-delay:${i * 38}ms"` : ''}/>`).join('');
  return `<div class="gg2 ${s ? '' : 'off'}" style="--p:${p / 100}"><svg viewBox="0 0 100 100"><defs><linearGradient id="ggr" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="g1"/><stop offset="1" class="g2s"/></linearGradient></defs><g class="tk">${T}</g><path class="tr0" d="${A}"/>${p ? `<path class="gl" pathLength="100" d="${A}" data-gv="${100 - p}" style="stroke-dashoffset:100"/><path class="vl" pathLength="100" d="${A}" data-gv="${100 - p}" style="stroke-dashoffset:100"/><g class="hd" data-gn="${-120 + p * 2.4}" style="transform:rotate(-120deg)"><circle cx="50" cy="10" r="2.6"/></g>` : ''}</svg><b>${s ? s.n : ico('heart')}</b>${s ? '<small>de 100</small>' : ''}</div>`;
};
const playG = () => requestAnimationFrame(() => requestAnimationFrame(() => { document.querySelectorAll('[data-gv]').forEach(e => { e.style.strokeDashoffset = e.dataset.gv; }); document.querySelectorAll('[data-gn]').forEach(e => { e.style.transform = `rotate(${e.dataset.gn}deg)`; }); document.querySelectorAll('[data-gt1]').forEach(e => e.classList.add('on')); document.querySelectorAll('[data-ring]').forEach(e => { e.style.strokeDashoffset = 264 * (1 - e.dataset.ring / 100); }); }));
const rgc = (p, inner) => `<div class="rgc" style="--p:${p / 100}"><svg viewBox="0 0 100 100"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" data-ring="${p}"/></svg><b>${inner}</b></div>`;

// ---------- Início ----------
PG.home = () => {
  const s = S.sys || {}, L = liveS(), la = L.last || {}, ram = Math.round(parseFloat(s.ram) || 0), sc = score(), g = S.gm, ses = g && g.session, n = lvlSet().filter(t => S.tst && S.tst[t.id] !== true).length;
  const cards = [['cpu', 'chip', 'CPU', s.cpu || '—', s.pcores ? tf('{0} NÚCLEOS', s.pcores) : ''], ['gpu', 'gpu', 'GPU', s.gpu || '—', s.vram ? s.vram + ' GB' : ''], ['ram', 'ram', 'RAM', ram + ' GB' + (s.memMHz ? ' · ' + s.memMHz + ' MHz' : ''), s.memType || ''], ['disk', 'disk', 'DISCO', s.disk || '—', (s.dtype || '').toUpperCase()]];
  const lc = S.lastClean ? new Date(S.lastClean).toLocaleDateString(LOC()) : null;
  return `<div class="opH st"><div><h1><span>E aí,</span> <span class="gr">${esc(S.nick || S.user)}</span></h1><p class="mu">Escolha por onde começar. Nada muda sem você confirmar.</p></div>${tg(S.admin ? 'Administrador' : 'Modo padrão', S.admin ? 'g' : 'n', 'shield')}</div>
<div class="a3"><div class="card bl act st">${rgc(lvl(), lvl() + '%')}<h3>Otimizar o PC</h3><p class="sub1">${n ? tf('{0} ajustes recomendados esperando você conferir.', n) : 'Os recomendados já estão ativos.'}</p><button class="btn" id="rec">${ico('bolt')}Ver e ativar</button></div>
<div class="card bl act st"><div class="big1"><span class="ptile">${ico('trash')}</span></div><h3>Limpar o PC</h3><p class="sub1">${lc ? tf('Última limpeza em {0}.', lc) : 'Libere espaço apagando temporários e caches.'}</p><button class="btn" data-go="clean">Escolher o que limpar</button></div>
<div class="card bl act st">${gauge(sc)}<h3>Análise do PC</h3><p class="sub1">${sc ? sText(sc.n) : 'Veja o que o seu PC ainda pode render.'}</p><button class="btn" id="gohealth">${sc ? 'Analisar de novo' : 'Analisar agora'}</button></div></div>
<div class="mgrid">${cards.map(([k, ic, t, name, tag]) => `<div class="card st mc" style="--mc:${LV_COL[k]}"><div class="mh"><span class="mk">${ico(ic)}${t}</span><b class="mv" data-lv="${k}">${la[k] != null ? la[k] : 0}%</b></div><div class="mrow"><div class="mnm" title="${esc(name)}">${esc(name)}</div>${tag ? `<span class="mt">${esc(tag)}</span>` : ''}</div><svg class="spk" viewBox="0 0 240 40" preserveAspectRatio="none"><path data-sp="${k}" d="${sparkD(L[k])}"/></svg></div>`).join('')}</div>
<div class="card bl strip st"><span class="ptile">${ico('game')}</span><div><b>${ses ? (ses.name ? tf('Modo Jogo ligado: {0}', esc(ses.name)) : 'Modo Jogo ligado') : 'Modo Jogo'}</b><span class="sub1">${ses ? 'Tudo volta ao normal quando o jogo fechar.' : 'Prepara o PC quando o jogo abre e devolve tudo quando ele fecha.'}</span></div><span class="lab"><span>Ligar com o jogo</span>${swi(g && g.conf.auto, 'data-gk="auto"')}</span><button class="btn alt sm" data-go="games">Abrir</button></div>
<div class="card st hinf"><div><small>SISTEMA OPERACIONAL</small><b>${esc(s.os || 'Windows')}</b></div><div><small>VERSÃO</small><b>${esc(s.dver || s.ver || '—')}</b></div><div><small>TEMPO LIGADO</small><b id="upt">${fmtUp(upNow())}</b></div><div><small>ESPAÇO NO DISCO</small><b>${s.size ? s.size + ' GB' : '—'}</b></div></div>`;
};
paintLive = function () {
  const L = liveS(), d = L.last; if (!d || (page !== 'home' && page !== 'hw')) return;
  for (const k of ['cpu', 'gpu', 'ram', 'disk']) { const e = $(`[data-lv="${k}"]`), p = $(`[data-sp="${k}"]`), f = $(`[data-sf="${k}"]`); if (e) e.textContent = d[k] + '%'; if (p) p.setAttribute('d', sparkD(L[k])); if (f) f.setAttribute('d', sparkD(L[k]) + 'L240,40L0,40Z'); }
  const u = $('#upt'); if (u) u.textContent = fmtUp(upNow());
};

// ---------- Análise do PC ----------
const _hr0 = hRender;
PG.health = () => {
  const st = S.hscan ? ['run', 'Analisando...'] : S.hres ? ['ok', 'Análise concluída'] : ['idle', 'Pronto para analisar'], sc = score();
  return head('heart', 'Análise do PC', 'Lê o seu PC e mostra o que ainda dá para melhorar', `<span class="stp ${st[0]}" id="hst"><i></i>${st[1]}</span>`)
    + `<div class="bhero hx1 st"><div class="bhx"><span class="bkick"><i></i>${sc ? 'RESULTADO' : 'MEMÓRIA, PLACA DE VÍDEO, WINDOWS E ERROS'}</span><h2>${sc ? tf('Nota {0} de 100', sc.n) : 'Descubra o que o seu PC precisa'}</h2><p>${sc ? 'A nota junta o que o Windows informa sobre o seu hardware (60%) e os ajustes recomendados ativos (40%).' : 'A análise só lê. Depois você escolhe o que quer mudar, item por item.'}</p><div class="acts"><button class="btn" id="hscan">${ico('play')}${S.hres ? 'Analisar de novo' : 'Iniciar análise'}</button>${tg('Não muda nada sozinha', 'n', 'shield')}</div></div>${sc ? gauge(sc) : `<div class="orb"><i></i><i></i><i></i><span class="oc">${ico('heart')}</span></div>`}</div>
<div id="hbody">${S.hscan ? '<div class="card"><p id="hp" class="mu">Iniciando...</p><div class="prog"><i id="hpb"></i></div></div>' : ''}</div>`;
};
hRender = function () {
  _hr0(); const b = $('#hbody'), r = S.hres; if (!b || !r) return;
  const bad = r.items.filter(x => x.state === 'off' && x.adv && x.id !== 'memint' && x.id !== 'faststart'), tw = lvlSet().filter(t => S.tst && S.tst[t.id] !== true);
  const h = osec('star', 'O QUE DÁ PARA MELHORAR', bad.length + (tw.length ? 1 : 0)) + (bad.length || tw.length ? `<div class="vfl">${tw.length ? `<div class="vf bad st"><span>${ico('bolt')}</span><b>${tf('{0} ajustes recomendados desligados', tw.length)}</b><button class="btn sm" id="rec">Ver e ativar</button><small>${tw.slice(0, 4).map(t => esc(t.n)).join(', ')}${tw.length > 4 ? '...' : ''}</small></div>` : ''}${bad.map(x => `<div class="vf bad st"><span>${ico('warn')}</span><b>${esc(x.title)}</b><span></span><small>${esc(x.ev)} <span class="pt">${esc(x.adv)}</span></small></div>`).join('')}</div>` : `<div class="vfl"><div class="vf ok"><span>${ico('check')}</span><b>Nada urgente encontrado</b><span></span><small>O que o Windows consegue informar está em ordem.</small></div></div>`) + '<div style="height:14px"></div>';
  b.insertAdjacentHTML('afterbegin', h); i18n(b);
};

// ---------- Hardware ----------
const HWT = [['gpu', 'GPU', 'gpu', LV_COL.gpu], ['cpu', 'CPU', 'chip', LV_COL.cpu], ['ram', 'RAM', 'ram', LV_COL.ram], ['input', 'Mouse e teclado', 'mouse', '244,114,182'], ['disk', 'Armazenamento', 'disk', LV_COL.disk], ['timer', 'Timer', 'clock', '34,211,238']];
let afterTw, hwGrid, restLoad; // definidas em telas2.js
let gpT = null;
function gpuPoll() { clearInterval(gpT); if (page !== 'hw' || S.hwt !== 'gpu') return; const f = async () => { if (page !== 'hw' || S.hwt !== 'gpu') return clearInterval(gpT); if (document.hidden || !document.hasFocus()) return; const g = await api.gpuInfo(); if (!g.ok) { clearInterval(gpT); return; } const a = $('#gt'), b = $('#gm'), c = $('#gd'); if (a) a.textContent = g.temp + ' °C'; if (b) b.textContent = `${(g.mem / 1024).toFixed(1).replace('.', DEC())} de ${(g.memT / 1024).toFixed(0)} GB`; const w = (i, v, s) => { const e = $('#' + i + 'b'), t = $('#' + i + 's'); if (e) e.style.width = Math.min(100, v) + '%'; if (t && s) t.textContent = s; }; const u = $('#gu'); if (u) u.textContent = g.use + '%'; w('gu', g.use, g.clk ? g.clk + ' MHz' : ''); w('gt', g.temp, g.temp < 75 ? 'Normal' : g.temp < 85 ? 'Quente' : 'Alta demais'); w('gm', g.mem / g.memT * 100, Math.round(g.mem / g.memT * 100) + '% usada'); if (c) c.textContent = g.drv; }; f(); gpT = setInterval(f, 3000); }

// ---------- BIOS ----------
const VD = { full: ['Pronto para FACEIT e Gamers Club', 'Tudo que as duas plataformas podem pedir está ligado.', 'g'], base: ['O básico está pronto', 'O que é exigido de todos está ligado. Parte dos jogadores também precisa dos itens que faltam abaixo.', ''], no: ['Falta ligar algo obrigatório', 'Do jeito que está, o anti-cheat pode não deixar você jogar.', 'y'], unknown: ['Não deu para confirmar tudo', 'Veja abaixo os itens marcados com "Não sei". Alguns só aparecem com o programa aberto como administrador.', 'n'] };
const biosLoad = async () => { S.bios = await api.biosGet(); if (!S.bios.items) S.bios = null; redraw('bios'); };

// ---------- Jogos ----------
const GI = [['power', 'bolt', 'Energia no máximo', 'O processador não baixa o clock durante a partida.', 'g', ''], ['bg', 'game', 'Dar a vez para o jogo', 'Navegadores, lojas e OneDrive ficam atrás do jogo. Nada é fechado; Discord e música não mudam.', 'g', ''], ['search', 'search', 'Pausar a busca', 'Evita leitura de disco. O menu Iniciar pode não achar arquivos novos até o jogo fechar.', 'y', 1], ['update', 'refresh', 'Pausar atualizações', 'O Windows Update espera você fechar o jogo.', 'y', 1]];
PG.games = () => {
  const g = S.gm || { conf: { extra: [] }, games: [] }, s = g.session, o = g.conf, l = S.lib, hid = S.auto && S.auto.background === false, stores = l ? ['Todos', ...new Set(l.map(x => x.store))] : [], f = S.lst && stores.includes(S.lst) ? S.lst : 'Todos', q = (S.lq || '').toLowerCase();
  const done = s ? [s.power && 'Energia no máximo', s.bg && s.bg.length > 0 && 'Programas de fundo atrás do jogo', s.svc && s.svc.includes('search') && 'Busca pausada', s.svc && s.svc.includes('update') && 'Atualizações pausadas'].filter(Boolean) : [];
  const SK = { power: 'O Windows não aceitou o plano de energia', search: 'Busca não pausada: falta administrador', update: 'Atualizações não pausadas: falta administrador' };
  return head('game', 'Jogos', 'Modo Jogo e a sua biblioteca, com ajustes para cada jogo', `<span class="stp ${s ? 'ok' : 'idle'}"><i></i>${s ? 'Modo Jogo ligado' : o.auto ? 'Esperando um jogo' : 'Modo Jogo desligado'}</span>`)
    + heroB('MODO JOGO', s ? (s.stuck ? 'Falta devolver uma configuração' : s.name ? esc(s.name) : 'Ligado, esperando o jogo') : 'O PC focado no jogo, só enquanto você joga', s ? 'Tudo volta ao que era quando o jogo fechar.' : 'Liga quando o jogo abre e devolve cada configuração quando ele fecha. Não mexe no processo nem nos arquivos do jogo.', s ? done.map(x => tg(x, 'g', 'check')).join('') + (s.skipped || []).map(k => tg(SK[k], 'y', 'warn')).join('') : '', `<button class="btn ${s ? 'alt' : ''}" id="gmgo">${ico(s ? 'undo' : 'play')}${s ? 'Desligar e devolver tudo' : 'Ativar só desta vez'}</button><span class="lab">${swi(o.auto, 'data-gk="auto"')}<span>Ligar sozinho quando eu abrir um jogo</span></span>`, 'game')
    + (o.auto && hid ? `<div class="binfo st" style="margin-top:12px"><span class="bwi">${ico('warn')}</span><div class="bit"><b>O programa fecha junto com a janela</b><p>Assim o Modo Jogo não funciona.</p></div><button class="obtn" id="gmbg">Manter na bandeja</button></div>` : '')
    + `<div class="g4 mtop">${GI.map(([k, ic, n, d, lv, adm]) => `<div class="card itc st ${o[k] ? 'on' : ''}"><div class="t"><span class="ptile">${ico(ic)}</span><b>${n}</b></div><p>${d}</p><div class="f">${tg(adm && !g.admin ? 'Pede administrador' : RKN[lv], lv === 'g' ? 'g' : 'y')}${swi(o[k], `data-gk="${k}"`)}</div></div>`).join('')}</div>`
    + osec('grid4', 'BIBLIOTECA', l ? l.length : null, `<button class="obtn" id="lbadd">Adicionar jogo</button>`)
    + (!l ? '<div class="big">Procurando seus jogos...</div>' : `<div class="opbar st" style="margin-bottom:14px"><label class="osr">${ico('search')}<input id="lq" placeholder="Buscar jogo..." value="${esc(S.lq || '')}"></label><span class="osp"></span><div class="chips" style="margin:0">${stores.map(x => `<button class="chip ${x === f ? 'on' : ''}" data-lst="${x}">${x}</button>`).join('')}</div></div><div class="lib" id="lib">${libHtml(f, q)}</div>`);
};
const fmtG = b => b ? (b / 2 ** 30).toFixed(1).replace('.', DEC()) + ' GB' : '';
const libHtml = (f, q) => S.lib.filter(x => (f === 'Todos' || x.store === f) && x.n.toLowerCase().includes(q)).map(x => { const c = S.cov && S.cov[x.key], n = x.st ? Object.values(x.st).filter(Boolean).length : 0; return `<button class="gm" data-lg="${esc(x.key)}"><span class="cv">${c ? `<img src="${c.u}" class="${c.kind === 'icon' ? 'ic' : ''}" alt="">` : `<b>${esc(x.n[0])}</b>`}${n ? tg(n === 1 ? '1 ajuste' : n + ' ajustes') : ''}</span><span class="nm">${esc(x.n)}</span><small>${esc([x.store, fmtG(x.size)].filter(Boolean).join(' · '))}</small></button>`; }).join('') || '<div class="big">Nenhum jogo encontrado. Use Adicionar jogo para escolher um .exe.</div>';
async function libLoad(force) {
  if (S.libB) { await S.libB; if (!force) return; } const old = S.lib && !force; if (old && Date.now() - S.libT < (S.lib.length ? 60000 : 5000)) return; // relê de tempos em tempos: pode ter entrado um jogo novo
  let l; S.libB = api.libList().catch(() => null); l = await S.libB; S.libB = null; S.libT = Date.now(); if (old && (!Array.isArray(l) || JSON.stringify(l) === JSON.stringify(S.lib))) return; l = Array.isArray(l) ? l : []; S.lib = l; redraw('games'); redraw('val'); S.cov = S.cov || {};
  const k = S.lib.map(x => x.key).filter(x => !S.cov[x]); for (let i = 0; i < k.length; i += 8) { Object.assign(S.cov, await api.libCovers(k.slice(i, i + 8))); const e = $('#lib'); if (e) e.innerHTML = libHtml(S.lst || 'Todos', (S.lq || '').toLowerCase()); }  if (k.length && !S.gv) redraw('games'); // capas nos cartões da entrada
}
const LGT = [['fse', 'Tela cheia clássica', 'Desliga as "otimizações de tela inteira". Pode reduzir atraso em jogo antigo. No CS2 raramente muda algo, e o Alt+Tab fica mais lento.'], ['dpi', 'Ignorar a escala do Windows', 'O jogo desenha na resolução real quando o Windows usa 125% ou 150%. Se o texto ficar pequeno, desligue.'], ['gpu', 'Usar a placa mais forte', 'Força a placa dedicada em PCs que têm duas. Com uma só, não muda nada.']];
let gameModal = async function (key) {
  const x = S.lib.find(g => g.key === key); if (!x) return; const m = ovl('', []);
  const draw = () => { m.set(`<h3>${esc(x.n)}</h3><p class="mu sm">Estes ajustes valem só para este jogo e podem ser desfeitos quando quiser.</p><div class="exe">${esc(x.exe || 'Nenhum executável escolhido')}</div>${LGT.map(([i, t, d]) => `<div class="grow"><div><b>${t}</b><small>${d}</small></div>${swi(x.st && x.st[i], `data-lt="${i}"`)}</div>`).join('')}`, [{ t: 'Fechar', cls: 'alt', f: () => m.close() }, { t: 'Trocar .exe', cls: 'alt', f: () => exe(true) }, { t: 'Jogar', f: async () => { const r = await api.libPlay(key); if (r.ok) m.close(); else toast(r.err || 'Não foi possível abrir.', 'err'); } }]); };
  const exe = async pick => { const r = await api.libExe(key, pick); if (r.ok) { x.exe = r.exe; x.st = r.st || x.st; draw(); } else if (r.err) toast(r.err, 'err'); };
  draw(); if (!x.exe) exe(false);
  m.el.addEventListener('click', async e => { const s = e.target.closest('[data-lt]'); if (!s || s.classList.contains('ld')) return; s.classList.add('ld'); const i = s.dataset.lt, r = await api.libTweak(key, i, !(x.st && x.st[i])); if (r.st) x.st = r.st; if (r.ok) toast(x.st[i] ? 'Ajuste ativado' : 'Ajuste desativado'); else toast(r.err || 'Não foi possível aplicar.', 'err'); draw(); const l = $('#lib'); if (l) l.innerHTML = libHtml(S.lst || 'Todos', (S.lq || '').toLowerCase()); });
}

// ---------- Limpeza ----------
const HI = [['run', 'Executar', 'Comandos digitados em Win+R.'], ['typed', 'Endereços do Explorador', 'Caminhos digitados na barra do Explorador.'], ['search', 'Buscas no Explorador', 'Palavras pesquisadas nas pastas.'], ['dialogs', 'Janelas Abrir e Salvar', 'Últimas pastas usadas pelos programas.'], ['recent', 'Arquivos recentes', 'Lista de arquivos abertos. Os arquivos continuam no lugar.']];
const chk = (id, on, t, d, right, a) => `<div class="adr ${on ? 'on' : ''}" ${a}="${id}" role="checkbox" tabindex="0" aria-checked="${!!on}"><span class="cbx"></span><div><b>${t}</b>${d ? `<small>${d}</small>` : ''}</div>${right}</div>`;
const advLoad = async () => { const a = await api.advScan(); S.adv = Array.isArray(a) ? a : []; redraw('clean'); };

// ---------- navegação ----------
// redesenha a tela atual sem repetir a animação de entrada
function redraw(p) { if (page !== p) return; const m = $('#main'), y = m.scrollTop; go(p); m.scrollTop = y; document.querySelectorAll('#view .st').forEach(e => e.classList.add('np')); }
const _go2 = go; go = function (p) {
  const same = p === page, r = _go2(p); if (!same) $('#main').scrollTop = 0; playG();
  if (p === 'hw') { hwGrid(); liveOn(); paintLive(); gpuPoll(); if (S.hwt === 'timer' && !S.tmr) api.timerGet().then(t => { S.tmr = t; redraw('hw'); }).catch(() => {}); }
  if (p === 'bios' && !S.bios && !S.biosB) { S.biosB = 1; biosLoad().catch(() => {}).finally(() => { S.biosB = 0; }); }
  if (p === 'games') libLoad().catch(() => {}); if (p === 'rest') restLoad().catch(() => {});
  if (p === 'utils' && !S.dns && !S.dnsB) { S.dnsB = 1; api.dnsGet().then(d => { S.dns = d; redraw('utils'); }).catch(() => {}).finally(() => { S.dnsB = 0; }); }
  return r;
};
addEventListener('resize', () => moveInd(false));
const setGame = g => { if (!g || !g.conf) return; S.gm = g; const d = document.querySelector('.nd'); if (d) d.hidden = !g.session; redraw('games'); redraw('home'); };
const _ui0 = ui2Init; ui2Init = async function () {
  Object.assign(RISK, S.risk || {});
  api.onGame(g => { setGame(g); toast(g.session ? 'Modo Jogo ligado' : 'Modo Jogo desligado. Tudo voltou ao normal.'); });
  api.gameGet().then(setGame).catch(() => {}); return _ui0();
};
document.addEventListener('input', e => { if (e.target.id === 'lq') { S.lq = e.target.value; const l = $('#lib'); if (l) l.innerHTML = libHtml(S.lst || 'Todos', S.lq.toLowerCase()); } });
document.addEventListener('keydown', e => {
  if ((e.key === ' ' || e.key === 'Enter') && e.target.matches && e.target.matches('.adr,.sw[tabindex]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape') { const m = [...document.querySelectorAll('.mdl.on [data-mb="0"]')].pop(); if (m) m.click(); }
});
const tog = (s, k) => s.has(k) ? s.delete(k) : s.add(k);
document.addEventListener('click', async e => {
  const c = s => e.target.closest(s); let el;
  if (el = c('[data-hwt]')) { S.hwt = el.dataset.hwt; return go('hw'); }
  if (el = c('#bire')) { S.bios = null; return go('bios'); }
  if (el = c('#bigo')) { if (!S.admin) return toast('Abra o programa como administrador para usar isto.', 'err'); if (!(await modal({ title: 'Reiniciar direto na BIOS', html: '<p>O PC reinicia em 5 segundos e abre a tela da BIOS. <b>Salve seus arquivos e feche os programas antes.</b></p><p>Se usa BitLocker, tenha a chave de recuperação à mão antes de mudar TPM ou Secure Boot.</p>', ok: 'Reiniciar agora', danger: true }))) return; return say(await api.biosReboot(), 'Reiniciando em 5 segundos...'); }
  if (el = c('[data-gk]')) { const k = el.dataset.gk; return setGame(await api.gameSet({ [k]: !(S.gm && S.gm.conf[k]) })); }
  if (el = c('#gmgo')) { const on = !!(S.gm && S.gm.session); return busy(el, async () => { const r = await (on ? api.gameEnd() : api.gameStart()); if (on) toast(r.res && !r.res.ok ? 'Uma configuração não voltou. O programa vai tentar de novo; abrir como administrador ajuda.' : 'Modo Jogo desligado. Tudo voltou ao normal.', r.res && !r.res.ok ? 'err' : ''); else toast('Modo Jogo ligado'); setGame(r); }); }
  if (el = c('#gmbg')) { S.auto = await api.autoSet({ background: true }); return redraw('games'); }
  if (el = c('[data-lst]')) { S.lst = el.dataset.lst; return redraw('games'); }
  if (el = c('[data-lg]')) return gameModal(el.dataset.lg);
  if (el = c('#lbadd')) { const r = await api.libAdd(); if (r.ok) { const x = S.gm.conf.extra.filter(i => i.exe.toLowerCase() !== r.exe.toLowerCase()); setGame(await api.gameSet({ extra: [...x, { exe: r.exe, n: r.n }] })); await libLoad(true); toast('Jogo adicionado. O Modo Jogo também passa a reconhecer.'); } return; }
  if (el = c('[data-gu]')) return busy(el, async () => { if (say(await api.libUndo(el.dataset.gu), 'Ajustes do jogo desfeitos')) S.lib = null; S._rk = ''; await restLoad(); });
  if (el = c('[data-vu]')) return busy(el, async () => { say(await api.videoUndo(el.dataset.vu), 'Vídeo do CS2 de volta ao que era.'); S._rk = ''; await restLoad(); });
  if (el = c('[data-adv]')) { tog(S.advS, el.dataset.adv); return redraw('clean'); }
  if (el = c('[data-ramo]')) { S.ramo[el.dataset.ramo] = !S.ramo[el.dataset.ramo]; return redraw('clean'); }
  if (el = c('[data-hi1]')) { tog(S.hiS, el.dataset.hi1); return redraw('clean'); }
  if (el = c('#advgo')) { const w = S.adv.filter(i => S.advS.has(i.id) && i.y); if (w.length && !(await modal({ title: 'Confira antes de limpar', html: `<ul>${w.map(i => `<li><b>${esc(i.n)}</b><small>${esc(i.d)}</small></li>`).join('')}</ul>`, ok: 'Limpar mesmo assim' }))) return; return busy(el, async () => { const r = await api.advClean([...S.advS]); if (r.ok) { toast(tf('{0} liberados', fmtB(r.freed))); S.lastClean = Date.now(); } else say(r); await advLoad(); }); }
  if (el = c('#ramgo')) return busy(el, async () => { const r = await api.ramClean(S.ramo); toast(r.ok ? tf('{0} de memória liberados', fmtB(r.freed)) : r.err, r.ok ? '' : 'err'); });
  if (el = c('[data-dns]')) { const k = el.dataset.dns; if (S.dns && S.dns.cur === k) return; if (S.dns && S.dns.cur === 'custom' && !(await modal({ title: 'Você usa um DNS próprio', html: `<p>O DNS atual (${esc((S.dns.now || []).join(', '))}) foi configurado à mão. Anote se quiser voltar nele depois.</p>`, ok: 'Trocar' }))) return; return busy(el, async () => { const r = await api.dnsSet(k); if (r.name) S.dns = { ...r, ok: true }; say(r, 'DNS trocado'); redraw('utils'); }); }
});
