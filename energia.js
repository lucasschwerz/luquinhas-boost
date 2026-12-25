// energia.js - modo de energia do Windows (Configurações, Sistema, Energia): é uma camada por cima do plano Equilibrado.
// Usa as funções do próprio Windows. PowerSetUserConfiguredACPowerMode existe no Windows 11 novo; nos outros, PowerSetActiveOverlayScheme.
const BAL = '381b4222-f694-41f0-9685-ff5bb260df2e', MAX = 'ded574b5-45a0-4f42-8737-46345c09c238', MID = '00000000-0000-0000-0000-000000000000';
const KEY = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power\\User\\PowerSchemes', VAL = 'ActiveOverlayAcPowerScheme', FAST = /^(8c5e7fda|e9a42b02|7c1b5e30)/i;
const G = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, norm = v => G.test(String(v || '').replace(/[{}]/g, '')) ? String(v).replace(/[{}]/g, '').toLowerCase() : MID;
const script = g => { if (!G.test(g)) throw new Error('modo inválido'); return `$ErrorActionPreference='Stop';Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
public class LBOV{
[DllImport("powrprof.dll")]static extern uint PowerSetUserConfiguredACPowerMode(ref Guid g);
[DllImport("powrprof.dll")]static extern uint PowerSetActiveOverlayScheme(Guid g);
public static string Set(string s){Guid g=new Guid(s);uint r=1;try{r=PowerSetUserConfiguredACPowerMode(ref g);if(r==0)return "OK1";}catch(EntryPointNotFoundException){}try{r=PowerSetActiveOverlayScheme(g);}catch(EntryPointNotFoundException){return "E:nf";}return r==0?"OK2":"E:"+r;}}
'@;
[LBOV]::Set('${g}');Start-Sleep -Milliseconds 300`; };
// o que o Modo Jogo usa em cada processador: { g: plano, ov: modo de energia, force: trocar mesmo se a pessoa já usa um plano rápido }
const goal = p => p.kind === 'x3d2' || p.kind === 'duo' ? { g: BAL, force: true } : p.kind === 'hyb' || p.lap ? { g: BAL, ov: MAX } : null;
// o plano atual serve para um PC em que o certo é o Equilibrado? Em Ryzen de dois chips, os planos rápidos atrapalham; nos outros, a diferença é pequena
const fine = (pw, ov, kind) => { const two = kind === 'x3d2' || kind === 'duo'; return new RegExp(BAL, 'i').test(pw) ? two || norm(ov) === MAX : !two && /(8c5e7fda|e9a42b02|7c1b5e30)-/i.test(pw); };
module.exports = { fine, goal, BAL, MAX, MID, KEY, VAL, FAST, norm, script };
