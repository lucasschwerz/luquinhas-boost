// O site do OpenMouse mede o uso. Aqui não existe medição nenhuma.
export const ANALYTICS_READY_EVENT = "sem-estatisticas";
export const analyticsEnabled = () => false, analyticsAvailable = () => false;
export const setAnalyticsEnabled = (_on: boolean) => {}, track = (_e: string, _p?: unknown) => {};
export const deviceProps = (_d: unknown) => ({}), scrubError = (_e: unknown) => ({ error_name: "", error_message: "" });
