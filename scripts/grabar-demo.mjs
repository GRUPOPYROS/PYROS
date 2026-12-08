import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir, rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

// PYROS_URL permite grabar contra otro servidor local (p. ej. `vite preview --port 4174`).
const url=process.env.PYROS_URL??'http://127.0.0.1:4173';
const recording=resolve('evidencias/demo-recorrido.webm');
const staging=resolve('test-results/recording');
await mkdir(staging,{recursive:true});await mkdir('evidencias',{recursive:true});
let server,browser;
try {
  if (!(await fetch(url).catch(()=>null))?.ok) {
    server=spawn(process.execPath,[fileURLToPath(new URL('./servir.mjs',import.meta.url))],{stdio:'inherit'});
    for(let attempt=0;attempt<60;attempt++){
      if((await fetch(url).catch(()=>null))?.ok) break;
      await wait(200);
    }
  }
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,
    recordVideo:{dir:staging,size:{width:1440,height:900}}});
  const page=await context.newPage();
  const video=page.video();
  await page.goto(url+'/#comparador');
  await page.getByRole('button',{name:'Guardar comparación'}).waitFor();
  await page.evaluate(()=>document.fonts.ready);await wait(1600);
  await page.screenshot({path:'evidencias/escritorio.png',fullPage:true});
  await page.getByRole('button',{name:'Observaciones',exact:true}).click();await wait(2000);
  await page.getByRole('button',{name:'Abrir fuente de FLEX-005'}).click();await wait(3500);
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'Guardar comparación'}).click();
  await page.reload();await page.getByRole('button',{name:/Cuaderno/}).click();await wait(2000);
  await page.getByRole('button',{name:'Recuperar',exact:true}).click();await wait(1500);
  const modules=page.getByRole('navigation',{name:'Módulos'});
  await modules.getByRole('button',{name:'Análisis SI',exact:true}).click();
  await page.getByRole('heading',{name:'Comprende los hallazgos'}).waitFor();await wait(3000);
  await page.screenshot({path:'evidencias/analisis.png'});
  await modules.getByRole('button',{name:'Simulador',exact:true}).click();await wait(6500);
  await page.getByRole('button',{name:'Pausar',exact:true}).click();await wait(2200);
  await page.screenshot({path:'evidencias/simulador.png',fullPage:true});
  await page.goto(url+'/#ia');await page.getByRole('button',{name:'¿Qué observaron?'}).click();await wait(3300);
  await page.getByRole('button',{name:'FLEX-006 · Fragmento'}).click();await wait(2400);
  await context.close();
  await video.saveAs(recording);await video.delete();
  const tablet=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true});
  const ipad=await tablet.newPage();await ipad.goto(url);await ipad.evaluate(()=>document.fonts.ready);
  await ipad.screenshot({path:'evidencias/tablet-inicio.png',fullPage:true});
  await ipad.getByRole('navigation',{name:'Módulos'}).getByRole('button',{name:'Simulador',exact:true}).click();await wait(4300);
  await ipad.getByRole('button',{name:'Pausar',exact:true}).click();
  await ipad.screenshot({path:'evidencias/tablet-simulador.png',fullPage:true});await tablet.close();
  console.log('Vídeo y cinco capturas en evidencias/');
} finally {
  await browser?.close();server?.kill();await rm(staging,{recursive:true,force:true});
}
