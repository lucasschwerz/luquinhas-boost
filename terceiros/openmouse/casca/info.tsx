// O "i" ao lado das opções de Filtros e Processamento: explica o que cada uma faz e o que ela custa. Só entram as que têm explicação confirmada.
import { Info } from "lucide-react";
import { T, type Idioma } from "./textos.ts";
const TEXTOS: Record<string, string> = {
  "slamclick-filter-toggle": "Evita o clique sem querer quando você levanta o mouse e bate ele de volta no mousepad. Bom para quem joga com sensibilidade baixa e levanta muito o mouse.",
  "motion-jitter-filter-toggle": "Segura o cursor que treme sozinho depois que você para o mouse. Isso aparece mais em DPI bem alto, como 6400. Em 800 DPI, a Endgame Gear não viu diferença entre ligado e desligado.",
  "egg-glass-mode-toggle": "Melhora a leitura do sensor em vidro. Em mousepad comum, deixe desligado: com ele ligado, quem escolhe o polling rate é o mouse, e o LOD fica só em 1 ou 2 mm.",
  "motion-sync-toggle": "Faz o sensor ler no mesmo ritmo em que o PC pede. O movimento fica mais regular, mas pode chegar um pouco depois: até 1 ms em 1000 Hz e até 0,125 ms em 8000 Hz. É questão de gosto.",
  "angle-snapping-toggle": "Endireita o movimento quando você faz uma linha quase reta. Ajuda a desenhar, mas mexe na sua mira. Para FPS, deixe desligado.",
  "ripple-control-toggle": "Diminui o tremido do cursor em DPI alto, mas atrasa o movimento. Para FPS, deixe desligado.",
  "performance-mode-toggle": "O sensor trabalha no máximo o tempo todo, para responder melhor. Em mouse sem fio, a bateria acaba mais rápido.",
  "hyper-mode-toggle": "O sensor trabalha no máximo o tempo todo, para responder melhor. Em mouse sem fio, a bateria acaba mais rápido.",
};
(globalThis as any).__lbInfo = (id: string | undefined, i: Idioma, nome: string) => { const k = id && TEXTOS[id]; if (!k) return null; const x = T(i, k); return <>{"\u2060"}<button type="button" className="lb-i" data-dica={x} aria-label={`${T(i, "O que faz")}: ${nome}. ${x}`}><Info /></button></>; }; // o caractere invisível prende o "i" à última palavra
// a caixinha: aparece com o mouse em cima, com o Tab, ou com um clique
const dica = document.createElement("div"); dica.id = "lb-dica"; dica.setAttribute("role", "tooltip"); let dono: Element | null = null;
const some = () => { dono = null; dica.classList.remove("on"); };
const mostra = (b: HTMLElement) => { dono = b; dica.textContent = b.dataset.dica!; (document.querySelector("dialog[open]") ?? document.body).append(dica); const r = b.getBoundingClientRect(), w = dica.offsetWidth, h = dica.offsetHeight, y = r.top - h - 9; dica.style.left = Math.max(12, Math.min(innerWidth - w - 22, r.left + r.width / 2 - w / 2)) + "px"; dica.style.top = (y < 44 ? r.bottom + 9 : y) + "px"; dica.classList.add("on"); };
const alvo = (e: Event) => (e.target as Element)?.closest?.<HTMLElement>(".lb-i") ?? null;
for (const t of ["mouseover", "focusin", "click"]) document.addEventListener(t, (e) => { const b = alvo(e); if (b) mostra(b); else if (t === "click") some(); });
for (const t of ["mouseout", "focusout"]) document.addEventListener(t, (e) => { if (alvo(e) && alvo(e) === dono) some(); }); document.addEventListener("scroll", some, true); document.addEventListener("keydown", (e) => { if (e.key === "Escape") some(); });
