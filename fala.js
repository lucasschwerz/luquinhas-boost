// fala.js - textos que o Windows mostra fora da janela (avisos, menu da bandeja e janelas de escolher arquivo), no idioma escolhido.
const D = require('./idiomas');
module.exports = load => (s, ...a) => { const l = load().lang, e = D[s]; let t = (l === 'en' ? e && e[0] : l === 'es' ? e && e[1] : s) || s; a.forEach((v, i) => { t = t.split('{' + i + '}').join(v); }); return t; };
