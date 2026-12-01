/** Compara latencia de despacho y tiempo total en Chromium con el motor de PYROS. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { cpus, arch, platform, release } from 'node:os';
import { writeFile } from 'node:fs/promises';

const server = await createServer({
  configFile: false,
  server: {host: '127.0.0.1', port: 0},
  plugins: [{name:'bench-page', configureServer(s) {
    s.middlewares.use('/__bench', (_request,response)=>{
      response.setHeader('Content-Type','text/html; charset=utf-8');
      response.end('<!doctype html><title>PYROS | Medición del motor</title>');
    });
  }}],
});
let browser;
try {
  await server.listen();
  const executablePath=process.env.PYROS_BROWSER || undefined;
  browser=await chromium.launch({executablePath});
  const page=await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]+'__bench');
  const results=await page.evaluate(async()=>{
    const {DEFAULT_CONDITIONS,gravity,samplePair}=await import('/src/sim-engine/model.ts');
    const worker=new Worker('/src/sim-engine/engine.worker.ts',{type:'module'});
    const oneOnWorker=tick=>new Promise((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data);
      worker.onerror=e=>reject(new Error(e.message));
      worker.postMessage({conditions:DEFAULT_CONDITIONS,left:gravity.earth,right:gravity.space,tick});
    });
    const firstTick=45, frames=24;
    const output=[];
    async function run(mode){
      const start=performance.now();
      const timer=new Promise(resolve=>setTimeout(()=>resolve(performance.now()-start),0));
      let signature=0;
      for(let tick=firstTick;tick<firstTick+frames;tick++){
        const pair=mode==='worker'?await oneOnWorker(tick):samplePair(DEFAULT_CONDITIONS,gravity.earth,gravity.space,tick);
        signature+=pair.left.width*pair.right.height + pair.tick;
      }
      const totalMs=performance.now()-start;
      return {mode,timerMs:await timer,totalMs,signature};
    }
    try{
      await run('main');await run('worker');
      for(let i=0;i<5;i++){
        const order=i%2?['worker','main']:['main','worker'];
        for(const mode of order)output.push(await run(mode));
      }
      return {frames,firstTick,rounds:5,output};
    } finally {worker.terminate();}
  });
  const signatures=new Set(results.output.map(r=>r.signature));
  if(signatures.size!==1)throw new Error('La firma de los dos motores difiere.');
  const report={browser:browser.version(),platform:platform()+' '+release()+' '+arch(),cpu:cpus()[0]?.model,node:process.version,...results};
  for(const mode of ['main','worker']){
    const rows=results.output.filter(r=>r.mode===mode);
    const median=k=>[...rows].sort((a,b)=>a[k]-b[k])[Math.floor(rows.length/2)][k];
    report[mode]={medianTimerMs:median('timerMs'),medianTotalMs:median('totalMs')};
  }
  const json=JSON.stringify(report,null,2)+'\n';
  if(process.argv[2]) await writeFile(process.argv[2],json,'utf8');
  process.stdout.write(json);
} finally {
  await browser?.close();
  await server.close();
}
