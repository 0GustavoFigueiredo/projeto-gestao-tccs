<script>
	import TccForm from '#lib/components/TccForm.svelte';
</script>

<svelte:head><title>Novo TCC · Banca</title></svelte:head>

<div class="p-5 pb-0 md:p-6 md:pb-0">
	<nav class="text-muted" aria-label="Trilha"><a href="/tccs" class="hover:text-ink">TCCs</a> /</nav>
	<h1 class="mt-1 text-title font-semibold">Novo TCC</h1>
	<p class="mt-1 text-muted">Cadastre o trabalho, a orientação e a banca. O PDF pode ser anexado agora ou depois.</p>
	<div class="mt-6"><TccForm /></div>
</div>
