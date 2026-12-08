export const ok = <T>(message: string, data: T) => ({ success: true as const, message, data });
export const fail = (message: string, code: string) => ({ success: false as const, message, error: { code } });
