// relatorio.js - o texto do "Copiar relatório". Só junta e limpa; nada é enviado. Sem depender do Electron (testado em test/).
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// tira nome da conta, nome do PC, e-mail, IP e identificadores longos
function hide(s, { user, host } = {}) {
  s = String(s).replace(/([A-Za-z]:[\\/]+Users[\\/]+)[^\\/\r\n"']+/gi, '$1usuario').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, 'email').replace(/(?<![\d.])\d{1,3}(\.\d{1,3}){3}(?![\d.])/g, m => m.split('.').every(x => +x <= 255) ? 'ip' : m).replace(/\b7656\d{13}\b/g, 'steamid');
  for (const [n, t] of [[user, 'usuario'], [host, 'pc']]) if (n && String(n).length > 2) s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${esc(String(n))}(?![\\p{L}\\p{N}])`, 'giu'), t);
  return s;
}
const line = (a, b) => b === undefined || b === null || b === '' ? null : `${a}: ${b}`, block = (t, l) => l && l.length ? ['', t, ...l.map(x => '- ' + x)] : [];
function build(d, now = new Date()) {
  const s = d.sys || {}, l = [`Luquinhas Boost ${d.ver}`, now.toLocaleString('pt-BR'), '',
    line('Windows', [s.os, s.dver, d.os].filter(Boolean).join(', ')), line('Processador', s.cpu), line('Placa de vídeo', [].concat(s.gpus || []).map(g => g.Name).filter(Boolean).join(', ') || s.gpu), line('Driver NVIDIA', d.drv),
    line('Memória', `${Math.round(parseFloat(s.ram) || 0)} GB ${s.memType || ''}, ${s.memMHz || '?'} MHz de ${s.memRated || '?'}, ${s.memMods || '?'} pente(s)`), line('Disco', [s.disk, s.dtype].filter(Boolean).join(', ')), line('Monitores', (d.mons || []).map(m => `${m.w}x${m.h} ${m.cur} Hz${m.low ? ` (aceita ${m.max})` : ''}`).join(', ')),
    line('Cabos de vídeo', d.outs ? d.outs.map(o => `${o.n || 'monitor sem nome'} em ${o.port || 'saída virtual'} de ${o.gpu || 'placa desconhecida'}${o.on ? '' : ' (desligado)'}`).join(', ') : 'o Windows não informou'),
    line('Plano de energia', d.plan), line('Administrador', d.admin ? 'sim' : 'não'), line('Modo Jogo', d.game)].filter(x => x !== null);
  l.push(...block('Ajustes ligados pelo programa', d.tweaks), ...block('Ajustes que o Windows desfez', d.gone), ...block('Última análise', d.found), ...block('Última partida', d.match), ...block('Últimas ações', d.acts), ...block('Erros anotados', d.log));
  return hide(l.join('\n'), d);
}
module.exports = { build, hide };
