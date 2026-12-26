// Casca.tsx - a aba Mouse do Luquinhas Boost: cabeçalho, escolha do mouse, abas e avisos com a cara do app. Os cartões de cada ajuste são os do OpenMouse.
import { Activity, ChevronDown, ChevronRight, Check, Heart, Info, Mouse, RotateCw, Ruler, Save, Search, Undo2, Usb, Wifi } from "lucide-react";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as control from "../fonte/src/device/controller";
import { GAME_PROFILE_FIELDS, pickSnapshot, type GameProfileSnapshot } from "../fonte/src/device/game-profile-snapshot";
import type { WorkspaceTab } from "../fonte/src/device/types";
import { PendingBar } from "../fonte/src/app/PendingBar";
import { ToastHost } from "../fonte/src/app/Toasts";
import { useControl } from "../fonte/src/app/useControl";
import { cardAvailability } from "../fonte/src/features/devices/cards/availability";
import { TabIcon, Workspace } from "../fonte/src/features/devices/OverviewPage";
import { availableWorkspaceTab, availableWorkspaceTabs } from "../fonte/src/features/devices/workspace-tabs";
import { isNoirKsnakeStatus } from "../fonte/src/device/noir";
import { batteryStateText, connectionLink, displayText, t, type I18nKey } from "../fonte/src/i18n/index";
import { UiLocaleContext } from "../fonte/src/shared/ui-locale";
import { SwitchButton } from "../fonte/src/shared/ui";
import { MODELOS } from "../modelos.ts";
import { DESENHO, deviceImageCandidates } from "./imagens.ts";
import { outros } from "./hid.ts";
import { dizer, pedir } from "./pai.ts";
import { T, type Idioma } from "./textos.ts";
const Testes = lazy(() => import("../fonte/src/features/hardware-test/HardwareTestPage").then((m) => ({ default: m.HardwareTestPage })));
const Compartilhar = lazy(() => import("../fonte/src/features/profiles/ShareProfileDialog").then((m) => ({ default: m.ShareProfileDialog })));

// ---------- o modelo já foi confirmado por alguém num mouse de verdade? Pelo nome que ele informa; sem nome igual, pelo número USB (o de um receptor não vale) ----------
const limpo = (s: string) => s.toLowerCase().replace(/\(.*?\)|wireless|wired|edition|gaming|mouse/g, "").replace(/[^a-z0-9+]+/g, "");
function confirmado(marca: string, nome: string, usb: number[]) { const b = limpo(marca), n = limpo(nome), l = MODELOS.filter((m) => limpo(m[0]) === b), a = l.filter((m) => { const x = limpo(m[1]); return x === n || b + x === n; }), c = a.length ? a : l.filter((m) => m[3].some((p) => usb.includes(p))); return c.some((m) => m[2]); }

