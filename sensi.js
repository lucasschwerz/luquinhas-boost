// sensi.js - conversor de sensibilidade. A conta é uma só: quantos graus a câmera gira a cada sinal do mouse. Testado em test/.
// Os números de cada jogo foram conferidos em mais de uma fonte independente (dez/2026). Jogo em que as fontes discordam ficou de fora.
(function (g, f) { if (typeof module !== 'undefined') module.exports = f(); else g.SENSI = f(); })(this, () => {
  const V = 914.4; // 360 graus x 2,54 cm
  // y: graus por sinal com sensibilidade 1. f/i: ida e volta, para jogos em que a escala não é uma multiplicação. st: menor passo que o jogo aceita. d: casas mostradas quando o passo não é conhecido
  // w: onde fica no jogo. o: observação. re: como o jogo aparece na biblioteca
  const G = [
    { id: 'cs2', n: 'Counter-Strike 2', y: .022, d: 3, min: .001, w: 'Configurações → Teclado/Mouse', re: /counter-strike 2|^cs ?2$|counter-strike: global/i },
    { id: 'val', n: 'VALORANT', y: .07, st: .001, w: 'Configurações → Geral → Mouse → Sensibilidade: mira', re: /valorant/i },
    { id: 'fn', n: 'Fortnite', y: .005555, st: .1, max: 100, u: '%', w: 'Configurações → Mouse e teclado. Use o mesmo valor em X e Y', re: /fortnite/i },
    { id: 'apex', n: 'Apex Legends', y: .022, st: .01, w: 'Configurações → Mouse/Teclado', re: /apex legends/i },
    { id: 'r6', n: 'Rainbow Six Siege', y: .00572957795, st: 1, min: 1, w: 'Opções → Controles. Use o mesmo valor na horizontal e na vertical', o: 'O jogo só aceita número inteiro, por isso pode sobrar uma diferença.', re: /rainbow six.*siege/i },
    { id: 'cod', n: 'Call of Duty e Warzone', y: .0066, st: .01, w: 'Configurações → Teclado e mouse', o: 'Black Ops 6 e 7, Modern Warfare II e III e Warzone.', re: /call of duty|warzone/i },
    { id: 'ow2', n: 'Overwatch 2', y: .0066, st: .01, max: 100, w: 'Opções → Controles → Geral', re: /overwatch/i },
    { id: 'pubg', n: 'PUBG', f: s => 80 / 18000 * 10 ** (s / 50), i: g => 50 * Math.log10(g * 18000 / 80), d: 1, min: 1, max: 100, o: 'Vale para a terceira pessoa. Na primeira, confira com a régua.', re: /pubg|battlegrounds/i },
    { id: 'rivals', n: 'Marvel Rivals', y: .0175, st: .01, o: 'Desligue a aceleração e a suavização do mouse no jogo.', re: /marvel rivals/i },
    { id: 'bf6', n: 'Battlefield 6', f: s => .00173623 * s + .00231498, i: g => (g - .00231498) / .00173623, d: 1, min: .1, max: 100, re: /battlefield.{0,3}6/i },
    { id: 'finals', n: 'THE FINALS', y: .001, d: 1, re: /the finals/i },
    { id: 'arc', n: 'ARC Raiders', y: .001360975, d: 1, o: 'Vale para o campo de visão 70.', re: /arc raiders/i },
    { id: 'dead', n: 'Deadlock', y: .044, d: 2, re: /deadlock/i },
    { id: 'rust', n: 'Rust', y: .1125, d: 3, o: 'Vale para o campo de visão 75.', re: /^rust$/i },
    { id: 'eft', n: 'Escape from Tarkov', y: .125, d: 2, re: /tarkov/i },
    { id: 'd2', n: 'Destiny 2', y: .0066, d: 2, re: /destiny 2/i },
    { id: 'tf2', n: 'Team Fortress 2', y: .022, d: 3, re: /team fortress/i },
    { id: 'csgo', n: 'CS:GO, CS Source e CS 1.6', y: .022, d: 3 },
    { id: 'l4d2', n: 'Left 4 Dead 2', y: .022, d: 3, re: /left 4 dead 2/i },
    { id: 'tita', n: 'Titanfall 2', y: .022, d: 2, re: /titanfall/i },
    { id: 'gmod', n: "Garry's Mod", y: .022, d: 3, re: /garry/i },
    { id: 'hl2', n: 'Half-Life 2', y: .022, d: 3, re: /half-life 2/i },
    { id: 'qc', n: 'Quake Champions', y: .022, d: 2, re: /quake champions/i },
    { id: 'ql', n: 'Quake Live', y: .022, d: 3, re: /quake live/i },
    { id: 'rbx', n: 'Roblox', y: .39783, d: 3, re: /roblox/i },
    { id: 'mc', n: 'Minecraft (Java)', f: s => 1.2 * (.003 * s + .2) ** 3, i: g => (Math.cbrt(g / 1.2) - .2) / .003, st: 1, min: 0, max: 200, u: '%', re: /minecraft/i },
    { id: 'aim', n: 'Aim Lab', y: .05, d: 3, t: 1, re: /aim ?labs?$/i },
    { id: 'kov', n: 'KovaaK’s', y: .022, d: 3, t: 1, o: 'Com a escala de sensibilidade em "Quake/Source".', re: /kovaak/i },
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
