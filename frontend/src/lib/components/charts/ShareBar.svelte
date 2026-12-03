<script>
	import { pct } from '#lib/format.js';

	/** Rampa de um só matiz (o da marca), do mais escuro ao mais claro. */
	const RAMP = ['#1b6c80', '#3f8ea1', '#74afbd', '#a9cfd8', '#d3e7ec'];

	/**
	 * Barra 100% empilhada com costuras de 2px e a legenda como tabela
	 * (amostra, nome, quantidade, parcela). No máximo cinco partes.
	 * @type {{ title: string, parts: { label: string, value: number }[] }}
	 */
	let { title, parts } = $props();

	const sorted = $derived([...parts].sort((a, b) => b.value - a.value));
	const shown = $derived(
		sorted.length > 5
			? [...sorted.slice(0, 4), { label: 'Outros', value: sorted.slice(4).reduce((s, p) => s + p.value, 0) }]
			: sorted
	);
	const total = $derived(shown.reduce((s, p) => s + p.value, 0));
</script>

<figure>
	<figcaption class="mb-2 flex items-baseline font-medium">
		{title}
	</figcaption>
	<div class="flex h-3 gap-0.5 overflow-hidden rounded-[3px]" role="img" aria-label="{title}: {shown.map((p) => `${p.label} ${p.value}`).join(', ')}">
		{#each shown as p, i (p.label)}
			<span style="flex:{p.value} 1 0;background:{RAMP[i]}" title="{p.label}: {p.value}"></span>
		{/each}
	</div>
	<table class="mt-2 w-full table-fixed">
		<tbody>
			{#each shown as p, i (p.label)}
				<tr class="h-7">
					<td class="w-4"><span class="block size-2 rounded-full" style="background:{RAMP[i]}"></span></td>
					<td class="truncate" title={p.label}>{p.label}</td>
					<td class="num w-10 text-right font-medium">{p.value}</td>
					<td class="num w-12 text-right text-muted">{pct(p.value, total)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</figure>
