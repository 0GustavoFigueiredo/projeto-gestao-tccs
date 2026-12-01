// Cliente da API REST (Django REST Framework). Nenhuma rota exige login.
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api').replace(
	/\/$/,
	''
);

export class ApiError extends Error {
	/**
	 * @param {string} message
	 * @param {number} status
	 * @param {Record<string, string[]>} [fieldErrors] erros por campo, no formato do DRF
	 */
	constructor(message, status, fieldErrors = {}) {
		super(message);
		this.status = status;
		this.fieldErrors = fieldErrors;
	}
}

/**
 * @param {string} path
 * @param {{ method?: string, body?: any, params?: Record<string, string> }} [options]
 */
export async function request(path, { method = 'GET', body, params } = {}) {
	const url = new URL(`${API_URL}/${path.replace(/^\//, '')}`);
	for (const [key, value] of Object.entries(params ?? {})) {
		if (value) url.searchParams.set(key, value);
	}

	/** @type {RequestInit} */
	const init = { method, headers: {} };
	if (body instanceof FormData) {
		// O navegador define o Content-Type com o boundary do multipart.
		init.body = body;
	} else if (body !== undefined) {
		init.body = JSON.stringify(body);
		init.headers = { 'Content-Type': 'application/json' };
	}

	let response;
	try {
		response = await fetch(url, init);
	} catch {
		throw new ApiError(
			`Não foi possível falar com a API em ${API_URL}. O backend está rodando?`,
			0
		);
	}

	if (response.status === 204) return null;
	const data = await response.json().catch(() => null);

	if (!response.ok) {
		const fieldErrors = data && typeof data === 'object' && !data.detail ? data : {};
		const message =
			data?.detail ??
			(Object.keys(fieldErrors).length
				? 'Confira os campos destacados.'
				: `A API respondeu ${response.status}.`);
		throw new ApiError(message, response.status, fieldErrors);
	}
	return data;
}

/** @param {string} path */
function resource(path) {
	return {
		/** @param {string} [search] */
		list: (search) => request(`${path}/`, { params: { search: search ?? '' } }),
		/** @param {number|string} id */
		get: (id) => request(`${path}/${id}/`),
		/** @param {any} data */
		create: (data) => request(`${path}/`, { method: 'POST', body: data }),
		/** @param {number|string} id @param {any} data */
		update: (id, data) => request(`${path}/${id}/`, { method: 'PATCH', body: data }),
		/** @param {number|string} id */
		remove: (id) => request(`${path}/${id}/`, { method: 'DELETE' })
	};
}

export const api = {
	unidades: resource('unidades-academicas'),
	departamentos: resource('departamentos'),
	cursos: resource('cursos'),
	alunos: resource('alunos'),
	professores: resource('professores'),
	tccs: {
		...resource('tccs'),
		estatisticas: () => request('tccs/estatisticas/')
	}
};
