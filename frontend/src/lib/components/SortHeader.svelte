<script>
	import Icon from './Icon.svelte';

	/**
	 * Cabeçalho ordenável: o glifo aparece só na coluna ativa.
	 * @type {{ label: string, key: string, sort: { key: string, dir: 1|-1 }, onsort: (key: string) => void, align?: 'left'|'right', class?: string }}
	 */
	let { label, key, sort, onsort, align = 'left', class: klass = '' } = $props();
	const active = $derived(sort.key === key);
</script>

<th
	class="h-10 px-3 font-normal text-muted {align === 'right' ? 'text-right' : 'text-left'} {klass}"
	aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
>
	<button class="inline-flex items-center gap-1 hover:text-ink" class:text-ink={active} onclick={() => onsort(key)}>
		{label}
		{#if active}
			<Icon name={sort.dir === 1 ? 'down' : 'down'} size={12} class={sort.dir === 1 ? '' : 'rotate-180'} />
		{/if}
	</button>
</th>
