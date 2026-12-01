<script>
	import './layout.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import Toasts from '#lib/components/Toasts.svelte';
	import { db, ensure, loadState } from '#lib/db.svelte.js';
	import { API_URL } from '#lib/api.js';

	/** @type {{children: import('svelte').Snippet}} */
	let { children } = $props();

	let menuOpen = $state(false);
	let busca = $state('');

	ensure('tccs');

	const aguardando = $derived(db.tccs.filter((t) => t.status === '1').length);

	/** @type {{ href: string, label: string, icon: any }[]} */
	const cadastros = [
		{ href: '/alunos', label: 'Alunos', icon: 'aluno' },
		{ href: '/professores', label: 'Professores', icon: 'professor' },
		{ href: '/cursos', label: 'Cursos', icon: 'curso' },
		{ href: '/departamentos', label: 'Departamentos', icon: 'departamento' },
		{ href: '/unidades', label: 'Unidades acadêmicas', icon: 'unidade' }
	];

	/** @param {string} href */
	function isActive(href) {
		const path = page.url.pathname;
		if (href === '/') return path === '/';
		return path === href || path.startsWith(href + '/');
	}

	const filaAtiva = $derived(page.url.pathname === '/tccs' && page.url.searchParams.get('status') === '1');

	/** @param {SubmitEvent} e */
	function buscar(e) {
		e.preventDefault();
		menuOpen = false;
		goto(`/tccs?q=${encodeURIComponent(busca.trim())}`);
	}

	$effect(() => {
		page.url.pathname;
		menuOpen = false;
	});

	const apiHost = API_URL.replace(/^https?:\/\//, '').replace(/\/api$/, '');
</script>

<svelte:head>
	<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Crect width='28' height='28' rx='7' fill='%231b6c80'/%3E%3Cpath d='M14 7 4 11.5 14 16l10-4.5z' fill='%23fff'/%3E%3Cpath d='M8.5 13.6v4.2c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.2L14 16z' fill='%23cfe3e8'/%3E%3Cpath d='M22 12.4v5.4' stroke='%23fff' stroke-width='1.4' stroke-linecap='round'/%3E%3Ccircle cx='22' cy='18.8' r='1.3' fill='%23fff'/%3E%3C/svg%3E" />
</svelte:head>

{#snippet nav()}
	<nav class="flex flex-col gap-px px-3" aria-label="Principal">
		<a href="/" class="nav-row" class:active={isActive('/')}>
			<Icon name="overview" /> Visão geral
		</a>
		<a href="/tccs" class="nav-row" class:active={isActive('/tccs') && !filaAtiva}>
			<Icon name="tcc" /> TCCs
		</a>
		<a href="/tccs?status=1" class="nav-row pl-9" class:active={filaAtiva}>
			Aguardando banca
			{#if loadState.tccs === 'ready'}
				<span class="num ml-auto text-small font-medium text-accent-ink">{aguardando}</span>
			{/if}
		</a>

		<p class="mt-6 mb-1.5 px-3 text-small text-muted">Cadastros</p>
		{#each cadastros as item (item.href)}
			<a href={item.href} class="nav-row" class:active={isActive(item.href)}>
				<Icon name={item.icon} />
				{item.label}
			</a>
		{/each}
	</nav>
{/snippet}

<div class="min-h-dvh lg:grid lg:grid-cols-[228px_1fr] lg:grid-rows-[48px_1fr]">
	<!-- Quadro em L: marca + navegação à esquerda, barra de 48px no topo, mesmo tom, sem linha -->
	<a
		href="/"
		class="hidden h-12 items-center gap-2.5 px-6 lg:flex"
		aria-label="Banca — página inicial"
	>
		<Mark size={24} />
		<span class="leading-tight">
			<span class="block font-semibold">Banca</span>
		</span>
		<span class="text-small text-muted">Gestão de TCCs</span>
	</a>

	<header class="sticky top-0 z-30 flex h-12 items-center gap-3 bg-ground px-4 lg:static lg:px-0 lg:pr-4">
		<button
			class="btn btn-ghost -ml-2 px-2 lg:hidden"
			aria-label="Abrir menu"
			aria-expanded={menuOpen}
			onclick={() => (menuOpen = true)}
		>
			<Icon name="menu" size={20} />
		</button>
		<a href="/" class="flex items-center gap-2 font-semibold lg:hidden"><Mark size={22} /> Banca</a>

		<form class="ml-auto hidden w-full max-w-[460px] md:block lg:mx-auto" role="search" onsubmit={buscar}>
			<label class="relative block">
				<span class="sr-only">Buscar TCCs</span>
				<Icon name="search" size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
				<input
					class="field field-sm w-full border-line pl-9"
					placeholder="Buscar TCC por título ou resumo"
					bind:value={busca}
				/>
			</label>
		</form>

		<a href="/tccs/novo" class="btn btn-primary ml-auto md:ml-0">
			<Icon name="plus" size={14} /> Novo TCC
		</a>
	</header>

	<aside class="hidden flex-col justify-between pt-4 pb-6 lg:flex">
		{@render nav()}
		<p class="mx-6 flex items-center gap-2 text-small text-muted" title={API_URL}>
			<span
				class="size-2 rounded-full"
				style="background: {loadState.tccs === 'error' ? 'var(--negative)' : loadState.tccs === 'ready' ? 'var(--positive)' : 'var(--control)'}"
			></span>
			{loadState.tccs === 'error' ? 'API fora do ar' : 'API'} · {apiHost}
		</p>
	</aside>

	<!-- A folha: inset 8px à direita e embaixo, canto 16px, borda de 1px, sem sombra -->
	<main
		class="min-h-[calc(100dvh-48px)] min-w-0 bg-surface lg:mr-2 lg:mb-2 lg:min-h-0 lg:rounded-sheet lg:border lg:border-line"
	>
		{@render children()}
	</main>
</div>

{#if menuOpen}
	<div class="fixed inset-0 z-40 flex flex-col bg-ground lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
		<div class="flex h-12 items-center gap-3 px-4">
			<span class="flex items-center gap-2 font-semibold"><Mark size={22} /> Banca</span>
			<button class="btn btn-ghost ml-auto px-2" aria-label="Fechar menu" onclick={() => (menuOpen = false)}>
				<Icon name="close" size={20} />
			</button>
		</div>
		<form class="px-4 pb-4" role="search" onsubmit={buscar}>
			<input class="field" placeholder="Buscar TCC por título ou resumo" bind:value={busca} aria-label="Buscar TCCs" />
		</form>
		<div class="overflow-y-auto">{@render nav()}</div>
	</div>
{/if}

<Toasts />

<style>
	:global(.nav-row) {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 34px;
		padding: 0 12px;
		border-radius: 8px;
		color: var(--muted);
		transition: background-color 120ms, color 120ms;
	}
	:global(.nav-row:hover) {
		background: var(--active);
		color: var(--text);
	}
	:global(.nav-row.active) {
		background: var(--active);
		color: var(--text);
		font-weight: 500;
	}
	@media (max-width: 1023px) {
		:global(.nav-row) {
			height: 44px;
			font-size: 16px;
		}
	}
</style>
