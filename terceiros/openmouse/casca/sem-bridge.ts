// O "Bridge" é um programa à parte do OpenMouse, que troca perfis por jogo e guarda macros no PC. O Luquinhas Boost não usa: o que depende dele fica desligado.
const nao = async (): Promise<never> => { throw new BridgeHttpError(503, "Sem Bridge."); };
export class BridgeHttpError extends Error { status: number; constructor(status: number, message = "") { super(message); this.status = status; } }
export const isBridgeHidActive = () => false, bridgeEmptyResultMessage = (_d: unknown) => "";
export const subscribeBridgeHidActive = (f: (on: boolean) => void) => { f(false); return () => {}; };
export const tryInstallBridgeHid = async () => true, installBridgeHid = async () => true;
export const bridgeIconUrl = (_i: string) => "", bridgeApplicationIconUrl = (_a: unknown) => "";
export const bridgeLocalApplications = nao, saveBridgeLocalApplications = nao, bridgeStatus = nao, bridgeHandshake = nao, bridgeApplications = nao, bridgeRunningApplications = nao, bridgeProfiles = nao, bridgeGames = nao, saveBridgeProfiles = nao, bridgeDefaultProfile = nao, saveBridgeDefaultProfile = nao, updateBridgeDefaultSnapshot = nao, bridgeMacros = nao, saveBridgeMacro = nao, deleteBridgeMacro = nao, saveBridgeBattery = nao, applyBridgeNativeSettings = nao;
export const currentBridgeStatus = () => null, subscribeBridgeStatus = (f: (s: null) => void) => { f(null); return () => {}; };
