<script>
	import { fade, scale } from 'svelte/transition';
	import Icon from './Icon.svelte';

	/**
	 * @type {{
	 *   open: boolean,
	 *   title: string,
	 *   onclose: () => void,
	 *   width?: number,
	 *   children: import('svelte').Snippet,
	 *   footer?: import('svelte').Snippet
	 * }}
	 */
	let { open, title, onclose, width = 520, children, footer } = $props();

	/** @type {HTMLDivElement | undefined} */
	let box = $state();

	$effect(() => {
		if (open && box) {
			const first = box.querySelector('input, select, textarea, button:not([data-close])');
			/** @type {HTMLElement|null} */ (first)?.focus();
		}
	});
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onclose()} />

{#if open}
	<div class="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4" transition:fade={{ duration: 120 }}>
		<button class="absolute inset-0 cursor-default" aria-label="Fechar" tabindex="-1" onclick={onclose}></button>
		<div
			bind:this={box}
			class="relative flex max-h-[calc(100dvh-32px)] w-full flex-col rounded-[12px] bg-surface shadow-[0_16px_48px_rgba(0,0,0,.18)]"
			style="max-width:{width}px"
			role="dialog"
			aria-modal="true"
			aria-labelledby="modal-title"
			transition:scale={{ start: 0.97, duration: 140 }}
		>
			<div class="flex items-center gap-3 px-6 pt-5 pb-4">
				<h2 id="modal-title" class="text-section font-semibold">{title}</h2>
				<button data-close class="btn btn-ghost ml-auto -mr-2 px-2" aria-label="Fechar" onclick={onclose}>
					<Icon name="close" />
				</button>
			</div>
			<div class="overflow-y-auto px-6 pb-6">{@render children()}</div>
			{#if footer}
				<div class="flex justify-end gap-2 border-t border-rule px-6 py-4">{@render footer()}</div>
			{/if}
		</div>
	</div>
{/if}
