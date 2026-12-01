<script>
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.js';
	import { db, ensure, ready, byId, loadState, refresh } from '#lib/db.svelte.js';
	import { STATUS, TIPOS, SEMESTRES, labelOf, statusOf } from '#lib/constants.js';
	import { num, fileName } from '#lib/format.js';
	import { mudarStatus } from '#lib/tcc.js';
	import { toast } from '#lib/toast.svelte.js';
	import { downloadCsv } from '#lib/csv.js';
	import Icon from '#lib/components/Icon.svelte';
	import StatusSelect from '#lib/components/StatusSelect.svelte';
	import SortHeader from '#lib/components/SortHeader.svelte';
	import Pager from '#lib/components/Pager.svelte';

	ensure('tccs', 'alunos', 'professores', 'cursos');

	const PAGE_SIZE = 15;

	// Os filtros vivem na URL, para que um link como /tccs?status=1 abra a fila pronta.
	const params = $derived(page.url.searchParams);
	const q = $derived(params.get('q') ?? '');
	const status = $derived(params.get('status') ?? '');
	const tipo = $derived(params.get('tipo') ?? '');
	const semestre = $derived(params.get('semestre') ?? '');
	const curso = $derived(params.get('curso') ?? '');
	const orientador = $derived(params.get('orientador') ?? '');
	const pagina = $derived(Number(params.get('p') ?? 1));

	let busca = $state('');
	// Segue a URL, exceto quando a mudança veio do próprio campo (senão apagaria o que
	// a pessoa digitou enquanto a navegação acontecia).
	let enviado = '';
	$effect(() => {
		if (q !== enviado) {
			enviado = q;
			busca = q;
		}
	});

	/** @param {Record<string, string>} changes */
	function setParams(changes) {
		const next = new URLSearchParams(page.url.searchParams.toString());
		for (const [k, v] of Object.entries(changes)) {
			if (v) next.set(k, v);
			else next.delete(k);
		}
		if (!('p' in changes)) next.delete('p');
		const qs = next.toString();
		goto(`/tccs${qs ? `?${qs}` : ''}`, { replace: true, reset: false });
	}

	/** @type {ReturnType<typeof setTimeout>} */
	let timer;
	function onBusca() {
		clearTimeout(timer);
		timer = setTimeout(() => {
			enviado = busca.trim();
			setParams({ q: enviado });
		}, 250);
	}

	// Busca no servidor (?search= em título e resumo); o resto filtra no cliente.
	let encontrados = $state(/** @type {Set<number>|null} */ (null));
	let buscando = $state(false);
	$effect(() => {
		const termo = q;
		if (!termo) {
			encontrados = null;
			buscando = false;
			return;
		}
		let atual = true;
		buscando = true;
		api.tccs
			.list(termo)
			.then((r) => atual && (encontrados = new Set(r.map((/** @type {any} */ t) => t.id))))
			.catch((e) => {
				if (!atual) return;
				encontrados = new Set();
				toast(e.message, { tone: 'error' });
			})
			.finally(() => atual && (buscando = false));
		// Ignora a resposta de uma busca que já foi trocada por outra.
		return () => (atual = false);
	});

	let sort = $state(/** @type {{ key: string, dir: 1|-1 }} */ ({ key: 'id', dir: -1 }));
	/** @param {string} key */
	function onsort(key) {
		sort = sort.key === key ? { key, dir: /** @type {1|-1} */ (-sort.dir) } : { key, dir: 1 };
	}

	/** Filtros exceto o de status: as contagens do seletor de status seguem os demais filtros. */
	const base = $derived(
		db.tccs.filter((t) => {
			if (encontrados && !encontrados.has(t.id)) return false;
			if (tipo && t.tipo !== tipo) return false;
			if (semestre && t.semestre_letivo_defesa !== semestre) return false;
			if (orientador && String(t.orientador) !== orientador) return false;
			if (curso && String(byId('alunos', t.aluno)?.curso) !== curso) return false;
			return true;
		})
	);
	const contagem = $derived(
		Object.fromEntries(STATUS.map((s) => [s.value, base.filter((t) => t.status === s.value).length]))
	);

	/** @param {any} t */
	const sortValue = (t) =>
		({
			titulo: t.titulo,
			orientador: byId('professores', t.orientador)?.nome ?? '',
			semestre: t.semestre_letivo_defesa ?? '',
			status: t.status,
			id: t.id
		})[sort.key];

	const filtrados = $derived(
		base
			.filter((t) => !status || t.status === status)
			.sort((a, b) => {
				const x = sortValue(a);
				const y = sortValue(b);
				return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR')) * sort.dir;
			})
	);
	const pag = $derived(Math.min(Math.max(1, pagina || 1), Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE))));
	const visiveis = $derived(filtrados.slice((pag - 1) * PAGE_SIZE, pag * PAGE_SIZE));
	const algumFiltro = $derived(!!(q || status || tipo || semestre || curso || orientador));

	const professoresOrdenados = $derived([...db.professores].sort((a, b) => a.nome.localeCompare(b.nome)));

	function limpar() {
		clearTimeout(timer);
		busca = enviado = '';
		goto('/tccs', { replace: true });
	}

	function exportar() {
		downloadCsv(
			'tccs.csv',
			['ID', 'Título', 'Aluno', 'Matrícula', 'Curso', 'Orientador', 'Coorientador', 'Tipo', 'Idioma', 'Semestre', 'Status', 'PDF'],
			filtrados.map((t) => {
				const a = byId('alunos', t.aluno);
				return [
					t.id,
					t.titulo,
					a?.nome,
					a?.matricula,
					byId('cursos', a?.curso)?.nome,
					byId('professores', t.orientador)?.nome,
					byId('professores', t.coorientador)?.nome,
					t.tipo_display,
					t.idioma_display,
					t.semestre_letivo_defesa,
					statusOf(t.status).label,
					t.arquivo ?? ''
				];
			})
		);
	}

