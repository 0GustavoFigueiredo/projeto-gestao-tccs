import { api } from './api.js';

/**
 * Cache compartilhado das coleções. A API não pagina e devolve chaves
 * estrangeiras só como id, então carregamos as listas uma vez e montamos
 * mapas id → objeto para exibir nomes em qualquer tela.
 */

/** @typedef {'unidades'|'departamentos'|'cursos'|'alunos'|'professores'|'tccs'} Colecao */

/** @type {Record<Colecao, any[]>} */
export const db = $state({
	unidades: [],
	departamentos: [],
	cursos: [],
	alunos: [],
	professores: [],
	tccs: []
});

/** @type {Record<Colecao, 'idle'|'loading'|'ready'|'error'>} */
export const loadState = $state({
	unidades: 'idle',
	departamentos: 'idle',
	cursos: 'idle',
	alunos: 'idle',
	professores: 'idle',
	tccs: 'idle'
});

export const loadError = $state({ message: '' });

/** @param {Colecao} name */
export async function refresh(name) {
	loadState[name] = 'loading';
	try {
		db[name] = await api[name].list();
		loadState[name] = 'ready';
	} catch (e) {
		loadState[name] = 'error';
		loadError.message = /** @type {Error} */ (e).message;
	}
}

/** Carrega o que ainda não foi carregado. @param {Colecao[]} names */
export function ensure(...names) {
	return Promise.all(names.filter((n) => loadState[n] === 'idle').map(refresh));
}

/** @param {Colecao[]} names */
export const ready = (...names) => names.every((n) => loadState[n] === 'ready');

/** @param {Colecao} name @param {number|null|undefined} id */
export function byId(name, id) {
	if (id == null) return null;
	return db[name].find((item) => item.id === id) ?? null;
}

/** Substitui ou insere um item no cache depois de salvar. @param {Colecao} name @param {any} item */
export function upsert(name, item) {
	const i = db[name].findIndex((x) => x.id === item.id);
	if (i === -1) db[name].push(item);
	else db[name][i] = item;
}

/** @param {Colecao} name @param {number} id */
export function drop(name, id) {
	db[name] = db[name].filter((x) => x.id !== id);
}

/** Papéis de um professor nos TCCs. @param {number} id */
export function papeisDoProfessor(id) {
	const t = db.tccs;
	return {
		orientados: t.filter((x) => x.orientador === id),
		coorientados: t.filter((x) => x.coorientador === id),
		bancas: t.filter(
			(x) => x.presidente === id || x.primeiro_membro === id || x.segundo_membro === id
		)
	};
}
