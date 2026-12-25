// ui3.js - avisos de risco, ativação de ajustes, presets e desfazer (textos de ganha/perde ficam em risk.js)
Object.assign(I18N, {
  'Sem perda': ['No loss', 'Sin pérdida'], 'Tem um custo': ['Has a cost', 'Tiene un costo'], 'Risco': ['Risk', 'Riesgo'],
  'Ganha': ['Gain', 'Ganas'], 'Perde': ['Lose', 'Pierdes'], 'Atenção': ['Note', 'Atención'], 'Desfazer': ['Undo', 'Deshacer'], 'Ver o que muda': ['See what changes', 'Ver qué cambia'],
  'Volta ao valor que o seu PC tinha antes de ativar.': ['Goes back to the value your PC had before.', 'Vuelve al valor que tenía tu PC antes de activarlo.'],
  'Entendi, ativar': ['Got it, turn on', 'Entendido, activar'], 'Ativar mesmo assim': ['Turn on anyway', 'Activar de todos modos'],
  'Li e entendi o que posso perder.': ['I read and understand what I may lose.', 'He leído y entiendo lo que puedo perder.'],
  'Marque a caixa para confirmar que você leu.': ['Tick the box to confirm you read it.', 'Marca la casilla para confirmar que lo leíste.'],
  'Sem ponto de restauração': ['No restore point', 'Sin punto de restauración'],
  'Sem permissão de administrador, o Windows não deixa criar um ponto de restauração.': ['Without administrator permission, Windows does not allow creating a restore point.', 'Sin permiso de administrador, Windows no permite crear un punto de restauración.'],
  'O Windows não criou o ponto de restauração. A Proteção do Sistema pode estar desligada.': ['Windows did not create the restore point. System Protection may be off.', 'Windows no creó el punto de restauración. La Protección del sistema puede estar desactivada.'],
  'O programa ainda guarda o valor original de cada ajuste para desfazer depois. O ponto de restauração seria uma segunda garantia.': ['The program still saves the original value of each tweak so you can undo it. The restore point would be a second safety net.', 'El programa igual guarda el valor original de cada ajuste para deshacerlo. El punto de restauración sería una segunda garantía.'],
  'Continuar sem ele': ['Continue without it', 'Continuar sin él'], 'Preparando ponto de restauração...': ['Preparing restore point...', 'Preparando punto de restauración...'],
  'Ponto de restauração criado!': ['Restore point created!', '¡Punto de restauración creado!'], 'Você já tem um ponto de restauração das últimas 24 horas.': ['You already have a restore point from the last 24 hours.', 'Ya tienes un punto de restauración de las últimas 24 horas.'],
  'Escolha o que ativar. Os amarelos têm um custo, por isso começam desmarcados.': ['Choose what to turn on. Yellow ones have a cost, so they start unticked.', 'Elige qué activar. Los amarillos tienen un costo, por eso empiezan desmarcados.'],
  'Ajustes de risco (antivírus, memória virtual, OneDrive e Isolamento de Núcleo) nunca entram aqui. Eles só ativam sozinhos, em Otimizações.': ['Risky tweaks (antivirus, virtual memory, OneDrive and Core Isolation) never appear here. They can only be turned on one at a time, in Optimizations.', 'Los ajustes de riesgo (antivirus, memoria virtual, OneDrive y Aislamiento del núcleo) nunca aparecen aquí. Solo se activan de uno en uno, en Optimizaciones.'],
  'Não serão aplicados': ['Will not be applied', 'No se aplicarán'], 'Ativar selecionados': ['Turn on selected', 'Activar seleccionados'], 'Marque ao menos um ajuste.': ['Tick at least one tweak.', 'Marca al menos un ajuste.'],
  'Ajustes ativos, com a consequência de cada um em Otimizações.': ['Tweaks on. See what each one changes in Optimizations.', 'Ajustes activos. Mira qué cambia cada uno en Optimizaciones.'],
  'Alguns ajustes falharam': ['Some tweaks failed', 'Algunos ajustes fallaron'], 'Nem tudo foi desfeito': ['Not everything was undone', 'No se deshizo todo'],
  'Estes ajustes continuam ativos:': ['These tweaks are still on:', 'Estos ajustes siguen activos:'], 'Estes ajustes não foram ativados:': ['These tweaks were not turned on:', 'Estos ajustes no se activaron:'],
  'Tudo desfeito. Reinicie o PC para finalizar.': ['Everything undone. Restart the PC to finish.', 'Todo deshecho. Reinicia el PC para terminar.'], 'Nenhum ajuste do programa para desfazer.': ['No tweaks from this program to undo.', 'No hay ajustes del programa para deshacer.'],
  'Seu PC está com proteção reduzida': ['Your PC has reduced protection', 'Tu PC tiene la protección reducida'], 'Religar': ['Turn back on', 'Reactivar'],
  'Desativar Proteção em Tempo Real do Defender': ['Turn off Defender Real-Time Protection', 'Desactivar la protección en tiempo real de Defender'],
  'Veja o que cada ajuste ganha e perde antes de ativar.': ['See what each tweak gains and loses before turning it on.', 'Mira qué gana y qué pierde cada ajuste antes de activarlo.'],
  'Preset do criador: CS2 + ajustes extras do Windows. Você confere cada um antes': ["Creator's preset: CS2 + extra Windows tweaks. You review each one first", 'Preset del creador: CS2 + ajustes extra de Windows. Revisas cada uno antes'],
  'Desfaz os ajustes ativados pelo {0} e devolve os valores que o seu PC tinha antes ({1} ativos).': ['Undoes the tweaks turned on by {0} and brings back the values your PC had before ({1} on).', 'Deshace los ajustes activados por {0} y devuelve los valores que tenía tu PC antes ({1} activos).'],
  'Instalar {0} na pasta do CS2? Se já existir um arquivo com o mesmo nome, uma cópia dele será guardada antes.': ['Install {0} into the CS2 folder? If a file with the same name exists, a copy of it is saved first.', '¿Instalar {0} en la carpeta de CS2? Si ya existe un archivo con el mismo nombre, antes se guarda una copia.'],
  'Sua cfg anterior foi guardada na pasta luquinhas-backup.': ['Your previous cfg was saved in the luquinhas-backup folder.', 'Tu cfg anterior se guardó en la carpeta luquinhas-backup.'],
  'Abra o programa como administrador uma vez para remover a inicialização da versão antiga.': ['Open the program as administrator once to remove the old version’s startup entry.', 'Abre el programa como administrador una vez para quitar el inicio de la versión antigua.'],
  'Não consegui guardar o valor original, então nada foi alterado.': ['Could not save the original value, so nothing was changed.', 'No pude guardar el valor original, así que no se cambió nada.'],
});
(function () {
  const s = document.createElement('style');
  s.textContent = `.rkb{--rk:52,211,153;display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(var(--rk),.4);background:rgba(var(--rk),.1);color:var(--tx);border-radius:99px;padding:4px 11px;font:600 11.5px inherit;font-family:inherit;white-space:nowrap}button.rkb{cursor:pointer}button.rkb:hover{background:rgba(var(--rk),.22)}.rkb i{width:8px;height:8px;border-radius:50%;background:rgb(var(--rk));flex:none}
.mbox::-webkit-scrollbar{width:8px}.mbox::-webkit-scrollbar-thumb{background:var(--sw);border-radius:8px}.rkb.y{--rk:251,191,36}.rkb.r{--rk:248,113,113}
.rkl{margin:0!important;font-size:12.5px!important;line-height:1.45}.rkl b{color:var(--tx)}.tw.lr{border-color:rgba(248,113,113,.35)}
.rkh{display:flex;align-items:center;margin:0 0 14px}.rkd{display:grid;grid-template-columns:auto 1fr;gap:10px 16px;margin:0 0 14px;line-height:1.5}.rkd dt{color:var(--mu);font-size:13px}.rkd dd{margin:0}
.rkck{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:1px solid rgba(248,113,113,.4);border-radius:10px;cursor:pointer;line-height:1.4}.rkck input,.rkp input{width:17px;height:17px;margin:1px 0 0;flex:none;accent-color:var(--ac)}
.rkp{display:flex;gap:12px;align-items:flex-start;padding:12px 4px;border-top:1px solid var(--line);cursor:pointer}.rkp>span{flex:1;min-width:0}.rkp b{display:block;font-size:13.5px}.rkp small{display:block;color:var(--mu);line-height:1.45;margin-top:3px;font-size:12.5px}.rkp .rkb{flex:none}
.warn.risk{display:flex;justify-content:space-between;align-items:center;gap:16px;background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.45);color:var(--tx)}.warn.risk b{display:block}.warn.risk small{color:var(--mu)}html[data-mode=light] .warn.risk{background:#fff0f0;border-color:#eba3a3;color:#5c1414}`;
  document.head.append(s);
})();

