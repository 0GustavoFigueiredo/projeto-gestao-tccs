<script>
	import { MAX_PDF_MB } from '#lib/constants.js';
	import { fileName } from '#lib/format.js';
	import Icon from './Icon.svelte';

	/**
	 * Área de arrastar e soltar para o PDF. O backend não valida o tipo do
	 * arquivo, então a validação (extensão, MIME e tamanho) é feita aqui.
	 * @type {{ file: File | null, current?: string | null, error?: string, id?: string }}
	 */
	let { file = $bindable(), current = null, error = $bindable(''), id = 'arquivo' } = $props();

	let over = $state(false);
	/** @type {HTMLInputElement} */
	let input;

	/** @param {File | undefined} f */
	function accept(f) {
		// Limpa o input para que escolher o mesmo arquivo de novo dispare o evento.
		input.value = '';
		if (!f) return;
		const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
		if (!isPdf) {
			error = `“${f.name}” não é um PDF.`;
			return;
		}
		if (f.size > MAX_PDF_MB * 1024 * 1024) {
			error = `O arquivo tem ${(f.size / 1048576).toFixed(1)} MB; o limite é ${MAX_PDF_MB} MB.`;
			return;
		}
		error = '';
		file = f;
	}

	/** @param {DragEvent} e */
	function drop(e) {
		e.preventDefault();
		over = false;
		accept(e.dataTransfer?.files?.[0]);
	}
</script>

<div
	class="zone"
	class:over
	class:has={file}
	class:bad={error}
	role="group"
	aria-labelledby="{id}-label"
	ondragover={(e) => {
		e.preventDefault();
		over = true;
	}}
	ondragleave={() => (over = false)}
	ondrop={drop}
>
	<input
		bind:this={input}
		{id}
		type="file"
		accept="application/pdf,.pdf"
		class="sr-only"
		onchange={(e) => accept(e.currentTarget.files?.[0])}
	/>

	{#if file}
		<span class="sheet" aria-hidden="true">PDF</span>
		<div class="min-w-0 flex-1">
			<p class="truncate font-medium">{file.name}</p>
			<p class="text-small text-muted">{(file.size / 1048576).toFixed(2)} MB · será enviado ao salvar</p>
		</div>
		<button type="button" class="btn" onclick={() => input.click()}>Trocar</button>
		<button type="button" class="btn btn-ghost px-2" aria-label="Remover arquivo" onclick={() => { file = null; error = ''; }}>
			<Icon name="close" size={14} />
		</button>
	{:else}
		<span class="sheet empty" aria-hidden="true"><Icon name="upload" size={18} /></span>
		<div class="min-w-0 flex-1">
			<p>
				<button type="button" class="link font-medium" onclick={() => input.click()}>Escolha o PDF</button>
				ou arraste o arquivo para cá
			</p>
			<p class="truncate text-small text-muted">
				{#if current}Atual: {fileName(current)} · enviar outro substitui{:else}Somente PDF, até {MAX_PDF_MB} MB{/if}
			</p>
		</div>
	{/if}
</div>
{#if error}<p class="mt-2 text-small text-negative" role="alert">{error} <button type="button" class="link" onclick={() => (error = '')}>{file ? `Manter “${file.name}”` : 'Continuar sem este arquivo'}</button></p>{/if}

<style>
	.zone {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px 16px;
		border: 1px dashed var(--control);
		border-radius: 8px;
		background: var(--raised);
		transition: border-color 120ms, background-color 120ms;
	}
	.zone.over {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.zone.has {
		border-style: solid;
		border-color: var(--border);
		background: var(--surface);
	}
	.zone.bad {
		border-color: var(--negative);
	}
	/* A folha do PDF: um retângulo com o canto dobrado */
	.sheet {
		display: grid;
		place-items: center;
		flex: none;
		width: 36px;
		height: 44px;
		border-radius: 3px 10px 3px 3px;
		background: var(--accent);
		color: #fff;
		font-size: 11px;
		font-weight: 600;
	}
	.sheet.empty {
		background: var(--surface);
		color: var(--muted);
		border: 1px solid var(--border);
	}
</style>
