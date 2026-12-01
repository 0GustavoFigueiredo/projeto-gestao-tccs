<script>
	/** Marca do produto "Banca": o capelo da formatura, com o pingente à direita. */
	/** @type {{ size?: number }} */
	let { size = 28 } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
	<rect width="28" height="28" rx="7" fill="var(--accent)" />
	<path d="M14 7 4 11.5 14 16l10-4.5z" fill="#fff" />
	<path d="M8.5 13.6v4.2c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.2L14 16z" fill="#cfe3e8" />
	<path d="M22 12.4v5.4" stroke="#fff" stroke-width="1.4" stroke-linecap="round" />
	<circle cx="22" cy="18.8" r="1.3" fill="#fff" />
</svg>
