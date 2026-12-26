// sensi.js - conversor de sensibilidade. A conta é uma só: quantos graus a câmera gira a cada sinal do mouse. Testado em test/.
// Os números de cada jogo foram conferidos em mais de uma tabela publicada (dez/2026). Jogo em que elas discordam, ou que só uma traz, ficou de fora.
(function (g, f) { if (typeof module !== 'undefined') module.exports = f(); else g.SENSI = f(); })(this, () => {
  const V = 914.4; // 360 graus x 2,54 cm
  // y: graus por sinal com sensibilidade 1. f/i: ida e volta, para jogos em que a escala não é uma multiplicação. st: menor passo que o jogo aceita. d: casas mostradas quando o passo não é conhecido
  // w: onde fica no jogo. o: observação. re: como o jogo aparece na biblioteca. c: tipo (tat, br, war, are, camp)
  // os Call of Duty de antes do Black Ops 4 usam a escala da Quake, 3,33 vezes maior que a dos novos
  const OLD = '\\((?:2003|2009|2011)\\)|duty 2$|4: modern|world at war|black ops(?: ii| iii| 1| 2| 3)?$|ghosts|advanced warfare|infinite warfare|ww ?(?:ii|2)|remastered';
  const G = [
    { id: 'cs2', n: 'Counter-Strike 2', y: .022, d: 3, min: .001, w: 'Configurações → Teclado/Mouse', re: /counter-strike 2|^cs ?2$|counter-strike: global/i },
    { id: 'val', n: 'VALORANT', y: .07, st: .001, w: 'Configurações → Geral → Mouse → Sensibilidade: mira', re: /valorant/i },
    { id: 'fn', n: 'Fortnite', y: .005555, st: .1, max: 100, u: '%', w: 'Configurações → Mouse e teclado. Use o mesmo valor em X e Y', re: /fortnite/i },
    { id: 'apex', n: 'Apex Legends', y: .022, st: .01, w: 'Configurações → Mouse/Teclado', re: /apex legends/i },
    { id: 'r6', n: 'Rainbow Six Siege', y: .00572957795, st: 1, min: 1, w: 'Opções → Controles. Use o mesmo valor na horizontal e na vertical', o: 'O jogo só aceita número inteiro, por isso pode sobrar uma diferença.', re: /rainbow six.*siege/i },
    { id: 'cod', n: 'Call of Duty e Warzone', y: .0066, st: .01, w: 'Configurações → Teclado e mouse', o: 'Warzone, Black Ops 4, 6, 7 e Cold War, Vanguard e todo Modern Warfare de 2019 em diante.', re: new RegExp(`warzone|^(?!.*(?:${OLD})).*call of duty`, 'i') },
    { id: 'ow2', n: 'Overwatch 2', y: .0066, st: .01, max: 100, w: 'Opções → Controles → Geral', re: /overwatch/i },
    { id: 'pubg', n: 'PUBG', f: s => 80 / 18000 * 10 ** (s / 50), i: g => 50 * Math.log10(g * 18000 / 80), d: 1, min: 1, max: 100, o: 'Vale para a terceira pessoa. Na primeira, confira com a régua.', re: /pubg|battlegrounds/i },
    { id: 'rivals', n: 'Marvel Rivals', y: .0175, st: .01, o: 'Desligue a aceleração e a suavização do mouse no jogo.', re: /marvel rivals/i },
    { id: 'bf6', c: 'war', n: 'Battlefield 6', f: s => .00173623 * s + .00231498, i: g => (g - .00231498) / .00173623, d: 1, min: .1, max: 100, re: /battlefield.{0,3}6/i },
    { id: 'finals', c: 'are', n: 'THE FINALS', y: .001, d: 1, re: /the finals/i },
    { id: 'arc', c: 'br', n: 'ARC Raiders', y: .001360975, d: 1, o: 'Vale para o campo de visão 70.', re: /arc raiders/i },
    { id: 'dead', c: 'are', n: 'Deadlock', y: .044, d: 2, re: /deadlock/i },
    { id: 'rust', c: 'br', n: 'Rust', y: .1125, d: 3, o: 'Vale para o campo de visão 75.', re: /^rust$/i },
    { id: 'eft', c: 'br', n: 'Escape from Tarkov', y: .125, d: 2, re: /tarkov/i },
    { id: 'd2', c: 'camp', n: 'Destiny 2', y: .0066, d: 2, re: /destiny 2/i },
    { id: 'tf2', c: 'are', n: 'Team Fortress 2', y: .022, d: 3, re: /team fortress 2/i },
    { id: 'csgo', c: 'tat', n: 'CS:GO, Source, 1.6 e Condition Zero', y: .022, d: 3, re: /counter-strike(: (source|condition zero))?$/i },
    { id: 'l4d2', c: 'camp', n: 'Left 4 Dead 2', y: .022, d: 3, re: /left 4 dead 2/i },
    { id: 'tita', c: 'are', n: 'Titanfall 1 e 2', y: .022, d: 2, re: /titanfall/i },
    { id: 'gmod', c: 'camp', n: "Garry's Mod", y: .022, d: 3, re: /garry/i },
    { id: 'hl2', c: 'camp', n: 'Half-Life 2', y: .022, d: 3, re: /half-life 2|half-life: source/i },
    { id: 'qc', c: 'are', n: 'Quake Champions', y: .022, d: 2, re: /quake champions/i },
    { id: 'ql', c: 'are', n: 'Quake Live', y: .022, d: 3, re: /quake live/i },
    { id: 'rbx', c: 'camp', n: 'Roblox', y: .39783, d: 3, re: /roblox/i },
    { id: 'mc', c: 'camp', n: 'Minecraft (Java)', f: s => 1.2 * (.003 * s + .2) ** 3, i: g => (Math.cbrt(g / 1.2) - .2) / .003, st: 1, min: 0, max: 200, u: '%', re: /minecraft/i },
    { id: 'sand', c: 'tat', n: 'Insurgency: Sandstorm', y: .14, d: 3, re: /insurgency.*sandstorm/i },
    { id: 'ins', c: 'tat', n: 'Insurgency', y: .022, d: 3, re: /^insurgency$/i },
    { id: 'ron', c: 'tat', n: 'Ready or Not', y: .175, d: 3, re: /ready or not/i },
    { id: 'wf', c: 'tat', n: 'Warface', y: .00333, d: 2, re: /warface/i },
    { id: 'bsq', c: 'tat', n: 'Black Squad', y: 360 / 65536, d: 2, re: /black squad/i },
    { id: 'hunt', c: 'br', n: 'Hunt: Showdown 1896', y: .0429718, d: 2, re: /hunt: showdown/i },
    { id: 'abi', c: 'br', n: 'Arena Breakout: Infinite', y: .102375, d: 3, o: 'Vale para o campo de visão 90.', re: /arena breakout/i },
    { id: 'mara', c: 'br', n: 'Marathon', y: .0033, d: 2, re: /^marathon$/i },
    { id: 'dayz', c: 'br', n: 'DayZ', y: .178571, d: 3, o: 'Vale para o campo de visão padrão do jogo.', re: /^dayz$/i },
    { id: 'f84', c: 'br', n: 'Farlight 84', y: .022, d: 2, re: /farlight/i },
    { id: 'sdtd', c: 'br', n: '7 Days to Die', y: .25, d: 3, re: /7 days to die/i },
    { id: 'bfo', c: 'war', n: 'Battlefield 4, 1 e V', f: s => .0034377468 * s + .011459156, i: g => (g - .011459156) / .0034377468, d: 1, min: .1, max: 100, re: /battlefield.{0,3}(4|1|v)$/i },
    { id: 'squad', c: 'war', n: 'Squad', y: .174983, d: 3, o: 'Vale para o campo de visão 90.', re: /^squad$/i },
    { id: 'bbr', c: 'war', n: 'BattleBit Remastered', y: .0005, d: 1, re: /battlebit/i },
    { id: 'wdg', c: 'war', n: 'WARDOGS', f: s => .07 * (.47368421 * s + .05263158), i: g => (g / .07 - .05263158) / .47368421, d: 2, re: /wardogs/i },
    { id: 'codo', c: 'war', n: 'Call of Duty clássicos', y: .022, d: 2, o: 'Do primeiro ao WWII, incluindo Black Ops 1, 2 e 3 e os Modern Warfare antigos.', re: new RegExp(`^(?=.*call of duty).*(?:${OLD})`, 'i') },
    { id: 'dod', c: 'war', n: 'Day of Defeat', y: .022, d: 3, re: /day of defeat/i },
    { id: 'doi', c: 'war', n: 'Day of Infamy', y: .022, d: 3, re: /day of infamy/i },
    { id: 'haloi', c: 'are', n: 'Halo Infinite', y: .0225, d: 2, o: 'Com a escala de sensibilidade em 1.', re: /halo infinite/i },
    { id: 'mcc', c: 'are', n: 'Halo: The Master Chief Collection', y: .0222222, d: 2, re: /master chief/i },
    { id: 'sg2', c: 'are', n: 'Splitgate 2', y: .01117, d: 2, o: 'Vale também para o SPLITGATE: Arena Reloaded.', re: /splitgate(:| 2)/i },
    { id: 'pal', c: 'are', n: 'Paladins', y: .00915527, d: 2, o: 'Vale para o campo de visão 100.', re: /paladins/i },
    { id: 'stri', c: 'are', n: 'Strinova', y: .0138819, d: 2, re: /strinova/i },
    { id: 'krk', c: 'are', n: 'Krunker', y: .13751, d: 3, o: 'Vale com a escala de tela do Windows em 100%.', re: /krunker/i },
    { id: 'dme', c: 'are', n: 'DOOM Eternal', y: .022, d: 2, re: /doom ?eternal/i },
    { id: 'dmd', c: 'are', n: 'DOOM: The Dark Ages', y: .022, d: 2, re: /doom.*dark ages/i },
    { id: 'dm16', c: 'are', n: 'DOOM (2016)', y: .022, d: 2, re: /^doom( \(2016\))?$/i },
    { id: 'q12', c: 'are', n: 'Quake 1 e 2', y: .022, d: 2, re: /^quake( ii| 2)?$/i },
    { id: 'q3', c: 'are', n: 'Quake III Arena', y: .022, d: 2, re: /quake (iii|3)/i },
    { id: 'q4', c: 'are', n: 'Quake 4', y: .022, d: 2, re: /quake (iv|4)$/i },
    { id: 'wet', c: 'are', n: 'Wolfenstein: Enemy Territory', y: .022, d: 2, re: /enemy territory$/i },
    { id: 'xon', c: 'are', n: 'Xonotic', y: .022, d: 2, re: /xonotic/i },
    { id: 'tfc', c: 'are', n: 'Team Fortress Classic', y: .022, d: 3, re: /team fortress classic/i },
    { id: 'cp77', c: 'camp', n: 'Cyberpunk 2077', y: .01, d: 1, re: /cyberpunk/i },
    { id: 'hd2', c: 'camp', n: 'Helldivers 2', y: .5729578, d: 3, re: /helldivers.{0,2} 2/i },
    { id: 'bl2', c: 'camp', n: 'Borderlands 2', y: 360 / 65536, d: 1, re: /borderlands 2/i },
    { id: 'bl3', c: 'camp', n: 'Borderlands 3', y: .00700389, d: 1, o: 'Vale para o campo de visão 90.', re: /borderlands.? 3/i },
    { id: 'pd2', c: 'camp', n: 'PAYDAY 2', y: .015, d: 2, re: /payday 2/i },
    { id: 'pd3', c: 'camp', n: 'PAYDAY 3', y: .07, d: 3, re: /payday 3/i },
    { id: 'ror2', c: 'camp', n: 'Risk of Rain 2', y: .5, d: 3, re: /risk of rain 2/i },
    { id: 'l4d', c: 'camp', n: 'Left 4 Dead', y: .022, d: 3, re: /left 4 dead$/i },
    { id: 'hl', c: 'camp', n: 'Half-Life', y: .022, d: 3, o: 'Vale também para Opposing Force e Blue Shift.', re: /^half-life(: (opposing force|blue shift))?$/i },
    { id: 'port', c: 'camp', n: 'Portal 1 e 2', y: .022, d: 3, re: /^portal( 2)?$/i },
    { id: 'bm', c: 'camp', n: 'Black Mesa', y: .022, d: 3, re: /black mesa/i },
    { id: 'nmr', c: 'camp', n: 'No More Room in Hell', y: .022, d: 3, re: /no more room in hell$/i },
    { id: 'sven', c: 'camp', n: 'Sven Co-op', y: .022, d: 3, re: /sven co-?op/i },
    { id: 'wtw', c: 'camp', n: 'Return to Castle Wolfenstein', y: .022, d: 2, re: /return to castle wolfenstein/i },
    { id: 'aim', n: 'Aim Lab', y: .05, d: 3, t: 1, re: /aim ?labs?$/i },
    { id: 'kov', n: 'KovaaK’s', y: .022, d: 3, t: 1, o: 'Com a escala de sensibilidade em "Quake/Source".', re: /kovaak/i },
    { id: 'a3d', n: '3D Aim Trainer', y: .0066, d: 2, t: 1, o: 'Com a escala do Overwatch.', re: /3d aim trainer/i },
  ];
  const by = id => G.find(x => x.id === id), num = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
  const deg = (x, s) => x.f ? x.f(s) : x.y * s, inv = (x, g) => x.i ? x.i(g) : g / x.y;
  const round = (v, st) => { const k = Math.round(1 / st); return Math.round(v * k) / k; }, dec = x => x.st ? Math.max(0, Math.round(-Math.log10(x.st))) : x.d;
  // g: jogo de origem, ou "cm" quando a pessoa mediu a volta com a régua. dpi2: DPI que vai usar no outro jogo
  function convert({ g, s, dpi, dpi2 }) {
    s = num(s); dpi = num(dpi); dpi2 = num(dpi2) || dpi; const x = by(g); if (!s || !dpi || (g !== 'cm' && !x) || s > 5000 || dpi > 64000 || dpi2 > 64000 || dpi < 50 || dpi2 < 50) return null;
    const d = g === 'cm' ? V / (s * dpi) : deg(x, s); if (!(d > 0)) return null; const cm = V / (d * dpi), t = d * dpi / dpi2;
    if (cm < .5 || cm > 2000) return null; // fora do que alguém usaria: número digitado errado
    const rows = G.map(q => {
      const e = inv(q, t), lo = q.min === undefined ? 10 ** -dec(q) : q.min, out = !Number.isFinite(e) || e < lo - 10 ** -dec(q) / 2 || (q.max && e > q.max + 10 ** -dec(q) / 2); if (out) return { id: q.id, out: true };
      let v = round(e, q.st || 10 ** -q.d); if (q.max && v > q.max) v = q.max; if (v < lo) v = lo; const c = V / (deg(q, v) * dpi2); return { id: q.id, v, x: e, cm: c, off: (cm / c - 1) * 100, txt: v.toFixed(dec(q)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') };
    });
    return { cm, half: cm / 2, edpi: g === 'cm' ? null : s * dpi, speed: cm < 25 ? 'fast' : cm <= 55 ? 'mid' : 'slow', rows, dpi: dpi2 };
  }
  return { G, by, convert, num };
});
