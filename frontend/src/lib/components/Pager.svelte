<script>
	import Icon from './Icon.svelte';
	import { num } from '#lib/format.js';

	/** @type {{ page: number, size: number, total: number, onpage: (p: number) => void }} */
	let { page, size, total, onpage } = $props();
	const pages = $derived(Math.max(1, Math.ceil(total / size)));
	const from = $derived(total === 0 ? 0 : (page - 1) * size + 1);
	const to = $derived(Math.min(total, page * size));
</script>

<div class="flex items-center gap-2 text-muted">
	<span class="num">{num(from)}–{num(to)} de {num(total)}</span>
	<div class="ml-auto flex gap-1">
		<button class="btn h-8 px-2" disabled={page <= 1} onclick={() => onpage(page - 1)} aria-label="Página anterior">
			<Icon name="back" size={14} />
		</button>
		<button class="btn h-8 px-2" disabled={page >= pages} onclick={() => onpage(page + 1)} aria-label="Próxima página">
			<Icon name="chevron" size={14} />
		</button>
	</div>
</div>
