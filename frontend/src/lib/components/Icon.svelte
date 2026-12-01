<script>
	/** Ícones de contorno, traço 1.5, desenhados numa grade de 20px. */
	const paths = {
		overview: 'M3 10.5 10 4l7 6.5M5 9v7h4v-4h2v4h4V9',
		tcc: 'M6 3h6l4 4v10H6zM12 3v4h4M8.5 11h5M8.5 14h5',
		aluno: 'M10 4 2.5 7.5 10 11l7.5-3.5zM5.5 9.2V13c0 1.2 2 2.5 4.5 2.5s4.5-1.3 4.5-2.5V9.2M17.5 7.5V12',
		professor: 'M10 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5',
		curso: 'M4 4.5h5c.6 0 1 .4 1 1V16c0-.6-.4-1-1-1H4zM16 4.5h-5c-.6 0-1 .4-1 1V16c0-.6.4-1 1-1h5z',
		departamento: 'M3.5 16.5h13M5 16.5V8h10v8.5M8 16.5v-3.5h4v3.5M3.5 8 10 3.5 16.5 8',
		unidade: 'M3 16.5h14M4.5 16.5v-9M15.5 16.5v-9M8 16.5v-9M12 16.5v-9M3 7.5 10 3.5l7 4',
		search: 'M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM13.5 13.5 17 17',
		plus: 'M10 4.5v11M4.5 10h11',
		edit: 'M12.5 4.5l3 3L8 15H5v-3zM11 6l3 3',
		trash: 'M4.5 6h11M8 6V4.5h4V6M6 6l.7 10h6.6L14 6',
		close: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
		chevron: 'M8 5.5l4.5 4.5L8 14.5',
		down: 'M5.5 8l4.5 4.5L14.5 8',
		back: 'M12 5.5 7.5 10l4.5 4.5',
		file: 'M6 3h6l4 4v10H6zM12 3v4h4',
		upload: 'M10 13V4M6.5 7.5 10 4l3.5 3.5M4 13v3h12v-3',
		download: 'M10 4v9M6.5 9.5 10 13l3.5-3.5M4 13v3h12v-3',
		external: 'M11 4h5v5M16 4l-7 7M14 11.5V16H4V6h4.5',
		menu: 'M3.5 6h13M3.5 10h13M3.5 14h13',
		check: 'M4.5 10.5 8 14l7.5-8',
		x: 'M6 6l8 8M14 6l-8 8',
		refresh: 'M15.5 8A6 6 0 0 0 4.6 7M4.5 12a6 6 0 0 0 10.9 1M4.5 4v3h3M15.5 16v-3h-3',
		sort: 'M7 8l3-3 3 3M7 12l3 3 3-3',
		alert: 'M10 7v4M10 13.5v.5M10 3 2.5 16.5h15z',
		csv: 'M5 3h7l4 4v10H5zM8 10l2 2.5L12 10M10 12.5V8'
	};

	/** @type {{ name: keyof typeof paths, size?: number, class?: string }} */
	let { name, size = 16, class: klass = '' } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 20 20"
	fill="none"
	stroke="currentColor"
	stroke-width="1.5"
	stroke-linecap="round"
	stroke-linejoin="round"
	class="shrink-0 {klass}"
	aria-hidden="true"
>
	<path d={paths[name]} />
</svg>