const RKN = { g: 'Seguro', y: 'Cuidado', r: 'Arriscado' };
const L = o => o ? (o[S.lang] || o.pt) : '';
const badge = lv => rselH(lv);
const loseWord = t => t.lv === 'g' && !t.ask ? 'Atenção' : 'Perde';
const riskLine = t => { const k = RISK[t.id]; return k.lose ? `<p class="rkl"><b>${loseWord(t)}</b>: <span>${esc(L(k.lose))}</span></p>` : ''; };
const riskHtml = t => { const k = RISK[t.id]; return `<div class="rkh">${badge(t.lv)}</div>${avd()[t.id] ? `<div class="binfo nh1"><span class="bwi">${ico('warn')}</span><div class="bit"><b>No seu PC, pode piorar</b><p>${esc(tr(avd()[t.id]))}</p></div></div>` : ''}<dl class="rkd"><dt>Ganha</dt><dd>${esc(L(k.win))}</dd>${k.lose ? `<dt>${loseWord(t)}</dt><dd>${esc(L(k.lose))}</dd>` : ''}<dt>Desfazer</dt><dd>${k.undo ? esc(L(k.undo)) : 'Volta ao valor que o seu PC tinha antes de ativar.'}</dd></dl>${t.id === 'nvidia' ? '<button type="button" class="btn alt sm nvb" data-nvo>Escolher opções</button>' : ''}${tecBox(t.id)}`; };

