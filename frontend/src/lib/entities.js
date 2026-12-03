import { db, byId } from './db.svelte.js';
import { plural } from './format.js';

/**
 * Configuração das telas de cadastro. Cada entidade descreve seus campos,
 * suas colunas e o que o backend apaga junto numa exclusão (on_delete=CASCADE).
 *
 * @typedef {{ key: string, label: string, type?: 'text'|'fk', ref?: import('./db.svelte.js').Colecao, max?: number, placeholder?: string, mono?: boolean }} Campo
 * @typedef {{ label: string, value: (r: any) => any, sort?: (r: any) => string|number, align?: 'right', href?: (r: any) => string|undefined, kind?: 'person'|'mono'|'status'|'count', width?: string }} Coluna
 */

/** TCCs que somem quando estes professores são excluídos (orientador e banca são CASCADE). */
/** @param {Set<number>} ids */
function tccsDosProfessores(ids) {
	return db.tccs.filter(
		(t) => ids.has(t.orientador) || ids.has(t.presidente) || ids.has(t.primeiro_membro) || ids.has(t.segundo_membro)
	);
}

/** O TCC mais recente do aluno. @param {number} id */
const ultimoTcc = (id) => db.tccs.findLast((t) => t.aluno === id);

/** @param {number} id */
const professoresDoDepto = (id) => db.professores.filter((p) => p.departamento === id);

