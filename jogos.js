// jogos.js - biblioteca (Steam, Epic, Riot e adicionados) e ajustes por jogo. Só lê as pastas das lojas; os ajustes ficam no registro do usuário.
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
// "~ FLAG1 FLAG2": liga ou desliga uma opção sem mexer nas outras. '' = o valor pode ser apagado
function setFlag(cur, flag, on) { const l = String(cur || '').split(/\s+/).filter(x => x && x !== '~' && x !== flag); if (on) l.push(flag); return l.length ? '~ ' + l.join(' ') : ''; }
const hasFlag = (cur, flag) => String(cur || '').split(/\s+/).includes(flag);
const TW = { fse: ['L', 'DISABLEDXMAXIMIZEDWINDOWEDMODE'], dpi: ['L', 'HIGHDPIAWARE'], gpu: ['G', '2'] };
function setGpu(cur, on) { const l = String(cur || '').split(';').map(s => s.trim()).filter(s => s && !/^GpuPreference=/i.test(s)); if (on) l.push('GpuPreference=2'); return l.length ? l.join(';') + ';' : ''; }
const state = (lay, gpu) => ({ fse: hasFlag(lay, TW.fse[1]), dpi: hasFlag(lay, TW.dpi[1]), gpu: /GpuPreference=2/i.test(gpu || '') });
module.exports = { LAY, GPU, mainExe, steamGames, steamCover, epicGames, setFlag, setGpu, state, TW };
