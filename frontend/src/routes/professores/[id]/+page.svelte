<script>
	import { page } from '$app/state';
	import { db, ensure, ready, byId } from '#lib/db.svelte.js';
	import { initials, personTint } from '#lib/format.js';
	import Icon from '#lib/components/Icon.svelte';
	import StatusPill from '#lib/components/StatusPill.svelte';

	ensure('professores', 'departamentos', 'unidades', 'tccs', 'alunos');

	const id = $derived(Number(page.params.id));
	const p = $derived(byId('professores', id));
	const depto = $derived(p ? byId('departamentos', p.departamento) : null);
	const unidade = $derived(depto ? byId('unidades', depto.unidade_academica) : null);

	/** Cada TCC em que o professor aparece, com o papel que ocupa. */
	const participacoes = $derived(
		db.tccs
			.map((t) => {
				/** @type {string[]} */
				const papeis = [];
				if (t.orientador === id) papeis.push('Orientador');
				if (t.coorientador === id) papeis.push('Coorientador');
				if (t.presidente === id) papeis.push('Presidente da banca');
				if (t.primeiro_membro === id) papeis.push('1º membro');
				if (t.segundo_membro === id) papeis.push('2º membro');
				return { t, papeis };
			})
			.filter((x) => x.papeis.length)
			.sort((a, b) => (b.t.semestre_letivo_defesa ?? '').localeCompare(a.t.semestre_letivo_defesa ?? ''))
	);

	const contagem = $derived({
		orienta: db.tccs.filter((t) => t.orientador === id).length,
		coorienta: db.tccs.filter((t) => t.coorientador === id).length,
		bancas: db.tccs.filter((t) => [t.presidente, t.primeiro_membro, t.segundo_membro].includes(id)).length,
		aprovados: db.tccs.filter((t) => t.orientador === id && t.status === '2').length
	});

	let filtro = $state('todos');
	const lista = $derived(
		participacoes.filter(
			(x) =>
				filtro === 'todos' ||
				(filtro === 'orienta' && x.papeis.some((r) => r.startsWith('Orient') || r.startsWith('Coorient'))) ||
				(filtro === 'banca' && x.papeis.some((r) => r.includes('membro') || r.startsWith('Presidente')))
		)
	);
	const tint = $derived(personTint(id));
</script>

<svelte:head><title>{p?.nome ?? 'Professor'} · Banca</title></svelte:head>

<div class="flex flex-col gap-8 p-5 pb-10 md:p-6">
	{#if !ready('professores')}
		<span class="skel h-14 w-80"></span>
	{:else if !p}
		<div>
			<h1 class="text-title font-semibold">Professor não encontrado</h1>
			<a href="/professores" class="link mt-2 inline-block">Voltar para professores</a>
		</div>
	{:else}
		<header>
			<nav class="text-muted" aria-label="Trilha"><a href="/professores" class="inline-flex items-center gap-1 hover:text-ink"><Icon name="back" size={14} /> Professores</a></nav>
			<div class="mt-3 flex items-center gap-4">
				<span class="grid size-14 flex-none place-items-center rounded-full text-[18px] font-semibold" style="background:{tint.bg};color:{tint.ink}">{initials(p.nome)}</span>
				<div class="min-w-0">
					<h1 class="text-title font-semibold">{p.nome}</h1>
					<p class="text-muted">
						{#if depto}<a href="/professores?departamento={depto.id}" class="hover:text-ink">{depto.nome}</a>{/if}
						{#if unidade} · {unidade.sigla}{/if}
					</p>
				</div>
			</div>
		</header>

		<!-- Números como texto num único contêiner dividido -->
		<dl class="grid grid-cols-2 rounded-card border border-line sm:grid-cols-4">
			{#each [['Orienta', contagem.orienta, `/tccs?orientador=${id}`], ['Coorienta', contagem.coorienta, null], ['Participa de bancas', contagem.bancas, null], ['Orientados aprovados', contagem.aprovados, `/tccs?orientador=${id}&status=2`]] as [rot, n, href], i}
				<div class="px-5 py-4 {i % 2 ? 'border-l border-line' : ''} {i >= 2 ? 'border-t border-line sm:border-t-0' : ''} {i === 2 ? 'sm:border-l' : ''}">
					<dt class="font-medium text-muted">{rot}</dt>
					<dd class="num mt-1 text-kpi">{#if href && n}<a href={String(href)} class="hover:underline underline-offset-4">{n}</a>{:else}{n}{/if}</dd>
				</div>
			{/each}
		</dl>

		<section aria-labelledby="trabalhos">
			<div class="flex flex-wrap items-center gap-3">
				<h2 id="trabalhos" class="text-section font-semibold">Trabalhos em que participa</h2>
				<div class="seg ml-auto" role="tablist" aria-label="Filtrar papel">
					{#each [['todos', 'Todos'], ['orienta', 'Orientação'], ['banca', 'Banca']] as [v, l]}
						<button role="tab" aria-selected={filtro === v} class:on={filtro === v} onclick={() => (filtro = v)}>{l}</button>
					{/each}
				</div>
			</div>
			{#if !ready('tccs', 'alunos')}
				<span class="skel mt-4 block h-40"></span>
			{:else if lista.length === 0}
				<p class="mt-4 rounded-card border border-dashed border-control px-4 py-3 text-muted">Nenhum TCC neste papel.</p>
			{:else}
				<div class="-mx-5 mt-3 overflow-x-auto md:mx-0">
					<table class="w-full min-w-[640px]">
						<thead>
							<tr class="border-b border-line text-left text-muted">
								<th class="h-10 pl-4 font-normal md:pl-0">Trabalho</th>
								<th class="h-10 px-3 font-normal">Papel</th>
								<th class="h-10 px-3 text-right font-normal">Semestre</th>
								<th class="h-10 pr-4 pl-3 font-normal md:pr-0">Status</th>
							</tr>
						</thead>
						<tbody>
							{#each lista as { t, papeis } (t.id)}
								<tr class="row h-[60px] border-b border-rule">
									<td class="max-w-0 py-2 pr-3 pl-5 md:pl-0">
										<a href="/tccs/{t.id}" class="block truncate font-medium hover:underline underline-offset-3">{t.titulo}</a>
										<span class="block truncate text-small text-muted">{byId('alunos', t.aluno)?.nome ?? '—'}</span>
									</td>
									<td class="px-3 text-muted">{papeis.join(' e ')}</td>
									<td class="num px-3 text-right">{t.semestre_letivo_defesa ?? '—'}</td>
									<td class="pr-4 pl-3 md:pr-0"><StatusPill value={t.status} /></td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>
	{/if}
</div>

<style>
	.seg {
		display: inline-flex;
		gap: 2px;
		padding: 3px;
		border-radius: 8px;
		background: var(--raised);
	}
	.seg button {
		padding: 4px 12px;
		border-radius: 6px;
		color: var(--muted);
		cursor: pointer;
	}
	.seg button.on {
		background: var(--surface);
		color: var(--text);
		font-weight: 500;
		box-shadow: 0 0 0 1px var(--border);
	}
	.row:hover {
		background: var(--raised);
	}
</style>
