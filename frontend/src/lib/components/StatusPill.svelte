<script>
	import { statusOf } from '#lib/constants.js';

	/** @type {{ value: string, size?: 'sm'|'md' }} */
	let { value, size = 'sm' } = $props();
	const s = $derived(statusOf(value));
</script>

<span class="pill tone-{s.tone}" class:md={size === 'md'}>
	<span class="dot"></span>{s.label}
</span>

<style>
	.pill {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 6px;
		height: 22px;
		padding: 0 8px;
		border-radius: 999px;
		font-size: 12px;
		font-weight: 500;
		white-space: nowrap;
	}
	.pill.md {
		height: 26px;
		padding: 0 10px;
		font-size: 13px;
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
	}
	.tone-neutral {
		background: var(--pill-neutral-bg);
		color: var(--pill-neutral-ink);
	}
	.tone-accent {
		background: var(--accent-soft);
		color: var(--accent-ink);
	}
	.tone-positive {
		background: var(--pill-positive-bg);
		color: var(--pill-positive-ink);
	}
	.tone-negative {
		background: var(--pill-negative-bg);
		color: var(--pill-negative-ink);
	}
</style>
