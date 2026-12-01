/** @type {{ id: number, text: string, tone: 'ok'|'error', action?: { label: string, href: string } }[]} */
export const toasts = $state([]);

let next = 1;

/**
 * @param {string} text
 * @param {{ tone?: 'ok'|'error', action?: { label: string, href: string } }} [options]
 */
export function toast(text, { tone = 'ok', action } = {}) {
	const id = next++;
	toasts.push({ id, text, tone, action });
	setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 4000);
}

/** @param {number} id */
export function dismiss(id) {
	const i = toasts.findIndex((t) => t.id === id);
	if (i !== -1) toasts.splice(i, 1);
}
