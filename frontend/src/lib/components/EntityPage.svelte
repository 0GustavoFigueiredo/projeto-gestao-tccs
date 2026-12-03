<script>
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { api, ApiError } from '#lib/api.js';
	import { db, ensure, ready, byId, upsert, drop, loadState, refresh } from '#lib/db.svelte.js';
	import { ENTIDADES } from '#lib/entities.js';
	import { fold, num } from '#lib/format.js';
	import { toast } from '#lib/toast.svelte.js';
	import Icon from './Icon.svelte';
	import Person from './Person.svelte';
	import StatusPill from './StatusPill.svelte';
	import SortHeader from './SortHeader.svelte';
	import Pager from './Pager.svelte';
	import Modal from './Modal.svelte';
	import ConfirmDelete from './ConfirmDelete.svelte';

	/** @type {{ entidade: import('#lib/entities.js').NomeEntidade }} */
	let { entidade } = $props();

	/** @type {any} */
	const cfg = $derived(ENTIDADES[entidade]);
	// Acesso dinâmico por nome de coleção (a configuração decide qual).
	/** @type {any} */
	const API = api;
	/** @type {any} */
	const DB = db;
	/** @type {any} */
	const LOAD = loadState;
	const PAGE_SIZE = 20;

	$effect(() => {
		ensure(...cfg.deps);
	});

	// --- busca: no servidor para alunos/professores (?search=), local para o resto
	let busca = $state('');
	let termo = $state('');
	/** @type {ReturnType<typeof setTimeout>} */
	let timer;
	function onBusca() {
		clearTimeout(timer);
		timer = setTimeout(() => {
			termo = busca.trim();
			pagina = 1;
		}, 250);
	}
	let doServidor = $state(/** @type {Set<number>|null} */ (null));
	let buscando = $state(false);
	$effect(() => {
		if (cfg.busca !== 'server' || !termo) {
			doServidor = null;
			buscando = false;
			return;
		}
		buscando = true;
		const t = termo;
		API[cfg.colecao]
			.list(t)
			.then((/** @type {any[]} */ r) => t === termo && (doServidor = new Set(r.map((/** @type {any} */ x) => x.id))))
			.catch((/** @type {Error} */ e) => toast(e.message, { tone: 'error' }))
			.finally(() => t === termo && (buscando = false));
	});

	const filtroValor = $derived(cfg.filtro ? page.url.searchParams.get(cfg.filtro.param) ?? '' : '');

	let sort = $state(/** @type {{ key: string, dir: 1|-1 }} */ ({ key: '0', dir: 1 }));
	let pagina = $state(1);
	/** @param {string} key */
	function onsort(key) {
		sort = sort.key === key ? { key, dir: /** @type {1|-1} */ (-sort.dir) } : { key, dir: 1 };
	}

	const linhas = $derived.by(() => {
		/** @type {any[]} */
		let rows = DB[cfg.colecao];
		if (filtroValor) rows = rows.filter((r) => String(r[cfg.filtro.campo]) === filtroValor);
		if (termo) {
			if (cfg.busca === 'server') rows = doServidor ? rows.filter((r) => doServidor?.has(r.id)) : rows;
			else rows = rows.filter((r) => fold(cfg.campos.map((/** @type {any} */ c) => r[c.key]).join(' ')).includes(fold(termo)));
		}
		const col = cfg.colunas[Number(sort.key)];
		const get = col?.sort ?? col?.value;
		return [...rows].sort((a, b) => {
			const x = get(a);
			const y = get(b);
			return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR')) * sort.dir;
		});
	});
	// Depois de excluir o último item de uma página, volta para a última que existe.
	const pag = $derived(Math.min(pagina, Math.max(1, Math.ceil(linhas.length / PAGE_SIZE))));
	const visiveis = $derived(linhas.slice((pag - 1) * PAGE_SIZE, pag * PAGE_SIZE));
	const carregado = $derived(ready(...cfg.deps));

	// --- criar / editar
	/** @type {{ open: boolean, item: any }} */
	let editor = $state({ open: false, item: null });
	/** @type {Record<string, any>} */
	let form = $state({});
	/** @type {Record<string, string>} */
	let erros = $state({});
	let salvando = $state(false);

	/** @param {any} [item] */
	function abrir(item = null) {
		form = Object.fromEntries(
			cfg.campos.map((/** @type {any} */ c) => [c.key, item?.[c.key] ?? (c.type === 'fk' && filtroValor && c.key === cfg.filtro?.campo ? Number(filtroValor) : c.type === 'fk' ? null : '')])
		);
		erros = {};
		editor = { open: true, item };
	}

	/** @param {SubmitEvent} e */
	async function salvar(e) {
		e.preventDefault();
		/** @type {Record<string, string>} */
		const errs = {};
		for (const c of cfg.campos) {
			if (form[c.key] == null || String(form[c.key]).trim() === '') errs[c.key] = `Informe ${c.label.toLowerCase()}.`;
		}
		erros = errs;
		if (Object.keys(errs).length) return;

		salvando = true;
		try {
			const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
			const salvo = editor.item ? await API[cfg.colecao].update(editor.item.id, body) : await API[cfg.colecao].create(body);
			upsert(cfg.colecao, salvo);
			toast(editor.item ? 'Alterações salvas.' : `${cap(cfg.singular)} ${cfg.feminino ? 'cadastrada' : 'cadastrado'}.`);
			editor = { open: false, item: null };
		} catch (err) {
			if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
				erros = Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [k, [v].flat().join(' ')]));
			} else toast(/** @type {Error} */ (err).message, { tone: 'error' });
		} finally {
			salvando = false;
		}
	}

	// --- excluir
	let alvo = $state(/** @type {any} */ (null));
	async function excluir() {
		await API[cfg.colecao].remove(alvo.id);
		drop(cfg.colecao, alvo.id);
		// A cascata do backend apaga dependentes: recarrega o que pode ter mudado.
		for (const d of cfg.deps) if (d !== cfg.colecao) refresh(d);
		toast(`${cap(cfg.singular)} ${cfg.feminino ? 'excluída' : 'excluído'}.`);
		alvo = null;
	}

	/** @param {string} s */
	const cap = (s) => s[0].toUpperCase() + s.slice(1);
	/** @param {any} r */
	const nomeDe = (r) => (r ? r.sigla ? `${r.sigla} · ${r.nome}` : r.nome : '');

	/** @param {string} v */
	function setFiltro(v) {
		const next = new URLSearchParams(page.url.searchParams.toString());
		if (v) next.set(cfg.filtro.param, v);
		else next.delete(cfg.filtro.param);
		pagina = 1;
		goto(`${page.url.pathname}${next.size ? `?${next}` : ''}`, { replace: true, reset: false });
	}
