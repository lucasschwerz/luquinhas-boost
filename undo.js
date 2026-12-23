// undo.js - guarda o valor original de cada ajuste e devolve depois. Sem dependência do Electron (testado em test/).
const fs = require('fs'), path = require('path');

// Os comandos do Windows em português respondem na página de código 850. Lido como UTF-8, "Máximo" viraria "M\uFFFDximo".
const CP850 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0';
const text = b => { if (!Buffer.isBuffer(b)) return String(b == null ? '' : b); const s = b.toString('utf8'); return s.includes('\uFFFD') ? Array.from(b, c => c < 128 ? String.fromCharCode(c) : CP850[c - 128]).join('') : s; };

// Lê os comandos "reg add"/"reg delete" de um ajuste e devolve os valores do registro que ele altera.
function regTargets(cmds) {
  const o = [];
  for (const c of cmds) {
    if (typeof c !== 'string') continue;
    const m = c.match(/^reg (?:add|delete) "([^"]+)" \/v "([^"]+)"/);
    if (m && !o.some(x => x.k === m[1] && x.v === m[2])) o.push({ k: m[1], v: m[2] });
  }
  return o;
}
const HIVE = { HKCU: 'HKEY_CURRENT_USER', HKLM: 'HKEY_LOCAL_MACHINE' };
const q = s => "'" + String(s).replace(/'/g, "''") + "'";
// Um só PowerShell lê todos os valores. "missing" = o valor não existia; erro de leitura faz o comando inteiro falhar.
function readScript(list) {
  const items = list.map(({ k, v }) => `@(${q('Registry::' + k.replace(/^HK(CU|LM)/, h => HIVE[h]))},${q(v)})`).join(',');
  return `$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$r=@();foreach($i in @(${items},$null)){if($null -eq $i){continue};$k=$null;if(Test-Path -LiteralPath $i[0]){$k=Get-Item -LiteralPath $i[0]};if($k -and ($k.GetValueNames() -contains $i[1])){$r+=[pscustomobject]@{t=[string]$k.GetValueKind($i[1]);d=[string]$k.GetValue($i[1],$null,'DoNotExpandEnvironmentNames')}}else{$r+=[pscustomobject]@{t='missing';d=''}}};ConvertTo-Json -InputObject @($r) -Compress`;
}
const TYPES = { String: 'REG_SZ', ExpandString: 'REG_EXPAND_SZ', DWord: 'REG_DWORD', QWord: 'REG_QWORD' };
function parseRead(list, out) {
  let j; try { j = JSON.parse(out); } catch { return null; }
  if (!Array.isArray(j) || j.length !== list.length) return null;
  const r = list.map((x, i) => {
    const { t, d } = j[i];
    if (t === 'missing') return { ...x, t: null };
    if (!TYPES[t]) return null;
    return { ...x, t: TYPES[t], d: t === 'DWord' ? String(Number(d) >>> 0) : d };
  });
  return r.includes(null) ? null : r;
}
// Argumentos do reg.exe que devolvem um valor salvo.
const restoreArgs = s => s.t ? ['add', s.k, '/v', s.v, '/t', s.t, '/d', s.d, '/f'] : ['delete', s.k, '/v', s.v, '/f'];

// Muda uma opção da lista "a=1;b=0;" do DirectX sem apagar as outras (VRR, HDR automático...).
function mergeDx(cur, key, val) {
  const p = String(cur || '').split(';').map(s => s.trim()).filter(Boolean).filter(s => s.split('=')[0] !== key);
  return [...p, `${key}=${val}`].join(';') + ';';
}
// Grava a cfg do CS2; se já existir uma diferente com o mesmo nome, copia antes para cfg/luquinhas-backup.
function writeCfg(dir, name, text, now = new Date()) {
  const dest = path.join(dir, name + '.cfg'); let backup = null;
  if (fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') !== text) {
    const bdir = path.join(dir, 'luquinhas-backup'), stamp = new Date(now - now.getTimezoneOffset() * 60000).toISOString().replace(/\D/g, '').slice(0, 14);
    fs.mkdirSync(bdir, { recursive: true });
    let n = 0; do { backup = path.join(bdir, `${name}_${stamp}${n ? '_' + n : ''}.cfg`); n++; } while (fs.existsSync(backup));
    fs.copyFileSync(dest, backup);
  }
  fs.writeFileSync(dest, text, 'utf8');
  return backup;
}
module.exports = { text, regTargets, readScript, parseRead, restoreArgs, mergeDx, writeCfg };
