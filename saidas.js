// saidas.js - em que placa de vídeo cada monitor está ligado de verdade. Pergunta ao Windows pela lista de cabos ativos (QueryDisplayConfig).
// Antes o programa usava a "resolução atual" do Win32_VideoController, e o vídeo do processador pode informar uma mesmo sem nenhum cabo nele. Só leitura. Testado em test/.
const CS = `using System;using System.Collections.Generic;using System.Runtime.InteropServices;
public class LBOut{
[DllImport("user32.dll")]static extern int GetDisplayConfigBufferSizes(uint f,out uint p,out uint m);
[DllImport("user32.dll")]static extern int QueryDisplayConfig(uint f,ref uint p,IntPtr pa,ref uint m,IntPtr ma,IntPtr t);
[DllImport("user32.dll")]static extern int DisplayConfigGetDeviceInfo(IntPtr h);
static byte[] Info(int type,int size,long ad,int id){IntPtr b=Marshal.AllocHGlobal(size);try{for(int i=0;i<size;i++)Marshal.WriteByte(b,i,0);Marshal.WriteInt32(b,0,type);Marshal.WriteInt32(b,4,size);Marshal.WriteInt64(b,8,ad);Marshal.WriteInt32(b,16,id);if(DisplayConfigGetDeviceInfo(b)!=0)return null;byte[] r=new byte[size];Marshal.Copy(b,r,0,size);return r;}finally{Marshal.FreeHGlobal(b);}}
static string Str(byte[] b,int o,int n){if(b==null)return "";string s=System.Text.Encoding.Unicode.GetString(b,o,n*2);int z=s.IndexOf((char)0);return (z<0?s:s.Substring(0,z)).Replace("|"," ").Trim();}
public static string List(){for(int t=0;t<5;t++){uint p,m;int e=GetDisplayConfigBufferSizes(2,out p,out m);if(e!=0)return "ERR|"+e;IntPtr pa=Marshal.AllocHGlobal((int)(p+1)*72),ma=Marshal.AllocHGlobal((int)(m+1)*64);try{
e=QueryDisplayConfig(2,ref p,pa,ref m,ma,IntPtr.Zero);if(e==122)continue;if(e!=0)return "ERR|"+e;List<string> o=new List<string>();
for(int i=0;i<p;i++){IntPtr x=new IntPtr(pa.ToInt64()+i*72);long sa=Marshal.ReadInt64(x,0),ta=Marshal.ReadInt64(x,20);int si=Marshal.ReadInt32(x,8),ti=Marshal.ReadInt32(x,28),tech=Marshal.ReadInt32(x,36),av=Marshal.ReadInt32(x,60);
byte[] n=Info(2,420,ta,ti);o.Add(String.Join("|",new string[]{"OUT",Str(Info(1,84,sa,si),20,32),tech.ToString(),av!=0?"1":"0",n!=null&&BitConverter.ToUInt16(n,28)!=0?"1":"0",Str(Info(4,276,ta,0),20,128),Str(n,36,64)}));}
return String.Join("\\n",o.ToArray());}finally{Marshal.FreeHGlobal(pa);Marshal.FreeHGlobal(ma);}}return "ERR|122";}
}`;
const SCRIPT = `$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;Add-Type -TypeDefinition @'\n${CS}\n'@;\n[LBOut]::List();Get-CimInstance Win32_VideoController|ForEach-Object{"GPU|$($_.PNPDeviceID)|$($_.Name)"}`;
// só saídas com cabo ou tela embutida. Tela virtual (Parsec, OBS, celular como monitor), sem fio e adaptador USB não dizem onde está o cabo
const PORT = { 0: 'VGA', 4: 'DVI', 5: 'HDMI', 10: 'DisplayPort', 12: 'DisplayPort', 18: 'USB-C', 6: 'tela', 11: 'tela', 13: 'tela', '-2147483648': 'tela' };
const norm = s => String(s || '').replace(/^\\\\\?\\/, '').replace(/#/g, '\\').replace(/\\\{[^\\]*\}.*$/, '').toUpperCase();
// null = o Windows não informou, e aí o programa não afirma nada. Uma saída só conta se tem monitor de verdade (que se identificou) e uma placa conhecida
function parse(out) {
  const L = String(out || '').split(/\r?\n/).map(l => l.trim()), g = new Map(L.filter(l => l.startsWith('GPU|')).map(l => { const p = l.split('|'); return [norm(p[1]), p.slice(2).join('|').trim()]; }));
  const o = L.filter(l => l.startsWith('OUT|')).map(l => l.split('|')).filter(p => p.length === 7).map(p => ({ dev: p[1], port: PORT[p[2]] || '', on: p[3] === '1', edid: p[4] === '1' || !!p[6], gpu: g.get(norm(p[5])) || '', n: p[6] })); return o.length && g.size ? o : null;
}
const real = l => (l || []).filter(o => o.on && o.port && o.gpu && (o.edid || o.port === 'tela'));
module.exports = { SCRIPT, parse, real };