// ---------- como o mouse estava na primeira leitura ----------
const GUARDA = "lbmouse-original"; type Guarda = Record<string, { quando: number; s: GameProfileSnapshot }>;
const guardados = (): Guarda => { try { return JSON.parse(localStorage.getItem(GUARDA) || "{}"); } catch { return {}; } };
const TUDO = Object.fromEntries(GAME_PROFILE_FIELDS.map((f) => [f, null])) as unknown as GameProfileSnapshot, igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const PROGRAMA: Record<string, string> = { Logitech: "Logitech", Razer: "Razer", SteelSeries: "SteelSeries", Corsair: "Corsair", Glorious: "Glorious", HyperX: "HyperX", ASUS: "ASUS" };
const Orbe = ({ children }: { children: ReactNode }) => <div className="lb-orbe"><i /><i /><i /><span>{children}</span></div>;
const Selo = ({ cor = "", children }: { cor?: string; children: ReactNode }) => <span className={"lb-selo " + cor}>{children}</span>;
function Foto({ nome, marca }: { nome: string; marca: string }) {
  const c = useMemo(() => deviceImageCandidates(control.getActiveDevice(), nome, "mouse"), [nome]), [i, por] = useState(0), [veio, chegou] = useState(false); useEffect(() => { por(0); chegou(false); }, [nome]); const n = Math.min(i, c.length - 1), foto = n < c.length - 1;
  // o desenho fica no lugar até a foto chegar, ou de vez quando o modelo não tem foto
  return <div className={"lb-foto" + (foto && veio ? "" : " desenho")}><i />{foto ? <img key={c[n]} src={c[n]} alt={`${marca} ${nome}`} draggable={false} hidden={!veio} onLoad={() => chegou(true)} onError={() => { chegou(false); por((x) => x + 1); }} /> : null}{foto && veio ? null : <img src={DESENHO} alt="" draggable={false} />}</div>;
}
function Lista({ i }: { i: Idioma }) {
  const [q, busca] = useState(""), [aberto, abre] = useState(false), p = q.toLowerCase().trim().split(/\s+/).filter(Boolean), g = new Map<string, (typeof MODELOS)[number][]>();
  if (aberto) for (const m of MODELOS) if (p.every((x) => `${m[0]} ${m[1]}`.toLowerCase().includes(x))) g.set(m[0], [...(g.get(m[0]) ?? []), m]);
  return <section className={"lb-sanfona" + (aberto ? " aberta" : "")}><button type="button" aria-expanded={aberto} onClick={() => abre(!aberto)}><span className="lb-azulejo"><Search /></span><b>{T(i, "Mouses compatíveis")}</b><small>{T(i, "{0} modelos", MODELOS.length)}</small><ChevronDown /></button>
    {aberto ? <div><div className="lb-busca"><input type="search" placeholder={T(i, "Buscar marca ou modelo...")} value={q} onInput={(e) => busca(e.currentTarget.value)} /><small><Check />{T(i, "{0} já foram confirmados em um mouse de verdade. Os outros aparecem como experimentais.", MODELOS.filter((m) => m[2]).length)}</small></div>
      <div className="lb-modelos">{[...g].sort((a, b) => a[0].localeCompare(b[0])).map(([b, l]) => <div key={b}><b>{b}</b><p>{l.map((m) => <span key={m[1]} className={m[2] ? "ok" : ""}>{m[2] ? <Check /> : null}{m[1]}</span>)}</p></div>)}{g.size ? null : <p className="lb-nada">{T(i, "Nenhum modelo com \"{0}\".", q)}</p>}</div></div> : null}</section>;
}
function Rodape({ i, prefs }: { i: Idioma; prefs: { showExperimental: boolean; instantFlash: boolean } }) {
  return <><Lista i={i} />
    <section className="lb-cartao"><h3>{T(i, "Preferências")}</h3>
      <div className="lb-linha"><div><b>{T(i, "Mostrar ajustes experimentais")}</b><small>{T(i, "Opções que variam com o firmware, como o divisor de polling rate dos mouses da Endgame Gear.")}</small></div><SwitchButton value={prefs.showExperimental} label={T(i, "Mostrar ajustes experimentais")} onChange={(v) => control.setPreference("showExperimental", v)} /></div>
      <div className="lb-linha"><div><b>{T(i, "Gravar na hora")}</b><small>{T(i, "Cada mudança vai direto para o mouse, sem passar pelo botão Aplicar.")}</small></div><SwitchButton value={prefs.instantFlash} label={T(i, "Gravar na hora")} onChange={(v) => control.setPreference("instantFlash", v)} /></div></section>
    <section className="lb-cartao"><h3>{T(i, "Bom saber")}</h3>
      <div className="lb-dica"><span><Save /></span><div><b>{T(i, "Feche o programa da marca")}</b><small>{T(i, "G HUB, Synapse e outros podem gravar por cima assim que abrem. Use um ou outro, não os dois.")}</small></div></div>
      <div className="lb-dica"><span><Ruler /></span><div><b>{T(i, "Mudou o DPI? A mira muda junto")}</b><small>{T(i, "Para manter a mesma mira, ajuste a sensibilidade de cada jogo.")}</small></div><button type="button" className="om-btn" onClick={() => void pedir("sens")}>{T(i, "Abrir Sensibilidade")}</button></div>
      <div className="lb-dica"><span><Heart /></span><div><b>{T(i, "Feito com o OpenMouse")}</b><small>{T(i, "Os ajustes e a conversa com o mouse são do projeto livre OpenMouse, com licença AGPL-3.0. Este programa também é aberto. As fotos vêm do servidor deles e são das marcas.")}</small></div><button type="button" className="om-btn" onClick={() => void pedir("abrir", "https://github.com/OpenMouse-Project/openmouse")}>{T(i, "Ver o projeto")}</button></div></section></>;
}

