<script>
	import { page } from '$app/state';
	import { db, ensure, ready, byId } from '#lib/db.svelte.js';
	import { TIPOS, labelOf } from '#lib/constants.js';
	import { initials, personTint } from '#lib/format.js';
	import Icon from '#lib/components/Icon.svelte';
	import Person from '#lib/components/Person.svelte';
	import StatusPill from '#lib/components/StatusPill.svelte';

	ensure('alunos', 'cursos', 'tccs', 'professores', 'departamentos');

	const id = $derived(Number(page.params.id));
	const a = $derived(byId('alunos', id));
	const curso = $derived(a ? byId('cursos', a.curso) : null);
	// Pode haver mais de um: o mais recente em destaque, os anteriores em lista.
	const tccs = $derived(db.tccs.filter((t) => t.aluno === id).reverse());
	const tcc = $derived(tccs[0] ?? null);
	const anteriores = $derived(tccs.slice(1));
	const tint = $derived(personTint(id));
	/** @param {number|null} pid */
	const prof = (pid) => byId('professores', pid);
	/** @param {any} p */
	const depto = (p) => (p ? byId('departamentos', p.departamento)?.sigla ?? '' : '');
	/** Outros trabalhos do mesmo orientador, para comparação. */
	const colegas = $derived(tcc ? db.tccs.filter((t) => t.orientador === tcc.orientador && t.aluno !== id) : []);
</script>

<svelte:head><title>{a?.nome ?? 'Aluno'} · Banca</title></svelte:head>