// aviso fixo no topo enquanto uma proteção estiver desligada POR ESTE programa
function riskBanner() {
  if (!S.tst) return '';
  return ['defender', 'memint', 'pagefile'].filter(id => S.mine.has(id) && S.tst[id] !== false).map(id => { const t = S.tweaks.find(x => x.id === id); return `<div class="warn risk"><span><b>${id === 'pagefile' ? esc(t.n) : 'Seu PC está com proteção reduzida'}</b><small>${esc(L(RISK[id].lose))}</small></span><button class="btn red" data-off="${id}">Religar</button></div>`; }).join('');
}
const setMine = l => { if (l) S.mine = new Set(l); };

// Antes da primeira alteração da sessão. true = pode seguir
async function ensureRestore() {
  if (S.rp) return true;
  toast('Preparando ponto de restauração...');
  let st = 'failed'; try { st = await api.restore('auto'); } catch {}
  if (st === 'created' || st === 'recent') return (S.rp = true);
  const why = st === 'noadmin' ? 'Sem permissão de administrador, o Windows não deixa criar um ponto de restauração.' : 'O Windows não criou o ponto de restauração. A Proteção do Sistema pode estar desligada.';
  const go2 = await modal({ title: tr('Sem ponto de restauração'), html: `<p>${why}</p><p>O programa ainda guarda o valor original de cada ajuste para desfazer depois. O ponto de restauração seria uma segunda garantia.</p>`, ok: 'Continuar sem ele' });
  if (go2) S.rp = true; return go2;
}
async function refreshState() {
  const r = await api.tweaksState(); S.tst = r.st; S.tcp = r.cp;
  S.applied = new Set(Object.entries(r.st).filter(([, v]) => v === true).map(([k]) => k));
  renderWarn();
  if (page !== 'health' || !S.hscan) afterTw();
}
const NOADM = 'Este ajuste precisa de permissão de administrador. Use o botão "Reiniciar como administrador" no topo.';
async function toggleTweak(el) {
  const id = el.dataset.id || el.dataset.off, t = S.tweaks.find(x => x.id === id), en = el.dataset.off ? false : (S.tst ? S.tst[id] : S.applied.has(id)) !== true;
  if (S.twBusy) return toast('Aguarde o ajuste atual terminar.', 'err');
  if (en && S.tcp && S.tcp[id]) return toast(S.tcp[id], 'err');
  if (t.admin && !S.admin) return toast(NOADM, 'err');
  S.twBusy = true; // desde já: um segundo clique não abre dois avisos
  try {
    if (en && (t.lv === 'y' || t.ask) && !(await modal({ title: tr(t.n), html: riskHtml(t), ok: 'Entendi, ativar' }))) return;
    if (en && t.lv === 'r' && !(await modal({ title: tr(t.n), html: riskHtml(t) + '<label class="rkck"><input type="checkbox" id="rkok"><span>Li e entendi o que posso perder.</span></label>', ok: 'Ativar mesmo assim', danger: true,
      get: m => m.querySelector('#rkok').checked ? true : (toast('Marque a caixa para confirmar que você leu.', 'err'), null) }))) return;
    if (en && !(await ensureRestore())) return;
    el.classList.add('ld'); const k = el.closest('.tw'), stl = k && k.querySelector('.state');
    if (k) { k.classList.add('busy'); stl.className = 'state wait'; stl.textContent = tr(en ? 'Ativando...' : 'Desativando...'); }
    let r = { r: {}, e: {}, s: {} }; try { r = await api.tweaks([id], en); } catch {}
    setMine(r.mine); S.tst = S.tst || {};
    if (id === 'ultimate' || id === 'pmode') setTimeout(() => refreshState().catch(() => {}), 50);
    if (id in r.s) S.tst[id] = r.r[id] && r.s[id] == null ? en : r.s[id];
    const on = S.tst[id] === true; on ? S.applied.add(id) : S.applied.delete(id);
    if (!r.r[id]) toast((r.e && r.e[id]) || 'Não foi possível aplicar.', 'err');
    else if (on !== en) toast('O comando rodou, mas o estado não mudou. Pode precisar de reinício.', 'err');
    else { toast(en ? 'Ajuste ativado' : 'Ajuste desativado'); if (t.reboot) toast('Reinicie o PC para o ajuste valer.'); }
  } finally {
    S.twBusy = false; renderWarn();
    afterTw();
  }
}

