<script>
	import { api } from '#lib/api.js';
	import { db, ensure, ready, byId, loadState, refresh } from '#lib/db.svelte.js';
	import { SEMESTRES, SEMESTRE_ATUAL } from '#lib/constants.js';
	import { plural } from '#lib/format.js';
	import { mudarStatus } from '#lib/tcc.js';
	import Icon from '#lib/components/Icon.svelte';
	import StatusFlow from '#lib/components/StatusFlow.svelte';
	import ColumnChart from '#lib/components/charts/ColumnChart.svelte';
	import BarList from '#lib/components/charts/BarList.svelte';
	import ShareBar from '#lib/components/charts/ShareBar.svelte';
	import Person from '#lib/components/Person.svelte';

	/** @type {any} */
	let stats = $state(null);
	let statsError = $state('');
	let atualizado = $state(/** @type {Date|null} */ (null));
	/** @type {Record<number, boolean>} */
	let busy = $state({});

	async function carregarStats() {
		statsError = '';
		try {
			stats = await api.tccs.estatisticas();
			atualizado = new Date();
		} catch (e) {
			statsError = /** @type {Error} */ (e).message;
		}
	}

	ensure('tccs', 'alunos', 'professores', 'cursos');
	carregarStats();

	async function atualizar() {
		await Promise.all([refresh('tccs'), carregarStats()]);
	}

	const fila = $derived(db.tccs.filter((t) => t.status === '1'));
	const semPdf = $derived(db.tccs.filter((t) => !t.arquivo).length);

	const semestres = $derived(
		stats ? SEMESTRES.map((s) => ({ label: s, value: stats.por_semestre[s] ?? 0 })) : []
	);
	const orientadores = $derived(
		stats
			? Object.entries(stats.por_orientador)
					.map(([nome, n]) => {
						const p = db.professores.find((x) => x.nome === nome);
						return { id: p?.id, label: nome, value: /** @type {number} */ (n), href: p ? `/professores/${p.id}` : undefined };
					})
					.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
			: []
	);
	const media = $derived(semestres.length ? semestres.reduce((t, s) => t + s.value, 0) / semestres.length : 0);
	const pico = $derived(semestres.reduce((m, s) => (s.value > m.value ? s : m), { label: '—', value: 0 }));
	/** @param {Record<string, number>} o */
	const parts = (o) => Object.entries(o).map(([label, value]) => ({ label, value }));

	/** @param {any} tcc @param {string} value */
	async function decidir(tcc, value) {
		busy[tcc.id] = true;
		await mudarStatus(tcc, value);
		busy[tcc.id] = false;
		carregarStats();
	}

	const hora = $derived(
		atualizado?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) ?? ''
	);
</script>

<svelte:head><title>Visão geral · Banca</title></svelte:head>

