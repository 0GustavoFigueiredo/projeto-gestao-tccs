import { api } from './api.js';
import { upsert, byId } from './db.svelte.js';
import { statusOf } from './constants.js';
import { toast } from './toast.svelte.js';

/**
 * Troca o status de um TCC via PATCH e atualiza o cache.
 * @param {{ id: number, titulo: string, status: string }} tcc
 * @param {string} value
 */
export async function mudarStatus(tcc, value) {
	const anterior = tcc.status;
	try {
		const salvo = await api.tccs.update(tcc.id, { status: value });
		upsert('tccs', salvo);
		toast(`“${encurtar(tcc.titulo)}” agora está ${statusOf(value).label.toLowerCase()}.`);
		return salvo;
	} catch (e) {
		upsert('tccs', { ...tcc, status: anterior });
		toast(/** @type {Error} */ (e).message, { tone: 'error' });
		return null;
	}
}

/** @param {string} s @param {number} [n] */
export const encurtar = (s, n = 48) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Nome curto do curso de um aluno. @param {any} aluno */
export function cursoDoAluno(aluno) {
	return aluno ? byId('cursos', aluno.curso) : null;
}
