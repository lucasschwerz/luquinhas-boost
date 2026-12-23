// bios.js - verificador FACEIT / Gamers Club. Recebe o que o Windows informou e devolve itens e veredito. Testado em test/.
// need: 'all' = exigido de todos; 'part' = exigido de parte dos jogadores. state: ok | bad | unknown
const PATHS = {
  tpm: { amd: { asus: 'Advanced, AMD fTPM configuration', msi: 'Settings, Security, Trusted Computing', gigabyte: 'Settings, Miscellaneous, AMD CPU fTPM', asrock: 'Advanced, CPU Configuration, AMD fTPM switch' }, intel: { asus: 'Advanced, PCH-FW Configuration, PTT', msi: 'Settings, Security, Trusted Computing', gigabyte: 'Settings, Miscellaneous, Intel PTT', asrock: 'Security, Intel Platform Trust Technology' } },
  sb: { asus: 'Boot, Secure Boot', msi: 'Settings, Security, Secure Boot', gigabyte: 'Boot, Secure Boot', asrock: 'Security, Secure Boot' },
  uefi: { asus: 'Boot, CSM: desligue', msi: 'Settings, Boot, Boot mode: UEFI', gigabyte: 'Boot, CSM Support: Disabled', asrock: 'Boot, CSM: Disabled' },
  virt: { amd: { asus: 'Advanced, CPU Configuration, SVM Mode', msi: 'OC, CPU Features, SVM Mode', gigabyte: 'Tweaker, Advanced CPU Settings, SVM Mode', asrock: 'Advanced, CPU Configuration, SVM Mode' }, intel: { asus: 'Advanced, CPU Configuration, VMX', msi: 'OC, CPU Features, Intel Virtualization Tech', gigabyte: 'Tweaker, Advanced CPU Settings, VT-x', asrock: 'Advanced, CPU Configuration, Intel Virtualization Technology' } },
  iommu: { amd: { asus: 'Advanced, AMD CBS, NBIO, IOMMU', msi: 'OC, Advanced CPU Configuration, AMD CBS, IOMMU', gigabyte: 'Settings, AMD CBS, NBIO, IOMMU', asrock: 'Advanced, AMD CBS, NBIO, IOMMU' }, intel: { asus: 'Advanced, System Agent Configuration, VT-d', msi: 'OC, CPU Features, Intel VT-D Tech', gigabyte: 'Settings, Miscellaneous, VT-d', asrock: 'Advanced, Chipset Configuration, VT-d' } },
};
// guia da aba BIOS: o que é, por que mexer e o passo principal. O programa só explica; não grava nada na BIOS.
Object.assign(PATHS, {
  xmp: { amd: { asus: 'Ai Tweaker, Ai Overclock Tuner: DOCP ou EXPO', msi: 'tela inicial, botão A-XMP ou EXPO', gigabyte: 'Tweaker, Extreme Memory Profile ou EXPO', asrock: 'OC Tweaker, Load XMP/EXPO Setting' }, intel: { asus: 'Ai Tweaker, Ai Overclock Tuner: XMP', msi: 'tela inicial, botão XMP', gigabyte: 'Tweaker, Extreme Memory Profile (XMP)', asrock: 'OC Tweaker, Load XMP Setting' } },
  rebar: { asus: 'botão ReSize BAR no topo, ou Advanced, PCI Subsystem Settings', msi: 'Settings, Advanced, PCIe Sub-system Settings', gigabyte: 'Settings, IO Ports', asrock: 'Advanced, PCI Configuration' },
  pbo: { asus: 'Advanced, AMD Overclocking, Precision Boost Overdrive', msi: 'OC, Advanced CPU Configuration, AMD Overclocking', gigabyte: 'Tweaker ou Settings, AMD Overclocking', asrock: 'OC Tweaker ou Advanced, AMD Overclocking' },
  mcr: { asus: 'Ai Tweaker, DRAM Timing Control, Memory Context Restore', msi: 'OC, Advanced DRAM Configuration, Memory Context Restore', gigabyte: 'Tweaker, Advanced Memory Settings, Memory Context Restore', asrock: 'OC Tweaker, DRAM Configuration, Memory Context Restore' },
  fastboot: { asus: 'Boot, Fast Boot', msi: 'Settings, Boot, Fast Boot', gigabyte: 'Boot, Fast Boot', asrock: 'Boot, Fast Boot' },
  erp: { asus: 'Advanced, APM Configuration, ErP Ready', msi: 'Settings, Advanced, Power Management Setup, ErP Ready', gigabyte: 'Settings, Platform Power, ErP', asrock: 'Advanced, Chipset Configuration, Deep Sleep' },
  biosup: { asus: 'Tool, ASUS EZ Flash', msi: 'botão M-FLASH', gigabyte: 'botão Q-Flash', asrock: 'Tool, Instant Flash' },
});
const GUIDE = { // só: 'amd' ou 'intel' quando não vale para os dois
  xmp: { ic: 'ram', t: 'Perfil da memória (XMP / EXPO)', gain: 'É o que mais rende em jogos', why: 'Sem o perfil, a memória roda na velocidade básica, abaixo da que você pagou. Em jogos como o CS2, que dependem do processador, costuma ser a opção da BIOS que mais muda o FPS.', do: 'Escolha o perfil 1.', risk: 'se o PC travar ou não ligar, volte para Auto. Alguns kits não aguentam o perfil em toda placa.' },
  rebar: { ic: 'gpu', t: 'Resizable BAR', gain: 'Ganho pequeno, varia por jogo', why: 'Deixa o processador enxergar toda a memória da placa de vídeo. Ajuda alguns jogos e não muda outros.', do: 'Ligue "Above 4G Decoding" e depois "Re-Size BAR Support". O CSM precisa estar desligado.', risk: 'a placa de vídeo precisa ter suporte (RTX 30 ou RX 6000 em diante).' },
  sb: { ic: 'lock', t: 'Secure Boot', gain: 'Pedido por anti-cheats', why: 'Só deixa o PC iniciar programas assinados. FACEIT, Gamers Club e Vanguard podem exigir.', do: 'Ligue o Secure Boot com as chaves de fábrica (Standard).', risk: 'o Windows precisa estar em modo UEFI. Tenha a chave do BitLocker, se usar.' },
  tpm: { ic: 'shield', t: 'TPM 2.0', gain: 'Pedido por anti-cheats e pelo Windows 11', why: 'Guarda a identidade de segurança do PC. No AMD chama fTPM; no Intel, PTT.', do: 'Ligue o fTPM ou o PTT.', risk: 'tenha a chave do BitLocker, se usar. Trocar de TPM pode pedir a chave ao ligar.' },
  uefi: { ic: 'chip', t: 'Modo UEFI (CSM desligado)', gain: 'Necessário para Secure Boot e Resizable BAR', why: 'O CSM existe para sistemas antigos e impede as outras duas opções.', do: 'Desligue o CSM.', risk: 'se o disco do Windows for MBR, o PC não inicia até converter para GPT. Peça ajuda se tiver dúvida.' },
  virt: { ic: 'chip', t: 'Virtualização', gain: 'Pedida por parte dos anti-cheats', why: 'O VBS, a Integridade da Memória e emuladores de Android dependem dela. Não reduz o FPS sozinha.', do: 'Ligue a opção (SVM Mode no AMD, VT-x no Intel).', risk: 'nenhum cuidado especial.' },
  pbo: { only: 'amd', ic: 'bolt', t: 'PBO e Curve Optimizer', gain: 'Mais clock ou menos calor', why: 'Deixa o Ryzen usar mais do limite dele. O Curve Optimizer reduz a tensão e pode baixar a temperatura.', do: 'Ligue o PBO. No Curve Optimizer, comece com -10 em todos os núcleos e teste por alguns dias.', risk: 'valor alto demais causa travadas e tela azul. A AMD trata o PBO como overclock, e isso pode afetar a garantia. Parte dos Ryzen X3D limita essas opções.' },
  mcr: { only: 'amd', ic: 'ram', t: 'Memory Context Restore', gain: 'O PC liga mais rápido', why: 'Guarda o resultado do teste de memória em vez de refazer sempre. Comum em placas AM5; em AM4 costuma nem aparecer.', do: 'Ligue a opção, se existir.', risk: 'se aparecer tela azul depois, desligue.' },
  fastboot: { ic: 'play', t: 'Fast Boot da BIOS', gain: 'Economiza poucos segundos', why: 'Pula testes ao ligar. Não muda nada nos jogos.', do: 'Desligado é mais seguro se você costuma entrar na BIOS.', risk: 'ligado, pode ser difícil entrar na BIOS pelo teclado.' },
  erp: { ic: 'batt', t: 'ErP / Deep Sleep', gain: 'Corta energia com o PC desligado', why: 'Apaga luzes e portas USB com o PC desligado. Não muda desempenho.', do: 'Ligue se quiser que as luzes apaguem ao desligar.', risk: 'carregar celular com o PC desligado e ligar pela rede deixam de funcionar.' },
  biosup: { ic: 'dl', t: 'Atualização da BIOS', gain: 'Corrige bugs e compatibilidade', why: 'Versões novas corrigem segurança, memória e suporte a processadores. Compare a sua versão com a da página da placa-mãe.', do: 'Baixe o arquivo do seu modelo exato no site do fabricante, copie para um pendrive e use a ferramenta da própria BIOS.', risk: 'faltar energia no meio pode inutilizar a placa. Não atualize sem motivo e nunca use arquivo de outro modelo. As configurações voltam ao padrão.' },
};
const maker = s => /asus/i.test(s) ? 'asus' : /micro-?star|\bmsi\b/i.test(s) ? 'msi' : /gigabyte/i.test(s) ? 'gigabyte' : /asrock/i.test(s) ? 'asrock' : null;
// modo da BIOS: 1 = antigo (Legacy), 2 = UEFI. Secure Boot ligado só existe em UEFI
function check(r) {
  r = r || {}; const mk = maker(r.boardMaker || ''), cpu = /amd/i.test(r.cpuMaker || '') ? 'amd' : /intel/i.test(r.cpuMaker || '') ? 'intel' : null;
  const at = k => { const p = PATHS[k]; if (!p || !mk) return ''; return p.amd ? (cpu ? p[cpu][mk] : '') : p[mk]; }, tri = v => v === true ? 'ok' : v === false ? 'bad' : 'unknown';
  const tpm = r.tpm == null ? null : /^2\./.test(r.tpm) && r.tpmOn !== false, vbs = r.vbs == null ? null : r.vbs === 2;
  const items = [
    { id: 'win', need: 'all', t: 'Windows atualizado', state: r.build >= 22000 ? 'ok' : r.build && r.build < 19045 ? 'bad' : 'unknown', d: r.build >= 22000 ? 'Windows 11.' : r.build ? 'Windows 10. A FACEIT só aceita a versão 22H2 inscrita nas atualizações estendidas (ESU), e isso o programa não consegue ver.' : '', fix: 'Atualize para o Windows 11, se o seu PC aceitar.' },
    { id: 'uefi', need: 'all', t: 'BIOS em modo UEFI', state: tri(r.sb === 1 || r.fw === 2 ? true : r.fw === 1 ? false : null), d: 'Sem UEFI, o Secure Boot não liga.', fix: 'Se o disco for MBR, ele precisa virar GPT antes, senão o Windows não inicia. Peça ajuda se tiver dúvida.', at: at('uefi') },
    { id: 'tpm', need: 'all', t: 'TPM 2.0', state: tri(tpm), d: 'Identidade de segurança do PC. No AMD chama fTPM; no Intel, PTT.', fix: 'Ligue o TPM na BIOS.', at: at('tpm') },
    { id: 'sb', need: 'all', t: 'Secure Boot', state: tri(r.sb == null ? null : r.sb === 1), d: 'Só deixa o PC iniciar programas assinados.', fix: 'Ligue o Secure Boot na BIOS e use as chaves de fábrica.', at: at('sb') },
    { id: 'virt', need: 'part', t: 'Virtualização do processador', state: tri(r.virt == null ? null : r.virt), d: 'SVM no AMD, VT-x no Intel. O VBS depende dela.', fix: 'Ligue a virtualização na BIOS.', at: at('virt') },
    { id: 'iommu', need: 'part', t: 'IOMMU / VT-d', state: tri(r.iommu == null ? null : r.iommu), d: 'Impede placas externas de ler a memória do jogo.', fix: 'Ligue o IOMMU (AMD) ou o VT-d (Intel) na BIOS.', at: at('iommu') },
    { id: 'vbs', need: 'part', t: 'VBS / Integridade da Memória', state: tri(vbs), d: 'Isola uma parte do Windows contra trapaças e vírus.', fix: 'Windows: Segurança do Windows, Segurança do dispositivo, Isolamento de núcleo, Integridade da memória.' },
  ];
  const all = items.filter(i => i.need === 'all'), part = items.filter(i => i.need === 'part');
  const verdict = all.some(i => i.state === 'bad') ? 'no' : all.some(i => i.state === 'unknown') ? 'unknown' : part.every(i => i.state === 'ok') ? 'full' : 'base';
  const guide = {}; for (const [id, g] of Object.entries(GUIDE)) if (!g.only || !cpu || g.only === cpu) guide[id] = { id, ...g, at: at(id) };
  return { items, verdict, maker: mk, guide, van: van(r, items) };
}
// Vanguard (VALORANT). Fonte: suporte da Riot, lido em dezembro de 2026. No Windows 11, TPM 2.0 e Secure Boot valem para todos; o resto ele pede de algumas contas.
function van(r, items) {
  const w11 = !(r.build && r.build < 22000), by = id => items.find(i => i.id === id), part = i => ({ ...i, need: 'part' }), hv = r.hvci == null ? (r.vbs == null ? 'unknown' : r.vbs === 2 ? 'unknown' : 'bad') : r.hvci ? 'ok' : 'bad';
  const win = { id: 'win', need: 'all', t: 'Windows atualizado', s: 'Windows', state: !r.build ? 'unknown' : r.build < 19045 || (w11 && r.build < 26100) ? 'bad' : 'ok', d: !r.build ? '' : w11 ? 'O Vanguard pode pedir o Windows 11 24H2 (build 26100) ou mais novo.' : 'No Windows 10, ele pode pedir o build 19045 ou mais novo.', fix: 'Instale todas as atualizações do Windows.' };
  if (w11 && win.state === 'bad' && r.build >= 22000) win.need = 'part'; // versão antiga do Windows 11: ele só pede de algumas contas
  const l = [win, { ...by('uefi'), s: 'UEFI' }, by('tpm'), by('sb'), { ...by('vbs'), id: 'hvci', need: 'part', t: 'Integridade da Memória', s: 'Integridade da Memória', state: hv }, { ...part(by('iommu')), s: 'IOMMU' }].map(i => ({ ...i })), all = l.filter(i => i.need === 'all'), pt = l.filter(i => i.need === 'part');
  return { w11, items: l, verdict: all.some(i => i.state === 'bad') ? 'no' : all.some(i => i.state === 'unknown') ? 'unknown' : pt.every(i => i.state === 'ok') ? 'full' : 'base', od: r.build >= 26200 && l.every(i => i.state === 'ok'), codes: VAN };
}
const VAN = [
  [['9001'], 'TPM 2.0 desligado ou não encontrado', 'Ligue o TPM na BIOS: fTPM no AMD, PTT no Intel.', 'client/error-van-9001'],
  [['9003'], 'Secure Boot desligado', 'Ligue o Secure Boot na BIOS. O Windows precisa estar em modo UEFI.', 'client/error-van-9003'],
  [['9005'], 'Falta TPM 2.0 ou UEFI para a segurança do Windows', 'Ligue o TPM 2.0 e o Secure Boot, confira a Integridade da Memória e reinicie.', 'client/error-van-9005'],
  [['9090'], 'O TPM 2.0 falhou ao iniciar', 'Configure o TPM de novo na BIOS. Se você usa BitLocker, tenha a chave em mãos antes.', 'client/error-van-9090'],
  [['RESTRICTION'], 'Falta uma atualização ou uma proteção', 'A própria mensagem diz o que falta. Não é banimento: ligue o que ela pede e reinicie.', 'penalties/error-van-restriction'],
  [['RESTRICTION: 1', 'RESTRICTION: 4'], 'O Secure Boot não pôde ser confirmado', 'Ligue o Secure Boot. Se já está ligado, atualize a BIOS.', 'penalties/error-van-restriction-1'],
  [['RESTRICTION: 3'], 'O jogo não está no disco do Windows', 'Reinstale o jogo no mesmo disco do Windows.', 'penalties/error-van-restriction-3'],
  [['RESTRICTION: 5'], 'Integridade da Memória desligada', 'Ligue em Segurança do Windows, Isolamento de Núcleo. Se foi este programa que desligou, desfaça o ajuste em Restaurar.', 'penalties/error-van-restriction-5'],
  [['9002'], 'Proteção contra exploração desligada', 'Em Segurança do Windows, volte as configurações da proteção contra exploração ao padrão.', 'client/error-van-9002'],
  [['9004', '9006'], 'Windows antigo demais', 'Instale todas as atualizações do Windows.', 'client/error-van-9004'],
  [['57', '-117'], 'O Vanguard não está rodando', 'Reinicie o PC. Se continuar, reinstale o Vanguard.', 'performance/error-van-57'],
  [['-1'], 'O Vanguard não conseguiu iniciar', 'Desinstale o Riot Vanguard em Aplicativos do Windows, reinicie e abra o jogo para instalar de novo.', 'performance/error-van--1'],
  [['1067', '148', '140'], 'Falha ao iniciar ou ao se conectar', 'Instale as atualizações do Windows e reinicie.', 'performance/error-van-1067'],
  [['0', '6', '84', '133', '135', '2266'], 'O Vanguard não conseguiu conferir o PC', 'Instale as atualizações do Windows e reinicie.', 'performance/error-van-6'],
  [['68', '-79', '-81', '-83', '-92', '-102', '-104'], 'Falha ao iniciar ou conexão perdida', 'Reinicie o PC e confira se a data e a hora do Windows estão certas.', 'performance/error-van-68'],
  [['5001'], 'Problema de conexão', 'Faça o teste na aba Conexão e abra o jogo de novo.', 'performance/error-van-5001'],
  [['25', '128'], 'Uma segurança do Windows foi alterada', 'Volte as configurações de segurança do Windows ao normal e reinicie.', 'performance/error-van-128'],
  [['302'], 'O antivírus está atrapalhando', 'Atualize o antivírus e libere o Vanguard nele.', 'performance/error-van-302'],
  [['289'], 'Outro programa está atrapalhando', 'Reinicie. Se continuar, feche programas de overlay, macro e controle de RGB e teste de novo.', 'performance/error-van-289'],
  [['216'], 'Muitas tentativas de abrir o jogo', 'Espere 30 minutos sem clicar em Jogar.', 'performance/error-van-216'],
  [['9007', '9051'], 'Instalação do Vanguard com defeito', 'Reinicie o PC. Se continuar, reinstale o Vanguard.', 'client/error-van-9007'],
  [['9101'], 'A segurança do PC não pôde ser confirmada', 'Atualize os drivers de vídeo, do chipset e do armazenamento.', 'client/error-van-9101'],
  [['138', '9100'], 'Jogo dentro de uma máquina virtual', 'Use uma instalação normal do Windows.', 'performance/error-van-138'],
  [['152'], 'Banimento por hardware', 'Nenhum ajuste no PC remove. Só o suporte da Riot pode responder.', 'performance/error-van-152'],
].map(([c, t, f, u]) => ({ c, t, f, u }));
const SCRIPT = "$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$b=Get-CimInstance Win32_BaseBoard;$f=Get-CimInstance Win32_BIOS;$c=Get-CimInstance Win32_Processor|Select-Object -First 1;$s=Get-CimInstance Win32_ComputerSystem;$t=Get-CimInstance -Namespace root/cimv2/security/microsofttpm -ClassName Win32_Tpm;$g=Get-CimInstance -Namespace root/Microsoft/Windows/DeviceGuard -ClassName Win32_DeviceGuard;$p=0;try{$u=[uint32]0;$k=Add-Type -PassThru -Namespace LB -Name FW -MemberDefinition '[DllImport(\"kernel32.dll\")]public static extern bool GetFirmwareType(out uint t);';if($k::GetFirmwareType([ref]$u)){$p=[int]$u}}catch{};if($p -ne 1 -and $p -ne 2){$p=@{'UEFI'=2;'Legacy'=1}[[string]$env:firmware_type]};$sb=(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\SecureBoot\\State').UEFISecureBootEnabled;$v=$null;if($s.HypervisorPresent){$v=$true}elseif($c){$v=[bool]$c.VirtualizationFirmwareEnabled};$dt='';if($f.ReleaseDate){$dt=$f.ReleaseDate.ToString('yyyy-MM-dd')};$io=$null;$vs=$null;$hv=$null;if($g){$io=[bool]($g.AvailableSecurityProperties -contains 3);$vs=[int]$g.VirtualizationBasedSecurityStatus;$hv=[bool]($g.SecurityServicesRunning -contains 2)};$tv=$null;$to=$null;if($t){$tv=[string]$t.SpecVersion;$to=[bool]$t.IsEnabled_InitialValue};@{boardMaker=$b.Manufacturer;board=$b.Product;bios=$f.SMBIOSBIOSVersion;biosDate=$dt;cpuMaker=$c.Manufacturer;cpu=$c.Name;fw=$p;sb=$sb;virt=$v;iommu=$io;vbs=$vs;hvci=$hv;tpm=$tv;tpmOn=$to}|ConvertTo-Json -Compress";
module.exports = { check, maker, SCRIPT, VAN };