</script>

<svelte:head><title>{cfg.titulo} · Banca</title></svelte:head>

<div class="flex flex-col p-5 pb-10 md:p-6">
	<header class="flex flex-wrap items-start gap-x-6 gap-y-3">
		<div class="min-w-0 flex-1">
			<h1 class="text-title font-semibold">{cfg.titulo}</h1>
			<p class="mt-1 text-muted">
				{#if carregado}{num(linhas.length)} de {num(DB[cfg.colecao].length)} · {cfg.descricao}{:else}<span class="skel w-60">carregando</span>{/if}
			</p>
		</div>
		<button class="btn btn-primary" onclick={() => abrir()}><Icon name="plus" size={14} /> {cfg.novo}</button>
	</header>

	<div class="mt-6 flex flex-wrap items-center gap-2">
		<label class="relative w-full sm:w-72">
			<span class="sr-only">Buscar</span>
			<Icon name="search" size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
			<input class="field field-sm pl-9" placeholder={cfg.placeholder} bind:value={busca} oninput={onBusca} />
			{#if buscando}<span class="absolute top-1/2 right-3 -translate-y-1/2 text-small text-muted">buscando…</span>{/if}
		</label>
		{#if cfg.filtro}
			<select class="field field-sm w-auto max-w-64" aria-label={cfg.filtro.rotulo} value={filtroValor} onchange={(e) => setFiltro(e.currentTarget.value)}>
				<option value="">{cfg.filtro.rotulo}</option>
				{#each DB[cfg.filtro.ref] as o (o.id)}<option value={String(o.id)}>{nomeDe(o)}</option>{/each}
			</select>
		{/if}
		{#if termo || filtroValor}
			<button class="btn btn-ghost" onclick={() => { clearTimeout(timer); busca = ''; termo = ''; if (filtroValor) setFiltro(''); }}>Limpar</button>
		{/if}
	</div>

	<div class="relative -mx-5 mt-4 overflow-x-auto md:mx-0">
		<table class="w-full min-w-[640px]">
			<thead>
				<tr class="border-b border-line">
					{#each cfg.colunas as c, i}
						<SortHeader label={c.label} key={String(i)} {sort} {onsort} align={c.align} class={i === 0 ? 'pl-5 md:pl-0' : ''} />
					{/each}
					<th class="w-24 pr-5 md:pr-0"><span class="sr-only">Ações</span></th>
				</tr>
			</thead>
			<tbody>
				{#if !carregado}
					{#if cfg.deps.some((/** @type {any} */ d) => LOAD[d] === 'error')}
						<tr><td colspan={cfg.colunas.length + 1} class="py-6 text-center">Não foi possível carregar. <button class="link font-medium" onclick={() => cfg.deps.forEach(refresh)}>Tentar de novo</button></td></tr>
					{:else}
						{#each Array(8) as _}<tr class="h-12 border-b border-rule">{#each cfg.colunas as c, i}<td class="px-3 {i === 0 ? 'pl-5 md:pl-0' : ''}"><span class="skel h-4 {i === 0 ? 'w-48' : 'w-16'}"></span></td>{/each}<td></td></tr>{/each}
					{/if}
				{:else if visiveis.length === 0}
					<tr><td colspan={cfg.colunas.length + 1} class="py-10 text-center text-muted">
						{termo ? `Nada encontrado para “${termo}”.` : `${cfg.feminino ? 'Nenhuma' : 'Nenhum'} ${cfg.singular} ${filtroValor ? 'neste filtro' : 'por aqui ainda'}.`}
						<button class="link font-medium" onclick={() => abrir()}>{cfg.novo}</button>
					</td></tr>
				{:else}
					{#each visiveis as r (r.id)}
						<tr class="row h-12 border-b border-rule">
							{#each cfg.colunas as c, i}
								{@const v = c.value(r)}
								{@const href = c.href?.(r)}
								<td
									class="px-3 {i === 0 ? 'pl-5 md:pl-0' : ''} {c.align === 'right' ? 'num text-right' : ''} {c.kind === 'count' && v === 0 ? 'text-muted' : ''} {c.kind === 'count' ? 'whitespace-nowrap' : 'max-w-0 truncate'}"
									style={c.width ? `width:${c.width}` : c.kind === 'count' ? 'width:112px' : ''}
								>
									{#if c.kind === 'person'}
										<Person id={r.id} nome={v} {href} size={26} />
									{:else if c.kind === 'status'}
										{#if v != null}<a {href} class="inline-block"><StatusPill value={v} /></a>{:else}<span class="text-muted">sem TCC</span>{/if}
									{:else if c.kind === 'mono'}
										<span class="font-mono text-[13px]">{v}</span>
									{:else if href && v !== 0}
										<a {href} class="link">{v}</a>
									{:else}
										{v}
									{/if}
								</td>
							{/each}
							<td class="pr-4 text-right whitespace-nowrap md:pr-0">
								<button class="btn btn-ghost h-8 px-2" aria-label="Editar {r.nome}" onclick={() => abrir(r)}><Icon name="edit" size={14} /></button>
								<button class="btn btn-ghost h-8 px-2 text-muted hover:text-negative" aria-label="Excluir {r.nome}" onclick={() => (alvo = r)}><Icon name="trash" size={14} /></button>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>

	{#if linhas.length > PAGE_SIZE}
		<div class="mt-4"><Pager page={pag} size={PAGE_SIZE} total={linhas.length} onpage={(p) => (pagina = p)} /></div>
	{/if}
</div>

<Modal open={editor.open} title={editor.item ? `Editar ${cfg.singular}` : cfg.novo} onclose={() => (editor = { open: false, item: null })}>
	<form id="entity-form" onsubmit={salvar} novalidate class="flex flex-col gap-4">
		{#each cfg.campos as c (c.key)}
			<div>
				<label class="label" for="f-{c.key}">{c.label}</label>
				{#if c.type === 'fk'}
					<select id="f-{c.key}" class="field" bind:value={form[c.key]} aria-invalid={!!erros[c.key]}>
						<option value={null} disabled>Selecione</option>
						{#each DB[c.ref] as o (o.id)}<option value={o.id}>{nomeDe(o)}</option>{/each}
					</select>
				{:else}
					<input id="f-{c.key}" class="field" class:font-mono={c.mono} bind:value={form[c.key]} maxlength={c.max} placeholder={c.placeholder} aria-invalid={!!erros[c.key]} />
				{/if}
				{#if erros[c.key]}<p class="mt-1.5 text-small text-negative">{erros[c.key]}</p>{/if}
			</div>
		{/each}
	</form>
	{#snippet footer()}
		<button class="btn" onclick={() => (editor = { open: false, item: null })}>Cancelar</button>
		<button class="btn btn-primary" form="entity-form" disabled={salvando}>{salvando ? 'Salvando…' : editor.item ? 'Salvar' : 'Cadastrar'}</button>
	{/snippet}
</Modal>

<ConfirmDelete open={!!alvo} nome={alvo ? nomeDe(alvo) : ''} consequencias={alvo ? cfg.cascata(alvo) : []} nota={alvo ? cfg.nota?.(alvo) ?? '' : ''} onconfirm={excluir} onclose={() => (alvo = null)} />

<style>
	.row:hover {
		background: var(--raised);
	}
	:global([aria-invalid='true']) {
		border-color: var(--negative) !important;
	}
</style>
