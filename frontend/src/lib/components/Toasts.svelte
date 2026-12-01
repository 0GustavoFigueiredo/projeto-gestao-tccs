<script>
	import { fly } from 'svelte/transition';
	import { toasts, dismiss } from '#lib/toast.svelte.js';
	import Icon from './Icon.svelte';
</script>

<div class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(380px,calc(100vw-32px))] flex-col gap-2" aria-live="polite">
	{#each toasts as t (t.id)}
		<div
			class="pointer-events-auto flex items-start gap-3 rounded-card bg-[#1d1f20] px-4 py-3 text-white shadow-[0_8px_24px_rgba(0,0,0,.18)]"
			transition:fly={{ y: 12, duration: 180 }}
			role={t.tone === 'error' ? 'alert' : 'status'}
		>
			<Icon name={t.tone === 'error' ? 'alert' : 'check'} class={t.tone === 'error' ? 'mt-0.5 text-[#ff8a8f]' : 'mt-0.5 text-[#7fd9a8]'} />
			<p class="flex-1">{t.text}</p>
			{#if t.action}
				<a href={t.action.href} class="font-medium underline underline-offset-2" onclick={() => dismiss(t.id)}>{t.action.label}</a>
			{/if}
			<button class="-mr-1 opacity-70 hover:opacity-100" aria-label="Fechar aviso" onclick={() => dismiss(t.id)}>
				<Icon name="close" size={14} />
			</button>
		</div>
	{/each}
</div>
