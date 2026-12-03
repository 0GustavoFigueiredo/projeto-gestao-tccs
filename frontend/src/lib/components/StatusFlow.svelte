<script>
	import { STATUS } from '#lib/constants.js';
	import { pct } from '#lib/format.js';
	import Icon from './Icon.svelte';

	/**
	 * A esteira: cada TCC é uma casa, agrupada pela etapa em que está.
	 * Em elaboração → Enviado → Aprovado ou Reprovado. Clicar numa casa abre o TCC.
	 * @type {{ tccs: { id: number, titulo: string, status: string }[] }}
	 */
	let { tccs } = $props();

	const total = $derived(tccs.length);
	const lanes = $derived(
		STATUS.map((s) => ({ ...s, items: tccs.filter((t) => t.status === s.value) }))
	);

	/** @type {Record<string, string>} */
	const fill = {
		neutral: '#9aa3a6',
		accent: 'var(--accent)',
		positive: 'var(--positive)',
		negative: 'var(--negative)'
	};

	let hovered = $state(/** @type {{ id: number, titulo: string } | null} */ (null));
</script>

<div class="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:gap-x-4">
	{#each lanes as lane, i (lane.value)}
		{#if i > 0}
			<div class="hidden items-start justify-center pt-2 text-muted md:flex" aria-hidden="true">
				{#if i === 3}<span class="text-small">ou</span>{:else}<Icon name="chevron" size={18} />{/if}
			</div>
		{/if}
		<section class="min-w-0" aria-label="{lane.label}: {lane.items.length} TCCs">
			<a href="/tccs?status={lane.value}" class="group block">
				<p class="flex items-center gap-2 text-muted group-hover:text-ink">
					<span class="size-2 rounded-full" style="background:{fill[lane.tone]}"></span>
					{lane.label}
				</p>
				<p class="mt-1 flex items-baseline gap-2">
					<span class="num text-kpi">{lane.items.length}</span>
					<span class="num text-muted">{pct(lane.items.length, total)}</span>
				</p>
			</a>
			<div class="cells mt-3">
				{#each lane.items as t (t.id)}
					<a
						href="/tccs/{t.id}"
						class="cell"
						style="background:{fill[lane.tone]}"
						aria-label={t.titulo}
						onpointerenter={() => (hovered = t)}
						onpointerleave={() => (hovered = null)}
						onfocus={() => (hovered = t)}
						onblur={() => (hovered = null)}
					></a>
				{/each}
			</div>
		</section>
	{/each}
</div>
<p class="mt-4 h-5 truncate text-small text-muted" aria-live="polite">
	{#if hovered}<span class="text-ink">{hovered.titulo}</span> · clique para abrir{:else}Cada casa é um TCC. Passe o mouse para ver o título.{/if}
</p>

<style>
	.cells {
		display: grid;
		grid-template-columns: repeat(auto-fill, 14px);
		gap: 4px;
	}
	.cell {
		width: 14px;
		height: 14px;
		border-radius: 3px;
		transition: transform 100ms, opacity 100ms;
	}
	.cell:hover,
	.cell:focus-visible {
		transform: scale(1.35);
	}
	@media (max-width: 767px) {
		.cells {
			grid-template-columns: repeat(auto-fill, 12px);
			gap: 3px;
		}
		.cell {
			width: 12px;
			height: 12px;
		}
	}
</style>
