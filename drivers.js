// drivers.js - leitura dos drivers instalados e comparação com o Windows Update e o site da NVIDIA. Testado em test/.
const SCAN = String.raw`$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;ConvertTo-Json -Compress -InputObject @(Get-CimInstance Win32_PnPSignedDriver|Where-Object{$_.DeviceName -and $_.DriverVersion -and $_.DeviceClass -and $_.DriverProviderName -ne 'Microsoft'}|ForEach-Object{$t='';if($_.DriverDate){$t=$_.DriverDate.ToString('yyyy-MM-dd')};@{n=$_.DeviceName;c=$_.DeviceClass;m=$_.Manufacturer;v=$_.DriverVersion;d=$t;h=@($_.HardWareID)[0];i=$_.DeviceID}})`;
const SEARCH = String.raw`$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;try{$s=New-Object -ComObject Microsoft.Update.Session;$q=$s.CreateUpdateSearcher().Search("IsInstalled=0 and Type='Driver'");ConvertTo-Json -Compress -InputObject @($q.Updates|ForEach-Object{$t='';if($_.DriverVerDate){$t=([datetime]$_.DriverVerDate).ToString('yyyy-MM-dd')};@{id=$_.Identity.UpdateID;t=$_.Title;h=$_.DriverHardwareID;o=$_.DriverModel;d=$t}})}catch{'ERR'}`;
const install = id => `$ErrorActionPreference='Stop';try{$s=New-Object -ComObject Microsoft.Update.Session;$q=$s.CreateUpdateSearcher().Search("IsInstalled=0 and Type='Driver'");$c=New-Object -ComObject Microsoft.Update.UpdateColl;foreach($u in $q.Updates){if($u.Identity.UpdateID -eq '${id}'){if(-not $u.EulaAccepted){$u.AcceptEula()};[void]$c.Add($u)}};if($c.Count -eq 0){'0|False'}else{$d=$s.CreateUpdateDownloader();$d.Updates=$c;[void]$d.Download();$i=$s.CreateUpdateInstaller();$i.Updates=$c;$r=$i.Install();"$([int]$r.ResultCode)|$($r.RebootRequired)"}}catch{'ERR '+$_.Exception.Message}`;
const CLS = { DISPLAY: 'video', MEDIA: 'audio', AUDIOENDPOINT: 'audio', NET: 'net', BLUETOOTH: 'bt', SYSTEM: 'sys', SOFTWARECOMPONENT: 'oth', SOFTWAREDEVICE: 'oth', EXTENSION: 'oth', PROCESSOR: 'sys', SECURITYDEVICES: 'sec', FIRMWARE: 'sec', BIOMETRIC: 'sec' };
const GROUPS = [['video', 'Vídeo'], ['audio', 'Áudio'], ['net', 'Rede'], ['bt', 'Bluetooth'], ['sys', 'Chipset e sistema'], ['per', 'Periféricos e armazenamento'], ['sec', 'Segurança']];
const J = s => { try { const j = JSON.parse(s); return Array.isArray(j) ? j : j ? [j] : []; } catch { return null; } };
const nvFriendly = v => { const s = String(v).split('.').slice(-2).join(''); return s.length >= 5 ? s.slice(-5, -2) + '.' + s.slice(-2) : v; };
function parseScan(out) { // mesmo aparelho e mesma versão aparecem uma vez só
  const j = J(out); if (!j) return null; const seen = new Set(), l = [];
  for (const x of j) { const cls = /PSP|Platform Security/i.test(x.n) ? 'sec' : CLS[String(x.c).toUpperCase()] || 'per', k = x.n + '|' + x.v; if (seen.has(k)) continue; seen.add(k); const nv = cls === 'video' && /nvidia|geforce/i.test(x.n); l.push({ key: k, n: x.n, m: x.m || '', cls, v: nv ? nvFriendly(x.v) : x.v, raw: x.v, d: x.d || '', h: String(x.h || '').toLowerCase(), i: String(x.i || '').toLowerCase() }); }
  return l.sort((a, b) => a.n.localeCompare(b.n));
}
const parseSearch = out => /^ERR/.test(String(out)) ? null : J(out || '[]');
const verOf = t => (String(t).match(/(\d+(?:\.\d+){2,3})\s*$/) || [])[1] || '';
const cmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
// só marca como novo quando a data ou a versão é maior; driver mais antigo oferecido pelo Windows Update é ignorado
function match(list, wu, nv) {
  const o = {};
  for (const d of list) {
    if (nv && d.cls === 'video' && /nvidia|geforce/i.test(d.n)) { if (cmp(nv.v, d.v) > 0) o[d.key] = { n: d.n, v: nv.v, d: nv.d, url: nv.url }; continue; }
    const u = wu.filter(u => u.h && (d.h === String(u.h).toLowerCase() || d.i.startsWith(String(u.h).toLowerCase()))).filter(u => { const v = verOf(u.t); return v ? cmp(v, d.raw) > 0 && (!u.d || !d.d || u.d >= d.d) : u.d > d.d; }).sort((a, b) => b.d < a.d ? -1 : 1)[0];
    if (u) o[d.key] = { n: d.n, v: verOf(u.t), d: u.d, id: u.id };
    // componentes sem número de versão (Voice Clarity e parecidos) chegam sozinhos pelo Windows Update; aqui só confundiriam
    if (o[d.key] && !o[d.key].v && (d.cls === 'sys' || d.cls === 'oth')) delete o[d.key];
  }
  return o;
}
const nvProduct = (xml, name) => { const w = String(name).replace(/^NVIDIA\s+/i, '').trim().toLowerCase(), r = [...String(xml).matchAll(/<LookupValue ParentID="(\d+)"[^>]*>\s*<Name>([^<]+)<\/Name>\s*<Value>(\d+)<\/Value>/g)].filter(m => m[2].replace(/^NVIDIA\s+/i, '').trim().toLowerCase() === w); return r.length ? [r[0][1], r[0][3]] : null; };
const nvLatest = j => { const i = j && String(j.Success) === '1' && j.IDS && j.IDS[0] && j.IDS[0].downloadInfo; if (!i || !/^\d+\.\d+$/.test(i.Version)) return null; const t = Date.parse(decodeURIComponent(i.ReleaseDateTime || '')); return { v: i.Version, url: decodeURIComponent(i.DetailsURL || i.DownloadURL || ''), d: t ? new Date(t).toISOString().slice(0, 10) : '' }; };
const main = c => c === 'video' || c === 'sys' || c === 'net'; // o que pesa em jogo: vídeo, chipset e rede
module.exports = { main, SCAN, SEARCH, install, GROUPS, parseScan, parseSearch, match, nvProduct, nvLatest, cmp };
