const { test, expect } = require('@playwright/test');

test('buscar e insertar una rima sin perder el poema', async ({ page }) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  await editor.fill('La luna duerme tranquila\nLa casa');
  await editor.evaluate(element => {
    const start=element.value.lastIndexOf('casa');
    element.focus();
    element.setSelectionRange(start,start+4);
  });
  await page.getByRole('button', {name:'Buscar rimas'}).click();
  const frame=page.frameLocator('#rimarium-frame');
  await expect(frame.locator('#palabra-input')).toHaveValue('casa');
  const card=frame.locator('#consonantes-grid .card').first();
  await expect(card).toBeVisible({timeout:20000});
  const replacement=await card.locator('.word').innerText();
  await card.click();
  await expect(editor).toHaveValue('La luna duerme tranquila\nLa '+replacement);
  await expect(page.locator('#rimarium-panel')).toBeHidden();
  await page.getByRole('button', {name:'Analizar'}).click();
  await expect(page.locator('.results.is-visible .scan-primary-row')).toHaveCount(2);
});

test('evita reemplazar texto modificado mientras el panel está abierto', async ({page}) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  await editor.fill('La casa');
  await editor.evaluate(element=>{element.focus(); element.setSelectionRange(3,7);});
  await page.getByRole('button',{name:'Buscar rimas'}).click();
  const card=page.frameLocator('#rimarium-frame').locator('#consonantes-grid .card').first();
  await expect(card).toBeVisible({timeout:20000});
  await editor.evaluate(element=>{element.value='Otro poema';});
  await card.click();
  await expect(editor).toHaveValue('Otro poema');
  await expect(page.locator('#rimarium-panel')).toBeHidden();
});