export const ENTIDADES = {
	unidades: {
		colecao: /** @type {const} */ ('unidades'),
		titulo: 'Unidades acadêmicas',
		singular: 'unidade acadêmica',
		feminino: true,
		novo: 'Nova unidade',
		descricao: 'Escolas, faculdades e institutos que agrupam os departamentos.',
		deps: /** @type {const} */ (['unidades', 'departamentos', 'professores', 'tccs']),
		busca: 'local',
		placeholder: 'Nome ou sigla',
		campos: /** @type {Campo[]} */ ([
			{ key: 'nome', label: 'Nome', max: 255 },
			{ key: 'sigla', label: 'Sigla', max: 10, placeholder: 'Ex.: ICET' }
		]),
		colunas: /** @type {Coluna[]} */ ([
			{ label: 'Sigla', value: (r) => r.sigla, sort: (r) => r.sigla, width: '120px' },
			{ label: 'Nome', value: (r) => r.nome, sort: (r) => r.nome },
			{
				label: 'Departamentos',
				align: 'right',
				kind: 'count',
				value: (r) => db.departamentos.filter((d) => d.unidade_academica === r.id).length,
				href: (r) => `/departamentos?unidade=${r.id}`
			},
			{
				label: 'Professores',
				align: 'right',
				kind: 'count',
				value: (r) =>
					db.departamentos.filter((d) => d.unidade_academica === r.id).reduce((s, d) => s + professoresDoDepto(d.id).length, 0)
			}
		]),
		/** @param {any} r */
		cascata(r) {
			const deptos = db.departamentos.filter((d) => d.unidade_academica === r.id);
			const profs = new Set(deptos.flatMap((d) => professoresDoDepto(d.id).map((p) => p.id)));
			return [
				deptos.length && plural(deptos.length, 'departamento', 'departamentos'),
				profs.size && plural(profs.size, 'professor', 'professores'),
				tccsDosProfessores(profs).length && plural(tccsDosProfessores(profs).length, 'TCC', 'TCCs')
			].filter(Boolean);
		}
	},

	departamentos: {
		colecao: /** @type {const} */ ('departamentos'),
		titulo: 'Departamentos',
		singular: 'departamento',
		novo: 'Novo departamento',
		descricao: 'Cada professor pertence a um departamento.',
		deps: /** @type {const} */ (['departamentos', 'unidades', 'professores', 'tccs']),
		busca: 'local',
		placeholder: 'Nome ou sigla',
		filtro: { param: 'unidade', campo: 'unidade_academica', ref: /** @type {const} */ ('unidades'), rotulo: 'Todas as unidades' },
		campos: /** @type {Campo[]} */ ([
			{ key: 'nome', label: 'Nome', max: 255 },
			{ key: 'sigla', label: 'Sigla', max: 10, placeholder: 'Ex.: DCC' },
			{ key: 'unidade_academica', label: 'Unidade acadêmica', type: 'fk', ref: 'unidades' }
		]),
		colunas: /** @type {Coluna[]} */ ([
			{ label: 'Sigla', value: (r) => r.sigla, sort: (r) => r.sigla, width: '120px' },
			{ label: 'Nome', value: (r) => r.nome, sort: (r) => r.nome },
			{
				label: 'Unidade',
				value: (r) => byId('unidades', r.unidade_academica)?.sigla ?? '—',
				sort: (r) => byId('unidades', r.unidade_academica)?.sigla ?? ''
			},
			{
				label: 'Professores',
				align: 'right',
				kind: 'count',
				value: (r) => professoresDoDepto(r.id).length,
				href: (r) => `/professores?departamento=${r.id}`
			}
		]),
		/** @param {any} r */
		cascata(r) {
			const profs = new Set(professoresDoDepto(r.id).map((p) => p.id));
			const tccs = tccsDosProfessores(profs).length;
			return [
				profs.size && plural(profs.size, 'professor', 'professores'),
				tccs && plural(tccs, 'TCC orientado ou avaliado por eles', 'TCCs orientados ou avaliados por eles')
			].filter(Boolean);
		}
	},

	cursos: {
		colecao: /** @type {const} */ ('cursos'),
		titulo: 'Cursos',
		singular: 'curso',
		novo: 'Novo curso',
		descricao: 'Cursos de graduação dos alunos.',
		deps: /** @type {const} */ (['cursos', 'alunos', 'tccs']),
		busca: 'local',
		placeholder: 'Nome, sigla ou código',
		campos: /** @type {Campo[]} */ ([
			{ key: 'nome', label: 'Nome', max: 255 },
			{ key: 'sigla', label: 'Sigla', max: 10, placeholder: 'Ex.: BCC' },
			{ key: 'codigo', label: 'Código', max: 50, placeholder: 'Ex.: G010', mono: true }
		]),
		colunas: /** @type {Coluna[]} */ ([
			{ label: 'Sigla', value: (r) => r.sigla, sort: (r) => r.sigla, width: '120px' },
			{ label: 'Nome', value: (r) => r.nome, sort: (r) => r.nome },
			{ label: 'Código', value: (r) => r.codigo, sort: (r) => r.codigo, kind: 'mono' },
			{
				label: 'Alunos',
				align: 'right',
				kind: 'count',
				value: (r) => db.alunos.filter((a) => a.curso === r.id).length,
				href: (r) => `/alunos?curso=${r.id}`
			},
			{
				label: 'TCCs',
				align: 'right',
				kind: 'count',
				value: (r) => {
					const alunos = new Set(db.alunos.filter((a) => a.curso === r.id).map((a) => a.id));
					return db.tccs.filter((t) => alunos.has(t.aluno)).length;
				},
				href: (r) => `/tccs?curso=${r.id}`
			}
		]),
		/** @param {any} r */
		cascata(r) {
			const alunos = new Set(db.alunos.filter((a) => a.curso === r.id).map((a) => a.id));
			const tccs = db.tccs.filter((t) => alunos.has(t.aluno)).length;
			return [alunos.size && plural(alunos.size, 'aluno', 'alunos'), tccs && plural(tccs, 'TCC', 'TCCs')].filter(Boolean);
		}
	},

	alunos: {
		colecao: /** @type {const} */ ('alunos'),
		titulo: 'Alunos',
		singular: 'aluno',
		novo: 'Novo aluno',
		descricao: 'Busca no servidor por nome ou matrícula.',
		deps: /** @type {const} */ (['alunos', 'cursos', 'tccs']),
		busca: 'server',
		placeholder: 'Nome ou matrícula',
		filtro: { param: 'curso', campo: 'curso', ref: /** @type {const} */ ('cursos'), rotulo: 'Todos os cursos' },
		detalhe: true,
		campos: /** @type {Campo[]} */ ([
			{ key: 'nome', label: 'Nome completo', max: 255 },
			{ key: 'matricula', label: 'Matrícula', max: 50, placeholder: 'Ex.: 20231000', mono: true },
			{ key: 'curso', label: 'Curso', type: 'fk', ref: 'cursos' }
		]),
		colunas: /** @type {Coluna[]} */ ([
			{ label: 'Nome', value: (r) => r.nome, sort: (r) => r.nome, kind: 'person', href: (r) => `/alunos/${r.id}`, width: '38%' },
			{ label: 'Matrícula', value: (r) => r.matricula, sort: (r) => r.matricula, kind: 'mono' },
			{ label: 'Curso', value: (r) => byId('cursos', r.curso)?.nome ?? '—', sort: (r) => byId('cursos', r.curso)?.nome ?? '' },
			{
				label: 'TCC',
				kind: 'status',
				value: (r) => ultimoTcc(r.id)?.status ?? null,
				sort: (r) => ultimoTcc(r.id)?.status ?? '9',
				href: (r) => {
					const t = ultimoTcc(r.id);
					return t ? `/tccs/${t.id}` : undefined;
				}
			}
		]),
		/** @param {any} r */
		cascata(r) {
			return db.tccs.filter((t) => t.aluno === r.id).map((t) => `o TCC “${t.titulo}”`);
		}
	},

	professores: {
		colecao: /** @type {const} */ ('professores'),
		titulo: 'Professores',
		singular: 'professor',
		novo: 'Novo professor',
		descricao: 'Busca no servidor por nome.',
		deps: /** @type {const} */ (['professores', 'departamentos', 'tccs']),
		busca: 'server',
		placeholder: 'Nome do professor',
		filtro: { param: 'departamento', campo: 'departamento', ref: /** @type {const} */ ('departamentos'), rotulo: 'Todos os departamentos' },
		detalhe: true,
		campos: /** @type {Campo[]} */ ([
			{ key: 'nome', label: 'Nome completo', max: 255 },
			{ key: 'departamento', label: 'Departamento', type: 'fk', ref: 'departamentos' }
		]),
		colunas: /** @type {Coluna[]} */ ([
			{ label: 'Nome', value: (r) => r.nome, sort: (r) => r.nome, kind: 'person', href: (r) => `/professores/${r.id}`, width: '36%' },
			{
				label: 'Departamento',
				value: (r) => byId('departamentos', r.departamento)?.nome ?? '—',
				sort: (r) => byId('departamentos', r.departamento)?.nome ?? ''
			},
			{ label: 'Orienta', align: 'right', kind: 'count', value: (r) => db.tccs.filter((t) => t.orientador === r.id).length, href: (r) => `/tccs?orientador=${r.id}` },
			{ label: 'Coorienta', align: 'right', kind: 'count', value: (r) => db.tccs.filter((t) => t.coorientador === r.id).length },
			{
				label: 'Bancas',
				align: 'right',
				kind: 'count',
				value: (r) => db.tccs.filter((t) => t.presidente === r.id || t.primeiro_membro === r.id || t.segundo_membro === r.id).length
			}
		]),
		/** @param {any} r */
		cascata(r) {
			const tccs = tccsDosProfessores(new Set([r.id])).length;
			return tccs ? [plural(tccs, 'TCC em que orienta ou participa da banca', 'TCCs em que orienta ou participa da banca')] : [];
		},
		/** Coorientação é SET_NULL no backend: o TCC continua, sem coorientador. @param {any} r */
		nota(r) {
			const apagados = new Set(tccsDosProfessores(new Set([r.id])).map((t) => t.id));
			const co = db.tccs.filter((t) => t.coorientador === r.id && !apagados.has(t.id)).length;
			return co ? `${plural(co, 'TCC continua cadastrado, mas fica', 'TCCs continuam cadastrados, mas ficam')} sem coorientador.` : '';
		}
	}
};

/** @typedef {keyof typeof ENTIDADES} NomeEntidade */
