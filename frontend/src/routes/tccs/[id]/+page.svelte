<script>
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.js';
	import { ensure, byId, upsert, drop } from '#lib/db.svelte.js';
	import { STATUS, TIPOS, IDIOMAS, labelOf } from '#lib/constants.js';
	import { fileName } from '#lib/format.js';
	import { mudarStatus } from '#lib/tcc.js';
	import { toast } from '#lib/toast.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import Person from '#lib/components/Person.svelte';
	import StatusPill from '#lib/components/StatusPill.svelte';
	import PdfDrop from '#lib/components/PdfDrop.svelte';
	import PdfViewer from '#lib/components/PdfViewer.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';

	ensure('alunos', 'professores', 'cursos', 'departamentos', 'tccs');

	const id = $derived(page.params.id ?? '');
	/** @type {any} */
	let tcc = $state(null);
	let erro = $state('');
	let mudando = $state(false);
	let excluir = $state(false);
	/** @type {File|null} */
	let novoPdf = $state(null);
	let pdfErro = $state('');
	let enviandoPdf = $state(false);

	$effect(() => {
		const atual = id;
		tcc = null;
		erro = '';
		api.tccs
			.get(atual)
			.then((t) => (tcc = t))
			.catch((e) => (erro = e.message));
	});

	const aluno = $derived(tcc ? byId('alunos', tcc.aluno) : null);
	const curso = $derived(aluno ? byId('cursos', aluno.curso) : null);
	/** @param {number|null} pid */
	const prof = (pid) => byId('professores', pid);
	/** @param {any} p */
	const depto = (p) => (p ? byId('departamentos', p.departamento)?.sigla ?? '' : '');

	const palavras = $derived(
		tcc ? tcc.palavras_chave.split(',').map((/** @type {string} */ s) => s.trim()).filter(Boolean) : []
	);

	/** Próximos passos possíveis a partir do status atual. */
	const acoes = $derived(
		!tcc
			? []
			: {
					'0': [{ to: '1', label: 'Enviar para a banca', kind: 'primary' }],
					'1': [
						{ to: '2', label: 'Aprovar', kind: 'positive' },
						{ to: '3', label: 'Reprovar', kind: 'negative' },
						{ to: '0', label: 'Devolver para elaboração', kind: 'ghost' }
					],
					'2': [{ to: '1', label: 'Reabrir avaliação', kind: 'ghost' }],
					'3': [
						{ to: '0', label: 'Voltar para elaboração', kind: 'primary' },
						{ to: '1', label: 'Reabrir avaliação', kind: 'ghost' }
					]
				}[/** @type {'0'|'1'|'2'|'3'} */ (tcc.status)]
	);

	/** @param {string} to */
	async function avancar(to) {
		mudando = true;
		const salvo = await mudarStatus(tcc, to);
		if (salvo) tcc = salvo;
		mudando = false;
	}

	async function enviarPdf() {
		if (!novoPdf) return;
		enviandoPdf = true;
		const fd = new FormData();
		fd.append('arquivo', novoPdf);
		try {
			tcc = await api.tccs.update(tcc.id, fd);
			upsert('tccs', tcc);
			novoPdf = null;
			toast('PDF anexado.');
		} catch (e) {
			pdfErro = /** @type {Error} */ (e).message;
		} finally {
			enviandoPdf = false;
		}
	}

	async function confirmarExclusao() {
		await api.tccs.remove(tcc.id);
		drop('tccs', tcc.id);
		toast('TCC excluído.');
		goto('/tccs');
	}

	const passo = $derived(tcc ? Number(tcc.status) : 0);
</script>

<svelte:head><title>{tcc?.titulo ?? 'TCC'} · Banca</title></svelte:head>

