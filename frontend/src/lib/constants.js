// Espelha os choices de backend/core/models.py (a API não expõe esses valores).

/** Ordem do fluxo de um TCC. `tone` define a cor do status (a única cor de status na tela). */
export const STATUS = [
	{ value: '0', label: 'Em elaboração', tone: 'neutral' },
	{ value: '1', label: 'Enviado', tone: 'accent' },
	{ value: '2', label: 'Aprovado', tone: 'positive' },
	{ value: '3', label: 'Reprovado', tone: 'negative' }
];

/** @param {string} value */
export const statusOf = (value) => STATUS.find((s) => s.value === value) ?? STATUS[0];

/** Rótulo do backend ("Em Elaboração") → rótulo da interface. */
export const STATUS_BY_BACKEND_LABEL = {
	'Em Elaboração': STATUS[0],
	Enviado: STATUS[1],
	Aprovado: STATUS[2],
	Reprovado: STATUS[3]
};

export const TIPOS = [
	{ value: 'MONOGRAFIA', label: 'Monografia' },
	{ value: 'RELATORIO_ESTAGIO', label: 'Relatório de estágio' },
	{ value: 'RELATORIO_TECNICO', label: 'Relatório técnico' },
	{ value: 'ARTIGO', label: 'Artigo' }
];

export const IDIOMAS = [
	{ value: 'PT', label: 'Português' },
	{ value: 'EN', label: 'Inglês' }
];

export const SEMESTRES = [
	'2020/1',
	'2020/2',
	'2021/1',
	'2021/2',
	'2022/1',
	'2022/2',
	'2023/1',
	'2023/2',
	'2024/1',
	'2024/2',
	'2025/1',
	'2025/2',
	'2026/1'
];

/** O semestre corrente é o último que o backend aceita. */
export const SEMESTRE_ATUAL = SEMESTRES[SEMESTRES.length - 1];

/** @param {{value:string,label:string}[]} list @param {string} value */
export const labelOf = (list, value) => list.find((i) => i.value === value)?.label ?? '—';

export const MAX_PDF_MB = 20;
