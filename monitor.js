// monitor.js - taxa de atualização de cada monitor pelas funções do próprio Windows (EnumDisplaySettingsEx e ChangeDisplaySettingsEx).
// A troca entra primeiro só na sessão: o Windows não grava nada até a pessoa confirmar, então reiniciar já desfaz. Testado em test/.
const CS = `using System;using System.Collections.Generic;using System.Runtime.InteropServices;
public class LBMon{
[StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]public struct DD{public int cb;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string n;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)]public string s;public int f;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)]public string id;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)]public string key;}
[StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]public struct DM{[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string dn;public short sv,dv,size,extra;public int fields,x,y,orient,fixedOut;public short color,duplex,yres,tt,collate;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string form;public short logpx;public int bpp,w,h,flags,hz,i1,i2,i3,i4,i5,i6,i7,i8;}
[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern bool EnumDisplayDevicesW(string d,uint i,ref DD x,uint f);
[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern bool EnumDisplaySettingsExW(string d,int m,ref DM x,uint f);
[DllImport("user32.dll",CharSet=CharSet.Unicode,EntryPoint="ChangeDisplaySettingsExW")]static extern int Chg(string d,ref DM x,IntPtr w,uint f,IntPtr p);
[DllImport("user32.dll",CharSet=CharSet.Unicode,EntryPoint="ChangeDisplaySettingsExW")]static extern int Rst(string d,IntPtr x,IntPtr w,uint f,IntPtr p);
static DM New(){DM m=new DM();m.size=(short)Marshal.SizeOf(typeof(DM));return m;}
static DD NewD(){DD d=new DD();d.cb=Marshal.SizeOf(typeof(DD));return d;}
public static string List(){List<string> o=new List<string>();DD a=NewD();for(uint i=0;EnumDisplayDevicesW(null,i,ref a,0);i++){if((a.f&1)!=0&&(a.f&8)==0){DM c=New();if(EnumDisplaySettingsExW(a.n,-1,ref c,0)){
DD m=NewD();string id="";for(uint j=0;EnumDisplayDevicesW(a.n,j,ref m,1);j++){if((m.f&1)!=0){id=m.id;break;}m=NewD();}
SortedDictionary<int,int> r=new SortedDictionary<int,int>();DM x=New();for(int k=0;EnumDisplaySettingsExW(a.n,k,ref x,0);k++){if(x.w==c.w&&x.h==c.h&&x.bpp==c.bpp&&(x.flags&2)==0&&x.hz>1)r[x.hz]=1;x=New();}
o.Add(String.Join("|",new string[]{a.n,id,c.w.ToString(),c.h.ToString(),c.hz.ToString(),(a.f&4)!=0?"1":"0",String.Join(",",new List<int>(r.Keys).ConvertAll<string>(delegate(int v){return v.ToString();}).ToArray())}));}}a=NewD();}
return String.Join("\\n",o.ToArray());}
public static int Set(string d,int hz,bool save){DM c=New();if(!EnumDisplaySettingsExW(d,-1,ref c,0))return -99;c.hz=hz;c.fields=0x400000|0x80000|0x100000|0x40000;int r=Chg(d,ref c,IntPtr.Zero,2,IntPtr.Zero);if(r!=0)return r;return Chg(d,ref c,IntPtr.Zero,(uint)(save?1:0),IntPtr.Zero);}
public static int Back(string d){return Rst(d,IntPtr.Zero,IntPtr.Zero,0,IntPtr.Zero);}
}`;
const ADD = `$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;Add-Type -TypeDefinition @'\n${CS}\n'@;\n`;
// os nomes (AOC 24G2, LG UltraGear...) vêm do próprio monitor, pelo WMI. Se não vierem, a tela aparece como "Tela 1"
const LIST = ADD + `[LBMon]::List();try{Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorID -ErrorAction Stop|ForEach-Object{$n=-join($_.UserFriendlyName|Where-Object{$_ -gt 0}|ForEach-Object{[char]$_});"NAME|$($_.InstanceName)|$n"}}catch{}`;
const DEV = /^\\\\\.\\DISPLAY\d{1,3}$/;
const setScript = (dev, hz, save) => { if (!DEV.test(dev) || !Number.isInteger(hz) || hz < 20 || hz > 1100) throw new Error('monitor inválido'); return ADD + `"R="+[LBMon]::Set('${dev}',${hz},$${!!save})`; };
const backScript = dev => { if (!DEV.test(dev)) throw new Error('monitor inválido'); return ADD + `"R="+[LBMon]::Back('${dev}')`; };
const code = out => { const m = String(out || '').match(/R=(-?\d+)/); return m ? +m[1] : null; }; // 0 = trocou

const key = id => String(id || '').replace(/^\\\\\?\\/, '').replace(/#/g, '\\').replace(/\\\{[^\\]*\}$/, '').toLowerCase();
const tidy = l => { const s = new Set(l); return l.filter(v => !s.has(v + 1)); }; // 59/60, 119/120 e 143/144 são a mesma taxa arredondada: fica só a maior
function parse(out) {
  const L = String(out || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean), names = L.filter(l => l.startsWith('NAME|')).map(l => { const p = l.split('|'); return [String(p[1]).replace(/_\d+$/, '').toLowerCase(), p.slice(2).join('|').trim()]; });
  const r = L.filter(l => l.startsWith('\\\\.\\')).map(l => l.split('|')).filter(p => p.length === 7 && DEV.test(p[0])).map((p, i) => {
    const cur = +p[4], rates = tidy([...new Set(p[6].split(',').map(Number).filter(v => v > 1))].sort((a, b) => a - b)), max = Math.max(cur, ...rates), near = rates.find(v => Math.abs(v - cur) <= 1), k = key(p[1]), nm = names.find(n => k && n[0] === k);
    return { dev: p[0], id: k, n: (nm && nm[1]) || '', i: i + 1, w: +p[2], h: +p[3], cur: near || cur, max, rates, main: p[5] === '1', low: max >= 75 && max - cur >= 10 };
  });
  return r.length ? r : null;
}
module.exports = { LIST, setScript, backScript, code, parse, DEV };
