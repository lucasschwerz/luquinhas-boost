// hags.js - pergunta ao próprio Windows se a placa aceita o HAGS e se ele está ligado. O valor HwSchMode do registro só existe depois que alguém
// mexe na opção: em PC novo o HAGS vem ligado sem ele, e a ausência não quer dizer que a placa não aceita. Testado em test/.
const CS = `using System;using System.Text;using System.Runtime.InteropServices;
public class LBHS{
[StructLayout(LayoutKind.Sequential)]struct AI{public uint h;public uint lo;public int hi;public uint n;public int p;}
[StructLayout(LayoutKind.Sequential)]struct EA{public uint n;public IntPtr p;}
[StructLayout(LayoutKind.Sequential)]struct QA{public uint h;public int t;public IntPtr p;public uint s;}
[DllImport("gdi32.dll")]static extern int D3DKMTEnumAdapters2(ref EA a);
[DllImport("gdi32.dll")]static extern int D3DKMTQueryAdapterInfo(ref QA a);
[DllImport("gdi32.dll")]static extern int D3DKMTCloseAdapter(ref uint h);
public static string Get(){StringBuilder o=new StringBuilder();EA e=new EA();int r=D3DKMTEnumAdapters2(ref e);if(r!=0||e.n==0)return "X|"+r;int z=Marshal.SizeOf(typeof(AI));e.n+=4;IntPtr m=Marshal.AllocHGlobal(z*(int)e.n),v=Marshal.AllocHGlobal(4);
try{e.p=m;r=D3DKMTEnumAdapters2(ref e);if(r!=0)return "X|"+r;for(int i=0;i<e.n;i++){AI a=(AI)Marshal.PtrToStructure(new IntPtr(m.ToInt64()+i*z),typeof(AI));Marshal.WriteInt32(v,0);QA q=new QA();q.h=a.h;q.t=70;q.p=v;q.s=4;int s=D3DKMTQueryAdapterInfo(ref q),b=Marshal.ReadInt32(v);o.Append(s==0?"A|"+(b&1)+"|"+((b>>1)&1)+"|"+((b>>2)&1)+"\\n":"E|"+s+"\\n");uint h=a.h;D3DKMTCloseAdapter(ref h);}}finally{Marshal.FreeHGlobal(m);Marshal.FreeHGlobal(v);}
return o.ToString();}
}`;
const SCRIPT = `$ErrorActionPreference='Stop';Add-Type -TypeDefinition @'\n${CS}\n'@;\n[LBHS]::Get()`;
// null = o Windows não respondeu. Com duas placas (notebook), basta uma aceitar
function parse(out) {
  const l = String(out || '').split(/\r?\n/).map(x => x.trim().match(/^A\|([01])\|([01])\|([01])$/)).filter(Boolean).map(m => ({ sup: m[1] === '1', on: m[2] === '1', def: m[3] === '1' })); if (!l.length) return null;
  const s = l.filter(x => x.sup); return { sup: s.length > 0, on: s.some(x => x.on), def: s.some(x => x.def) };
}
// reg = HwSchMode (2 ligado, 1 desligado, null = nunca mexido). cut = o valor foi apagado nesta sessão, então quem manda ao reiniciar é o padrão
function decide(reg, caps, cut) {
  const v = reg === null || reg === undefined ? null : +reg, sup = caps ? caps.sup : v === 1 || v === 2 ? true : null; if (sup === false) return { sup, on: false, wait: false };
  const on = v === 2 ? true : v === 1 ? false : caps ? (cut ? caps.def : caps.on) : null; return { sup, on, wait: !!caps && on !== null && on !== caps.on, auto: v === null };
}
const why = s => s.sup === false ? 'O Windows informa que esta placa de vídeo, ou o driver dela, não aceita o HAGS.' : s.sup === null ? 'O Windows não informou se esta placa aceita o HAGS. Confira em Configurações → Sistema → Tela → Elementos gráficos.' : null;
const text = s => why(s) || (s.on ? s.wait ? 'Ligado. Vale depois de reiniciar o PC.' : s.auto ? 'Ligado pelo padrão do Windows.' : 'Ligado.' : s.wait ? 'Desligado. Vale depois de reiniciar o PC.' : 'Desligado. A sua placa aceita, e você liga em Hardware, na aba GPU.');
module.exports = { SCRIPT, parse, decide, why, text };
