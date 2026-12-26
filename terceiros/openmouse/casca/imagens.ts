// Fotos dos mouses: as mesmas do site do OpenMouse, pedidas ao servidor deles só quando um mouse é aberto. Elas são das marcas, por isso não vão dentro do instalador.
// Sem foto do modelo, ou sem internet, entra um desenho feito para o app.
import * as O from "../fonte/src/shared/device-images.ts";
import { MOUSE } from "./desenho.ts";
export type { DeviceImageKind } from "../fonte/src/shared/device-images.ts";
export { UNKNOWN_DEVICE_FILENAME, UNKNOWN_KEYBOARD_FILENAME, deviceImageFilename, isUnknownDevice, showcaseDeviceImageUrls } from "../fonte/src/shared/device-images.ts";
export const DESENHO = MOUSE + "#unknown-device.png"; // o fim do nome diz ao OpenMouse que não é foto
const troca = (u: string) => /unknown-(device|keyboard)\.png$/.test(u) ? DESENHO : u;
export const deviceImage = (...a: Parameters<typeof O.deviceImage>) => troca(O.deviceImage(...a)), placeholderImage = () => DESENHO;
export const deviceImageCandidates = (...a: Parameters<typeof O.deviceImageCandidates>): readonly string[] => [...new Set([...O.deviceImageCandidates(...a).map(troca), DESENHO])];
