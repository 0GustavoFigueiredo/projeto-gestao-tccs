<script>
	import { page } from '$app/state';
	import { api } from '#lib/api.js';
	import TccForm from '#lib/components/TccForm.svelte';

	const id = $derived(page.params.id ?? '');
	const pedido = $derived(api.tccs.get(id));
</script>

<svelte:head><title>Editar TCC · Banca</title></svelte:head>

<div class="p-5 pb-0 md:p-6 md:pb-0">
	{#await pedido}
		<span class="skel h-5 w-40"></span>
		<span class="skel mt-2 block h-7 w-96"></span>
	{:then tcc}
		<nav class="truncate text-muted" aria-label="Trilha">
			<a href="/tccs" class="hover:text-ink">TCCs</a> / <a href="/tccs/{tcc.id}" class="hover:text-ink">{tcc.titulo}</a> /
		</nav>
		<h1 class="mt-1 text-title font-semibold">Editar TCC</h1>
		<div class="mt-6">
			{#key tcc.id}<TccForm {tcc} />{/key}
		</div>
	{:catch e}
		<h1 class="text-title font-semibold">TCC não encontrado</h1>
		<p class="mt-2 text-muted">{e.message} <a href="/tccs" class="link">Voltar para a lista</a></p>
	{/await}
</div>