<div class="flex flex-col gap-12 p-5 pb-10 md:p-6">
	<!-- Título: o achado do dia vai na linha de baixo -->
	<header class="flex flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-start">
		<div class="min-w-0 flex-1">
			<h1 class="text-title font-semibold">Visão geral</h1>
			<p class="mt-1 text-muted">
				{#if ready('tccs')}
					<span class="text-ink">{plural(fila.length, 'TCC aguarda', 'TCCs aguardam')} decisão da banca</span>
					de {plural(db.tccs.length, 'trabalho', 'trabalhos')} cadastrados ·
					{semPdf === 0 ? 'todos com PDF anexado' : `${plural(semPdf, 'ainda sem PDF', 'ainda sem PDF')}`}
				{:else if loadState.tccs === 'error'}
					Não foi possível carregar os TCCs.
				{:else}
					<span class="skel w-80">carregando</span>
				{/if}
			</p>
		</div>
		<div class="flex items-center gap-3 text-muted">
			{#if hora}<span class="text-small">Atualizado às {hora}</span>{/if}
			<button class="btn" onclick={atualizar} aria-label="Atualizar dados"><Icon name="refresh" size={14} /> Atualizar</button>
		</div>
	</header>

	<!-- Elemento-assinatura: a esteira de status, uma casa por TCC -->
	<section aria-labelledby="esteira">
		<div class="mb-4 flex items-baseline gap-3">
			<h2 id="esteira" class="text-section font-semibold">Onde cada TCC está</h2>
			<a href="/tccs" class="link ml-auto">Ver todos</a>
		</div>
		{#if ready('tccs')}
			<StatusFlow tccs={db.tccs} />
		{:else if loadState.tccs === 'error'}
			<div class="rounded-card border border-dashed border-control px-4 py-3">
				Não foi possível carregar os TCCs. <button class="link font-medium" onclick={() => refresh('tccs')}>Tentar de novo</button>
			</div>
		{:else}
			<div class="grid grid-cols-4 gap-6">
				{#each Array(4) as _}<div><span class="skel h-5 w-28"></span><span class="skel mt-2 block h-8 w-16"></span><span class="skel mt-3 block h-24"></span></div>{/each}
			</div>
		{/if}
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
		<!-- Fila de decisão: o trabalho mais frequente, a um clique -->
		<section class="panel p-5" aria-labelledby="fila">
			<div class="flex items-baseline gap-3">
				<h2 id="fila" class="text-section font-semibold">Aguardando decisão da banca</h2>
				<span class="num text-muted">{fila.length}</span>
				<a href="/tccs?status=1" class="link ml-auto">Ver fila</a>
			</div>
			{#if ready('tccs', 'alunos', 'professores')}
				{#if fila.length === 0}
					<p class="mt-4 rounded-card border border-dashed border-control px-4 py-3 text-muted">Nenhum TCC enviado esperando a banca.</p>
				{:else}
					<ul class="mt-3">
						{#each fila.slice(0, 5) as t (t.id)}
							{@const aluno = byId('alunos', t.aluno)}
							<li class="flex items-center gap-3 border-t border-rule py-3 first:border-t-0">
								<div class="min-w-0 flex-1">
									<a href="/tccs/{t.id}" class="block truncate font-medium hover:underline underline-offset-3">{t.titulo}</a>
									<p class="truncate text-small text-muted">
										{aluno?.nome ?? '—'} · orientação de {byId('professores', t.orientador)?.nome ?? '—'}
									</p>
								</div>
								<div class="flex flex-none gap-1">
									<button class="btn h-8 px-2.5 text-positive" disabled={busy[t.id]} onclick={() => decidir(t, '2')}>
										<Icon name="check" size={14} /><span class="max-sm:sr-only">Aprovar</span>
									</button>
									<button class="btn h-8 px-2.5 text-negative" disabled={busy[t.id]} onclick={() => decidir(t, '3')}>
										<Icon name="x" size={14} /><span class="max-sm:sr-only">Reprovar</span>
									</button>
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			{:else}
				<ul class="mt-3">{#each Array(5) as _}<li class="py-3"><span class="skel h-4 w-3/4"></span><span class="skel mt-1.5 block h-3 w-1/2"></span></li>{/each}</ul>
			{/if}
		</section>

		<section class="panel p-5" aria-labelledby="semestres">
			<div class="mb-4 flex items-baseline gap-3">
				<h2 id="semestres" class="text-section font-semibold">Defesas por semestre letivo</h2>
				{#if stats}<span class="ml-auto text-small text-muted">{SEMESTRE_ATUAL} em destaque · {stats.por_semestre[SEMESTRE_ATUAL ?? ''] ?? 0} TCCs</span>{/if}
			</div>
			{#if stats}
				<ColumnChart data={semestres} highlight={SEMESTRE_ATUAL} height={258} ariaLabel="TCCs por semestre letivo de defesa" />
				<p class="mt-3 text-small text-muted">
					Média de {media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} TCCs por semestre · pico em
					<span class="text-ink">{pico.label}</span> com <span class="num text-ink">{pico.value}</span>
				</p>
			{:else if statsError}
				<p class="rounded-card border border-dashed border-control px-4 py-3">{statsError} <button class="link font-medium" onclick={carregarStats}>Tentar de novo</button></p>
			{:else}
				<span class="skel block h-[190px]"></span>
			{/if}
		</section>
	</div>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
		<section class="panel p-5" aria-labelledby="orientacoes">
			<div class="mb-3 flex items-baseline gap-3">
				<h2 id="orientacoes" class="text-section font-semibold">Quem mais orienta</h2>
				<a href="/professores" class="link ml-auto">Todos os professores</a>
			</div>
			{#if stats}
				<BarList rows={orientadores.slice(0, 8)} people unit=" TCCs" />
				<p class="mt-3 text-small text-muted">
					{orientadores.length} orientadores · média de {(stats.total_geral / Math.max(1, orientadores.length)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} TCCs por orientador
				</p>
			{:else}
				<span class="skel block h-80"></span>
			{/if}
		</section>

		<section class="panel p-5" aria-labelledby="perfil">
			<div class="mb-4 flex items-baseline gap-3">
				<h2 id="perfil" class="text-section font-semibold">Perfil dos trabalhos</h2>
				{#if stats}<span class="num ml-auto text-small text-muted">{stats.total_geral} TCCs</span>{/if}
			</div>
			{#if stats}
				<div class="grid gap-6 sm:grid-cols-2">
					<ShareBar title="Curso do aluno" parts={parts(stats.por_curso)} />
					<ShareBar title="Tipo de trabalho" parts={parts(stats.por_tipo)} />
					<ShareBar title="Idioma" parts={parts(stats.por_idioma)} />
					<ShareBar title="Unidade do orientador" parts={parts(stats.por_unidade_academica)} />
				</div>
			{:else}
				<span class="skel block h-80"></span>
			{/if}
		</section>
	</div>
</div>
