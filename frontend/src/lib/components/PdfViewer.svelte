<script>
	/**
	 * Mostra o PDF embutido. O Django responde a mídia com X-Frame-Options: DENY,
	 * o que impede um <iframe> apontando direto para a URL; como o CORS está
	 * liberado, baixamos o arquivo e exibimos a partir de uma URL blob local.
	 * @type {{ src: string, title: string }}
	 */
	let { src, title } = $props();

	let blobUrl = $state('');
	let erro = $state('');

	$effect(() => {
		const alvo = src;
		let url = '';
		let cancelado = false;
		blobUrl = '';
		erro = '';
		fetch(alvo)
			.then((r) => {
				if (!r.ok) throw new Error(`O servidor respondeu ${r.status}.`);
				return r.blob();
			})
			.then((b) => {
				if (cancelado) return;
				url = URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
				blobUrl = url;
			})
			.catch((e) => !cancelado && (erro = e.message));
		return () => {
			cancelado = true;
			if (url) URL.revokeObjectURL(url);
		};
	});
</script>

{#if blobUrl}
	<iframe src={blobUrl} {title} class="h-[640px] w-full rounded-card border border-line bg-raised"></iframe>
{:else if erro}
	<p class="rounded-card border border-dashed border-control px-4 py-3">
		Não foi possível mostrar o PDF aqui ({erro}). <a href={src} target="_blank" rel="noopener" class="link font-medium">Abrir em nova aba</a>
	</p>
{:else}
	<span class="skel block h-[640px]"></span>
{/if}
