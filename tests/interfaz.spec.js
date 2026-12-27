const { test, expect } = require('@playwright/test');
const cases = require('./poemas.json');

for (const item of cases) {
  test(item.nombre, async ({ page }) => {
    await page.goto('/');
    const editor = page.locator('.editor-box textarea');
    await editor.fill(item.texto);
    await page.getByRole('button', { name: 'Analizar' }).click();

    const results = page.locator('.results.is-visible');
    await expect(results).toBeVisible();
    const rows = results.locator('.scan-primary-row');
    const matrixRows = results.locator('.rhythm-matrix-table tbody tr');
    await expect(rows).toHaveCount(item.versos.length);
    await expect(matrixRows).toHaveCount(item.versos.length);

    for (const [index, expected] of item.versos.entries()) {
      const row = rows.nth(index);
      await expect(row.locator('.scan-primary-count')).toHaveText(String(expected.medida));

      if (expected.acentos) {
        const accents = await matrixRows.nth(index).locator('td').evaluateAll(cells =>
          cells.flatMap((cell, position) => cell.classList.contains('is-tonic') ? [position + 1] : [])
        );
        expect(accents, `Acentos del verso ${index + 1}`).toEqual(expected.acentos);
      }
      if (expected.division_contiene) {
        await expect(row.locator('.scan-primary-division')).toContainText(expected.division_contiene);
      }
      if (expected.ritmo_contiene) {
        await expect(row.locator('.rhythm-grade')).toContainText(expected.ritmo_contiene);
      }
    }

    if (item.tabla_contiene) {
      await expect(results.locator('.syl-table')).toContainText(item.tabla_contiene);
    }
    await page.getByRole('button', { name: 'Limpiar' }).click();
    await expect(editor).toHaveValue('');
    await expect(page.locator('.results')).toBeHidden();
  });
}