// Lista para conferir antes de ativar vários. Nada de risco entra aqui.
let _pf = [];
const prof = () => (_pf[0] === S.sys ? _pf : (_pf = [S.sys, FPS.profile(S.sys), null]))[1], avd = () => { prof(); return _pf[2] || (_pf[2] = FPS.avoid(_pf[1])); };
// x: { why: { id: por que serve para este PC }, out: [[nome, motivo]], intro }
// devolve quantos ajustes ligou
async function reviewApply(el, title, ids, x = {}) {
  if (S.rvOpen) return 0; // a lista já está aberta, ou abrindo: um segundo clique não abre outra atrás
  if (S.twBusy) { toast('Aguarde o ajuste atual terminar.', 'err'); return 0; }
  S.rvOpen = true; try { return await reviewRun(el, title, ids, x) || 0; } finally { S.rvOpen = false; }
}
async function reviewRun(el, title, ids, x) {
  if (!S.tst) await busy(el, refreshState);
  const todo = [], skip = [], f = FPS.fit(ids, prof()); ids = f.ids; for (const [i, w] of f.drop) { const t = S.tweaks.find(z => z.id === i); if (t && S.tst[i] !== true) skip.push([t, w]); }
  for (const id of ids) {
    const t = S.tweaks.find(x => x.id === id); if (!t || t.lv === 'r') continue;
    const why = S.tcp && S.tcp[id] ? S.tcp[id] : S.tst[id] === true ? 'já está ativo' : t.admin && !S.admin ? 'precisa de administrador' : '';
    why ? skip.push([t, why]) : todo.push(t);
  }
  const na = skip.filter(k => k[1] === 'precisa de administrador').length, adm = na && x.again ? `<div class="binfo nh1 adb"><span class="bwi">${ico('shield')}</span><div class="bit"><b>${na === 1 ? '1 ajuste ficou de fora' : tf('{0} ajustes ficaram de fora', na)}</b><p>O Windows só deixa mudar com permissão de administrador. O programa reabre e volta para esta lista.</p></div><button type="button" class="btn sm" data-adm1="${x.again}">Reiniciar como administrador</button></div>` : '';
  if (!todo.length && adm) { modal({ title, html: adm, ok: 'Fechar', single: true }); return 0; }
  if (!todo.length) return toast(x.done && skip.every(k => k[1] === 'já está ativo') ? x.done : skip.some(x => x[1] === 'precisa de administrador') ? 'Os recomendados restantes precisam de administrador.' : 'Nada para aplicar: tudo já está ativo ou não é compatível.', 'err');
  todo.sort((a, b) => a.lv < b.lv ? -1 : a.lv > b.lv ? 1 : 0);
  const row = t => { const k = RISK[t.id]; return `<label class="rkp"><input type="checkbox" data-pk="${t.id}" ${t.lv === 'g' ? 'checked' : ''}><span><b>${esc(t.n)}</b>${x.why && x.why[t.id] ? `<small class="why">${esc(tr(x.why[t.id]))}</small>` : ''}<small>${esc(L(k.win))}</small>${k.lose ? `<small><b style="display:inline;font-size:inherit">${loseWord(t)}</b>: <span>${esc(L(k.lose))}</span></small>` : ''}</span>${badge(t.lv)}</label>${t.id === 'nvidia' ? '<button type="button" class="lnk nvl" data-nvo>Escolher as opções da NVIDIA</button>' : ''}`; };
  const html = `${adm}${x.intro ? `<p>${x.intro}</p>` : ''}<p>Leia e desmarque o que não quiser. Os de <b>Cuidado</b> podem tirar algo que você usa, por isso começam desmarcados. <button type="button" class="lnk" data-pkall>Marcar todos</button></p><div>${todo.map(row).join('')}</div>${skip.length ? `<p style="margin-top:14px"><b>Não serão aplicados</b></p><ul>${skip.map(([t, w]) => `<li><span>${esc(t.n)}</span><small>${esc(tr(w))}</small></li>`).join('')}</ul>` : ''}${x.out && x.out.length ? `<p style="margin-top:14px"><b>O que ficou de fora de propósito</b></p><ul>${x.out.map(([n, w]) => `<li><span>${esc(tr(n))}</span><small>${esc(tr(w))}</small></li>`).join('')}</ul>` : ''}<p class="mu sm" style="margin-top:14px">Ajustes arriscados, como desligar o antivírus, nunca entram aqui. Eles só ativam sozinhos, na aba deles.</p>`;
  const pick = await modal({ title, html, ok: 'Ativar selecionados', get: m => { const l = [...m.querySelectorAll('[data-pk]:checked')].map(x => x.dataset.pk); return l.length ? l : (toast('Marque ao menos um ajuste.', 'err'), null); } });
  if (!pick || !(await ensureRestore())) return 0;
  if (S.twBusy) { toast('Aguarde o ajuste atual terminar.', 'err'); return 0; }
  S.twBusy = true; let done = 0;
  try {
    await busy(el, async () => {
      const r = await api.tweaks(pick, true); setMine(r.mine);
      const bad = pick.filter(i => !r.r[i]); done = pick.length - bad.length;
      toast(tf('{0} de {1} ajustes aplicados', pick.length - bad.length, pick.length), bad.length ? 'err' : '');
      if (bad.length) failList('Alguns ajustes falharam', 'Estes ajustes não foram ativados:', bad.map(i => ({ n: todo.find(t => t.id === i).n, err: r.e[i] })));
      else if (pick.some(i => todo.find(t => t.id === i).reboot)) toast('Pronto! Reinicie o PC para finalizar.');
      await refreshState();
    });
  } finally { S.twBusy = false; }
  return done;
}
const failList = (title, intro, l) => modal({ title: tr(title), html: `<p>${intro}</p><ul>${l.map(x => `<li><span>${esc(x.n)}</span><small>${esc(x.err || '')}</small></li>`).join('')}</ul>`, ok: 'Entendi', single: true });

