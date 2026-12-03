<script>
	import { toast } from '#lib/toast.svelte.js';
	import Modal from './Modal.svelte';

	/**
	 * Confirmação de exclusão que nomeia o objeto e diz o que vai junto (cascata do backend).
	 * @type {{
	 *   open: boolean,
	 *   nome: string,
	 *   consequencias?: string[],
	 *   nota?: string,
	 *   onconfirm: () => Promise<void> | void,
	 *   onclose: () => void
	 * }}
	 */
	let { open, nome, consequencias = [], nota = '', onconfirm, onclose } = $props();
	let busy = $state(false);

	async function confirm() {
		busy = true;
		try {
			await onconfirm();
		} catch (e) {
			toast(/** @type {Error} */ (e).message, { tone: 'error' });
		} finally {
			busy = false;
		}
	}
</script>

<Modal {open} title="Excluir {nome}?" {onclose} width={460}>
	<p>Esta ação não pode ser desfeita.</p>
	{#if consequencias.length}
		<p class="mt-3">O backend também apaga:</p>
		<ul class="mt-2 list-disc pl-5 text-negative">
			{#each consequencias as c}<li>{c}</li>{/each}
		</ul>
	{/if}
	{#if nota}<p class="mt-3">{nota}</p>{/if}
	{#snippet footer()}
		<button class="btn" onclick={onclose}>Cancelar</button>
		<button class="btn btn-danger-fill" disabled={busy} onclick={confirm}>
			{busy ? 'Excluindo…' : 'Excluir'}
		</button>
	{/snippet}
</Modal>
