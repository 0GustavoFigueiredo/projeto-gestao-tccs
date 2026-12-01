<script>
	import { fold } from '#lib/format.js';
	import Icon from './Icon.svelte';

	/**
	 * Seletor com busca, para listas longas (alunos, professores).
	 * @type {{
	 *   id: string,
	 *   options: { value: number, label: string, sub?: string, disabled?: string }[],
	 *   value: number | null,
	 *   placeholder?: string,
	 *   clearable?: boolean,
	 *   invalid?: boolean,
	 *   onchange?: (v: number|null) => void
	 * }}
	 */
	let { id, options, value = $bindable(), placeholder = 'Selecione', clearable = false, invalid = false, onchange } = $props();

	let open = $state(false);
	let query = $state('');
	let cursor = $state(0);
	/** @type {HTMLDivElement} */
	let root;
	/** @type {HTMLInputElement | undefined} */
	let input = $state();

	const selected = $derived(options.find((o) => o.value === value) ?? null);
	const filtered = $derived(
		query
			? options.filter((o) => fold(`${o.label} ${o.sub ?? ''}`).includes(fold(query)))
			: options
	);

	function show() {
		open = true;
		query = '';
		cursor = Math.max(0, filtered.findIndex((o) => o.value === value));
		queueMicrotask(() => input?.focus());
	}

	/** @param {{ value: number, disabled?: string }} o */
	function pick(o) {
		if (o.disabled) return;
		value = o.value;
		onchange?.(o.value);
		open = false;
	}

	/** @param {KeyboardEvent} e */
	function onkey(e) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			cursor = Math.min(filtered.length - 1, cursor + 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			cursor = Math.max(0, cursor - 1);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (filtered[cursor]) pick(filtered[cursor]);
		} else if (e.key === 'Escape') {
			open = false;
		}
	}

	$effect(() => {
		root?.querySelector(`[data-i="${cursor}"]`)?.scrollIntoView({ block: 'nearest' });
	});
</script>

<svelte:window onclick={(e) => open && !root?.contains(/** @type {Node} */ (e.target)) && (open = false)} />

<div class="relative" bind:this={root}>
	<button
		type="button"
		{id}
		class="field flex items-center gap-2 text-left"
		class:invalid
		aria-haspopup="listbox"
		aria-expanded={open}
		onclick={show}
	>
		{#if selected}
			<span class="min-w-0 flex-1 truncate">{selected.label}{#if selected.sub}<span class="text-muted"> · {selected.sub}</span>{/if}</span>
		{:else}
			<span class="flex-1 text-[#6b6b6b]">{placeholder}</span>
		{/if}
		<Icon name="down" size={14} class="text-muted" />
	</button>
	{#if clearable && selected}
		<button type="button" class="absolute top-1/2 right-9 -translate-y-1/2 rounded p-1 text-muted hover:bg-active hover:text-ink" aria-label="Limpar" onclick={() => { value = null; onchange?.(null); }}>
			<Icon name="close" size={12} />
		</button>
	{/if}

	{#if open}
		<div class="menu">
			<div class="relative p-1.5">
				<Icon name="search" size={14} class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
				<input
					bind:this={input}
					bind:value={query}
					onkeydown={onkey}
					oninput={() => (cursor = 0)}
					class="field field-sm border-line pl-8"
					placeholder="Digite para buscar"
					aria-label="Buscar"
					aria-controls="{id}-list"
				/>
			</div>
			<ul id="{id}-list" role="listbox" class="max-h-64 overflow-y-auto p-1.5 pt-0">
				{#each filtered as o, i (o.value)}
					<li
						role="option"
						aria-selected={o.value === value}
						aria-disabled={!!o.disabled}
						data-i={i}
						class="option"
						class:cursor={i === cursor}
						class:dim={o.disabled}
						onpointerenter={() => (cursor = i)}
						onclick={() => pick(o)}
						onkeydown={() => {}}
					>
						<span class="min-w-0 flex-1">
							<span class="block truncate">{o.label}</span>
							{#if o.sub || o.disabled}<span class="block truncate text-small text-muted">{o.disabled ?? o.sub}</span>{/if}
						</span>
						{#if o.value === value}<Icon name="check" size={14} />{/if}
					</li>
				{:else}
					<li class="px-2 py-3 text-muted">Nada encontrado para “{query}”.</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<style>
	.invalid {
		border-color: var(--negative);
	}
	.menu {
		position: absolute;
		z-index: 30;
		top: calc(100% + 4px);
		left: 0;
		right: 0;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
	}
	.option {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 8px;
		border-radius: 6px;
		cursor: pointer;
	}
	.option.cursor {
		background: var(--raised);
	}
	.option.dim {
		cursor: not-allowed;
		color: var(--muted);
	}
</style>
