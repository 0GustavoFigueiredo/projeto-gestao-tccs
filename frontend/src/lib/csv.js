/**
 * Gera e baixa um CSV (separador ";" e BOM, para abrir certo no Excel em pt-BR).
 * @param {string} filename
 * @param {string[]} header
 * @param {(string|number|null|undefined)[][]} rows
 */
export function downloadCsv(filename, header, rows) {
	const esc = (/** @type {any} */ v) => {
		const s = v == null ? '' : String(v);
		return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const text = [header, ...rows].map((r) => r.map(esc).join(';')).join('\n');
	const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = filename;
	a.click();
	URL.revokeObjectURL(a.href);
}
