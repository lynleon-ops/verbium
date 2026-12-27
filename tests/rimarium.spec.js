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

test('doble clic subraya la palabra y abre Rimarium sin alterar el poema', async ({page}) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  const poem='casa junto a la luna\nEl río duerme';
  await editor.fill(poem);
  const box=await editor.boundingBox();
  await page.mouse.dblclick(box.x+26,box.y+26);
  await expect(page.locator('.editor-mark-content mark')).toHaveText('casa');
  await expect(editor).toHaveValue(poem);
  await expect(page.locator('#rimarium-panel')).toBeVisible();
  const frame=page.frameLocator('#rimarium-frame');
  await expect(frame.locator('#palabra-input')).toHaveValue('casa');
  const card=frame.locator('#consonantes-grid .card').first();
  await expect(card).toBeVisible({timeout:20000});
  const word=await card.locator('.word').innerText();
  await card.click();
  await expect(editor).toHaveValue(word+' junto a la luna\nEl río duerme');
  await expect(page.locator('.editor-mark-content mark')).toHaveCount(0);
});

test('doble clic permite editar y evita una sustitución obsoleta', async ({page}) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  await editor.fill('casa junto al río');
  const box=await editor.boundingBox();
  await page.mouse.dblclick(box.x+26,box.y+26);
  const card=page.frameLocator('#rimarium-frame').locator('#consonantes-grid .card').first();
  await expect(card).toBeVisible({timeout:20000});
  await editor.fill('casa junto al mar');
  await expect(page.locator('.editor-mark-content mark')).toHaveCount(0);
  await card.click();
  await expect(editor).toHaveValue('casa junto al mar');
  await expect(page.locator('#rimarium-panel')).toBeHidden();
});

test('menú de rimas legible en panel estrecho', async ({page}) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  await editor.fill('casa');
  await editor.evaluate(e=>{e.focus();e.setSelectionRange(0,4);});
  await page.getByRole('button',{name:'Buscar rimas'}).click();
  const frame=page.frameLocator('#rimarium-frame');
  await expect(frame.locator('#consonantes-grid .card').first()).toBeVisible({timeout:20000});
  const tabs=frame.locator('.tabs .tab');
  await expect(tabs).toHaveCount(5);
  const positions=await tabs.evaluateAll(nodes=>nodes.map(node=>{
    const r=node.getBoundingClientRect();
    return {top:Math.round(r.top),left:r.left,right:r.right,client:node.clientWidth,scroll:node.scrollWidth};
  }));
  expect(positions[0].top).toBe(positions[2].top);
  expect(positions[3].top).toBe(positions[4].top);
  expect(positions[3].top).toBeGreaterThan(positions[0].top);
  for(const position of positions) expect(position.scroll).toBeLessThanOrEqual(position.client+1);
});

test('la rima aparece en la última columna con versos de distintas medidas', async ({page}) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  await editor.fill('La luna duerme tranquila\nLa cuna duerme tranquila');
  await page.getByRole('button',{name:'Analizar'}).click();
  const matrix=page.locator('.rhythm-matrix-table');
  await expect(matrix.locator('thead th')).toHaveCount(9);
  await expect(matrix.locator('tbody tr')).toHaveCount(2);
  await expect(matrix.locator('tbody tr').first().locator('td.rhyme-cell')).toContainText('A');
  await expect(matrix.locator('tbody tr').nth(1).locator('td.rhyme-cell')).toContainText('A');
  await editor.fill('La dulce primavera nos saluda\nLa luna duerme tranquila');
  await page.getByRole('button',{name:'Analizar'}).click();
  await expect(matrix.locator('thead th')).toHaveCount(12);
  await expect(matrix.locator('tbody tr').first().locator('td')).toHaveCount(12);
  await expect(matrix.locator('tbody tr').nth(1).locator('td')).toHaveCount(12);
  await expect(matrix.locator('tbody tr').nth(1).locator('td.rhyme-cell')).toContainText('—');
});

test('muestra rimas de familia y aproximadas relacionadas por verso', async ({page}) => {
  await page.goto('/');
  const editor=page.locator('.editor-box textarea');
  await editor.fill('cama\nlana\ncasa\nrama');
  await page.getByRole('button',{name:'Analizar'}).click();
  const rows=page.locator('.rhythm-matrix-table tbody tr');
  await expect(rows.nth(0).locator('.rhyme-cell')).toContainText('familia · verso 2');
  await expect(rows.nth(2).locator('.rhyme-cell')).toContainText('aproximada · verso 4');
  await expect(rows.nth(3).locator('.rhyme-cell')).toContainText('aproximada · verso 3');
});
