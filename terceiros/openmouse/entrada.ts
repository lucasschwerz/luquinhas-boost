// entrada.ts - o que o app usa da biblioteca do OpenMouse. O gerar.mjs junta tudo em ../../mouse-lib.js (variável global OMLib).
import * as registro from "./fonte/src/drivers/registry.ts";
import * as marcas from "./fonte/src/drivers/vendors.ts";
import * as razer from "./fonte/src/drivers/razer/hid.ts";
import { RazerCobraHidClient } from "./fonte/src/drivers/razer/cobra-hid.ts";
import { RazerViperHidClient } from "./fonte/src/drivers/razer/viper-hid.ts";
import { RazerViperMiniHidClient } from "./fonte/src/drivers/razer/viper-mini-hid.ts";
import { RazerNagaHidClient, NAGA_V2_HYPERSPEED_PRODUCT_ID as NAGA } from "./fonte/src/drivers/razer/naga-hid.ts";
import { RazerViperV4ProHidClient } from "./fonte/src/drivers/razer/viper-v4-pro-hid.ts";
import * as produtos from "./fonte/src/razer/devices.ts";
import { collapseBoltPeers } from "./fonte/src/drivers/logitech/bolt.ts";
import { LogitechHidppClient } from "./fonte/src/drivers/logitech/hidpp.ts";
import * as perfis from "./fonte/src/drivers/logitech/onboard-profiles.ts";
import * as egg from "./fonte/src/drivers/endgame/egg-we-control.ts";
import { LamzuAtlantisHidClient } from "./fonte/src/drivers/lamzu-atlantis/hid.ts";
import { TeevolutionHidClient } from "./fonte/src/drivers/teevolution/hid.ts";
import { VgnF2HidClient } from "./fonte/src/drivers/vgn/hid.ts";
import { KeychronNapeHidClient } from "./fonte/src/drivers/keychron/nape-hid.ts";
import { Keychron8kNordicHidClient } from "./fonte/src/drivers/keychron/mouse-8k-nordic-hid.ts";
import { WLMouseBeastX4kHidClient } from "./fonte/src/drivers/wlmouse/beast-x-4k-hid.ts";
import { ModdoHidClient } from "./fonte/src/drivers/moddo/hid.ts";
import { ZaunkoenigHidClient } from "./fonte/src/drivers/zaunkoenig/hid.ts";
import { CorsairHidClient } from "./fonte/src/drivers/corsair/hid.ts";
import { CorsairBragiHidClient } from "./fonte/src/drivers/corsair/bragi-hid.ts";
import { FantechHidClient } from "./fonte/src/drivers/fantech/hid.ts";
import { WallhackMouseHidClient } from "./fonte/src/drivers/wallhack/mouse-hid.ts";
import { WallhackKeyboardHidClient } from "./fonte/src/drivers/wallhack/keyboard-hid.ts";
import { GloriousHidClient } from "./fonte/src/drivers/glorious/hid.ts";
import { GloriousClassicHidClient } from "./fonte/src/drivers/glorious/classic-hid.ts";
import { GloriousCore2HidClient } from "./fonte/src/drivers/glorious/core2-hid.ts";
import { MchoseHidClient } from "./fonte/src/drivers/mchose/hid.ts";
import { MchoseDockHidClient } from "./fonte/src/drivers/mchose/dock-hid.ts";
import { MchoseA5ProMaxHidClient } from "./fonte/src/drivers/mchose/a5-gen1-hid.ts";
import { MchoseV3HidClient } from "./fonte/src/drivers/mchose/v3-hid.ts";
import { MicrosoftHidClient } from "./fonte/src/drivers/microsoft/hid.ts";
import { DareuHidClient } from "./fonte/src/drivers/dareu/hid.ts";
import { IncottHidClient } from "./fonte/src/drivers/incott/hid.ts";
import { BytechHidClient } from "./fonte/src/drivers/bytech/hid.ts";
import { RapooHidClient } from "./fonte/src/drivers/rapoo/hid.ts";
import { FaterHidClient } from "./fonte/src/drivers/fater/hid.ts";
import { CoolerMasterHidClient } from "./fonte/src/drivers/coolermaster/hid.ts";
import { RedragonM690ProHidClient } from "./fonte/src/drivers/redragon/m690-pro-hid.ts";
import { RedragonM719ProHidClient } from "./fonte/src/drivers/redragon/m719-pro-hid.ts";
import { RedgearX13HidClient } from "./fonte/src/drivers/redgear/hid.ts";
import { AjazzHidClient } from "./fonte/src/drivers/ajazz/hid.ts";
import { HitscanHidClient } from "./fonte/src/drivers/hitscan/hid.ts";
import { XiaomiHidClient } from "./fonte/src/drivers/xiaomi/hid.ts";
import { HuaweiHidClient } from "./fonte/src/drivers/huawei/hid.ts";
import { ThermaltakeHidClient } from "./fonte/src/drivers/thermaltake/hid.ts";
import { DarmosharkHidClient } from "./fonte/src/drivers/darmoshark/hid.ts";
import { PulsarHidClient } from "./fonte/src/drivers/pulsar/pulsar-hid.ts";
import { PulsarProHidClient } from "./fonte/src/drivers/pulsar/pulsar-pro-hid.ts";
import { PulsarXs1HidClient } from "./fonte/src/drivers/pulsar/pulsar-xs1-hid.ts";
import { WootingHidClient } from "./fonte/src/drivers/wooting/hid.ts";
import { AjazzAk820HidClient } from "./fonte/src/drivers/ajazz/ak820-hid.ts";
import { LAMZU_ATLANTIS_FLASH, lamzuAtlantisSealField } from "./fonte/src/lamzu/atlantis.ts";
import { pulsarVgnEncodeDpi } from "./fonte/src/pulsar/index.ts";
import { AtkHidClient } from "./fonte/src/drivers/atk/hid.ts";
import { GearHubHidClient } from "./fonte/src/drivers/gearhub/hid.ts";
import { Keychron1kHidClient } from "./fonte/src/drivers/keychron/mouse-1k-hid.ts";
import { Keychron4kHidClient } from "./fonte/src/drivers/keychron/mouse-4k-hid.ts";
import { AmketteXsHidClient } from "./fonte/src/drivers/amkette/xs-hid.ts";
import { AsusHidClient } from "./fonte/src/drivers/asus/hid.ts";
import { HyperXHidClient } from "./fonte/src/drivers/hyperx/hid.ts";
import { CoolerMasterMm712HidClient } from "./fonte/src/drivers/coolermaster/mm712-hid.ts";
import { keychronLiftOffStops } from "./fonte/src/drivers/keychron/launcher-mouse.ts";
import { MODELOS } from "./modelos.ts";

