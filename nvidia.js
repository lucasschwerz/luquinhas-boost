// nvidia.js - lê e grava 4 opções do perfil global do driver da NVIDIA pela própria API do driver (nvapi64.dll).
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
static void Write(IntPtr s,IntPtr p,uint id,string v){if(v=="d"){int r=((FR)D(0x53F0381E,typeof(FR)))(s,p,id);if(r!=-160)C(r,"padrao");return;}IntPtr b=Buf();try{Marshal.WriteInt32(b,4100,(int)id);Marshal.WriteInt32(b,4104,0);Marshal.WriteInt32(b,8220,(int)uint.Parse(v));C(((FS)D(0x577DD202,typeof(FS)))(s,p,b),"gravar");}finally{Marshal.FreeHGlobal(b);}}
public static string Run(string a){C(((F0)D(0x0150E828,typeof(F0)))(),"iniciar");IntPtr s,p;C(((FO)D(0x0694D52E,typeof(FO)))(out s),"sessao");
try{C(((F1)D(0x375DBD6B,typeof(F1)))(s),"carregar");C(((FP)D(0xDA8466A0,typeof(FP)))(s,out p),"perfil");StringBuilder o=new StringBuilder();bool w=false;
foreach(string x in a.Split(',')){string[] k=x.Split('=');uint id=uint.Parse(k[0]);if(k.Length>1){Write(s,p,id,k[1]);string n=Read(s,p,id);if(k[1]!="d"&&n!=k[1])throw new Exception("nao conferiu");w=true;}o.Append(id).Append('=').Append(Read(s,p,id)).Append(',');}
if(w)C(((F1)D(0xFCBC7E14,typeof(F1)))(s),"salvar");return o.ToString().TrimEnd(',');}finally{((F1)D(0xDAD9CFF8,typeof(F1)))(s);}}
}`;
// energia: desempenho máximo | baixa latência: ligada (1 quadro) | filtro de textura: alto desempenho | cache de shader: 10 GB
const WANT = { 0x1057EB71: 1, 0x007BA09E: 1, 0x00CE2691: 0x14, 0x00AC8497: 0x2800 };
const parse = s => { const o = {}; for (const x of String(s).trim().split(',')) { const m = x.match(/^(\d+)=(d|\d+)$/); if (!m) return null; o[m[1]] = m[2]; } return Object.keys(o).length === Object.keys(WANT).length ? o : null; };
const arg = o => Object.entries(o).map(([k, v]) => `${k}=${v}`).join(',');
const script = a => `$ErrorActionPreference='Stop';try{Add-Type -TypeDefinition @'\n${CS}\n'@;[LBNV]::Run('${a}')}catch{'ERR '+$_.Exception.GetBaseException().Message}`;
module.exports = { CS, WANT, parse, script, readArg: Object.keys(WANT).join(','), arg };
