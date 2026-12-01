<script>
	import { initials, personTint } from '#lib/format.js';

	/**
	 * Pessoa com inicial num tom pálido estável (identidade, não dado).
	 * @type {{ id: number, nome: string, sub?: string, href?: string, size?: number }}
	 */
	let { id, nome, sub = '', href, size = 28 } = $props();
	const tint = $derived(personTint(id));
</script>

<svelte:element this={href ? 'a' : 'span'} {href} class="person group" class:has-sub={!!sub}>
	<span
		class="avatar"
		style="width:{size}px;height:{size}px;font-size:{size > 30 ? 13 : 11}px;background:{tint.bg};color:{tint.ink}"
		>{initials(nome)}</span
	>
	<span class="min-w-0">
		<span class="block truncate {href ? 'group-hover:underline underline-offset-3' : ''}">{nome}</span>
		{#if sub}<span class="block truncate text-small text-muted">{sub}</span>{/if}
	</span>
</svelte:element>

<style>
	.person {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		max-width: 100%;
	}
	.avatar {
		display: inline-grid;
		place-items: center;
		flex: none;
		border-radius: 50%;
		font-weight: 600;
	}
</style>
