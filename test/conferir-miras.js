// roda no GitHub sempre que o miras.txt muda: aponta a linha errada antes que alguém sinta falta de uma mira
const fs = require('fs'), path = require('path'), M = require('../miras'), r = M.parseMiras(fs.readFileSync(path.join(__dirname, '..', 'miras.txt'), 'utf8'));
for (const b of r.bad) console.log(`::error file=miras.txt,line=${b.line}::Linha ${b.line}: ${b.why}. Texto: ${b.text}`);
if (!M.mirasOk(r)) console.log('::error file=miras.txt::Lista curta demais. O programa vai ignorar este arquivo e continuar com a lista anterior.');
if (!r.date) console.log('::error file=miras.txt::Falta a data. Escreva assim: Atualizada: 23/12/2026');
console.log(`CS2: ${r.cs2.length} miras. VALORANT: ${r.val.length} miras. Data: ${r.date || 'sem data'}.`); process.exit(r.bad.length || !M.mirasOk(r) || !r.date ? 1 : 0);