export function Casca({ idioma: i }: { idioma: Idioma }) {
  const s = useControl(), st = s.status, [escolhe, escolher] = useState(false), [extra, abrirExtra] = useState(false), [procura, procurando] = useState(true), [progs, ver] = useState<{ name: string; brand: string }[]>([]), [lendo, ler] = useState(false), [part, compartilhar] = useState(false), topo = useRef<HTMLDivElement>(null), [volta, voltas] = useState(0);
  const chave = st ? s.activeDeviceKey || `${st.brand}:${st.name}` : null, pronto = !!st && !s.settingsPending;
  // guarda a primeira leitura de cada mouse, para dar para voltar. Mouse que não informa os valores não entra
  useEffect(() => { const d = s.deviceStatus; if (!d || !chave || !pronto || d.ui?.valuesVerified === false) return; const g = guardados(); if (g[chave]) return; g[chave] = { quando: Date.now(), s: pickSnapshot(d, TUDO) }; try { localStorage.setItem(GUARDA, JSON.stringify(g)); } catch { /* sem espaço: fica sem o botão */ } voltas((x) => x + 1); }, [chave, pronto]);
  useEffect(() => { procurando(true); const x = setTimeout(() => procurando(false), 4000); return () => clearTimeout(x); }, [volta === -1]);
  useEffect(() => { if (st) { escolher(false); pedir("progs").then((l) => ver(Array.isArray(l) ? l : [])).catch(() => {}); } }, [chave]);
  useLayoutEffect(() => { if (chave) control.setWorkspaceTab("performance"); }, [chave]); // o site abre na Visão geral; aqui, direto nos ajustes
  useEffect(() => { dizer("pend", { n: s.pending.count + (s.settingInProgress ? 1 : 0) }); }, [s.pending.count, s.settingInProgress]);
  const antes = useRef(0); useEffect(() => { if (antes.current && !s.pending.count && !s.pending.busy && st && s.toasts.some((x) => x.kind === "success")) void pedir("historico", st.name).catch(() => {}); antes.current = s.pending.busy ? s.pending.count || 1 : 0; }, [s.pending.count, s.pending.busy]);
  const has = cardAvailability(s), abas = st ? availableWorkspaceTabs(true, has, { hideLighting: isNoirKsnakeStatus(st) }) : [], aba = availableWorkspaceTab(s.workspaceTab, abas), vis: WorkspaceTab[] = abas.includes("profiles") ? [...abas.filter((x) => x !== "profiles"), "profiles"] : [...abas];
  useEffect(() => { topo.current?.scrollTo({ top: 0 }); }, [aba, extra, chave]);
  useEffect(() => { if (st && aba !== s.workspaceTab) control.setWorkspaceTab(aba); }, [aba, s.workspaceTab, !!st]);
  const orig = chave ? guardados()[chave]?.s : undefined, difere = st && orig && pronto ? Object.fromEntries(Object.entries(orig).filter(([k, v]) => { const a = (s.deviceStatus as any)?.[k]; return a !== undefined && !igual(a, v); })) as GameProfileSnapshot : {}; if ("eggLodIndex" in difere) delete (difere as any).liftOffDistance; if ("pollingRateHz" in difere) delete (difere as any).eggPollingDivider; if ("eggCpiStages" in difere) { delete (difere as any).dpi; delete (difere as any).dpiY; } const mudou = Object.keys(difere).length > 0;
  const usa = progs.filter((p) => st && (p.brand === "*" || p.brand === PROGRAMA[st.brand])), dev = control.getActiveDevice(), usb = parseInt(st?.transportIds?.USB || "", 16), receptor = /receiver|dongle/i.test(dev?.productName || "") || (dev?.vendorId === 0x046d && dev.productId >= 0xc500 && dev.productId <= 0xc5ff);
  const ok = !!st && confirmado(st.brand, st.name, [...(dev && !receptor ? [dev.productId] : []), ...(usb ? [usb] : [])]), lig = st ? connectionLink(st) : null, nota = st?.ui?.statusNote;
  const abrir = (n: number) => { escolher(false); abrirExtra(false); void control.openDeviceOverview(n); }, reler = async () => { ler(true); await control.refreshDeviceStatus().catch(() => null); ler(false); }, buscar = () => { procurando(true); setTimeout(() => procurando(false), 2500); void control.connect().catch(() => {}); };
  const lista = s.devices.length > 0 && (escolhe || !st);

  const corpo = () => {
    if (!st && procura && !s.devices.length) return <section className="lb-cartao lb-espera"><Orbe><Mouse /></Orbe><h3>{T(i, "Procurando o seu mouse...")}</h3><p>{T(i, "Com fio, com receptor USB ou por Bluetooth. Mexa nele para não dormir.")}</p></section>;
    if (lista) return <><div className="lb-secao"><Mouse />{T(i, "ESCOLHA O MOUSE")} <em>{s.devices.length}</em></div><div className="lb-escolha">{s.devices.map((d) => <button type="button" key={d.index} onClick={() => abrir(d.index)}><span className="lb-azulejo"><Mouse /></span><span><b>{d.name}</b><small>{d.selected && st ? T(i, "Aberto agora") : T(i, "Clique para abrir")}</small></span><ChevronRight /></button>)}</div>{!st && s.readStatus ? <p className="lb-recado">{displayText(i, s.readStatus)}</p> : null}<Rodape i={i} prefs={s.preferences} /></>;
    if (!st) return <><section className="lb-cartao lb-espera"><Orbe><Mouse /></Orbe><h3>{outros.length ? T(i, "Este mouse ainda não dá para ajustar por aqui") : T(i, "Nenhum mouse compatível encontrado")}</h3><p>{outros.length ? T(i, "Encontrado: {0}. A biblioteca não conhece este modelo, então o programa não tenta mudar nada nele. Use o programa da marca.", outros.join(", ")) : T(i, "Confira se o cabo ou o receptor está bem encaixado e se o mouse está ligado. Mouse simples, sem programa da marca, não tem o que ajustar.")}</p><button type="button" className="om-btn is-primary" onClick={buscar}>{T(i, "Procurar de novo")}</button></section><Rodape i={i} prefs={s.preferences} /></>;
    return <>
      {usa.length ? <div className="lb-aviso">{T(i, "O {0} está aberto. Ele pode atrapalhar a leitura ou trocar os valores de volta. Feche antes de mudar algo aqui.", usa.map((p) => p.name).join(", "))}</div> : null}
      <section className="lb-heroi"><div><span className="lb-marca"><i />{st.brand}</span><h2>{st.name}</h2>
        <p>{nota ? displayText(i, nota) : st.ui?.receiverOnly ? T(i, "O receptor respondeu, mas o mouse não. Mexa nele ou ligue a chave embaixo: a leitura continua sozinha.") : !pronto ? T(i, "O programa reconheceu o mouse, mas ainda não consegue mudar nada nele.") : st.ui?.valuesVerified === false ? T(i, "Este mouse aceita mudanças, mas não informa os valores que usa. Os que aparecem aqui são o padrão de fábrica ou os últimos enviados.") : s.preferences.instantFlash ? T(i, "Cada mudança é gravada no mouse na hora.") : T(i, "Mude o que quiser. Nada vai para o mouse até você clicar em Aplicar.")}</p>
        <div className="lb-selos">{lig ? <Selo>{lig === "Wired" ? <Usb /> : <Wifi />}{lig === "Wired" ? T(i, "Com fio") : lig === "Bluetooth" ? "Bluetooth" : T(i, "Sem fio")}</Selo> : null}{st.batteryPercent != null ? <Selo cor={st.batteryPercent <= 15 ? "r" : st.batteryPercent <= 30 ? "y" : "g"}><Activity />{T(i, "Bateria {0}%", st.batteryPercent)}{/^Charging|^Almost/.test(st.batteryState) ? " · " + batteryStateText(i, st.batteryState) : ""}</Selo> : null}{ok ? <Selo cor="g"><Check />{T(i, "Modelo confirmado")}</Selo> : <Selo cor="y"><Info />{T(i, "Experimental")}</Selo>}</div>
        <div className="lb-acoes"><button type="button" className="om-btn" disabled={lendo || s.settingInProgress} onClick={() => void reler()}><RotateCw />{T(i, "Ler de novo")}</button>{st.ui?.x11ConfigurationAvailable ? <button type="button" className="om-btn" disabled={s.settingInProgress || s.pending.count > 0} onClick={() => void control.loadX11Settings()}>{t(i, "x11.loadSettings")}</button> : null}{mudou ? <button type="button" className="om-btn" disabled={s.settingInProgress} title={T(i, "Prepara os valores que o mouse tinha na primeira leitura. Só grava quando você aplicar.")} onClick={() => control.applyGameProfileSnapshot(difere)}><Undo2 />{T(i, "Voltar ao original")}</button> : null}{s.devices.length > 1 ? <button type="button" className="om-btn" onClick={() => escolher(true)}>{T(i, "Trocar de mouse")}</button> : null}</div></div><Foto nome={st.name} marca={st.brand} /></section>
      {ok || !pronto ? null : <div className="lb-aviso fraco">{T(i, "Ninguém confirmou ainda este modelo com esta biblioteca. A chance de erro é maior. Se algo ficar estranho, use \"Voltar ao original\" ou restaure pelo programa da marca.")}</div>}
      <nav className="lb-abas" role="tablist">{vis.map((x) => <button type="button" role="tab" id={"workspace-tab-" + x} key={x} aria-selected={!extra && aba === x} className={!extra && aba === x ? "on" : ""} onClick={() => { abrirExtra(false); control.setWorkspaceTab(x); }}><TabIcon tab={x} />{t(i, `tab.${x}` as I18nKey)}</button>)}<button type="button" role="tab" aria-selected={extra} className={extra ? "on" : ""} onClick={() => abrirExtra(true)}><Activity size={15} />{T(i, "Testes")}</button></nav>
      <div className={"lb-corpo aba-" + (extra ? "testes" : aba)}><Suspense fallback={null}>{extra ? <Testes snapshot={s} /> : <Workspace snapshot={aba === s.workspaceTab ? s : { ...s, workspaceTab: aba }} onOpenCapture={() => {}} onShareProfile={() => compartilhar(true)} />}</Suspense></div>
      {!extra && aba === "overview" ? <Rodape i={i} prefs={s.preferences} /> : null}</>;
  };
  return <UiLocaleContext.Provider value={i}><div className="lb control-shell" ref={topo}>
    <header className="lb-topo"><span className="lb-azulejo"><Mouse /></span><div><h1>{T(i, "Mouse")}</h1><p>{T(i, "DPI, polling rate, sensor, botões e luzes, sem o programa da marca")}</p></div></header>
    {corpo()}{s.pending.count && !s.pending.suppressed ? <div className="lb-barra">{st && s.pending.labels.some((x) => /[DC]PI|^Stage/.test(x)) ? <small><Ruler /><span>{T(i, "O DPI vai mudar, e a mira muda junto. Depois, ajuste a sensibilidade dos seus jogos.")}{((st as any).eggCpiLevels ?? 0) > 1 && s.pending.labels.some((x) => /^DPI /.test(x)) ? " " + T(i, "Este mouse tem {0} níveis, e o DPI novo vai para todos. Para valores diferentes, use Níveis de DPI por eixo, mais abaixo.", (st as any).eggCpiLevels) : null}</span></small> : null}<PendingBar /></div> : null}<ToastHost />{part ? <Suspense fallback={null}><Compartilhar open onClose={() => compartilhar(false)} snapshot={s} /></Suspense> : null}
  </div></UiLocaleContext.Provider>;
}
