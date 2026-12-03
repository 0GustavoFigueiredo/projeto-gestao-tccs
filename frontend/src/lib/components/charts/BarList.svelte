<script>
	import { personTint, initials } from '#lib/format.js';

	/**
	 * Ranking ordenado: rótulo e valor numa linha, barra de 6px embaixo.
	 * A barra mais longa ocupa 100% da trilha útil; uma cor, sem trilha de fundo.
	 * @type {{ rows: { id?: number, label: string, value: number, href?: string, sub?: string }[], unit?: string, people?: boolean }}
	 */
	let { rows, unit = '', people = false } = $props();
	const max = $derived(Math.max(1, ...rows.map((r) => r.value)));
</script>

<ol class="flex flex-col">
	{#each rows as r, i (r.label)}
		<li>
			<svelte:element this={r.href ? 'a' : 'div'} href={r.href} class="row group">
				{#if people && r.id != null}
					{@const t = personTint(r.id)}
					<span class="avatar" style="background:{t.bg};color:{t.ink}">{initials(r.label)}</span>
				{/if}
				<span class="min-w-0 flex-1">
					<span class="flex items-baseline gap-3">
						<span class="truncate {r.href ? 'group-hover:underline underline-offset-3' : ''}">{r.label}</span>
						<span class="num ml-auto font-medium">{r.value}<span class="text-small font-normal text-muted">{unit}</span></span>
					</span>
					<span class="mt-1.5 block h-1.5 rounded-full" style="width:{(r.value / max) * 100}%;background:{i === 0 ? 'var(--accent)' : '#a9cbd3'}"></span>
				</span>
			</svelte:element>
		</li>
	{/each}
</ol>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 7px 8px;
		margin: 0 -8px;
		border-radius: 6px;
	}
	a.row:hover {
		background: var(--raised);
	}
	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		font-size: 11px;
		font-weight: 600;
	}
</style>
