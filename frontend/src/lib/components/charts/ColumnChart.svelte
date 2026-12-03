<script>
	/**
	 * Colunas de canto reto, uma cor; a coluna destacada (o período corrente)
	 * leva o tom da marca e as demais um tom mais claro do mesmo matiz.
	 * @type {{
	 *   data: { label: string, value: number }[],
	 *   highlight?: string,
	 *   height?: number,
	 *   labelEvery?: number,
	 *   ariaLabel: string
	 * }}
	 */
	let { data, highlight, height = 190, labelEvery = 2, ariaLabel } = $props();

	let width = $state(560);
	const pad = { top: 18, right: 4, bottom: 24, left: 28 };

	const max = $derived(Math.max(1, ...data.map((d) => d.value)));
	const step = $derived(niceStep(max));
	const top = $derived(Math.ceil((max + 0.0001) / step) * step);
	const ticks = $derived(Array.from({ length: top / step + 1 }, (_, i) => i * step));

	const innerW = $derived(Math.max(0, width - pad.left - pad.right));
	const innerH = $derived(height - pad.top - pad.bottom);
	const band = $derived(innerW / Math.max(1, data.length));
	const barW = $derived(Math.min(36, band * 0.62));

	/** @param {number} m */
	function niceStep(m) {
		const raw = m / 4;
		const pow = 10 ** Math.floor(Math.log10(raw));
		return [1, 2, 2.5, 5, 10].map((s) => s * pow).find((s) => s >= raw) ?? raw;
	}
	/** @param {number} v */
	const y = (v) => pad.top + innerH - (v / top) * innerH;

	let hover = $state(-1);
</script>

<div bind:clientWidth={width} class="relative">
	<svg {width} {height} role="img" aria-label={ariaLabel} class="block overflow-visible">
		{#each ticks as t}
			<line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--control)' : 'var(--grid)'} />
			<text x={pad.left - 8} y={y(t)} dy="0.32em" text-anchor="end" class="tick">{t}</text>
		{/each}

		{#each data as d, i (d.label)}
			{@const x = pad.left + band * i + (band - barW) / 2}
			{@const isHi = d.label === highlight}
			<g
				role="presentation"
				onpointerenter={() => (hover = i)}
				onpointerleave={() => (hover = -1)}
			>
				<rect x={pad.left + band * i} y={pad.top} width={band} height={innerH} fill="transparent" />
				<rect
					{x}
					y={y(d.value)}
					width={barW}
					height={Math.max(0, y(0) - y(d.value))}
					fill={isHi ? 'var(--accent)' : '#a9cbd3'}
					opacity={hover === -1 || hover === i ? 1 : 0.55}
					style="transition: opacity 120ms"
				/>
				{#if hover === i || isHi}
					<text x={x + barW / 2} y={y(d.value) - 6} text-anchor="middle" class="value num">{d.value}</text>
				{/if}
				{#if i % labelEvery === (data.length - 1) % labelEvery}
					<text x={x + barW / 2} y={height - 6} text-anchor="middle" class="tick" class:hi={isHi}>{d.label}</text>
				{/if}
			</g>
		{/each}
	</svg>
	{#if hover !== -1}
		<p class="pointer-events-none absolute top-0 right-0 text-small text-muted">
			{data[hover].label}: <span class="num text-ink">{data[hover].value}</span>
		</p>
	{/if}
</div>

<style>
	.tick {
		font-size: 12px;
		fill: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.tick.hi {
		fill: var(--text);
		font-weight: 500;
	}
	.value {
		font-size: 12px;
		font-weight: 500;
		fill: var(--text);
	}
</style>
