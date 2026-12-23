// telas5.js - 1.4.4: miras dos pros (CS2 e VALORANT), aba VALORANT e o Vanguard no verificador da BIOS
Object.assign(IC, { aim: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 2v6M12 16v6M2 12h6M16 12h6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7' });

// ---------- miras dos pros ----------
const MZ = [[1, 'Tamanho real'], [4, '4×'], [8, '8×']], MB = ['Escuro', 'Claro', 'Areia', 'Verde', 'Céu'];
const mPref = () => { if (!S.mp) { try { S.mp = JSON.parse(localStorage.getItem('lbMira') || '{}'); } catch { S.mp = {}; } } return S.mp; }, mSave = o => { Object.assign(mPref(), o); try { localStorage.setItem('lbMira', JSON.stringify(S.mp)); } catch {} };
const mCur = g => PRO[g].find(x => x.n.toLowerCase() === String((g === 'cs2' ? S.mira : mPref().val) || '').toLowerCase()) || PRO[g][0];
const mz = z => { const d = window.devicePixelRatio || 1; return Math.max(1, Math.round(z * d)) / d; }; // cada pixel da mira ocupa um número inteiro de pixels do monitor, mesmo com a escala do Windows em 125%
const mDk = c => Math.max(...c.col.slice(0, 3)) < 70; // mira escura: precisa de fundo claro para aparecer
// sempre quatro quadros iguais, e o que a mira tiver de especial ao lado do nome
const mStats = (g, c) => {
  const on = g === 'cs2' ? true : !!(c['0b'] && c['0l'] && c['0t'] && c['0a']), ring = g === 'cs2' && [1, 3, 6, 8, 9].includes(c.style), v = g === 'cs2' ? [ring || !c.len ? '—' : c.len, c.th, c.gap] : on ? [c['0l'], c['0t'], c['0o']] : ['—', c.d ? c.z : '—', '—'], h = '#' + c.col.slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join('');
  return `<div class="mqs"><div><small>Cor</small><b title="${h}"><i class="mcol" style="background:${h}"></i></b></div>${[['Comprimento', v[0]], ['Espessura', v[1]], ['Distância', v[2]]].map(([t, x]) => `<div><small>${t}</small><b>${x}</b></div>`).join('')}</div>`;
};
const mMore = (g, c) => (g === 'cs2' ? [c.dot || c.style === 6 ? 'Ponto central' : '', c.t ? 'Sem linha de cima' : '', c.out ? 'Contorno' : ''] : [c.d ? 'Ponto central' : '', c['1b'] && c['1l'] && c['1t'] && c['1a'] ? 'Linhas externas' : '', c.h && c.o ? 'Contorno' : '']).filter(Boolean).slice(0, 2).map(t => tg(t, 'n')).join('');
const mGrid = g => { const q = ((S.mq || {})[g] || '').trim().toLowerCase(), cur = mCur(g), l = PRO[g].filter(x => x.n.toLowerCase().includes(q)); return l.length ? l.map(x => `<button class="mtl ${x === cur ? 'on' : ''}" data-mpick="${esc(x.n)}" title="${esc(x.n)}"><span class="${mDk(Mira.dec(g, x.c)) ? 'lt' : ''}">${Mira.svg(g, x.c, 32, mz(2))}</span><b>${esc(x.n)}</b></button>`).join('') : '<p class="sub1 mno">Nenhum jogador com esse nome.</p>'; };
const mView = g => {
  const x = mCur(g), c = Mira.dec(g, x.c), p = mPref(), z = MZ.some(o => o[0] === p.z) ? p.z : 8, win = 2 * Math.ceil(Mira.reach(Mira.layers(g, x.c))) + 4;
  return `<div class="mst b${p.b || (mDk(c) ? 1 : 0)}">${Mira.svg(g, x.c, win, mz(z))}</div>
<div class="mbar"><div class="mzs">${MZ.map(([k, n]) => `<button class="${k === z ? 'on' : ''}" data-mz="${k}">${n}</button>`).join('')}</div><div class="mbs">${MB.map((n, i) => `<button class="b${i} ${i === (p.b || (mDk(c) ? 1 : 0)) ? 'on' : ''}" data-mb1="${i}" title="${n}" aria-label="${n}"></button>`).join('')}</div></div>
<div class="mnf"><div class="mhd"><h3>${esc(x.n)}</h3>${mMore(g, c)}</div>${mStats(g, c)}<code class="cd">${esc(x.c)}</code><button class="btn" data-mcp="${g}">${ico('copy')}Copiar código da mira</button><p class="sub1">${g === 'cs2' ? 'No CS2: Configurações → Jogo → Mira → Compartilhar ou importar. Cole o código e clique em Importar.' : 'No VALORANT: Configurações → Mira → Importar código do perfil. Cole o código e confirme.'}</p></div>`;
};
const miraBox = g => `<div class="card cs2c cl2 st mbx" data-mbx="${g}"><div class="cs2h"><span class="mi2">${ico('aim')}</span><h3>Miras dos pros</h3><label class="osr">${ico('search')}<input data-mq placeholder="Buscar jogador..." value="${esc((S.mq || {})[g] || '')}"></label><span class="mct">${tf('{0} jogadores', PRO[g].length)}</span></div>
<div class="mcols"><div class="mvw">${mView(g)}</div><div class="mgr">${mGrid(g)}</div></div>
<p class="sub1 msrc">${g === 'cs2' ? 'Todas na mesma escala, como aparecem em uma tela 1080p. Códigos no formato novo do CS2, de procrosshairs.com, em 23/12/2026.' : 'Todas na mesma escala, como aparecem em uma tela 1080p. Fonte: vcrdb.net, só jogadores de time. Parte da lista é de 2022, e alguns já podem ter trocado de mira.'}</p></div>`;
const mDraw = (b, grid) => { const g = b.dataset.mbx, v = b.querySelector('.mvw'); v.innerHTML = mView(g); i18n(v); if (grid) { const e = b.querySelector('.mgr'); e.innerHTML = mGrid(g); i18n(e); } else b.querySelectorAll('.mtl').forEach(t => t.classList.toggle('on', t.dataset.mpick === mCur(g).n)); };
document.addEventListener('input', e => { const b = e.target.matches('[data-mq]') && e.target.closest('[data-mbx]'); if (b) { S.mq = { ...S.mq, [b.dataset.mbx]: e.target.value }; const r = b.querySelector('.mgr'); r.innerHTML = mGrid(b.dataset.mbx); r.scrollTop = 0; i18n(r); } });

// ---------- Vanguard ----------
const VDV = { full: ['Passa em tudo', 'Seu PC atende a tudo o que o Vanguard pode pedir.', 'g'], base: ['Dá para jogar', 'O básico está certo. O Vanguard pode pedir o resto de algumas contas, com a mensagem VAN: RESTRICTION.', 'g'], unknown: ['Não deu para confirmar tudo', 'O Windows não informou um dos itens. Veja abaixo qual.', 'n'], no: ['Falta ligar algo obrigatório', 'Do jeito que está, o VALORANT pode não abrir.', 'y'] };
const vRow = i => `<div class="vf ${i.state} st"><span>${ico(i.state === 'ok' ? 'check' : i.state === 'bad' ? 'warn' : 'unk')}</span><b>${i.t}</b>${tg(i.state === 'ok' ? 'Certo' : i.state === 'bad' ? 'Falta' : 'Não sei', i.state === 'ok' ? 'g' : i.state === 'bad' ? 'y' : 'n')}<small>${i.state === 'ok' ? i.d : `${i.d} ${i.state === 'unknown' ? '<span>O Windows não informou este item, então ele pode já estar certo.</span> ' : ''}<span class="pt">${i.fix}</span>${i.at ? ` <span>Costuma ficar em</span> <span class="pt">${i.at}.</span>` : ''}`}</small></div>`;
const vanRows = () => { const n = s => s.toLowerCase().replace(/^van[\s:]*/, '').replace(/[^a-z0-9-]/g, ''), q = n(S.vq || ''), T = (S.vq || '').toLowerCase().trim(), l = ((S.bios && S.bios.van.codes) || []).filter(v => !q || v.c.some(c => n(c).includes(q)) || (/[a-z]{3}/.test(q) && (tr(v.t) + ' ' + tr(v.f)).toLowerCase().includes(T))); return l.length ? l.map(v => `<div class="vcd"><span class="vcc">${v.c.map(c => `<code>${c}</code>`).join('')}</span><div><b>${v.t}</b><small>${v.f}</small></div><button class="btn alt sm" data-vurl="${v.u}">Ver na Riot</button></div>`).join('') : '<p class="sub1 mno">Este código não está na lista. Procure por ele no suporte da Riot.</p>'; };
const vanSeg = () => `<div class="seg st vsg"><button class="sg ${S.bvt === 'van' ? '' : 'on'}" data-bvt="fg">FACEIT e Gamers Club</button><button class="sg ${S.bvt === 'van' ? 'on' : ''}" data-bvt="van">Vanguard (VALORANT)</button></div>`;
vanPage = rb => {
  const b = S.bios, v = b && b.van, x = v ? VDV[v.verdict] : ['Verificando o seu PC', 'Leva alguns segundos.', 'n'];
  return heroB('VEREDITO', x[0], x[1], v ? tg(tf('{0} de {1} itens certos', v.items.filter(i => i.state === 'ok').length, v.items.length), x[2], 'check') : '', rb, 'shield')
    + (v ? osec('lock', v.w11 ? 'EXIGIDO DE TODOS NO WINDOWS 11' : 'EXIGIDO NO WINDOWS 10') + (v.w11 ? '' : '<p class="sub1 secd">No Windows 10, TPM 2.0 e Secure Boot são exigidos de quem é Ascendente ou acima, desde 11 de dezembro de 2026.</p>') + `<div class="vfl">${v.items.filter(i => i.need === 'all').map(vRow).join('')}</div>`
      + osec('shield', 'O VANGUARD PODE PEDIR') + `<div class="vfl">${v.items.filter(i => i.need === 'part').map(vRow).join('')}</div>`
      + `<div class="card strip bl st mtop"><span class="ptile">${ico('power')}</span><div><b>Vanguard só durante o jogo</b><span class="sub1">${v.od ? 'Pelo que dá para ler, seu PC atende. Abra o ícone do Vanguard perto do relógio e procure por Vanguard Pre-Check.' : 'Ele pode deixar de abrir com o Windows, mas precisa do Windows 11 25H2 e de todos os itens acima certos.'}</span></div>${tg(v.od ? 'Disponível' : 'Ainda não', v.od ? 'g' : 'n')}</div>`
      + osec('warn', 'ERROS VAN: O QUE CADA UM QUER DIZER') + `<div class="card sgr st"><label class="osr vqs">${ico('search')}<input id="vq" placeholder="Digite o código do erro. Ex.: 9003" value="${esc(S.vq || '')}"></label><div id="vcl">${vanRows()}</div></div>` : '') + biosWarn();
};
document.addEventListener('input', e => { if (e.target.id === 'vq') { S.vq = e.target.value; const l = $('#vcl'); l.innerHTML = vanRows(); i18n(l); } });

// ---------- VALORANT ----------
const YAW = .07 / .022, valG = () => (S.lib || []).find(x => x.store === 'Riot' && /valorant/i.test(x.key + x.n)), sN = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 && n < 100 ? n : null; }, sF = n => n == null ? '' : String(Math.round(n * 1000) / 1000).replace('.', DEC());
PG.val = () => {
  const x = valG(), s = S.gm && S.gm.session, b = S.bios, v = b && b.van, vx = v && VDV[v.verdict], cs = sN(S.vsens == null ? S.sens : S.vsens), tips = GUIDE.find(([r]) => r.test('valorant'))[1].filter(t => t !== T_RX || GPUN() !== 'amd');
  return `<div class="opH st"><div class="opT"><span class="ptile vtl"><span data-ic="game_valorant">${ico('aim')}</span></span><div><h1>VALORANT</h1><p class="mu">Miras, sensibilidade e o que o Vanguard pede</p></div></div>${S.lib ? tg(x ? 'Encontrado neste PC' : 'Não encontrado neste PC', x ? 'g' : 'n', x ? 'check' : 'info') : ''}</div>`
    + `<div class="g2 vtop"><div class="card bl pn st"><div class="pnh"><span class="ptile">${ico('play')}</span><div><h3>${s ? 'Modo Jogo ligado' : 'Jogue com o PC focado'}</h3><p class="sub1">${s ? 'O PC já está preparado. Tudo volta ao que era quando o jogo fechar.' : 'O programa prepara o PC e abre o VALORANT.'}</p></div></div><div class="vch">${tg('Energia no máximo', '', 'bolt')}${tg('Programas atrás do jogo', '', 'grid4')}${tg('Volta tudo ao fechar', '', 'undo')}</div><div class="acts">${x ? `${s ? '' : '<button class="btn" data-vpl="1">Preparar e jogar</button>'}<button class="btn alt" data-vpl="0">${s ? 'Abrir jogo' : 'Só abrir'}</button><button class="btn alt" data-vgm>Ajustes do jogo</button>` : S.lib ? '<button class="btn alt" data-go="games">Abrir a aba Jogos</button>' : tg('Procurando o jogo...', 'n', 'search')}</div></div>`
    + `<div class="card bl pn st"><div class="pnh"><span class="ptile vgl"><span data-ic="logo_vanguard">${ico('shield')}</span></span><div><h3>Vanguard</h3><p class="sub1 vsb ${vx ? vx[2] : ''}">${vx ? vx[0] : 'Conferindo o que o anti-cheat pede...'}</p></div></div>${v ? `<div class="vch">${v.items.map(i => tg(i.s || i.t, i.state === 'ok' ? 'g' : i.state === 'bad' ? 'y' : 'n', i.state === 'ok' ? 'check' : i.state === 'bad' ? 'warn' : 'unk')).join('')}</div>` : ''}<div class="acts"><button class="btn alt" data-vver>Ver detalhes e erros VAN</button></div></div></div>`
    + miraBox('val')
    + `<div class="g2 gpg"><div class="card sgr st"><h3 class="gh">Dentro do jogo</h3><p class="sub1">O que mais mexe em quadros e atraso. Você muda no menu do próprio jogo.</p>${tips.map(([t, d]) => `<div class="gtp"><span class="gdt">${ico('check')}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>`
    + `<div class="card sgr st"><h3 class="gh">Sensibilidade do CS2 para o VALORANT</h3><p class="sub1">Com o mesmo DPI, a mão anda a mesma distância para girar igual nos dois jogos.</p><div class="vsn"><label><small>No CS2</small><input class="inp" id="vs1" inputmode="decimal" maxlength="7" value="${sF(cs)}"></label><span>${ico('swap')}</span><label><small>No VALORANT</small><input class="inp" id="vs2" inputmode="decimal" maxlength="7" value="${sF(cs && cs / YAW)}"></label></div><p class="sub1 vnt">A sensibilidade começa com a que está na sua config do CS2. Mude qualquer um dos lados.</p></div></div>`;
};
document.addEventListener('input', e => { const a = e.target.id; if (a !== 'vs1' && a !== 'vs2') return; const n = sN(e.target.value); if (a === 'vs1') { $('#vs2').value = sF(n && n / YAW); if (n) S.vsens = n; } else { $('#vs1').value = sF(n && n * YAW); if (n) S.vsens = n * YAW; } });

const _go5 = go; go = function (p) {
  const r = _go5(p); if (p === 'val') { loadIcons(['game_valorant', 'logo_vanguard']); libLoad().catch(() => {}); if (!S.bios && !S.biosB) { S.biosB = 1; biosLoad().then(() => redraw('val')).catch(() => {}).finally(() => { S.biosB = 0; }); } }
  return r;
};
document.addEventListener('click', async e => {
  const c = s => e.target.closest(s); let el; const b = c('[data-mbx]');
  if (b && (el = c('[data-mpick]'))) { if (b.dataset.mbx === 'cs2') { S.mira = el.dataset.mpick; savePrefs(); } else mSave({ val: el.dataset.mpick }); return mDraw(b); }
  if (b && (el = c('[data-mz]'))) { mSave({ z: +el.dataset.mz }); return mDraw(b); }
  if (b && (el = c('[data-mb1]'))) { mSave({ b: +el.dataset.mb1 }); return mDraw(b); }
  if (el = c('[data-mcp]')) { await api.copy(mCur(el.dataset.mcp).c); return toast('Copiado!'); }
  if (el = c('[data-bvt]')) { S.bvt = el.dataset.bvt; return go('bios'); }
  if (c('[data-vver]')) { S.bv = 'ver'; S.bvt = 'van'; go('bios'); $('#main').scrollTop = 0; return; }
  if (el = c('[data-vurl]')) return api.open('https://support.riotgames.com/en-us/riot/' + el.dataset.vurl);
  if (c('[data-vgm]')) { const x = valG(); return x && gameModal(x.key); }
  if (el = c('[data-vpl]')) { const x = valG(), g = el.dataset.vpl === '1'; return x && busy(el, async () => { say(await api.libPlay(x.key, g), g ? 'PC pronto. Abrindo o jogo...' : 'Abrindo o jogo...'); }); }
});