</script>

<svelte:head><title>{status === '1' ? 'Aguardando banca' : 'TCCs'} · Banca</title></svelte:head>

<div class="flex flex-col p-5 pb-10 md:p-6">
	<header class="flex flex-wrap items-start gap-x-6 gap-y-3">
		<div class="min-w-0 flex-1">
			<h1 class="text-title font-semibold">{status === '1' ? 'Aguardando decisão da banca' : 'TCCs'}</h1>
			<p class="mt-1 text-muted">
				{#if ready('tccs')}
					{num(filtrados.length)} de {num(db.tccs.length)} trabalhos{algumFiltro ? ' com os filtros atuais' : ''}
				{:else}
					<span class="skel w-48">carregando</span>
				{/if}
			</p>
		</div>
		<div class="flex gap-2">
			<button class="btn" onclick={exportar} disabled={!filtrados.length}><Icon name="download" size={14} /> Exportar CSV</button>
			<a href="/tccs/novo" class="btn btn-primary"><Icon name="plus" size={14} /> Novo TCC</a>
		</div>
	</header>

	<!-- Status como abas com contagem; segue os demais filtros -->
	<div class="-mx-5 mt-6 overflow-x-auto px-5 md:mx-0 md:px-0">
		<div class="flex min-w-max gap-6 border-b border-line" role="tablist" aria-label="Filtrar por status">
			<button role="tab" aria-selected={!status} class="tab" class:on={!status} onclick={() => setParams({ status: '' })}>
				Todos <span class="num text-muted">{base.length}</span>
			</button>
			{#each STATUS as s (s.value)}
				<button role="tab" aria-selected={status === s.value} class="tab" class:on={status === s.value} onclick={() => setParams({ status: s.value })}>
					{s.label} <span class="num text-muted">{contagem[s.value]}</span>
				</button>
			{/each}
		</div>
	</div>

	<div class="mt-4 flex flex-wrap items-center gap-2">
		<label class="relative w-full sm:w-72">
			<span class="sr-only">Buscar por título ou resumo</span>
			<Icon name="search" size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
			<input class="field field-sm pl-9" placeholder="Título ou resumo" bind:value={busca} oninput={onBusca} />
			{#if buscando}<span class="absolute top-1/2 right-3 -translate-y-1/2 text-small text-muted">buscando…</span>{/if}
		</label>
		<select class="field field-sm w-auto" aria-label="Tipo" value={tipo} onchange={(e) => setParams({ tipo: e.currentTarget.value })}>
			<option value="">Todos os tipos</option>
			{#each TIPOS as t}<option value={t.value}>{t.label}</option>{/each}
		</select>
		<select class="field field-sm w-auto" aria-label="Semestre" value={semestre} onchange={(e) => setParams({ semestre: e.currentTarget.value })}>
			<option value="">Todos os semestres</option>
			{#each [...SEMESTRES].reverse() as s}<option value={s}>{s}</option>{/each}
		</select>
		<select class="field field-sm w-auto" aria-label="Curso" value={curso} onchange={(e) => setParams({ curso: e.currentTarget.value })}>
			<option value="">Todos os cursos</option>
			{#each db.cursos as c (c.id)}<option value={String(c.id)}>{c.nome}</option>{/each}
		</select>
		<select class="field field-sm w-auto max-w-56" aria-label="Orientador" value={orientador} onchange={(e) => setParams({ orientador: e.currentTarget.value })}>
			<option value="">Todos os orientadores</option>
			{#each professoresOrdenados as p (p.id)}<option value={String(p.id)}>{p.nome}</option>{/each}
		</select>
		{#if algumFiltro}
			<button class="btn btn-ghost" onclick={limpar}>Limpar filtros</button>
		{/if}
	</div>

	<div class="relative -mx-5 mt-4 overflow-x-auto md:mx-0">
		<table class="w-full min-w-[900px] table-fixed">
			<thead>
				<tr class="border-b border-line">
					<SortHeader label="Trabalho" key="titulo" {sort} {onsort} class="pl-5 md:pl-0" />
					<SortHeader label="Orientador" key="orientador" {sort} {onsort} class="w-[220px]" />
					<SortHeader label="Semestre" key="semestre" {sort} {onsort} align="right" class="w-[104px]" />
					<th class="h-10 w-[170px] px-3 text-left font-normal text-muted">Tipo</th>
					<th class="h-10 w-[84px] px-3 text-left font-normal text-muted">PDF</th>
					<SortHeader label="Status" key="status" {sort} {onsort} class="w-[168px] pr-5 md:pr-0" />
				</tr>
			</thead>
			<tbody>
				{#if !ready('tccs', 'alunos', 'professores')}
					{#if loadState.tccs === 'error'}
						<tr><td colspan="6" class="py-6 text-center">Não foi possível carregar os TCCs. <button class="link font-medium" onclick={() => refresh('tccs')}>Tentar de novo</button></td></tr>
					{:else}
						{#each Array(8) as _}
							<tr class="h-[60px] border-b border-rule"><td class="pl-5 md:pl-0"><span class="skel h-4 w-80"></span><span class="skel mt-1.5 block h-3 w-48"></span></td><td class="px-3"><span class="skel h-4 w-36"></span></td><td></td><td></td><td></td><td></td></tr>
						{/each}
					{/if}
				{:else if visiveis.length === 0}
					<tr>
						<td colspan="6" class="py-10 text-center text-muted">
							Nenhum TCC encontrado{q ? ` para “${q}”` : ''}.
							{#if algumFiltro}<button class="link font-medium" onclick={limpar}>Limpar filtros</button>{/if}
						</td>
					</tr>
				{:else}
					{#each visiveis as t (t.id)}
						{@const aluno = byId('alunos', t.aluno)}
						{@const c = byId('cursos', aluno?.curso)}
						<tr class="row h-[60px] border-b border-rule">
							<td class="max-w-0 py-2 pr-3 pl-5 md:pl-0">
								<a href="/tccs/{t.id}" class="block truncate font-medium hover:underline underline-offset-3">{t.titulo}</a>
								<span class="block truncate text-small text-muted">{aluno?.nome ?? '—'}{c ? ` · ${c.sigla}` : ''}</span>
							</td>
							<td class="max-w-0 truncate px-3">{byId('professores', t.orientador)?.nome ?? '—'}</td>
							<td class="num px-3 text-right">{t.semestre_letivo_defesa ?? '—'}</td>
							<td class="px-3 whitespace-nowrap text-muted">{labelOf(TIPOS, t.tipo)}</td>
							<td class="px-3">
								{#if t.arquivo}
									<a href={t.arquivo} target="_blank" rel="noopener" class="link inline-flex items-center gap-1" title={fileName(t.arquivo)}>
										<Icon name="file" size={14} /> Abrir
									</a>
								{:else}
									<span class="text-muted">—</span>
								{/if}
							</td>
							<td class="pr-5 md:pr-0">
								<StatusSelect value={t.status} onchange={(v) => mudarStatus(t, v).then(() => {})} />
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>

	{#if filtrados.length > PAGE_SIZE}
		<div class="mt-4">
			<Pager page={pag} size={PAGE_SIZE} total={filtrados.length} onpage={(p) => setParams({ p: String(p) })} />
		</div>
	{/if}
</div>

<style>
	.tab {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 40px;
		margin-bottom: -1px;
		border-bottom: 2px solid transparent;
		color: var(--muted);
		white-space: nowrap;
		cursor: pointer;
	}
	.tab:hover {
		color: var(--text);
	}
	.tab.on {
		color: var(--text);
		font-weight: 600;
		border-bottom-color: var(--text);
	}
	.row:hover {
		background: var(--raised);
	}
</style>
