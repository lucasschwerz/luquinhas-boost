// nvidia.js - lê e grava opções do perfil global do driver da NVIDIA pela própria API do driver (nvapi64.dll).
// Regra: grava tudo ou nada. Se uma leitura ou escrita falhar, a sessão é fechada sem salvar.
const CS = `using System;using System.Text;using System.Runtime.InteropServices;
public static class LBNV{
[DllImport("nvapi64.dll",EntryPoint="nvapi_QueryInterface",CallingConvention=CallingConvention.Cdecl)]static extern IntPtr Q(uint id);
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int F0();
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int FO(out IntPtr s);
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int F1(IntPtr s);
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int FP(IntPtr s,out IntPtr p);
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int FG(IntPtr s,IntPtr p,uint id,IntPtr v);
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int FS(IntPtr s,IntPtr p,IntPtr v);
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]delegate int FR(IntPtr s,IntPtr p,uint id);
static Delegate D(uint id,Type t){IntPtr p=Q(id);if(p==IntPtr.Zero)throw new Exception("funcao ausente "+id.ToString("X"));return Marshal.GetDelegateForFunctionPointer(p,t);}
static void C(int r,string w){if(r!=0)throw new Exception(w+" "+r);}
const int SZ=12320,VER=77856;
static IntPtr Buf(){IntPtr b=Marshal.AllocHGlobal(SZ);Marshal.Copy(new byte[SZ],0,b,SZ);Marshal.WriteInt32(b,0,VER);return b;}
static string Read(IntPtr s,IntPtr p,uint id){IntPtr b=Buf();try{int r=((FG)D(0x73BF8338,typeof(FG)))(s,p,id,b);if(r==-160)return "d";C(r,"ler");if(Marshal.ReadInt32(b,4112)!=0)return "d";return ((uint)Marshal.ReadInt32(b,8220)).ToString();}finally{Marshal.FreeHGlobal(b);}}
static string Raw(IntPtr s,IntPtr p,uint id){IntPtr b=Buf();try{C(((FG)D(0x73BF8338,typeof(FG)))(s,p,id,b),"ler");return ((uint)Marshal.ReadInt32(b,8220)).ToString();}finally{Marshal.FreeHGlobal(b);}}
static void Write(IntPtr s,IntPtr p,uint id,string v){if(v=="d"){int r=((FR)D(0x53F0381E,typeof(FR)))(s,p,id);if(r!=-160)C(r,"padrao");return;}IntPtr b=Buf();try{Marshal.WriteInt32(b,4100,(int)id);Marshal.WriteInt32(b,4104,0);Marshal.WriteInt32(b,8220,(int)uint.Parse(v));C(((FS)D(0x577DD202,typeof(FS)))(s,p,b),"gravar");}finally{Marshal.FreeHGlobal(b);}}
public static string Run(string a){C(((F0)D(0x0150E828,typeof(F0)))(),"iniciar");IntPtr s,p;C(((FO)D(0x0694D52E,typeof(FO)))(out s),"sessao");
try{C(((F1)D(0x375DBD6B,typeof(F1)))(s),"carregar");C(((FP)D(0xDA8466A0,typeof(FP)))(s,out p),"perfil");StringBuilder o=new StringBuilder();bool w=false;
foreach(string x in a.Split(',')){string[] k=x.Split('=');uint id=uint.Parse(k[0]);if(k.Length>1){Write(s,p,id,k[1]);string n=Read(s,p,id);if(k[1]!="d"&&n!=k[1]&&Raw(s,p,id)!=k[1])throw new Exception("nao conferiu");w=true;}o.Append(id).Append('=').Append(Read(s,p,id)).Append(',');}
if(w)C(((F1)D(0xFCBC7E14,typeof(F1)))(s),"salvar");return o.ToString().TrimEnd(',');}finally{((F1)D(0xDAD9CFF8,typeof(F1)))(s);}}
}`;
// Nomes como aparecem no Painel de Controle da NVIDIA (códigos conferidos no NVIDIA Profile Inspector):
const WANT = {
  0x1057EB71: 1,      // Modo de gerenciamento de energia: preferência por desempenho máximo
  0x00CE2691: 0x14,   // Filtragem de textura - Qualidade: alto desempenho
  0x0064B541: 1,      // Taxa de atualização preferida: a maior disponível
  0x10835002: 0,      // Taxa máxima de quadros: desligada
  0x007BA09E: 0, 0x10835000: 0, 0x0005F543: 0, // Modo de latência baixa: desligado (as três partes dele)
  0x00AC8497: 0x2800, // Cache de shader: 10 GB
};
// As seis escolhas que a pessoa vê, e as opções do driver que cada uma muda
const OPTS = { pow: [0x1057EB71], tex: [0x00CE2691], hz: [0x0064B541], cap: [0x10835002], lat: [0x007BA09E, 0x10835000, 0x0005F543], cache: [0x00AC8497] }, ALL = Object.keys(OPTS);
const sel = l => { const r = Array.isArray(l) ? ALL.filter(k => l.includes(k)) : ALL; return r.length ? r : ALL; }; // sem escolha guardada, valem todas
const keys = l => sel(l).flatMap(k => OPTS[k].map(String)), only = (o, l) => { const k = keys(l); return Object.fromEntries(Object.entries(o).filter(([i]) => k.includes(i))); };
const good = (v, x) => x === String(v) || (v === 0 && x === 'd');
// opção que já está no padrão do driver, e o padrão é o que queremos (desligado), não precisa ser gravada
const need = (cur, l) => Object.fromEntries(Object.entries(only(WANT, l)).filter(([k, v]) => !(v === 0 && cur[k] === 'd')));
const same = (cur, l) => !!cur && Object.entries(only(WANT, l)).every(([k, v]) => good(v, cur[k]));
// troca a escolha com o ajuste já ligado: o que saiu volta ao que era antes, o que entrou é gravado e tem o valor de agora guardado
function change(cur, orig, was, now) {
  const a = keys(was), b = keys(now), write = {}, o = { ...orig };
  for (const k of a) if (!b.includes(k)) write[k] = orig[k] === undefined ? 'd' : orig[k];
  for (const k of b) if (!a.includes(k)) { o[k] = cur[k]; if (!good(WANT[k], cur[k])) write[k] = WANT[k]; }
  return { write, orig: o };
}
const parse = s => { const o = {}; for (const x of String(s).trim().split(',')) { const m = x.match(/^(\d+)=(d|\d+)$/); if (!m) return null; o[m[1]] = m[2]; } return Object.keys(o).length ? o : null; };
const arg = o => Object.entries(o).map(([k, v]) => `${k}=${v}`).join(',');
const script = a => `$ErrorActionPreference='Stop';try{Add-Type -TypeDefinition @'\n${CS}\n'@;[LBNV]::Run('${a}')}catch{'ERR '+$_.Exception.GetBaseException().Message}`;
module.exports = { CS, WANT, OPTS, ALL, sel, only, change, need, same, parse, script, readArg: Object.keys(WANT).join(','), arg };
