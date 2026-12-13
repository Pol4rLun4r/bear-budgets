// alterar depois
export const baseAPI = new Proxy({} as typeof window.api, {
	get: (_target, property) => window.api[property as keyof typeof window.api],
});