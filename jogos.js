// jogos.js - biblioteca (Steam, Epic, Xbox, EA, Ubisoft, Rockstar, Battle.net, GOG, Riot, Roblox e adicionados) e ajustes por jogo. Só lê as pastas das lojas; os ajustes ficam no registro do usuário.
const fs = require('fs'), path = require('path');
const LAY = 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\AppCompatFlags\\Layers', GPU = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences';
const vdf = (t, k) => (t.match(new RegExp('"' + k + '"\\s+"([^"]*)"', 'i')) || [])[1];
const NOT_GAME = new Set(['228980', '250820', '1070560', '1391110', '1628350', '1493710', '431960']);
const BAD_EXE = /unins|setup|install|redist|crash|report|vc_|dxweb|launcher|easyanticheat|battleye|helper|console|server|cef|webview|unitycrash/i;
const KNOWN = { 730: ['game', 'bin', 'win64', 'cs2.exe'], 570: ['game', 'bin', 'win64', 'dota2.exe'] };
// maior .exe da pasta (até 3 níveis), ignorando instaladores e auxiliares
function mainExe(dir) {
  let best = null, n = 0; const walk = (d, lv) => { let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { if (++n > 6000) return; const p = path.join(d, e.name); if (e.isDirectory()) { if (lv < 3 && !/redist|_commonredist|support|directx/i.test(e.name)) walk(p, lv + 1); } else if (/\.exe$/i.test(e.name) && !BAD_EXE.test(e.name)) { try { const s = fs.statSync(p).size; if (!best || s > best.s) best = { p, s }; } catch {} } } };
  walk(dir, 0); return best && best.p;
}
function steamGames(root) {
  const libs = new Set([root]), o = []; try { for (const m of fs.readFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8').matchAll(/"path"\s+"([^"]+)"/g)) libs.add(m[1].replace(/\\\\/g, '\\')); } catch {}
  const seen = new Set();
  for (const lib of libs) { let l = []; try { l = fs.readdirSync(path.join(lib, 'steamapps')); } catch {} for (const f of l) { const m = f.match(/^appmanifest_(\d+)\.acf$/); if (!m || NOT_GAME.has(m[1]) || seen.has(m[1])) continue; try { const t = fs.readFileSync(path.join(lib, 'steamapps', f), 'utf8'), n = vdf(t, 'name'), sub = vdf(t, 'installdir'); if (!n || !sub) continue; const dir = path.join(lib, 'steamapps', 'common', sub); if (/^(proton|steam linux|steamworks)/i.test(n) || !fs.existsSync(dir)) continue; seen.add(m[1]); o.push({ key: 'steam:' + m[1], store: 'Steam', app: m[1], n, dir, size: +vdf(t, 'SizeOnDisk') || 0, last: (+vdf(t, 'LastPlayed') || 0) * 1000, exe: KNOWN[m[1]] ? path.join(dir, ...KNOWN[m[1]]) : null }); } catch {} } }
  return o;
}
function steamCover(root, app) {
  const b = path.join(root, 'appcache', 'librarycache'), t = [path.join(b, app, 'library_600x900.jpg'), path.join(b, app + '_library_600x900.jpg')];
  try { for (const e of fs.readdirSync(path.join(b, app), { withFileTypes: true })) if (e.isDirectory()) t.push(path.join(b, app, e.name, 'library_600x900.jpg'), path.join(b, app, e.name, 'library_capsule.jpg')); } catch {}
  for (const p of t) try { const s = fs.statSync(p).size; if (s > 500 && s < 900000) return 'data:image/jpeg;base64,' + fs.readFileSync(p).toString('base64'); } catch {}
  return null;
}
function epicGames(pd) {
  const d = path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests'), o = []; let l = []; try { l = fs.readdirSync(d); } catch {}
  for (const f of l) if (/\.item$/i.test(f)) try { const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); if (j.bIsApplication === false || !fs.existsSync(j.InstallLocation)) continue; o.push({ key: 'epic:' + j.AppName, store: 'Epic', n: j.DisplayName, dir: j.InstallLocation, size: j.InstallSize || 0, last: 0, exe: j.LaunchExecutable ? path.join(j.InstallLocation, j.LaunchExecutable) : null }); } catch {}
  return o;
}
// O launcher novo da Epic (fim de 2026) apaga a pasta Manifests e passa a guardar tudo em %LOCALAPPDATA%\com.epicgames.eglv2:
// installations.jsonl tem uma linha por mudança, e a última linha de cada instalação é o estado atual dela.
const EGL2 = lad => path.join(lad, 'com.epicgames.eglv2'), readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
const REAL = { fortnite: ['FortniteGame', 'Binaries', 'Win64', 'FortniteClient-Win64-Shipping.exe'] }; // o jogo de verdade, quando a Epic aponta para um lançador
function epicNew(lad) {
  const d = EGL2(lad), live = new Map(); let t = ''; try { t = fs.readFileSync(path.join(d, 'installations.jsonl'), 'utf8'); } catch { return []; }
  for (const s of t.split(/\r?\n/)) { let j; try { j = JSON.parse(s); } catch { continue; } if (!j || !j.installationId) continue; const k = String(j.installationId).toLowerCase(); if (j.deleted) live.delete(k); else live.set(k, j); }
  const cat = ((readJ(path.join(d, 'cache', 'prod', 'catalog-cache.json')) || {}).items) || {}, o = [];
  for (const j of live.values()) {
    if (!j.dir || !j.artifactId || j.complete === false || j.parentInstallationId || !fs.existsSync(j.dir)) continue;
    const old = readJ(path.join(d, 'import-scan', 'v1-items', j.installationId + '.item')) || {}, it = (cat[j.itemId] || {}).item || {}, cs = (it.categories || []).map(c => c && c.path), oc = old.AppCategories;
    if (it.mainGameItem || cs.includes('addons') || (cs.length && !cs.includes('games')) || (Array.isArray(oc) && !oc.includes('games'))) continue; // expansão, Unreal Engine, plugins
    const real = REAL[String(j.artifactId).toLowerCase()], rp = real && path.join(j.dir, ...real), le = j.launchExecutable ? path.join(j.dir, ...String(j.launchExecutable).split(/[\\/]/)) : null;
    o.push({ key: 'epic:' + j.artifactId, store: 'Epic', n: String(old.DisplayName || it.title || path.basename(j.dir)).trim(), dir: j.dir, size: +old.InstallSize || 0, last: 0, exe: rp && fs.existsSync(rp) ? rp : le, uri: j.namespace && j.itemId ? `${j.namespace}:${j.itemId}:${j.artifactId}` : j.artifactId, img: (it.keyImages || []).filter(i => i && i.url && /^Diesel(GameBoxTall|StoreFrontTall|GameBox)$/.test(i.type)).sort((a, b) => /Tall/.test(b.type) - /Tall/.test(a.type)).slice(0, 1).map(i => ({ url: i.url, md5: i.md5 }))[0] || null });
  }
  return o;
}
function epicCover(lad, img) { // a capa que o launcher já baixou
  if (!img || !/^[0-9a-f]{32}$/i.test(img.md5 || '')) return null; const d = path.join(EGL2(lad), 'images'); let f; try { f = fs.readdirSync(d).find(x => x.toLowerCase().startsWith(img.md5.toLowerCase())); } catch {} return f ? imgUri(path.join(d, f)) : null;
}
function imgUri(p) { try { const b = fs.readFileSync(p); if (b.length < 500 || b.length > 3e6) return null; const m = b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : b.toString('latin1', 1, 4) === 'PNG' ? 'png' : b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null; return m ? `data:image/${m};base64,${b.toString('base64')}` : null; } catch { return null; } }
// Xbox e Game Pass: cada disco tem uma pasta XboxGames, e cada jogo tem um MicrosoftGame.config
function xboxGames(roots) {
  const o = []; for (const r of roots) { let l = []; try { l = fs.readdirSync(r, { withFileTypes: true }); } catch {} for (const e of l) { if (!e.isDirectory() || /^(gamesave|minecraft launcher)$/i.test(e.name)) continue; const d = path.join(r, e.name, 'Content'); let c; try { c = fs.readFileSync(path.join(d, 'MicrosoftGame.config'), 'utf8'); } catch { continue; } const x = [...c.matchAll(/<Executable\b[^>]*\bName="([^"]+)"/gi)].map(m => m[1])[0]; o.push({ key: 'xbox:' + e.name, store: 'Xbox', n: e.name, dir: d, size: 0, last: 0, exe: x ? path.join(d, ...x.split(/[\\/]/)) : null }); } }
  return o;
}
// lojas que registram o jogo no "Aplicativos instalados" do Windows. reg = { u: [{ k, n, l, x, p }], ubi: [{ k, l }], gog: [{ k, n, l, x }] }
const SREG = `$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$u=@(foreach($r in 'HKLM:\\SOFTWARE\\Microsoft','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft','HKCU:\\SOFTWARE\\Microsoft'){foreach($k in @(Get-ChildItem ($r+'\\Windows\\CurrentVersion\\Uninstall'))){$n=[string]$k.GetValue('DisplayName');$l=[string]$k.GetValue('InstallLocation');if($n -and $l){@{k=$k.PSChildName;n=$n;l=$l;x=[string]$k.GetValue('UninstallString');p=[string]$k.GetValue('Publisher')}}}});$b=@(foreach($k in @(Get-ChildItem 'HKLM:\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs')){@{k=$k.PSChildName;l=[string]$k.GetValue('InstallDir')}});$g=@(foreach($k in @(Get-ChildItem 'HKLM:\\SOFTWARE\\WOW6432Node\\GOG.com\\Games')){if(-not $k.GetValue('dependsOn')){@{k=$k.PSChildName;n=[string]$k.GetValue('gameName');l=[string]$k.GetValue('path');x=[string]$k.GetValue('exe')}}});ConvertTo-Json -Compress -Depth 4 -InputObject @{u=$u;ubi=$b;gog=$g}`;
const LAUNCH = /launcher|social club|riot client|ea app|ea desktop|battle\.net$|ubisoft connect|galaxy|vanguard|anti-?cheat|redistributable|runtime|overlay/i;
function regGames(reg, has = fs.existsSync) {
  const o = [], add = (store, k, n, l, exe = null) => { l = String(l || '').replace(/^"|"$/g, '').replace(/[\\/]+$/, ''); if (n && l && !LAUNCH.test(n) && has(l)) o.push({ key: store.toLowerCase().replace(/\W/g, '') + ':' + k, store, n: n.replace(/[™®]/g, '').trim(), dir: l, size: 0, last: 0, exe }); };
  for (const g of reg.gog || []) add('GOG', g.k, g.n, g.l, g.x || null);
  for (const b of reg.ubi || []) add('Ubisoft', b.k, ((reg.u || []).find(e => e.k === 'Uplay Install ' + b.k) || {}).n || path.win32.basename(String(b.l).replace(/[\\/]+$/, '')), b.l);
  for (const e of reg.u || []) { const s = e.x || ''; if (/^riot game /i.test(e.k)) add('Riot', e.k.slice(10), e.n, e.l); else if (/Battle\.net/i.test(s) && !/battle\.net/i.test(e.n)) add('Battle.net', e.k, e.n, e.l); else if (/Rockstar Games[\\/]Launcher/i.test(s)) add('Rockstar', e.k, e.n, e.l); else if (/EAInstaller|\\EA Games\\/i.test(s + e.l) && !/^Steam App/i.test(e.k)) add('EA', e.k, e.n, e.l); }
  return o;
}
function robloxGame(lad) { const r = path.join(lad, 'Roblox', 'Versions'); let b = null; try { for (const v of fs.readdirSync(r)) { const p = path.join(r, v, 'RobloxPlayerBeta.exe'); try { const t = fs.statSync(p).mtimeMs; if (!b || t > b.t) b = { p, t }; } catch {} } } catch {} return b ? [{ key: 'roblox:player', store: 'Roblox', n: 'Roblox', dir: path.dirname(b.p), size: 0, last: 0, exe: b.p, vol: 1 }] : []; }
// o mesmo jogo pode aparecer em duas lojas (Ubisoft comprado na Steam): fica o primeiro
function dedupe(l) { const s = [], norm = d => d.toLowerCase().replace(/\//g, '\\').replace(/\\+$/, ''); return l.filter(g => { const d = norm(g.dir); if (s.some(x => x === d || d.startsWith(x + '\\') || x.startsWith(d + '\\'))) return false; s.push(d); return true; }); }
// "~ FLAG1 FLAG2": liga ou desliga uma opção sem mexer nas outras. '' = o valor pode ser apagado
function setFlag(cur, flag, on) { const l = String(cur || '').split(/\s+/).filter(x => x && x !== '~' && x !== flag); if (on) l.push(flag); return l.length ? '~ ' + l.join(' ') : ''; }
const hasFlag = (cur, flag) => String(cur || '').split(/\s+/).includes(flag);
const TW = { fse: ['L', 'DISABLEDXMAXIMIZEDWINDOWEDMODE'], dpi: ['L', 'HIGHDPIAWARE'], gpu: ['G', '2'] };
function setGpu(cur, on) { const l = String(cur || '').split(';').map(s => s.trim()).filter(s => s && !/^GpuPreference=/i.test(s)); if (on) l.push('GpuPreference=2'); return l.length ? l.join(';') + ';' : ''; }
const state = (lay, gpu) => ({ fse: hasFlag(lay, TW.fse[1]), dpi: hasFlag(lay, TW.dpi[1]), gpu: /GpuPreference=2/i.test(gpu || '') });
module.exports = { LAY, GPU, SREG, mainExe, steamGames, steamCover, epicGames, epicNew, epicCover, xboxGames, regGames, robloxGame, dedupe, imgUri, setFlag, setGpu, state, TW };