export const SUPPORTED_HID_FILTERS = marcas.SUPPORTED_HID_FILTERS;
export const { createSupportedClient, clientSupportScore, deviceBrand } = registro;
export const { razerProbeControlInterface, RazerHidClient } = razer;
export const RAZER_PRODUCTS = produtos.RAZER_PRODUCTS;
export { collapseBoltPeers, LogitechHidppClient, MODELOS, RazerNagaHidClient };
export const teste = { applyCrc: perfis.applyCrc, encodeDpiStages: perfis.encodeDpiStages, encodeReportRate: perfis.encodeReportRate, sela: lamzuAtlantisSealField, FLASH: LAMZU_ATLANTIS_FLASH, dpi: pulsarVgnEncodeDpi }; // só para montar mouses falsos nos testes
export const { eggWeMergeLogicalDevices, eggWePrepare, isEggWeClient } = egg;
export const { capabilitiesForFormat, dpiStageCapabilitiesForOptions, reportRateCapabilitiesFor, reportRatesForDevice, isLodWritableForProduct } = perfis;

// Razer pelo acesso nativo do app: o modelo decide a classe, como no OpenMouse (bridgeRazerClientFrom)
export function razerClient(device: HIDDevice) {
  const p = device.productId;
  if (p === 0x00e5 || p === 0x00e6) return new RazerViperV4ProHidClient(device);
  if (p === 0x00a3) return new RazerCobraHidClient(device);
  if (p === 0x0078) return new RazerViperHidClient(device);
  if (p === 0x008a) return new RazerViperMiniHidClient(device);
  if (p === NAGA) return new RazerNagaHidClient(device);
  return produtos.RAZER_PRODUCTS.has(p) ? new razer.RazerHidClient(device) : null;
}

