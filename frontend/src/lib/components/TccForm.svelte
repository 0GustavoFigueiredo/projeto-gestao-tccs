<script>
	import { tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { api, ApiError } from '#lib/api.js';
	import { db, ensure, ready, upsert, byId } from '#lib/db.svelte.js';
	import { STATUS, TIPOS, IDIOMAS, SEMESTRES, SEMESTRE_ATUAL } from '#lib/constants.js';
	import { toast } from '#lib/toast.svelte.js';
	import Combobox from './Combobox.svelte';
	import PdfDrop from './PdfDrop.svelte';
	import Person from './Person.svelte';
	import StatusPill from './StatusPill.svelte';

	/**
	 * Cadastro e edição de TCC. Envia multipart/form-data (FormData) para
	 * suportar o upload do PDF; na edição usa PATCH.
	 * @type {{ tcc?: any }}
	 */
	let { tcc = null } = $props();

	ensure('alunos', 'professores', 'cursos', 'departamentos', 'tccs');

	// O formulário parte dos valores iniciais do TCC; a página recria o componente se o TCC mudar.
	// svelte-ignore state_referenced_locally
	const editando = !!tcc;
	const inicial = untrack(() => tcc);
	let form = $state({
		titulo: inicial?.titulo ?? '',
		resumo: inicial?.resumo ?? '',
		palavras_chave: inicial?.palavras_chave ?? '',
		tipo: inicial?.tipo ?? 'MONOGRAFIA',
		idioma: inicial?.idioma ?? 'PT',
		semestre_letivo_defesa: inicial ? inicial.semestre_letivo_defesa || null : SEMESTRE_ATUAL,
		status: inicial?.status ?? '0',
		aluno: /** @type {number|null} */ (inicial?.aluno ?? (Number(page.url.searchParams.get('aluno')) || null)),
		orientador: /** @type {number|null} */ (inicial?.orientador ?? null),
		coorientador: /** @type {number|null} */ (inicial?.coorientador ?? null),
		presidente: /** @type {number|null} */ (inicial?.presidente ?? null),
		primeiro_membro: /** @type {number|null} */ (inicial?.primeiro_membro ?? null),
		segundo_membro: /** @type {number|null} */ (inicial?.segundo_membro ?? null)
	});
	/** @type {File|null} */
	let arquivo = $state(null);
	let arquivoErro = $state('');
	/** @type {Record<string, string>} */
	let erros = $state({});
	let enviando = $state(false);
	let erroGeral = $state('');

	// O backend permite mais de um TCC por aluno: avisamos, mas não bloqueamos.
	const alunosComTcc = $derived(new Set(db.tccs.filter((t) => t.id !== tcc?.id).map((t) => t.aluno)));
	const opcoesAluno = $derived(
		[...db.alunos]
			.sort((a, b) => a.nome.localeCompare(b.nome))
			.map((a) => ({
				value: a.id,
				label: a.nome,
				sub: [a.matricula, byId('cursos', a.curso)?.sigla, alunosComTcc.has(a.id) && 'já tem TCC'].filter(Boolean).join(' · ')
			}))
	);
	const opcoesProfessor = $derived(
		[...db.professores]
			.sort((a, b) => a.nome.localeCompare(b.nome))
			.map((p) => ({ value: p.id, label: p.nome, sub: byId('departamentos', p.departamento)?.sigla }))
	);

	const palavras = $derived(
		form.palavras_chave
			.split(',')
			.map((/** @type {string} */ s) => s.trim())
			.filter(Boolean)
	);

	/** O orientador preside a banca por padrão (como nos dados do sistema). */
	/** @param {number|null} id */
	function onOrientador(id) {
		if (id && !form.presidente) form.presidente = id;
	}

	function validar() {
		/** @type {Record<string, string>} */
		const e = {};
		if (!form.titulo.trim()) e.titulo = 'Informe o título.';
		if (!form.resumo.trim()) e.resumo = 'Informe o resumo.';
		if (!palavras.length) e.palavras_chave = 'Informe ao menos uma palavra-chave.';
		if (!form.aluno) e.aluno = 'Escolha o aluno.';
		if (!form.orientador) e.orientador = 'Escolha o orientador.';
		if (form.coorientador && form.coorientador === form.orientador)
			e.coorientador = 'O coorientador precisa ser outra pessoa.';
		if (!form.presidente) e.presidente = 'Escolha quem preside.';
		if (!form.primeiro_membro) e.primeiro_membro = 'Escolha o 1º membro.';
		if (!form.segundo_membro) e.segundo_membro = 'Escolha o 2º membro.';
		const banca = [form.presidente, form.primeiro_membro, form.segundo_membro].filter(Boolean);
		if (new Set(banca).size !== banca.length) e.banca = 'A banca precisa de três professores diferentes.';
		erros = e;
		return Object.keys(e).length === 0;
	}

	/** @param {SubmitEvent} ev */
	async function salvar(ev) {
		ev.preventDefault();
		erroGeral = '';
		if (!validar() || arquivoErro) {
			await tick();
			document.querySelector('[aria-invalid="true"], .invalid, .zone.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
			return;
		}
		const fd = new FormData();
		// No multipart não existe null: '' limpa o coorientador, mas no semestre (texto) gravaria
		// uma string vazia. Por isso semestre nulo não vai no FormData.
		const { semestre_letivo_defesa: semestre, ...resto } = form;
		for (const [k, v] of Object.entries(resto)) fd.append(k, v == null ? '' : String(v));
		if (semestre) fd.append('semestre_letivo_defesa', semestre);
		fd.set('palavras_chave', palavras.join(', '));
		if (arquivo) fd.append('arquivo', arquivo);

		enviando = true;
		try {
			let salvo = editando ? await api.tccs.update(tcc.id, fd) : await api.tccs.create(fd);
			if (editando && !semestre && salvo.semestre_letivo_defesa)
				salvo = await api.tccs.update(tcc.id, { semestre_letivo_defesa: null });
			upsert('tccs', salvo);
			toast(editando ? 'Alterações salvas.' : 'TCC cadastrado.');
			goto(`/tccs/${salvo.id}`);
		} catch (e) {
			if (e instanceof ApiError) {
				erros = Object.fromEntries(Object.entries(e.fieldErrors).map(([k, v]) => [k, [v].flat().join(' ')]));
				erroGeral = e.message;
			} else erroGeral = 'Algo deu errado ao salvar.';
		} finally {
			enviando = false;
		}
	}

	const pessoasProntas = $derived(ready('alunos', 'professores'));
</script>

{#snippet erro(/** @type {string} */ campo)}
	{#if erros[campo]}<p class="mt-1.5 text-small text-negative">{erros[campo]}</p>{/if}
{/snippet}

<form onsubmit={salvar} novalidate class="flex flex-col">
	<section class="sec">
		<div>
			<h2 class="text-section font-semibold">O trabalho</h2>
			<p class="mt-1 text-muted">Como o TCC aparece na listagem e na busca.</p>
		</div>
		<div class="flex flex-col gap-4">
			<div>
				<label class="label" for="titulo">Título</label>
				<input id="titulo" class="field" bind:value={form.titulo} aria-invalid={!!erros.titulo} maxlength="255" />
				{@render erro('titulo')}
			</div>
			<div>
				<label class="label" for="resumo">Resumo</label>
				<textarea id="resumo" rows="5" class="field" bind:value={form.resumo} aria-invalid={!!erros.resumo}></textarea>
				{@render erro('resumo')}
			</div>
			<div>
				<label class="label" for="palavras">Palavras-chave</label>
				<input id="palavras" class="field" bind:value={form.palavras_chave} placeholder="Separe por vírgulas" aria-invalid={!!erros.palavras_chave} maxlength="255" />
				{#if palavras.length}
					<div class="mt-2 flex flex-wrap gap-1.5">{#each palavras as p}<span class="chip">{p}</span>{/each}</div>
				{/if}
				{@render erro('palavras_chave')}
			</div>
		</div>
	</section>

	<section class="sec">
		<div>
			<h2 class="text-section font-semibold">Classificação</h2>
			<p class="mt-1 text-muted">Tipo, idioma e semestre previsto para a defesa.</p>
		</div>
		<div class="flex flex-col gap-4">
			<fieldset>
				<legend class="label">Tipo</legend>
				<div class="seg">
					{#each TIPOS as t}
						<label class:on={form.tipo === t.value}><input type="radio" class="sr-only" bind:group={form.tipo} value={t.value} />{t.label}</label>
					{/each}
				</div>
			</fieldset>
			<div class="grid gap-4 sm:grid-cols-2">
				<fieldset>
					<legend class="label">Idioma</legend>
					<div class="seg">
						{#each IDIOMAS as i}
							<label class:on={form.idioma === i.value}><input type="radio" class="sr-only" bind:group={form.idioma} value={i.value} />{i.label}</label>
						{/each}
					</div>
				</fieldset>
				<div>
					<label class="label" for="semestre">Semestre letivo da defesa</label>
					<select id="semestre" class="field" bind:value={form.semestre_letivo_defesa}>
						<option value={null}>Ainda não definido</option>
						{#each [...SEMESTRES].reverse() as s}<option value={s}>{s}</option>{/each}
					</select>
				</div>
			</div>
		</div>
	</section>

	<section class="sec">
		<div>
			<h2 class="text-section font-semibold">Aluno e orientação</h2>
			<p class="mt-1 text-muted">Quem faz o trabalho e quem orienta.</p>
		</div>
		<div class="flex flex-col gap-4">
			<div>
				<label class="label" for="aluno">Aluno</label>
				{#if pessoasProntas}
					<Combobox id="aluno" options={opcoesAluno} bind:value={form.aluno} placeholder="Busque por nome ou matrícula" invalid={!!erros.aluno} />
				{:else}<span class="skel block h-10"></span>{/if}
				{@render erro('aluno')}
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<div>
					<label class="label" for="orientador">Orientador</label>
					{#if pessoasProntas}
						<Combobox id="orientador" options={opcoesProfessor} bind:value={form.orientador} onchange={onOrientador} invalid={!!erros.orientador} />
					{:else}<span class="skel block h-10"></span>{/if}
					{@render erro('orientador')}
				</div>
				<div>
					<label class="label" for="coorientador">Coorientador <span class="font-normal text-muted">(opcional)</span></label>
					{#if pessoasProntas}
						<Combobox id="coorientador" options={opcoesProfessor} bind:value={form.coorientador} placeholder="Sem coorientador" clearable invalid={!!erros.coorientador} />
					{:else}<span class="skel block h-10"></span>{/if}
					{@render erro('coorientador')}
				</div>
			</div>
		</div>
	</section>

	<section class="sec">
		<div>
			<h2 class="text-section font-semibold">Banca de defesa</h2>
			<p class="mt-1 text-muted">Três professores diferentes. O orientador preside por padrão.</p>
		</div>
		<div>
			<div class="grid gap-4 sm:grid-cols-3">
				{#each [['presidente', 'Presidente'], ['primeiro_membro', '1º membro'], ['segundo_membro', '2º membro']] as [campo, rotulo]}
					{@const k = /** @type {'presidente'|'primeiro_membro'|'segundo_membro'} */ (campo)}
					<div>
						<label class="label" for={k}>{rotulo}</label>
						{#if pessoasProntas}
							<Combobox id={k} options={opcoesProfessor} bind:value={form[k]} invalid={!!erros[k] || !!erros.banca} />
						{:else}<span class="skel block h-10"></span>{/if}
						{@render erro(k)}
					</div>
				{/each}
			</div>
			{@render erro('banca')}

			{#if form.presidente || form.primeiro_membro || form.segundo_membro}
				<!-- A mesa: prévia de como a banca fica -->
				<div class="mesa mt-4" aria-label="Prévia da banca">
					{#each [form.primeiro_membro, form.presidente, form.segundo_membro] as pid, i}
						{@const p = byId('professores', pid)}
						<div class="seat" class:chair={i === 1}>
							{#if p}<Person id={p.id} nome={p.nome} sub={i === 1 ? 'Presidente' : i === 0 ? '1º membro' : '2º membro'} size={32} />
							{:else}<span class="text-muted">{i === 1 ? 'Presidente' : i === 0 ? '1º membro' : '2º membro'} a definir</span>{/if}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</section>

	<section class="sec">
		<div>
			<h2 class="text-section font-semibold">Arquivo do trabalho</h2>
			<p class="mt-1 text-muted">O PDF fica disponível para abrir e baixar na listagem.</p>
		</div>
		<div>
			<span id="arquivo-label" class="label">PDF</span>
			<PdfDrop bind:file={arquivo} bind:error={arquivoErro} current={tcc?.arquivo} />
			{@render erro('arquivo')}
		</div>
	</section>

	<section class="sec">
		<div>
			<h2 class="text-section font-semibold">Status</h2>
			<p class="mt-1 text-muted">Em que etapa o trabalho está agora.</p>
		</div>
		<fieldset>
			<legend class="sr-only">Status</legend>
			<div class="flex flex-wrap gap-2">
				{#each STATUS as s}
					<label class="status-opt" class:on={form.status === s.value}>
						<input type="radio" class="sr-only" bind:group={form.status} value={s.value} />
						<StatusPill value={s.value} />
					</label>
				{/each}
			</div>
		</fieldset>
	</section>

	<div class="sticky bottom-0 z-10 -mx-5 flex flex-wrap items-center gap-3 border-t border-line bg-surface px-5 py-3 md:-mx-6 md:px-6 lg:rounded-b-sheet">
		{#if erroGeral}<p class="text-negative" role="alert">{erroGeral}</p>{/if}
		<div class="ml-auto flex gap-2">
			<a href={editando ? `/tccs/${tcc.id}` : '/tccs'} class="btn">Cancelar</a>
			<button class="btn btn-primary" disabled={enviando}>
				{enviando ? (arquivo ? 'Enviando PDF…' : 'Salvando…') : editando ? 'Salvar alterações' : 'Cadastrar TCC'}
			</button>
		</div>
	</div>
</form>

<style>
	.sec {
		display: grid;
		gap: 16px 48px;
		padding: 32px 0;
		border-top: 1px solid var(--rule);
	}
	.sec:first-child {
		border-top: 0;
		padding-top: 8px;
	}
	@media (min-width: 900px) {
		.sec {
			grid-template-columns: 260px minmax(0, 720px);
		}
	}
	.chip {
		padding: 2px 8px;
		border-radius: 4px;
		background: var(--raised);
		font-size: 12px;
	}
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px;
		padding: 3px;
		border-radius: 8px;
		background: var(--raised);
	}
	.seg label {
		padding: 6px 12px;
		border-radius: 6px;
		color: var(--muted);
		cursor: pointer;
		transition: background-color 120ms, color 120ms;
	}
	.seg label:hover {
		color: var(--text);
	}
	.seg label.on {
		background: var(--surface);
		color: var(--text);
		font-weight: 500;
		box-shadow: 0 0 0 1px var(--border);
	}
	.seg label:has(:focus-visible),
	.status-opt:has(:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.status-opt {
		padding: 4px;
		border-radius: 999px;
		border: 1px solid transparent;
		cursor: pointer;
	}
	.status-opt.on {
		border-color: var(--text);
	}
	.mesa {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
		gap: 8px;
		padding: 16px;
		border-radius: 8px;
		background: var(--raised);
	}
	.seat {
		padding: 10px 12px;
		border-radius: 8px;
		background: var(--surface);
		min-width: 0;
	}
	.seat.chair {
		padding-top: 18px;
		padding-bottom: 18px;
	}
	@media (max-width: 640px) {
		.mesa {
			grid-template-columns: 1fr;
		}
	}
</style>
