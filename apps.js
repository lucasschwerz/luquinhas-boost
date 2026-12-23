// apps.js - catálogo da aba Aplicativos: id | categoria | nome | pacote winget | site | descrição | nome na lista do Windows (opcional)
// Os ids antigos foram mantidos: eles ligam os ícones já guardados. Sem pacote, o botão abre o site oficial.
const C = { n: 'Navegadores', c: 'Comunicação', m: 'Multimídia', j: 'Jogos', d: 'Desenvolvimento', u: 'Utilitários', p: 'Periféricos', o: 'Produtividade', s: 'Privacidade e Segurança', y: 'Python' };
const L = `chrome|n|Google Chrome|Google.Chrome|https://www.google.com/chrome/|O navegador mais usado.
firefox|n|Firefox|Mozilla.Firefox|https://www.mozilla.org/firefox/|Navegador de código aberto.
brave|n|Brave|Brave.Brave|https://brave.com/download/|Bloqueia anúncios sem instalar nada.
opera|n|Opera|Opera.Opera|https://www.opera.com|Navegador com VPN e barra lateral.|^Opera Stable
operagx|n|Opera GX|Opera.OperaGX|https://www.opera.com/gx|Navegador com limite de RAM e CPU.
vivaldi|n|Vivaldi|Vivaldi.Vivaldi|https://vivaldi.com|Navegador cheio de opções de personalização.
tor|n|Tor Browser|TorProject.TorBrowser|https://www.torproject.org|Esconde o seu endereço ao navegar.
zen|n|Zen Browser|Zen-Team.Zen-Browser|https://zen-browser.app|Baseado no Firefox, com abas na lateral.
librewolf|n|LibreWolf|LibreWolf.LibreWolf|https://librewolf.net|Firefox ajustado para privacidade.
ungoogled|n|Ungoogled Chromium|eloston.ungoogled-chromium|https://ungoogled-software.github.io|Chromium sem os serviços do Google.
discord|c|Discord|Discord.Discord|https://discord.com/download|Voz e chat para jogar em equipe.
whatsapp|c|WhatsApp|WhatsApp.WhatsApp|https://www.whatsapp.com/download|Mensagens e chamadas no computador.
telegram|c|Telegram|Telegram.TelegramDesktop|https://desktop.telegram.org|Mensagens com versão para desktop.
teamspeak|c|TeamSpeak|TeamSpeakSystems.TeamSpeakClient|https://www.teamspeak.com/downloads/|Comunicação por voz de baixa latência.
signal|c|Signal|OpenWhisperSystems.Signal|https://signal.org/download/|Mensagens com criptografia de ponta a ponta.
zoom|c|Zoom|Zoom.Zoom|https://zoom.us/download|Reuniões por vídeo.
teams|c|Microsoft Teams|Microsoft.Teams|https://www.microsoft.com/microsoft-teams|Reuniões e chat de trabalho ou escola.
slack|c|Slack|SlackTechnologies.Slack|https://slack.com/downloads|Conversas de equipe por canais.
obs|m|OBS Studio|OBSProject.OBSStudio|https://obsproject.com/download|Gravação e live gratuitas.
vlc|m|VLC|VideoLAN.VLC|https://www.videolan.org/vlc/|Abre quase qualquer vídeo.|VLC media
spotify|m|Spotify|Spotify.Spotify|https://www.spotify.com/download/|Música por streaming. Pode falhar se o programa estiver como administrador.
medal|m|Medal|Medal.TV|https://medal.tv|Grava clipes das suas jogadas.
audacity|m|Audacity|Audacity.Audacity|https://www.audacityteam.org/download/|Grava e edita áudio.
fxsound|m|FxSound|FxSound.FxSound|https://www.fxsound.com|Reforça o som do Windows.
sharex|m|ShareX|ShareX.ShareX|https://getsharex.com/downloads|Prints e gravação de tela.
aimp|m|AIMP|AIMP.AIMP|https://www.aimp.ru|Tocador de música leve.
krita|m|Krita|KDE.Krita|https://krita.org|Pintura digital gratuita.
paintnet|m|Paint.NET|dotPDN.PaintDotNet|https://www.getpaint.net|Edição rápida de imagens.
gimp|m|GIMP|GIMP.GIMP|https://www.gimp.org/downloads/|Editor de fotos completo e gratuito.
irfanview|m|IrfanView|IrfanSkiljan.IrfanView|https://www.irfanview.com|Abre e converte imagens na hora.
foobar|m|foobar2000|PeterPawlowski.foobar2000|https://www.foobar2000.org|Tocador de música simples e personalizável.
inkscape|m|Inkscape|Inkscape.Inkscape|https://inkscape.org|Desenho vetorial gratuito.
steam|j|Steam|Valve.Steam|https://store.steampowered.com/about/|Loja e launcher oficial do CS2.
epic|j|Epic Games Launcher|EpicGames.EpicGamesLauncher|https://store.epicgames.com/download|Loja e launcher da Epic Games.
riot|j|Riot Games (VALORANT / LoL)||https://playvalorant.com|O download é feito pelo site oficial da Riot.|VALORANT|Riot Client
ea|j|EA app|ElectronicArts.EADesktop|https://www.ea.com/ea-app|Launcher dos jogos da EA.
battlenet|j|Battle.net|Blizzard.BattleNet|https://www.blizzard.com/apps/battle.net/desktop|Launcher dos jogos da Blizzard.
faceit|j|FACEIT||https://www.faceit.com|O cliente e o anti-cheat são baixados no site oficial.
gclub|j|Gamers Club||https://gamersclub.gg|O anti-cheat é baixado no site oficial.
minecraft|j|Minecraft Launcher|Mojang.MinecraftLauncher|https://www.minecraft.net/download|Launcher oficial do Minecraft.
modrinth|j|Modrinth App|Modrinth.ModrinthApp|https://modrinth.com/app|Mods e modpacks de Minecraft.
prism|j|Prism Launcher|PrismLauncher.PrismLauncher|https://prismlauncher.org|Várias versões do Minecraft separadas.
playnite|j|Playnite|Playnite.Playnite|https://playnite.link|Junta os jogos de todas as lojas.
geforcenow|j|GeForce NOW|Nvidia.GeForceNow|https://www.nvidia.com/geforce-now/|Jogos pela nuvem.
moonlight|j|Moonlight|MoonlightGameStreamingProject.Moonlight|https://moonlight-stream.org|Joga à distância pelo seu PC.
sunshine|j|Sunshine|LizardByte.Sunshine|https://app.lizardbyte.dev/Sunshine/|Transmite o seu PC para o Moonlight.
cemu|j|Cemu|Cemu.Cemu|https://cemu.info|Emulador de Wii U.
bloxstrap|j|Bloxstrap|pizzaboxer.Bloxstrap|https://bloxstraplabs.com|Launcher alternativo do Roblox.
vscode|d|Visual Studio Code|Microsoft.VisualStudioCode|https://code.visualstudio.com|Editor de código.
vstudio|d|Visual Studio Community|Microsoft.VisualStudio.2022.Community|https://visualstudio.microsoft.com|Ambiente completo para C# e C++.
git|d|Git|Git.Git|https://git-scm.com/download/win|Controle de versão.|^Git( |$)
ghdesktop|d|GitHub Desktop|GitHub.GitHubDesktop|https://desktop.github.com|Git com janela e botões.
node|d|Node.js LTS|OpenJS.NodeJS.LTS|https://nodejs.org|Necessário para rodar este programa pelo código.|^Node\\.js
npp|d|Notepad++|Notepad++.Notepad++|https://notepad-plus-plus.org/downloads/|Editor de texto leve, bom para cfg.
sublime|d|Sublime Text|SublimeHQ.SublimeText.4|https://www.sublimetext.com|Editor de texto rápido.
neovim|d|Neovim|Neovim.Neovim|https://neovim.io|Editor no terminal.
arduino|d|Arduino IDE|ArduinoSA.IDE.stable|https://www.arduino.cc/en/software|Programa placas Arduino.
postman|d|Postman|Postman.Postman|https://www.postman.com/downloads/|Testa APIs.
docker|d|Docker Desktop|Docker.DockerDesktop|https://www.docker.com/products/docker-desktop/|Aplicações em contêineres.
unity|d|Unity Hub|Unity.UnityHub|https://unity.com/download|Gerencia projetos e versões do Unity.
go|d|Go|GoLang.Go|https://go.dev/dl/|Linguagem Go.|^Go Programming
rust|d|Rust|Rustlang.Rustup|https://www.rust-lang.org/tools/install|Linguagem Rust.|^Rust
cmake|d|CMake|Kitware.CMake|https://cmake.org/download/|Compilação de projetos em C e C++.
bun|d|Bun|Oven-sh.Bun|https://bun.sh|Executa JavaScript com rapidez.
ohmyposh|d|Oh My Posh|JanDeDobbeleer.OhMyPosh|https://ohmyposh.dev|Deixa o terminal bonito.
tortoisegit|d|TortoiseGit|TortoiseGit.TortoiseGit|https://tortoisegit.org|Git no botão direito do Explorador.
7zip|u|7-Zip|7zip.7zip|https://www.7-zip.org/download.html|Compactador gratuito e de código aberto.
winrar|u|WinRAR|RARLab.WinRAR|https://www.rarlab.com/download.htm|Compactador de arquivos (versão de avaliação).
nanazip|u|NanaZip|M2Team.NanaZip|https://github.com/M2Team/NanaZip|7-Zip com o menu do Windows 11.
vcredist|u|Visual C++ Redistributable|Microsoft.VCRedist.2015+.x64,Microsoft.VCRedist.2015+.x86|https://www.microsoft.com/download/details.aspx?id=48145|Bibliotecas que muitos jogos e programas exigem (x64 e x86).|Visual C\\+\\+.*Redistributable
directx|u|DirectX (Runtime)|Microsoft.DirectX|https://www.microsoft.com/download/details.aspx?id=35|Componentes de DirectX que alguns jogos mais antigos usam.|^$
afterburner|u|MSI Afterburner|Guru3D.Afterburner|https://www.msi.com/Landing/afterburner|FPS na tela e controle da placa de vídeo.
hwinfo|u|HWiNFO|REALiX.HWiNFO|https://www.hwinfo.com/download/|Temperaturas e sensores do PC.
hwmonitor|u|HWMonitor|CPUID.HWMonitor|https://www.cpuid.com/softwares/hwmonitor.html|Temperaturas, tensões e ventoinhas.|HWMonitor
cpuz|u|CPU-Z|CPUID.CPU-Z|https://www.cpuid.com/softwares/cpu-z.html|Detalhes de processador e memória.|CPU-Z
gpuz|u|GPU-Z|TechPowerUp.GPU-Z|https://www.techpowerup.com/gpuz/|Detalhes da placa de vídeo.|GPU-Z
cdi|u|CrystalDiskInfo|CrystalDewWorld.CrystalDiskInfo|https://crystalmark.info/en/software/crystaldiskinfo/|Saúde do SSD e do HD.
fancontrol|u|Fan Control|Rem0o.FanControl|https://getfancontrol.com|Controla as ventoinhas do PC.
openrgb|u|OpenRGB|OpenRGB.OpenRGB|https://openrgb.org|Controla luzes RGB de várias marcas.
signalrgb|u|SignalRGB|WhirlwindFX.SignalRgb|https://signalrgb.com|Sincroniza as luzes RGB com os jogos.
ddu|u|Display Driver Uninstaller|Wagnardsoft.DisplayDriverUninstaller|https://www.wagnardsoft.com|Remove o driver de vídeo por completo. Use só se tiver problema.
everything|u|Everything|voidtools.Everything|https://www.voidtools.com/downloads/|Acha qualquer arquivo na hora.
powertoys|u|PowerToys|Microsoft.PowerToys|https://learn.microsoft.com/windows/powertoys/install|Ferramentas extras para o Windows.
wiztree|u|WizTree|AntibodySoftware.WizTree|https://diskanalyzer.com|Mostra o que ocupa espaço no disco.
qbit|u|qBittorrent|qBittorrent.qBittorrent|https://www.qbittorrent.org/download|Torrent sem anúncios.
jdownloader|u|JDownloader 2|AppWork.JDownloader|https://jdownloader.org|Gerenciador de downloads.
fdm|u|Free Download Manager|SoftDeluxe.FreeDownloadManager|https://www.freedownloadmanager.org|Baixa arquivos em partes, mais rápido.
rufus|u|Rufus|Rufus.Rufus|https://rufus.ie/|Cria pendrive de instalação.
etcher|u|balenaEtcher|Balena.Etcher|https://etcher.balena.io|Grava imagens em pendrive e cartão.
autoruns|u|Autoruns|Microsoft.Sysinternals.Autoruns|https://learn.microsoft.com/sysinternals/downloads/autoruns|Mostra tudo o que abre com o Windows.
bcu|u|Bulk Crap Uninstaller|Klocman.BulkCrapUninstaller|https://www.bcuninstaller.com|Desinstala vários programas de uma vez.|BCUninstaller
revo|u|Revo Uninstaller|RevoUninstaller.RevoUninstaller|https://www.revouninstaller.com|Desinstala e procura restos.
geek|u|Geek Uninstaller|GeekUninstaller.GeekUninstaller|https://geekuninstaller.com|Desinstalador simples, sem instalação.
lively|u|Lively Wallpaper|rocksdanister.LivelyWallpaper|https://www.rocksdanister.com/lively/|Papel de parede animado. Gasta placa de vídeo.
rainmeter|u|Rainmeter|Rainmeter.Rainmeter|https://www.rainmeter.net|Medidores e temas na área de trabalho.
windhawk|u|Windhawk|RamenSoftware.Windhawk|https://windhawk.net|Muda partes do visual do Windows.
flow|u|Flow Launcher|Flow-Launcher.Flow-Launcher|https://www.flowlauncher.com|Abre programas e pesquisa pelo teclado.
twinkle|u|Twinkle Tray|xanderfrangos.twinkletray|https://twinkletray.com|Muda o brilho dos monitores pela bandeja.
files|u|Files|FilesCommunity.Files|https://files.community|Explorador de arquivos com abas.
localsend|u|LocalSend|LocalSend.LocalSend|https://localsend.org|Envia arquivos entre aparelhos na mesma rede.
copyq|u|CopyQ|hluk.CopyQ|https://hluk.github.io/CopyQ/|Guarda o histórico do que você copia.
anydesk|u|AnyDesk|AnyDesk.AnyDesk|https://anydesk.com|Acesso remoto. Nunca aceite conexão de quem você não conhece.
parsec|u|Parsec|Parsec.Parsec|https://parsec.app|Acesso remoto rápido, bom para jogos.
rustdesk|u|RustDesk|RustDesk.RustDesk|https://rustdesk.com|Acesso remoto de código aberto.
teamviewer|u|TeamViewer|TeamViewer.TeamViewer|https://www.teamviewer.com|Acesso remoto. Nunca aceite conexão de quem você não conhece.
virtualbox|u|VirtualBox|Oracle.VirtualBox|https://www.virtualbox.org|Roda outro sistema dentro do Windows.
wireshark|u|Wireshark|WiresharkFoundation.Wireshark|https://www.wireshark.org|Analisa o tráfego da rede.
putty|u|PuTTY|PuTTY.PuTTY|https://www.putty.org|Acesso a servidores por SSH.
orca|u|OrcaSlicer|SoftFever.OrcaSlicer|https://github.com/SoftFever/OrcaSlicer|Prepara modelos para impressora 3D.
bambu|u|Bambu Studio|Bambulab.Bambustudio|https://bambulab.com/download/studio|Prepara impressões para Bambu Lab.
cura|u|UltiMaker Cura|Ultimaker.Cura|https://ultimaker.com/software/ultimaker-cura/|Prepara modelos para impressora 3D.
ghub|p|Logitech G HUB|Logitech.GHUB|https://www.logitechg.com/innovation/g-hub.html|Mouse e teclado Logitech G.
razer|p|Razer Synapse|RazerInc.RazerInstaller.Synapse4|https://www.razer.com/synapse-4|Mouse, teclado e headset Razer.
steelseries|p|SteelSeries GG|SteelSeries.GG|https://steelseries.com/gg|Periféricos SteelSeries.
notion|o|Notion|Notion.Notion|https://www.notion.com/desktop|Notas, tarefas e bases de dados.
obsidian|o|Obsidian|Obsidian.Obsidian|https://obsidian.md|Notas guardadas no seu PC.
libreoffice|o|LibreOffice|TheDocumentFoundation.LibreOffice|https://www.libreoffice.org|Documentos e planilhas de graça.
office|o|Microsoft 365|Microsoft.Office|https://www.office.com|Word, Excel e PowerPoint. Precisa de assinatura.
dropbox|o|Dropbox|Dropbox.Dropbox|https://www.dropbox.com/install|Arquivos na nuvem.
blender|o|Blender|BlenderFoundation.Blender|https://www.blender.org|Criação 3D gratuita.
bitwarden|s|Bitwarden|Bitwarden.Bitwarden|https://bitwarden.com/download/|Guarda senhas com criptografia.
malwarebytes|s|Malwarebytes|Malwarebytes.Malwarebytes|https://www.malwarebytes.com|Procura vírus que escaparam.
proton|s|Proton VPN|Proton.ProtonVPN|https://protonvpn.com|VPN com plano gratuito.
windscribe|s|Windscribe|Windscribe.Windscribe|https://windscribe.com|VPN com plano gratuito limitado.
mullvad|s|Mullvad VPN|MullvadVPN.MullvadVPN|https://mullvad.net|VPN paga, sem cadastro de email.
nord|s|NordVPN|NordSecurity.NordVPN|https://nordvpn.com|VPN paga.
surfshark|s|Surfshark|Surfshark.Surfshark|https://surfshark.com|VPN paga.
express|s|ExpressVPN|ExpressVPN.ExpressVPN|https://www.expressvpn.com|VPN paga.
pia|s|Private Internet Access|PrivateInternetAccess.PrivateInternetAccess|https://www.privateinternetaccess.com|VPN paga.
tailscale|s|Tailscale|Tailscale.Tailscale|https://tailscale.com|Liga seus aparelhos em uma rede privada.
openvpn|s|OpenVPN|OpenVPNTechnologies.OpenVPN|https://openvpn.net|Cliente VPN de código aberto.
py310|y|Python 3.10|Python.Python.3.10|https://www.python.org/downloads/|Linguagem Python 3.10.
py311|y|Python 3.11|Python.Python.3.11|https://www.python.org/downloads/|Linguagem Python 3.11.
py312|y|Python 3.12|Python.Python.3.12|https://www.python.org/downloads/|Linguagem Python 3.12.
py313|y|Python 3.13|Python.Python.3.13|https://www.python.org/downloads/|Linguagem Python 3.13.`;
const ESS = new Set(['7zip', 'vcredist', 'directx', 'discord', 'steam']);
const rx = s => '^' + s.replace(/ \(.*/, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&');
module.exports = L.split('\n').map(x => { const [id, c, n, w, url, d, ...m] = x.split('|'); return { id, cat: C[c], ess: ESS.has(id) ? 1 : 0, n, d, w: w ? w.split(',') : [], url, m: m.length ? m.join('|') : rx(n) }; });
