// versao.js - procura a versão nova no GitHub. A API dele só deixa cada internet fazer 60 consultas por hora (e há provedor que divide a mesma
// conexão entre clientes), então a versão vem do endereço comum da Release, sem limite. A API só entra quando há versão nova, e se ela negar os
// dados vêm dos arquivos publicados: SHA256.txt e docs/notas-X.md. Testado em test/, sem depender do Electron.
const newer = (a, b) => { const p = s => String(s).replace(/^v/, '').split('.').map(Number), x = p(a), y = p(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
const TAG = /^v?\d+\.\d+\.\d+$/, EXE = /^[\w.-]*setup[\w.-]*\.exe$/i;
module.exports = ({ repo, location, json, text, wait = 1500 }) => { // location(url) = para onde a página redireciona; json e text = conteúdo; os três podem falhar
  const web = `https://github.com/${repo}/releases`, no = p => p.catch(() => null), nm = x => x.replace(/[ .]/g, '').toLowerCase();
  const tag = async () => { const l = await no(location(web + '/latest')), m = l && decodeURIComponent(String(l)).match(/\/releases\/tag\/([^/?#]+)$/); return m && TAG.test(m[1]) ? m[1] : null; };
  const lines = t => String(t || '').split(/\r?\n/).map(l => l.match(/^\s*([0-9a-f]{64})\s+\*?(.+?)\s*$/i)).filter(Boolean).map(m => ({ sha: m[1].toLowerCase(), name: m[2] }));
  async function api() {
    const j = await no(json(`https://api.github.com/repos/${repo}/releases/latest`)); if (!j || !j.tag_name) return null;
    const a = (j.assets || []).find(x => /setup.*\.exe$/i.test(x.name)); let sha = a && /^sha256:[0-9a-f]{64}$/i.test(a.digest || '') ? a.digest.slice(7).toLowerCase() : null;
    if (a && !sha) { const s = (j.assets || []).find(x => /sha-?256/i.test(x.name)), l = s && lines(await no(text(s.browser_download_url))).find(x => nm(x.name) === nm(a.name)); if (l) sha = l.sha; }
    return { v: j.tag_name, notes: String(j.body || '').slice(0, 1200), url: j.html_url, asset: a ? { name: a.name, size: a.size, url: a.browser_download_url, sha256: sha } : null };
  }
  const twice = async u => await no(text(u)) || (await new Promise(r => setTimeout(r, wait)), await no(text(u))); // o GitHub às vezes nega a primeira
  async function files(t) {
    const [s, n] = await Promise.all([twice(`${web}/download/${t}/SHA256.txt`), twice(`https://raw.githubusercontent.com/${repo}/${t}/docs/notas-${t.replace(/^v/, '')}.md`)]), l = lines(s).find(x => EXE.test(x.name));
    return { v: t, notes: String(n || '').slice(0, 1200), url: `${web}/tag/${t}`, asset: l ? { name: l.name, size: 0, url: `${web}/download/${t}/${l.name}`, sha256: l.sha } : null };
  }
  return {
    quick: async cur => { const t = await tag(); return t && newer(t, cur) ? { v: t, url: `${web}/tag/${t}` } : null; }, // ao abrir o programa: nunca gasta o limite
    info: async cur => { const t = await tag(); if (t && !newer(t, cur)) return { v: t, notes: '', url: `${web}/tag/${t}`, asset: null }; const a = await api(); return a && (!t || a.v === t) ? a : t ? files(t) : null; },
  };
};
module.exports.newer = newer;
