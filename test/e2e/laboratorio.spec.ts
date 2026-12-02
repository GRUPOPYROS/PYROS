import {test,expect} from '@playwright/test';
test.beforeEach(async({context})=>{
  await context.route(/^https?:\/\//,route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
});
test('guarda dos pares distintos, recarga y recupera el anterior desde IndexedDB',async({page})=>{
  await page.goto('/');
  const a=page.getByLabel('Registro A',{exact:true}),b=page.getByLabel('Registro B',{exact:true});
  await expect(a).toHaveValue('FLEX-005');
  await page.getByRole('button',{name:'Guardar comparación'}).click();
  await expect(page.getByRole('status')).toContainText('guardada');
  await b.selectOption('SAFFIRE-V-2');
  await page.getByRole('button',{name:'Guardar comparación'}).click();
  await expect(page.getByRole('status')).toContainText('guardada');
  await page.reload();
  await expect(b).toHaveValue('SAFFIRE-V-2');
  await page.getByRole('button',{name:/Cuaderno/}).click();
  await page.getByRole('dialog').getByText('FLEX-005 / FLEX-006',{exact:true}).locator('../..').getByRole('button',{name:'Recuperar'}).click();
  await expect(a).toHaveValue('FLEX-005');await expect(b).toHaveValue('FLEX-006');
  await page.getByRole('button',{name:'Abrir fuente de FLEX-005'}).click();
  await expect(page.getByRole('dialog')).toContainText('tabla IX');
  const url=await page.getByRole('link',{name:'Ver página local'}).getAttribute('href');
  const source=await page.request.get(url!);
  expect(source.headers()['content-type']).toContain('text/html');
  expect(await source.text()).toContain('FLEX-005');
});
test('el jurado predice, revela cámaras sincronizadas, pausa y reinicia sin WebGL',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind:string,...args:unknown[]){
      if(kind.includes('webgl')) return null;
      return Reflect.apply(original,this,[kind,...args]);
    } as typeof original;
  });
  await page.goto('/');await page.getByRole('button',{name:/Modo jurado/}).click();
  const reveal=page.getByRole('button',{name:/Revelar comparación/});
  await expect(reveal).toBeDisabled();
  await page.getByRole('button',{name:'Más redondeada'}).click();await reveal.click();
  await expect(page.getByText('La llama pierde su punta.')).toBeVisible();
  const time=page.getByLabel('Tiempo de simulación');
  await expect.poll(async()=>parseFloat((await time.innerText()).replace(',','.'))).toBeGreaterThan(1);
  await page.getByRole('button',{name:'Pausar'}).click();
  const t=await time.innerText();await page.waitForTimeout(350);await expect(time).toHaveText(t);
  await expect(page.locator('canvas:visible')).toHaveCount(2);
  await expect(page.getByText('Sección 2D',{exact:false}).first()).toBeVisible();
  await page.getByRole('button',{name:'Reiniciar',exact:true}).click();await expect(time).toHaveText(/^0[.,]0 s$/);
  const overflows=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
  expect(overflows).toBe(false);
});
test('sin oxígeno ambas cámaras muestran «Sin llama» y al restaurarlo vuelve la medida',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Simulación',exact:true}).click();
  const oxygen=page.getByLabel('Oxígeno',{exact:true});
  await oxygen.fill('0');
  await expect(page.locator('.sim-telemetry.sim-out')).toHaveCount(2);
  await expect(page.getByRole('img',{name:/Sin llama en Tierra/})).toBeVisible();
  await oxygen.fill('21');
  await expect(page.locator('.sim-telemetry.sim-out')).toHaveCount(0);
  await expect(page.getByText('ALTO / ANCHO').first()).toBeVisible();
});
test('accesibilidad del laboratorio: unidades leídas, atajos visibles y movimiento reducido',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');await page.getByRole('button',{name:'Simulación',exact:true}).click();
  const time=page.getByLabel('Tiempo de simulación');
  const t=await time.innerText();await page.waitForTimeout(400);await expect(time).toHaveText(t);
  const toggle=page.getByRole('button',{name:'Reanudar'});
  await expect(toggle).toHaveAttribute('aria-keyshortcuts','Space');
  await expect(page.getByText(/Espacio.*pausa.*R.*reinicia/i)).toBeVisible();
  await expect(page.getByLabel('Oxígeno',{exact:true})).toHaveAttribute('aria-valuetext','21,0 %');
  await expect(page.getByLabel('Presión',{exact:true})).toHaveAttribute('aria-valuetext',/101,3 kPa/);
  await page.locator('body').click({position:{x:5,y:5}});
  await page.keyboard.press('Space');
  await expect(page.getByRole('button',{name:'Pausar'})).toBeVisible();
  const tiny=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.checkVisibility() && el.textContent?.trim() && parseFloat(getComputedStyle(el).fontSize)<11).map(el=>el.className||el.tagName));
  expect(tiny).toEqual([]);
});
test('el jurado ve las predicciones agrupadas',async({page})=>{
  await page.goto('/#jurado');
  await expect(page.getByRole('group',{name:'Predicciones'})).toBeVisible();
});
test('consulta evidencia local y explica una medición ausente',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'AI Scientist',exact:true}).click();
  await page.getByRole('button',{name:'¿Qué presión se registró?'}).click();
  await expect(page.getByText(/760 mmHg/).first()).toBeVisible();
  await page.getByRole('button',{name:'FLEX-005 · Fragmento'}).click();
  await expect(page.getByRole('dialog')).toContainText('FLEX-005');await page.keyboard.press('Escape');
  await page.getByLabel('Tu pregunta').fill('¿Cuál fue la temperatura máxima?');
  await page.getByRole('button',{name:'Consultar',exact:true}).click();
  await expect(page.locator('.response')).toContainText(/no hay evidencia suficiente/i);
});
test('RF-10/RF-12 · el ranking explica cada variable, excluye faltantes y no extrapola a la Luna',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Escenarios',exact:true}).click();
  const rows=page.locator('.rank-row');
  await expect(rows).toHaveCount(6);
  await expect(page.locator('.ranking-panel [data-evidence="RANKING"]')).toBeVisible();
  await expect(page.getByText(/no es una evaluación de riesgo/i).first()).toBeVisible();
  await expect(page.getByRole('button',{name:/^FLEX-005/})).toContainText('faltan datos');
  await page.getByRole('button',{name:/^FLEX-005/}).click();
  const flexFlow=page.locator('.breakdown tr',{hasText:'Flujo'});
  await expect(flexFlow).toContainText('no reportado');await expect(flexFlow).toContainText('excluida');
  await page.getByLabel('Plantilla').selectOption('LUNA-AIRE');
  const gravity=page.getByLabel('Gravedad (m/s²)');
  await expect(gravity.locator('xpath=ancestor::div[contains(@class,"param")]').locator('[data-evidence]')).toHaveText('DATO PUBLICADO');
  await expect(page.locator('.breakdown tr',{hasText:'Gravedad'})).toContainText('gravedad parcial');
  await gravity.fill('2');
  await expect(gravity.locator('xpath=ancestor::div[contains(@class,"param")]').locator('[data-evidence]')).toHaveText('SUPUESTO');
  for (const v of ['Oxígeno','Presión','Flujo','Gravedad']) await page.locator('.weight',{hasText:v}).locator('input').fill('0');
  await expect(page.getByRole('alert')).toContainText('Al menos un peso');
});
test('RF-11 · cada módulo muestra su etiqueta de origen',async({page})=>{
  await page.goto('/');
  await expect(page.locator('[data-evidence="DATO PUBLICADO"]').first()).toBeVisible();
  await page.getByRole('button',{name:'Simulación',exact:true}).click();
  await expect(page.locator('[data-evidence="RESULTADO DEL MODELO"]')).toBeVisible();
});