// a mesma lista do OpenMouse (controller.ts, needsOpenClasses): estas marcas precisam ser abertas antes da leitura; as outras se abrem sozinhas
const ABRIR = [LamzuAtlantisHidClient, TeevolutionHidClient, VgnF2HidClient, KeychronNapeHidClient, Keychron8kNordicHidClient, WLMouseBeastX4kHidClient, ModdoHidClient, ZaunkoenigHidClient, CorsairHidClient, CorsairBragiHidClient, FantechHidClient, WallhackMouseHidClient, WallhackKeyboardHidClient, GloriousHidClient, GloriousClassicHidClient, GloriousCore2HidClient, MchoseHidClient, MchoseDockHidClient, MchoseA5ProMaxHidClient, MchoseV3HidClient, MicrosoftHidClient, DareuHidClient, IncottHidClient, BytechHidClient, RapooHidClient, FaterHidClient, CoolerMasterHidClient, RedragonM690ProHidClient, RedragonM719ProHidClient, RedgearX13HidClient, AjazzHidClient, HitscanHidClient, XiaomiHidClient, HuaweiHidClient, ThermaltakeHidClient, DarmosharkHidClient];
const PULSAR = [PulsarHidClient, PulsarProHidClient, PulsarXs1HidClient];
export async function abrir(client: any) {
  if (egg.isEggWeClient(client)) await egg.eggWePrepare(client);
  if (ABRIR.some((c) => client instanceof (c as any))) await client.open();
  if (PULSAR.some((c) => client instanceof (c as any))) { await client.open(); await client.readDeviceInfo(); }
}
// teclados que a biblioteca também conhece: não entram na lista de mouses
export const teclado = (client: any) => [WallhackKeyboardHidClient, WootingHidClient, AjazzAk820HidClient].some((c) => client instanceof (c as any));

// alturas (LOD) que cada família aceita. Várias só descobrem isso na hora de gravar: aqui a tela já não mostra o que o mouse recusaria. null = não se sabe
const BA = ["Low", "High"], MA = ["Medium", "High"];
const LOD: Array<[any, (c: any) => readonly string[] | null]> = [
  [LamzuAtlantisHidClient, (c) => { const s = c.product()?.liftOffStopCodes; return s ? Object.keys(s) : ["Low", "Medium"]; }],
  [AtkHidClient, (c) => c.usesR1LiftOffCodes() && !c.isX1ProMax() ? BA : null], [TeevolutionHidClient, (c) => c.profile().liftOffDistances], [GearHubHidClient, (c) => c.liftOffLevels()],
  [Keychron1kHidClient, (c) => keychronLiftOffStops(c.lodChoices()).map((x: any) => x[0])],
  ...[Keychron4kHidClient, AmketteXsHidClient, AsusHidClient, HyperXHidClient, CoolerMasterMm712HidClient, BytechHidClient, MicrosoftHidClient].map((k): [any, () => string[]] => [k, () => BA]),
  ...[ModdoHidClient, GloriousHidClient, GloriousClassicHidClient].map((k): [any, () => string[]] => [k, () => MA]),
];
export function lods(client: any): readonly string[] | null {
  if (egg.isEggWeClient(client)) return MA;
  const r = LOD.find(([k]) => client instanceof k); try { return r ? r[1](client) : null; } catch { return null; }
}
