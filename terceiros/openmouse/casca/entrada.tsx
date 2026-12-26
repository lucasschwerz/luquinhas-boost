import "../fonte/src/styles/index.css";
import "./tema.css";
import { createRoot } from "react-dom/client";

import { ensureDisplayLocale } from "../fonte/src/i18n/index";
import type { InterfaceLocale } from "../fonte/src/features/settings/interface-preferences";

import { instalarHid } from "./hid.ts";
import { dizer, ouvir, pedir } from "./pai.ts";
import { DESENHO } from "./imagens.ts";
import "./info.tsx";
import { botoes } from "./pergunta.ts";
import { T } from "./textos.ts";
import firmware from "./firmware.json";

// versões de firmware conhecidas quando esta versão foi feita. Com internet, a lista vem mais nova
(globalThis as any).__lbFw = firmware;
// links abrem no navegador da pessoa, depois que a janela pergunta
const fora = (u: string) => { if (/^(https:|ms-settings:)/.test(u)) void pedir("abrir", u).catch(() => {}); return null; };
window.open = ((u?: string | URL) => fora(String(u ?? ""))) as typeof window.open;
document.addEventListener("click", (e) => { const a = (e.target as Element)?.closest?.("a[href]") as HTMLAnchorElement | null; if (!a || a.hasAttribute("download") || a.href.startsWith("blob:")) return; e.preventDefault(); fora(a.href); }, true);

// foto que não chega (sem internet, ou modelo sem foto) vira o desenho do app, em vez de imagem quebrada
document.addEventListener("error", (e) => { const i = e.target as HTMLImageElement; if (i?.tagName !== "IMG" || !i.src.startsWith("https://img.openmouse.app/") || i.closest(".lb-foto")) return; const u = i.src; setTimeout(() => { if (i.src === u || i.hidden) { i.hidden = false; i.src = DESENHO; } }); }, true);

// a janela manda o idioma, as cores do tema e, nos testes, um mouse de mentira
const PREFS = "openmouse-interface-settings-v1"; let ligado = false;
const pintar = (v: Record<string, string>, modo: string, calmo: boolean) => { const r = document.documentElement; for (const [k, x] of Object.entries(v)) r.style.setProperty(k, x); r.style.setProperty("--accent-rgb", (v["--acrgb"] || "168,85,247").split(",").join(" ")); r.dataset.mode = modo; r.dataset.interfaceTheme = modo === "light" ? "light" : "lb"; r.classList.toggle("reduce-interface-motion", calmo); };
ouvir("tema", (d) => pintar(d.v, d.modo, d.calmo));
ouvir("cfg", async (d) => {
  pintar(d.v, d.modo, d.calmo); if (ligado) return; ligado = true;
  const idioma = (["pt", "en", "es"].includes(d.idioma) ? d.idioma : "pt") as InterfaceLocale; let p: Record<string, unknown> = {}; try { p = JSON.parse(localStorage.getItem(PREFS) || "{}"); } catch { /* começa do padrão */ }
  localStorage.setItem(PREFS, JSON.stringify({ ...p, theme: "Violet", colorMode: d.modo === "light" ? "Light" : "Dark", locale: idioma, reducedMotion: !!d.calmo, enabledSounds: false, holidayMode: false, expandSections: true, instantFlash: p.instantFlash === true }));
  document.documentElement.lang = idioma === "pt" ? "pt-BR" : idioma; await ensureDisplayLocale(idioma);
  const loc = idioma === "pt" ? "pt-BR" : idioma === "es" ? "es-ES" : "en-US", num = Number.prototype.toLocaleString; Number.prototype.toLocaleString = function (l?: any, o?: any) { return num.call(this, l ?? loc, { useGrouping: "always", ...o } as any); }; // 3.200 em português, 3,200 em inglês
  botoes(T(idioma as any, "Continuar"), T(idioma as any, "Cancelar")); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (x: string) => pedir("copiar", x) } }); instalarHid(); const mod = await import("../fonte/src/device/controller"), { Casca } = await import("./Casca.tsx"); (window as any).__om = mod; mod.refreshInterface(); mod.setPreference("locale", idioma); mod.start(); createRoot(document.getElementById("raiz")!).render(<Casca idioma={idioma as any} />);
});
dizer("pronto");
