const nf = new Intl.NumberFormat('pt-BR');

/** @param {number} n */
export const num = (n) => nf.format(n);

/** @param {number} part @param {number} total */
export const pct = (part, total) => (total ? `${Math.round((part / total) * 100)}%` : '0%');

/** @param {number} n @param {string} one @param {string} many */
export const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;

/** Iniciais de um nome: "Ana Paula Ribeiro" → "AR". @param {string} name */
export function initials(name = '') {
	const parts = name.trim().split(/\s+/);
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + (parts.at(-1) ?? '')[0]).toUpperCase();
}

/**
 * Tom pálido estável por pessoa (identidade, não dado). Pula a faixa violeta/índigo.
 * @param {number} id
 */
export function personTint(id) {
	const hues = [195, 150, 30, 340, 95, 210, 15, 170, 55, 320, 120, 240];
	const hue = hues[id % hues.length];
	return { bg: `hsl(${hue} 45% 92%)`, ink: `hsl(${hue} 40% 26%)` };
}

/** Normaliza para busca sem acento e sem caixa. @param {string} s */
export const fold = (s = '') =>
	s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase();

/** Nome do arquivo a partir da URL de mídia do Django. @param {string|null} url */
export const fileName = (url) => (url ? decodeURIComponent(url.split('/').pop() ?? '') : '');
