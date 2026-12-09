import {test,expect} from '@playwright/test';
test.beforeEach(async({context})=>{
  await context.route(/^https?:\/\//,route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
});
test('guarda dos pares distintos, recarga y recupera el anterior desde IndexedDB',async({page})=>{
  await page.goto('/#comparador');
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
test('el simulador conserva cámaras sincronizadas, pausa y reinicio sin WebGL',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind:string,...args:unknown[]){
      if(kind.includes('webgl')) return null;
      return Reflect.apply(original,this,[kind,...args]);
    } as typeof original;
  });
  await page.goto('/#jurado');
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
  await page.goto('/#comparador');await page.getByRole('button',{name:'Simulador',exact:true}).click();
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
  await page.goto('/#comparador');await page.getByRole('button',{name:'Simulador',exact:true}).click();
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
test('RF-42 · enlaces jurado abren el simulador normal',async({page})=>{
 await page.goto('/#jurado');
 await expect(page.getByRole('button',{name:/Revelar comparación/})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Cámaras 2D'})).toBeVisible();
 await expect(page.getByRole('img',{name:/Fotografía NASA de velas/})).toBeVisible();
 await expect(page.getByRole('link',{name:/GRC-1998-C-00485/})).toHaveAttribute('href',/science\.nasa\.gov/);
});
test('consulta evidencia local y explica una medición ausente',async({page})=>{
  await page.goto('/#ia');
  await page.getByRole('button',{name:'¿Qué presión se registró?'}).click();
  await expect(page.getByText(/760 mmHg/).first()).toBeVisible();
  await page.getByRole('button',{name:'FLEX-005 · Fragmento'}).click();
  await expect(page.getByRole('dialog')).toContainText('FLEX-005');await page.keyboard.press('Escape');
  await page.getByLabel('Tu pregunta').fill('¿Cuál fue la temperatura máxima?');
  await page.getByRole('button',{name:'Consultar',exact:true}).click();
  await expect(page.locator('.response')).toContainText(/no hay evidencia suficiente/i);
});
test('RF-10/RF-12 · el ranking explica cada variable, excluye faltantes y no extrapola a la Luna',async({page})=>{
  await page.goto('/#comparador');await page.goto('/#escenarios');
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
  await page.goto('/#comparador');
  await expect(page.locator('[data-evidence="DATO PUBLICADO"]').first()).toBeVisible();
  await page.getByRole('button',{name:'Simulador',exact:true}).click();
  await expect(page.locator('[data-evidence="RESULTADO DEL MODELO"]')).toBeVisible();
});
test('RF-09/RF-13 · filtra, compara tres corridas, guarda la sesión con cita, recarga, recupera y exporta',async({page})=>{
  await page.goto('/#comparador');await page.getByRole('button',{name:'Investigaciones',exact:true}).click();
  await page.getByLabel('O₂ mínimo').fill('22');
  await expect(page.locator('.run-list li')).toHaveCount(2);
  await page.getByLabel('O₂ mínimo').fill('abc');
  await expect(page.getByRole('alert')).toContainText('Rango inválido');
  await page.getByRole('button',{name:'Limpiar filtros'}).first().click();
  for (const id of ['SAFFIRE-I-1','SAFFIRE-III-1','FLEX-005']) await page.locator('.run-list label',{hasText:id}).locator('input').check();
  const table=page.locator('table.many');
  await expect(table.locator('thead th')).toHaveCount(5);
  await expect(table.locator('tr',{hasText:'Velocidad de aire'})).toContainText('no reportado');
  await expect(table.locator('tr',{hasText:'Presión'})).toContainText('kPa normalizados');
  await expect(page.locator('.warnings')).toContainText('no es un experimento controlado');
  await page.getByLabel('Título').fill('Flujo en Saffire');
  await page.getByLabel('Nota del estudiante').fill('Cambia el flujo y la longitud de llama.');
  await page.locator('.cites label',{hasText:'Saffire'}).first().locator('input').check();
  await page.getByRole('button',{name:'Guardar sesión'}).click();
  await expect(page.getByRole('status')).toContainText('guardada');
  await page.reload();await page.getByRole('button',{name:'Investigaciones',exact:true}).click();
  await expect(page.locator('.session-list li',{hasText:'Flujo en Saffire'})).toContainText('Cambia el flujo');
  await page.locator('.session-list li',{hasText:'Flujo en Saffire'}).getByRole('button',{name:'Recuperar'}).click();
  await expect(page.locator('table.many thead th')).toHaveCount(5);
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Exportar JSON'}).click()]);
  const json=JSON.parse(await (await import('node:fs/promises')).readFile(await download.path(),'utf8'));
  expect(json.format).toBe('pyros-cuaderno');
  expect(json.sessions[0].citations[0].url).toMatch(/^https:\/\/ntrs\.nasa\.gov\//);
});
test('RF-13 · un escenario editado se guarda en el cuaderno y aparece en el explorador',async({page})=>{
  await page.goto('/#comparador');await page.goto('/#escenarios');
  await page.getByLabel('Nota sobre este escenario').fill('Comparar con FM2 cuando haya datos.');
  await page.getByRole('button',{name:'Guardar en cuaderno'}).click();
  await expect(page.locator('.scenario-panel [role=status]')).toContainText('guardados en el cuaderno');
  await page.getByRole('button',{name:'Investigaciones',exact:true}).click();
  await expect(page.locator('.session-list li',{hasText:'Cabina tipo ISS'})).toContainText('escenario');
});
test('v2 · sin servidor: AI Scientist usa la recuperación local, Datos PSI muestra la cobertura y Cuenta avisa sin fallar',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#comparador');
  await page.goto('/#ia');
  await expect(page.getByText(/Modo sin servidor: recuperación local de v1/)).toBeVisible();
  await page.getByRole('button',{name:'¿Qué presión se registró?'}).click();
  await expect(page.locator('.response')).toContainText('760');
  await page.goto('/#datos');
  await expect(page.getByRole('heading',{name:'Datos PSI',level:1})).toBeVisible();
  await expect(page.getByText(/12 programas y 19 investigaciones/)).toBeVisible();
  await expect(page.getByRole('heading',{name:/^FLEX /})).toBeVisible();
  await page.goto('/#cuenta');
  await expect(page.getByText(/funciona sin servidor: las cuentas no están disponibles/)).toBeVisible();
  await page.goto('/#escenarios');
  await expect(page.getByText(/Esta copia funciona sin servidor/)).toBeVisible();
  await expect(page.getByText(/Estimación de riesgo no disponible/)).toBeVisible();
  expect(errors).toEqual([]);
});
test('RF-25 · el laboratorio 3D declara su modo, cambia a la Luna como escenario exploratorio y cita la gravedad',async({page})=>{
  test.slow(); // WebGL por software (SwiftShader) en paralelo puede superar 45 s bajo carga
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#comparador');await page.getByRole('button',{name:'Simulador',exact:true}).click();
  await page.getByRole('button',{name:'Laboratorio 3D'}).click();
  const lab=page.locator('.lab3d');
  // Con WebGL por software, montar la escena (compilar sombreadores) ocupa el hilo principal varios segundos.
  await expect(lab.locator('.modes')).toContainText('Visualización de datos experimentales',{timeout:20_000});
  await expect(lab.locator('.modes')).toContainText('Simulación física validada: no disponible');
  await expect(lab.locator('.scene3d-canvas canvas')).toHaveCount(1);
  await expect(lab.getByRole('img',{name:/Órbita baja \(ISS\).*gota a escala real de 1,92 mm/})).toBeVisible();
  await lab.getByLabel('Entorno').selectOption('luna');
  await expect(lab.locator('.modes')).toContainText('Escenario exploratorio');
  await expect(lab.getByRole('group',{name:'Telemetría'})).toContainText('Gravedad: 1,6 m/s²');
  await expect(lab.getByRole('row',{name:/Gravedad/})).toContainText('NASA Planetary Fact Sheet - Metric');
  await expect(lab.getByRole('img',{name:/Luna, hábitat esquemático/})).toBeVisible();
  await expect(lab.getByRole('row',{name:/Flujo de aire/})).toContainText('no reportado');
  await lab.getByRole('button',{name:'Restaurar FLEX-005'}).click();
  await expect(lab.locator('.modes')).toContainText('Visualización de datos experimentales');
  expect(errors).toEqual([]);
});
test('RF-30 · el laboratorio 3D dibuja un laboratorio completo con la llama en volumen, la ley d² publicada y equipo rotulado',async({page})=>{
  test.slow(); // WebGL por software (SwiftShader)
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#comparador');await page.getByRole('button',{name:'Simulador',exact:true}).click();
  await page.getByRole('button',{name:'Laboratorio 3D'}).click();
  const lab=page.locator('.lab3d');
  await expect(lab.getByRole('img',{name:/laboratorio completo.*cámara de combustión.*Llama en volumen del motor educativo/})).toBeVisible({timeout:20_000});
  await expect(lab.locator('.scene3d-hud')).toHaveText(/t = \d+,\d s · d = \d,\d\d mm/);
  // RF-11 · La llama y la lectura de telemetría salen del motor educativo: llevan RESULTADO DEL MODELO.
  await expect(lab.getByRole('group',{name:'Telemetría'}).locator('[data-evidence="RESULTADO DEL MODELO"]')).toBeVisible();
  await expect(lab.locator('.legend3d [data-evidence="RESULTADO DEL MODELO"]')).toBeVisible();
  await expect(lab.locator('.legend3d')).toContainText('ley d² con la tasa publicada de 0,48 mm²/s');
  await expect(lab.locator('.legend3d')).toContainText('el catálogo publica 6,34 s');
  await expect(lab.locator('.legend3d')).toContainText('el catálogo no reporta el tamaño de la llama');
  // RF-25 · La tabla de FLEX (PSI-69) está ingerida: el aviso remite a sus gráficas en Análisis SI.
  await expect(lab).toContainText('tablas experimentales PSI ingeridas de FLEX (PSI-69) se grafican en Análisis SI');
  await lab.getByText(/Equipo y sensores \(\d+\)/).click();
  await expect(lab.getByText(/Cámara de combustión con ventanas\./)).toBeVisible();
  await lab.getByRole('button',{name:'Pausar'}).click();
  await expect(lab.getByRole('button',{name:'Reanudar'})).toHaveAttribute('aria-pressed','true');
  const frozen=await lab.locator('.scene3d-hud').textContent();
  await page.waitForTimeout(400);
  await expect(lab.locator('.scene3d-hud')).toHaveText(frozen ?? '');
  await lab.getByRole('button',{name:'Muestra'}).click();
  await lab.getByLabel('Partir de').selectOption('run:SAFFIRE-V-2');
  await expect(lab.getByRole('img',{name:/túnel de flujo con muestra a escala real de 41 × 50 cm/})).toBeVisible();
  await expect(lab.locator('.legend3d')).toContainText('longitud de llama estable publicada: 10 cm');
  await expect(lab.locator('.legend3d')).toContainText('no reporta la velocidad de propagación');
  expect(errors).toEqual([]);
});
test('RF-31 · los controles del laboratorio 3D están en un HUD dentro de la escena y «Cámara de vídeo» mira por el objetivo',async({page})=>{
  test.slow(); // WebGL por software (SwiftShader)
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#comparador');await page.getByRole('button',{name:'Simulador',exact:true}).click();
  await page.getByRole('button',{name:'Laboratorio 3D'}).click();
  const lab=page.locator('.lab3d');
  await expect(lab.getByRole('img',{name:/laboratorio completo/})).toBeVisible({timeout:20_000});
  // Los cuatro paneles del HUD empiezan dentro del marco de la escena; la consola entera cabe en él y, si su
  // contenido es más alto, se desplaza dentro de su columna (RNF-16).
  const stage=(await lab.locator('.scene3d-stage').boundingBox())!;
  const inside=(b:{x:number;y:number;width:number;height:number},full:boolean)=>b.x>=stage.x&&b.y>=stage.y&&b.x+b.width<=stage.x+stage.width+1&&(!full||b.y+b.height<=stage.y+stage.height+1);
  expect(inside((await lab.locator('.scene3d-stage > .hud').boundingBox())!,true),'consola').toBe(true);
  for (const name of ['Misión','Parámetros','Telemetría','Vista']) {
    const box=(await lab.getByRole('group',{name}).boundingBox())!;
    expect(inside(box,name==='Vista'),name).toBe(true);
  }
  const video=lab.getByRole('button',{name:'Cámara de vídeo'});
  await video.click();
  await expect(video).toHaveAttribute('aria-pressed','true');
  await expect(lab.locator('.hud-visor')).toContainText('REC · CAM 1');
  await expect(lab.getByRole('button',{name:'Cámara de combustión'})).toHaveAttribute('aria-pressed','false');
  // Deslizador por teclado y valor exacto: la llama cambia sin salir del laboratorio ni de la vista.
  const slider=lab.getByRole('slider',{name:'Oxígeno (%)'});
  await slider.focus();await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext','21,5 %');
  await expect(lab.locator('.modes')).toContainText('Escenario exploratorio');
  await lab.getByLabel('Oxígeno (%), valor exacto').fill('30');
  await expect(lab.getByRole('group',{name:'Parámetros'}).locator('output').first()).toHaveText('30 %');
  await expect(video).toHaveAttribute('aria-pressed','true');
  await expect(lab.getByRole('row',{name:/Oxígeno/})).toContainText('30 %');
  await lab.getByLabel('Entorno').selectOption('marte');
  await expect(lab.getByRole('group',{name:'Telemetría'})).toContainText('Gravedad: 3,7');
  await expect(lab.locator('.scene3d-hud')).toHaveText(/t = \d+,\d s/);
  expect(errors).toEqual([]);
});
test('RNF-16 · el HUD del laboratorio 3D no tapa la escena: consola al lado en escritorio y debajo en móvil',async({page})=>{
  test.slow(); // WebGL por software (SwiftShader)
  type Box={x:number;y:number;width:number;height:number};
  const apart=(a:Box,b:Box)=>a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1;
  for (const [width,height] of [[1440,900],[390,844]]) {
    await page.setViewportSize({width,height});
    await page.goto('/#laboratorio-3d');
    const lab=page.locator('.lab3d');
    await expect(lab.locator('.scene3d-canvas canvas')).toBeVisible({timeout:20_000});
    const screen=(await lab.locator('.scene3d-canvas').boundingBox())!;
    for (const name of ['Misión','Parámetros','Telemetría','Vista']) {
      const box=(await lab.getByRole('group',{name}).boundingBox())!;
      expect(apart(screen,box),`${width} px · ${name} no tapa la escena`).toBe(true);
    }
    const hud=(await lab.locator('.scene3d-stage > .hud').boundingBox())!;
    if (width>=1024) {
      expect(hud.x,'la consola va al lado').toBeGreaterThanOrEqual(screen.x+screen.width-1);
      expect(hud.height,'la consola no es más alta que la escena').toBeLessThanOrEqual(screen.height+1);
    } else expect(hud.y,'la consola baja bajo la escena').toBeGreaterThanOrEqual(screen.y+screen.height-1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width} px sin desplazamiento horizontal`).toBe(true);
  }
  // Los controles siguen operativos desde la consola.
  await page.getByLabel('Oxígeno (%), valor exacto').fill('19');
  await expect(page.getByRole('group',{name:'Parámetros'}).locator('output').first()).toHaveText('19 %');
});
test('RF-25 · sin WebGL el laboratorio 3D muestra la tabla de parámetros y el aviso de respaldo',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind:string,...args:unknown[]){
      if(kind.includes('webgl')) return null;
      return Reflect.apply(original,this,[kind,...args]);
    } as typeof original;
  });
  await page.goto('/#comparador');await page.getByRole('button',{name:'Simulador',exact:true}).click();
  await page.getByRole('button',{name:'Laboratorio 3D'}).click();
  await expect(page.getByRole('status').filter({hasText:'no ofrece WebGL'})).toBeVisible();
  await expect(page.locator('.lab3d canvas')).toHaveCount(0);
  await expect(page.getByRole('row',{name:/Oxígeno/})).toContainText('DATO PUBLICADO');
  await expect(page.getByRole('group',{name:'Parámetros'})).toBeVisible();
  // RF-11 · Sin WebGL la leyenda sigue declarando que la llama es RESULTADO DEL MODELO.
  await expect(page.locator('.legend3d [data-evidence="RESULTADO DEL MODELO"]')).toBeVisible();
});
test('RF-28 · el tema sigue al sistema, se fija a mano desde Preferencias y se conserva al recargar',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto('/#comparador');
  const bg=()=>page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe('rgb(16, 18, 21)');
  await page.emulateMedia({colorScheme:'light'});
  expect(await bg()).toBe('rgb(244, 248, 250)');
  await page.getByRole('button',{name:'Preferencias: tema y Pyro'}).click();
  const prefs=page.getByRole('dialog',{name:'Preferencias'});
  await prefs.getByLabel('Oscuro').check();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await bg()).toBe('rgb(16, 18, 21)');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByRole('button',{name:'Preferencias: tema y Pyro'}).click();
  await prefs.getByLabel('Según el sistema').check();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme',/./);
  expect(await bg()).toBe('rgb(244, 248, 250)');
});
test('RF-29 y RF-52 · Pyro ofrece la ayuda de cada pantalla una vez, sin voz ni botones, se cierra sola y se oculta desde Preferencias',async({page})=>{
  await page.addInitScript(()=>{
    const w=window as unknown as {__voz:string[]};w.__voz=[];
    Object.defineProperty(window,'speechSynthesis',{value:{speak:(u:{text:string})=>w.__voz.push(u.text),cancel:()=>{}},configurable:true});
  });
  await page.goto('/#comparador');
  const pyro=page.getByRole('complementary',{name:'Pyro, ayudante'});
  const bubble=pyro.locator('.pyro-bubble');
  await expect(bubble).toContainText('Elige una corrida en A y otra en B');
  await expect(bubble.getByRole('button')).toHaveCount(0);
  // La animación está activa por defecto (RF-52).
  await expect(pyro).not.toHaveClass(/is-still/);
  // La burbuja desaparece sola a los 4 s y no se repite al recargar.
  await expect(bubble).toHaveCount(0,{timeout:6000});
  await page.reload();
  await expect(pyro.getByRole('button',{name:'Abrir el chat de Pyro'})).toBeVisible();
  await expect(bubble).toHaveCount(0);
  await page.goto('/#escenarios');
  await expect(bubble).toContainText('no riesgo');
  // Pulsar a Pyro abre su chat (RF-43); la ayuda de la pantalla es el primer mensaje.
  await pyro.getByRole('button',{name:'Abrir el chat de Pyro'}).click();
  await expect(pyro.getByRole('dialog',{name:'Pyro'})).toContainText('no riesgo');
  for(const name of [/voz alta/i,/Sin animación/i,/Ocultar a Pyro/i]) await expect(pyro.getByRole('button',{name})).toHaveCount(0);
  expect(await page.evaluate(()=>(window as unknown as {__voz:string[]}).__voz)).toEqual([]);
  await pyro.getByRole('button',{name:'Cerrar el chat de Pyro'}).click();
  const prefs=page.getByRole('dialog',{name:'Preferencias'});
  await page.getByRole('button',{name:'Preferencias: tema y Pyro'}).click();
  await expect(prefs.getByLabel('Animación de Pyro')).toBeChecked();
  await prefs.getByLabel('Animación de Pyro').uncheck();
  await expect(pyro).toHaveClass(/is-still/);
  await prefs.getByLabel('Mostrar a Pyro').uncheck();
  await expect(pyro).toHaveCount(0);
  await prefs.getByLabel('Mostrar a Pyro').check();
  await expect(pyro.getByRole('button',{name:/Pyro/})).toBeVisible();
});