const runPreset = (k, el) => { const p = CAT.PRESETS.find(x => x.id === k); return reviewApply(el, tr(p.n), p.ids); };
const fpsPack = () => FPS.pack(prof()), nOf = i => (CAT.TXT[i] || [i])[0];
const applyRecommended = async el => { const p = fpsPack(), n = await reviewApply(el, tr('Mais FPS neste PC'), p.ids, { why: p.why, out: p.out.map(o => [nOf(o.id), o.why]), intro: 'Aqui só entra o que mexe nos quadros, escolhido para as peças do seu PC. O ganho varia de um PC para outro: use o "Antes e depois", na aba Modo Jogo, para medir o seu.', done: 'Tudo o que dá FPS neste PC já está ativo.', again: 'rec' }); if (n) { stSet({ b: 1 }); redraw(page); await modeOffer(); } return n; };
document.addEventListener('click', e => { const b = e.target.closest('[data-pkall]'); if (b) b.closest('.mbox').querySelectorAll('[data-pk]').forEach(x => { x.checked = true; }); });

const restoreClick = el => busy(el, async () => {
  const a = el.dataset.r;
  if (a === 'revert') {
    if (S.twBusy) return toast('Aguarde o ajuste atual terminar.', 'err');
    if (!S.mine.size) return toast('Nenhum ajuste do programa para desfazer.');
    const r = await api.restore('revert'); setMine(r.mine); await refreshState();
    return r.ok ? toast('Tudo desfeito. Reinicie o PC para finalizar.') : failList('Nem tudo foi desfeito', 'Estes ajustes continuam ativos:', r.failed);
  }
  const st = await api.restore(a);
  if (a === 'open') return toast(st ? 'Abrindo...' : 'Não foi possível abrir.', st ? '' : 'err');
  if (st === 'created' || st === 'recent') { S.rp = true; return toast(st === 'created' ? 'Ponto de restauração criado!' : 'Você já tem um ponto de restauração das últimas 24 horas.'); }
  toast(st === 'noadmin' ? 'Sem permissão de administrador, o Windows não deixa criar um ponto de restauração.' : 'O Windows não criou o ponto de restauração. A Proteção do Sistema pode estar desligada.', 'err');
});
document.addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (b) toggleTweak(b); });
