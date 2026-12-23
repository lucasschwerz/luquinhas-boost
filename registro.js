// registro.js - acha entradas do registro que apontam para arquivos que não existem mais. Só procura em 5 lugares conhecidos,
// ignora unidades desconectadas (HD externo), WindowsApps e pastas de outros usuários. Quem apaga (novos2.js) exporta uma cópia antes.
const GROUPS = {
  uninst: ['Programas já desinstalados', 'Itens que sobraram na lista de programas do Windows.'],
  apps: ['Atalhos de programas ausentes', 'Endereços de programas que não estão mais no disco.'],
  dll: ['Bibliotecas compartilhadas ausentes', 'Contagem de uso de arquivos que não existem mais.'],
  mui: ['Nomes de programas antigos', 'Nome e fabricante de programas que você já apagou.'],
  compat: ['Compatibilidade de programas ausentes', 'Anotações do Windows sobre programas que já saíram.'],
};
const SCRIPT = String.raw`$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$o=New-Object Collections.ArrayList;$me=$env:USERPROFILE;
function Ex($p){$p=[Environment]::ExpandEnvironmentVariables([string]$p).Trim().Trim('"');if($p -notmatch '^[A-Za-z]:\\.'){return $true};if($p -match '\\WindowsApps\\'){return $true};if($p -match '^[A-Za-z]:\\Users\\' -and -not $p.StartsWith($me,'OrdinalIgnoreCase')){return $true};if(-not(Test-Path -LiteralPath $p.Substring(0,3))){return $true};Test-Path -LiteralPath $p}
function Add($g,$k,$v,$t){if($o.Count -lt 1500){[void]$o.Add(@{g=$g;k=($k -replace '^Microsoft\.PowerShell\.Core\\Registry::','' -replace '^HKEY_LOCAL_MACHINE','HKLM' -replace '^HKEY_CURRENT_USER','HKCU');v=$v;t=[string]$t})}}
foreach($r in 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths'){Get-ChildItem $r|ForEach-Object{$d=$_.GetValue('');if($d -and -not(Ex $d)){Add 'apps' $_.PSPath $null $d}}}
foreach($r in 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall'){Get-ChildItem $r|ForEach-Object{$u=[string]$_.GetValue('UninstallString');$n=[string]$_.GetValue('DisplayName');$l=[string]$_.GetValue('InstallLocation');if($n -and $u -and $u -notmatch 'msiexec' -and $u -match '^"?([A-Za-z]:\\[^"]+?\.exe)'){$x=$matches[1];if(-not(Ex $x) -and (-not $l -or -not(Ex $l))){Add 'uninst' $_.PSPath $null $n}}}}
$k='HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\SharedDLLs';if(Test-Path $k){$i=Get-Item $k;foreach($v in $i.GetValueNames()){if($v -and -not(Ex $v)){Add 'dll' $i.PSPath $v $v}}}
$k='HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\Shell\MuiCache';if(Test-Path $k){$i=Get-Item $k;foreach($v in $i.GetValueNames()){$f=$v -replace '\.(FriendlyAppName|ApplicationCompany)$','';if($f -match '\.exe$' -and -not(Ex $f)){Add 'mui' $i.PSPath $v $f}}}
$k='HKCU:\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Compatibility Assistant\Store';if(Test-Path $k){$i=Get-Item $k;foreach($v in $i.GetValueNames()){if($v -match '\.exe$' -and -not(Ex $v)){Add 'compat' $i.PSPath $v $v}}}
ConvertTo-Json -InputObject @($o) -Compress`;
const RK = /^HK(LM|CU)\\/;
// só aceita entradas dos lugares conhecidos, mesmo que a leitura traga outra coisa
const PLACES = [['uninst', /^HK(LM|CU)\\SOFTWARE\\(WOW6432Node\\)?Microsoft\\Windows\\CurrentVersion\\Uninstall\\[^\\]+$/i, 0], ['apps', /^HK(LM|CU)\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\[^\\]+$/i, 0], ['dll', /^HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\SharedDLLs$/i, 1], ['mui', /\\Shell\\MuiCache$/i, 1], ['compat', /\\Compatibility Assistant\\Store$/i, 1]];
const parse = out => { let j; try { j = JSON.parse(out); } catch { return null; } return (Array.isArray(j) ? j : [j]).filter(x => x && typeof x.k === 'string' && RK.test(x.k) && PLACES.some(([g, re, val]) => g === x.g && re.test(x.k) && !!val === (typeof x.v === 'string' && !!x.v))).map((x, id) => ({ id, g: x.g, k: x.k, v: x.v || null, t: String(x.t || '') })); };
module.exports = { GROUPS, SCRIPT, parse };
