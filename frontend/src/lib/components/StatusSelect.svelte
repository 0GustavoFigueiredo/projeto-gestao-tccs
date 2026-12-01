<script>
	import { STATUS } from '#lib/constants.js';
	import StatusPill from './StatusPill.svelte';
	import Icon from './Icon.svelte';

	/**
	 * Troca rápida de status: a própria pílula abre um menu com os quatro estados.
	 * @type {{ value: string, onchange: (value: string) => void | Promise<void>, busy?: boolean }}
	 */
	let { value, onchange, busy = false } = $props();

	let open = $state(false);
	/** @type {HTMLDivElement} */
	let root;

	/** @param {MouseEvent} e */
	function outside(e) {
		if (open && root && !root.contains(/** @type {Node} */ (e.target))) open = false;
	}

	/** @param {string} v */
	async function pick(v) {
		open = false;
		if (v !== value) await onchange(v);
	}
</script>

<svelte:window onclick={outside} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class="relative inline-block" bind:this={root}>
	<button
		type="button"
		class="trigger"
		class:opacity-60={busy}
		disabled={busy}
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-label="Alterar status"
		onclick={(e) => {
			e.stopPropagation();
			open = !open;
		}}
	>
		<StatusPill {value} />
		<Icon name="down" size={12} class="text-muted" />
	</button>

	{#if open}
		<ul class="menu" role="listbox" aria-label="Status do TCC">
			{#each STATUS as s (s.value)}
				<li>
					<button
						type="button"
						role="option"
						aria-selected={s.value === value}
						class="option"
						onclick={(e) => {
							e.stopPropagation();
							pick(s.value);
						}}
					>
						<StatusPill value={s.value} />
						{#if s.value === value}<Icon name="check" size={14} class="ml-auto text-ink" />{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 4px 3px 3px;
		border-radius: 999px;
		cursor: pointer;
		transition: background-color 120ms;
	}
	.trigger:hover {
		background: var(--active);
	}
	.menu {
		position: absolute;
		z-index: 20;
		top: calc(100% + 4px);
		left: 0;
		min-width: 180px;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
	}
	.option {
		display: flex;
		align-items: center;
		width: 100%;
		padding: 6px 8px;
		border-radius: 6px;
		cursor: pointer;
	}
	.option:hover {
		background: var(--raised);
	}
</style>