{#if erro}
	<div class="p-6">
		<h1 class="text-title font-semibold">TCC não encontrado</h1>
		<p class="mt-2 text-muted">{erro} <a href="/tccs" class="link">Voltar para a lista</a></p>
	</div>
{:else if !tcc}
	<div class="p-6">
		<span class="skel h-4 w-16"></span>
		<span class="skel mt-2 block h-7 w-2/3"></span>
		<span class="skel mt-6 block h-24"></span>
	</div>
{:else}
	<div class="flex flex-col gap-8 p-5 pb-10 md:p-6">
		<header>
			<nav class="text-muted" aria-label="Trilha"><a href="/tccs" class="inline-flex items-center gap-1 hover:text-ink"><Icon name="back" size={14} /> TCCs</a></nav>
			<div class="mt-2 flex flex-wrap items-start gap-x-6 gap-y-3">
				<h1 class="min-w-0 flex-1 text-[19px] leading-6 font-semibold md:text-title">{tcc.titulo}</h1>
				<div class="flex gap-2">
					<a href="/tccs/{tcc.id}/editar" class="btn"><Icon name="edit" size={14} /> Editar</a>
					<button class="btn btn-danger" onclick={() => (excluir = true)}><Icon name="trash" size={14} /> Excluir</button>
				</div>
			</div>
			<p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
				<StatusPill value={tcc.status} size="md" />
				<span>{labelOf(TIPOS, tcc.tipo)}</span>·<span>{labelOf(IDIOMAS, tcc.idioma)}</span>·
				<span>Defesa em <span class="num text-ink">{tcc.semestre_letivo_defesa ?? 'semestre a definir'}</span></span>
			</p>
		</header>

		<!-- Linha do status: a etapa atual e o que dá para fazer a partir dela -->
		<section class="panel p-5" aria-labelledby="etapa">
			<h2 id="etapa" class="sr-only">Etapa do TCC</h2>
			<ol class="track">
				{#each STATUS as s, i (s.value)}
					{@const feito = i < passo && !(passo === 3 && i === 2)}
					{@const atual = i === passo}
					{@const fora = (passo === 2 && i === 3) || (passo === 3 && i === 2) || (passo < 2 && i === 3)}
					<li class="step tone-{s.tone}" class:feito class:atual class:fora>
						<span class="node">{#if feito}<Icon name="check" size={12} />{/if}</span>
						<span class="mt-2 block">{s.label}</span>
						{#if i === 3}<span class="block text-small text-muted">alternativa a aprovado</span>{/if}
					</li>
				{/each}
			</ol>
			<div class="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
				<span class="mr-2 text-muted">Próximo passo</span>
				{#each acoes as a (a.to)}
					<button
						class="btn"
						class:btn-primary={a.kind === 'primary'}
						class:btn-ghost={a.kind === 'ghost'}
						class:text-positive={a.kind === 'positive'}
						class:text-negative={a.kind === 'negative'}
						disabled={mudando}
						onclick={() => avancar(a.to)}
					>
						{#if a.kind === 'positive'}<Icon name="check" size={14} />{:else if a.kind === 'negative'}<Icon name="x" size={14} />{/if}
						{a.label}
					</button>
				{/each}
			</div>
		</section>

		<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div class="flex min-w-0 flex-col gap-8">
				<section aria-labelledby="resumo">
					<h2 id="resumo" class="text-section font-semibold">Resumo</h2>
					<p class="mt-2 max-w-[70ch] text-[15px] leading-6">{tcc.resumo}</p>
					{#if palavras.length}
						<div class="mt-4 flex flex-wrap gap-1.5">
							{#each palavras as p}<a href="/tccs?q={encodeURIComponent(p)}" class="chip">{p}</a>{/each}
						</div>
					{/if}
				</section>

				<section aria-labelledby="pdf">
					<div class="flex items-baseline gap-3">
						<h2 id="pdf" class="text-section font-semibold">Arquivo do trabalho</h2>
						{#if tcc.arquivo}
							<a href={tcc.arquivo} target="_blank" rel="noopener" class="link ml-auto inline-flex items-center gap-1"><Icon name="external" size={14} /> Abrir em nova aba</a>
							<a href={tcc.arquivo} download class="link inline-flex items-center gap-1"><Icon name="download" size={14} /> Baixar</a>
						{/if}
					</div>
					{#if tcc.arquivo}
						<p class="mt-1 truncate text-small text-muted">{fileName(tcc.arquivo)}</p>
						<div class="mt-3"><PdfViewer src={tcc.arquivo} title="PDF de {tcc.titulo}" /></div>
					{/if}
					<div class="mt-3">
						<PdfDrop bind:file={novoPdf} bind:error={pdfErro} current={tcc.arquivo} id="pdf-detalhe" />
						{#if novoPdf}
							<div class="mt-3 flex justify-end">
								<button class="btn btn-primary" disabled={enviandoPdf} onclick={enviarPdf}>
									<Icon name="upload" size={14} /> {enviandoPdf ? 'Enviando…' : tcc.arquivo ? 'Substituir PDF' : 'Anexar PDF'}
								</button>
							</div>
						{/if}
					</div>
				</section>
			</div>

			<aside class="flex flex-col gap-6">
				<section class="panel p-5" aria-labelledby="aluno">
					<h2 id="aluno" class="mb-3 font-semibold">Aluno</h2>
					{#if aluno}
						<Person id={aluno.id} nome={aluno.nome} sub="{aluno.matricula} · {curso?.nome ?? ''}" href="/alunos/{aluno.id}" size={36} />
					{:else}<span class="skel h-9 w-48"></span>{/if}
				</section>

				<section class="panel p-5" aria-labelledby="orientacao">
					<h2 id="orientacao" class="mb-3 font-semibold">Orientação</h2>
					<dl class="flex flex-col gap-3">
						{#each [['Orientador', tcc.orientador], ['Coorientador', tcc.coorientador]] as [rot, pid]}
							{@const p = prof(/** @type {number|null} */ (pid))}
							<div>
								<dt class="mb-1 text-small text-muted">{rot}</dt>
								<dd>{#if p}<Person id={p.id} nome={p.nome} sub={depto(p)} href="/professores/{p.id}" />{:else}<span class="text-muted">—</span>{/if}</dd>
							</div>
						{/each}
					</dl>
				</section>

				<section class="panel p-5" aria-labelledby="banca">
					<h2 id="banca" class="mb-3 font-semibold">Banca de defesa</h2>
					<dl class="flex flex-col gap-3">
						{#each [['Presidente', tcc.presidente], ['1º membro', tcc.primeiro_membro], ['2º membro', tcc.segundo_membro]] as [rot, pid]}
							{@const p = prof(/** @type {number|null} */ (pid))}
							<div>
								<dt class="mb-1 text-small text-muted">{rot}{#if pid === tcc.orientador} · também orienta{/if}</dt>
								<dd>{#if p}<Person id={p.id} nome={p.nome} sub={depto(p)} href="/professores/{p.id}" />{:else}<span class="text-muted">—</span>{/if}</dd>
							</div>
						{/each}
					</dl>
				</section>
			</aside>
		</div>
	</div>

	<ConfirmDelete open={excluir} nome="“{tcc.titulo}”" onconfirm={confirmarExclusao} onclose={() => (excluir = false)} />
{/if}

<style>
	.chip {
		padding: 3px 10px;
		border-radius: 4px;
		background: var(--raised);
		font-size: 13px;
	}
	.chip:hover {
		background: var(--active);
	}
	.track {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	.step {
		position: relative;
		color: var(--muted);
	}
	.step::before {
		content: '';
		position: absolute;
		top: 10px;
		left: 28px;
		right: 8px;
		height: 2px;
		background: var(--rule);
	}
	.step:last-child::before,
	.step:nth-child(3)::before {
		display: none;
	}
	.step.feito::before {
		background: var(--text);
	}
	.node {
		position: relative;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: 2px solid var(--control);
		background: var(--surface);
	}
	.step.feito .node {
		border-color: var(--text);
		background: var(--text);
		color: #fff;
	}
	.step.atual {
		color: var(--text);
		font-weight: 600;
	}
	.step.atual .node {
		border-width: 6px;
	}
	.step.atual.tone-neutral .node {
		border-color: #6f7a7e;
	}
	.step.atual.tone-accent .node {
		border-color: var(--accent);
	}
	.step.atual.tone-positive .node {
		border-color: var(--positive);
	}
	.step.atual.tone-negative .node {
		border-color: var(--negative);
	}
	.step.fora {
		opacity: 0.55;
	}
	@media (max-width: 640px) {
		.track {
			grid-template-columns: 1fr 1fr;
			row-gap: 16px;
		}
		.step::before {
			display: none;
		}
	}
</style>
