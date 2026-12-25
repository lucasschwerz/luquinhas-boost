// tecnico.js - "o que muda por baixo": lê os passos de um ajuste e monta a lista de chaves, valores, serviços e comandos. Sem depender do Electron (testado em test/).
// Os valores saem dos próprios comandos que o programa roda, então a lista nunca fica diferente do que acontece.
const ADD = /^reg add "([^"]+)" \/v "([^"]+)" \/t (\S+) \/d (.*?) \/f/, ADDV = /^reg add "([^"]+)" \/ve \/d (.*?) \/f/, DEL = /^reg delete "([^"]+)"(?: \/v "([^"]+)")?/, SVC = /^sc config (\S+) start= (\S+)/;
const bare = s => { s = String(s).trim(); return /^".*"$/.test(s) ? s.slice(1, -1) : s; }, tidy = c => c.replace(/\s*(>nul 2>&1)?\s*&\s*exit 0\s*$/, '').trim();
// passos que são função no código: o comando que cada uma roda
const FN = {
  widgets: ['Get-AppxPackage MicrosoftWindows.Client.WebExperience | Remove-AppxPackage'], copilot: ['Get-AppxPackage Microsoft.Copilot | Remove-AppxPackage'], ultimate: ['powercfg /setactive 7c1b5e30-1b5f-4b1e-9c55-1cc5b0057a11'],
  pmode: ['powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e', 'PowerSetActiveOverlayScheme(ded574b5-45a0-4f42-8737-46345c09c238)'], ps7: ['winget install -e --id Microsoft.PowerShell', 'Terminal, settings.json: "defaultProfile": "{574e775e-4f2a-5b96-ac1e-a2962a402336}"'],
  memcomp: ['Disable-MMAgent -MemoryCompression'], reserved: ['dism /Online /Set-ReservedStorageState /State:Disabled'], visualfx: ['SystemParametersInfo'], defender: ['Set-MpPreference -DisableRealtimeMonitoring $true'], pagefile: ['Win32_PageFileSetting | Remove-CimInstance'], discord: ['discord\\settings.json: "enableHardwareAcceleration": false'], ctxmenu: ['taskkill /f /im explorer.exe', 'start explorer.exe'],
};
function steps(t) { // { reg: [{ k, v, to }], svc: [{ s, to }], cmd: [texto] }. to null = o valor é apagado
  const o = { reg: [], svc: [], cmd: [] };
  for (const c of t.on || []) {
    if (typeof c !== 'string') continue; let m;
    if ((m = c.match(ADD))) { const to = bare(m[4]), i = o.reg.find(x => x.k === m[1] && x.v === m[2]); if (i) i.to = to; else o.reg.push({ k: m[1], v: m[2], to }); }
    else if ((m = c.match(ADDV))) o.reg.push({ k: m[1], v: '', to: bare(m[2]) });
    else if ((m = c.match(DEL)) && m[2]) o.reg.push({ k: m[1], v: m[2], to: null });
    else if ((m = c.match(SVC))) o.svc.push({ s: m[1], to: m[2] });
    else o.cmd.push(tidy(c));
  }
  for (const k of t.keys || []) if (!o.reg.some(x => x.k === k.k && x.v === k.v)) o.reg.push({ k: k.k, v: k.v, to: k.to === undefined ? '' : k.to });
  o.cmd.push(...(FN[t.id] || []), ...(t.tec || [])); return o;
}
// junta com o que o PC tem agora e com o que o programa guardou ao ligar. undefined = não deu para ler
function detail(t, { reg, svc, orig, mine } = {}) {
  const s = steps(t), find = (l, x) => (l || []).find(y => y.k.toLowerCase() === x.k.toLowerCase() && y.v.toLowerCase() === x.v.toLowerCase()), val = r => r === undefined ? undefined : r.t ? r.d : null, ox = orig && orig.x;
  return { mine: !!mine, cmd: s.cmd,
    reg: s.reg.map(x => ({ ...x, cur: x.v ? val(find(reg, x)) : undefined, old: mine && orig ? val(find(orig.reg, x)) : undefined })),
    svc: s.svc.map(x => ({ ...x, cur: svc ? svc[x.s] === undefined ? null : svc[x.s] : undefined, old: mine && ox && typeof ox === 'object' ? ox[x.s] : undefined })) };
}
module.exports = { steps, detail, FN };