<div class="flex flex-col gap-8 p-5 pb-10 md:p-6">
	{#if !ready('alunos')}
		<span class="skel h-14 w-80"></span>
	{:else if !a}
		<div>
			<h1 class="text-title font-semibold">Aluno não encontrado</h1>
			<a href="/alunos" class="link mt-2 inline-block">Voltar para alunos</a>
		</div>
	{:else}
		<header>
			<nav class="text-muted" aria-label="Trilha"><a href="/alunos" class="inline-flex items-center gap-1 hover:text-ink"><Icon name="back" size={14} /> Alunos</a></nav>
			<div class="mt-3 flex items-center gap-4">
				<span class="grid size-14 flex-none place-items-center rounded-full text-[18px] font-semibold" style="background:{tint.bg};color:{tint.ink}">{initials(a.nome)}</span>
				<div class="min-w-0">
					<h1 class="text-title font-semibold">{a.nome}</h1>
					<p class="text-muted">
						Matrícula <span class="font-mono text-ink">{a.matricula}</span>
						{#if curso} · <a href="/alunos?curso={curso.id}" class="hover:text-ink">{curso.nome}</a>{/if}
					</p>
				</div>
			</div>
		</header>

		<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
		<section aria-labelledby="tcc">
			<h2 id="tcc" class="text-section font-semibold">Trabalho de conclusão</h2>
			{#if !ready('tccs')}
				<span class="skel mt-3 block h-40"></span>
			{:else if !tcc}
				<div class="mt-3 flex flex-wrap items-center gap-4 rounded-card border border-dashed border-control px-5 py-4">
					<p class="flex-1">{a.nome.split(' ')[0]} ainda não tem TCC cadastrado.</p>
					<a href="/tccs/novo?aluno={a.id}" class="btn btn-primary"><Icon name="plus" size={14} /> Cadastrar TCC</a>
				</div>
			{:else}
				<article class="panel mt-3 p-5">
					<div class="flex flex-wrap items-start gap-3">
						<a href="/tccs/{tcc.id}" class="min-w-0 flex-1 text-section font-semibold hover:underline underline-offset-3">{tcc.titulo}</a>
						<StatusPill value={tcc.status} size="md" />
					</div>
					<p class="mt-1 text-muted">{labelOf(TIPOS, tcc.tipo)} · {tcc.idioma_display} · defesa em <span class="num">{tcc.semestre_letivo_defesa ?? 'a definir'}</span></p>
					<p class="mt-3 line-clamp-3 max-w-[70ch]">{tcc.resumo}</p>
					<dl class="mt-5 grid gap-4 border-t border-rule pt-4 sm:grid-cols-2">
						{#each [['Orientador', tcc.orientador], ['Coorientador', tcc.coorientador]] as [rot, pid]}
							{@const p = prof(/** @type {number|null} */ (pid))}
							<div>
								<dt class="mb-1 text-small text-muted">{rot}</dt>
								<dd>{#if p}<Person id={p.id} nome={p.nome} href="/professores/{p.id}" />{:else}<span class="text-muted">—</span>{/if}</dd>
							</div>
						{/each}
					</dl>
					<div class="mt-5 flex flex-wrap gap-2">
						<a href="/tccs/{tcc.id}" class="btn">Ver TCC completo</a>
						<a href="/tccs/novo?aluno={a.id}" class="btn">Cadastrar outro TCC</a>
						{#if tcc.arquivo}<a href={tcc.arquivo} target="_blank" rel="noopener" class="btn"><Icon name="file" size={14} /> Abrir PDF</a>{/if}
					</div>
				</article>

				{#if anteriores.length}
					<h2 class="mt-8 text-section font-semibold">Outros TCCs de {a.nome.split(' ')[0]}</h2>
					<ul class="mt-2">
						{#each anteriores as t (t.id)}
							<li class="flex items-center gap-3 border-b border-rule py-3">
								<div class="min-w-0 flex-1">
									<a href="/tccs/{t.id}" class="block truncate font-medium hover:underline underline-offset-3">{t.titulo}</a>
									<span class="block truncate text-small text-muted">{labelOf(TIPOS, t.tipo)} · <span class="num">{t.semestre_letivo_defesa || '—'}</span></span>
								</div>
								<StatusPill value={t.status} />
							</li>
						{/each}
					</ul>
				{/if}

				{#if colegas.length}
					<h2 class="mt-8 text-section font-semibold">Outros orientandos de {prof(tcc.orientador)?.nome ?? '—'}</h2>
					<ul class="mt-2">
						{#each colegas.slice(0, 5) as t (t.id)}
							<li class="flex items-center gap-3 border-b border-rule py-3">
								<div class="min-w-0 flex-1">
									<a href="/tccs/{t.id}" class="block truncate font-medium hover:underline underline-offset-3">{t.titulo}</a>
									<span class="block truncate text-small text-muted">{byId('alunos', t.aluno)?.nome ?? '—'} · <span class="num">{t.semestre_letivo_defesa ?? '—'}</span></span>
								</div>
								<StatusPill value={t.status} />
							</li>
						{/each}
					</ul>
					{#if colegas.length > 5}<a href="/tccs?orientador={tcc.orientador}" class="link mt-3 inline-block">Ver todos os trabalhos orientados</a>{/if}
				{/if}
			{/if}
		</section>

		{#if tcc}
			<aside class="panel p-5" aria-labelledby="banca">
				<h2 id="banca" class="mb-3 font-semibold">Banca de defesa</h2>
				<dl class="flex flex-col gap-3">
					{#each [['Presidente', tcc.presidente], ['1º membro', tcc.primeiro_membro], ['2º membro', tcc.segundo_membro]] as [rot, pid]}
						{@const p = prof(/** @type {number|null} */ (pid))}
						<div>
							<dt class="mb-1 text-small text-muted">{rot}</dt>
							<dd>{#if p}<Person id={p.id} nome={p.nome} sub={depto(p)} href="/professores/{p.id}" />{:else}<span class="text-muted">—</span>{/if}</dd>
						</div>
					{/each}
				</dl>
				<p class="mt-4 border-t border-rule pt-3 text-small text-muted">Defesa prevista para <span class="num text-ink">{tcc.semestre_letivo_defesa ?? 'semestre a definir'}</span></p>
			</aside>
		{/if}
		</div>
	{/if}
</div>
