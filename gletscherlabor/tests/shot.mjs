import chromium from '@sparticuz/chromium'; import puppeteer from 'puppeteer-core'; import fs from 'fs';
const [,, spec]=process.argv; const steps=JSON.parse(fs.readFileSync(spec,'utf8'));
const b=await puppeteer.launch({executablePath:await chromium.executablePath(),headless:'shell',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files','--disable-dev-shm-usage'],protocolTimeout:600000});
const p=await b.newPage(); await p.setViewport({width:steps.w||1440,height:steps.h||810,deviceScaleFactor:steps.dpr||1,hasTouch:!!steps.touch,isMobile:!!steps.touch});
p.on('console',m=>console.log('[c]',m.text().slice(0,1500))); p.on('pageerror',e=>console.log('[err]',e.message.slice(0,1500)));
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]); const t0=Date.now(); await p.goto('file://'+process.cwd()+'/index.html?test',{waitUntil:'domcontentloaded',timeout:60000});
try{ await p.waitForFunction('window.LAB',{timeout:steps.t||60000,polling:500}); }catch(e){ console.log('kein LAB', await p.evaluate(()=>document.getElementById('loadt')?.textContent)); }
console.log('bereit',Date.now()-t0,'ms');
for(const s of steps.s){ const t=Date.now(); try{ if(s.wait)await p.waitForFunction(s.wait,{timeout:60000,polling:400}); if(s.js){ const r=await p.evaluate(s.js); if(r!==undefined)console.log(JSON.stringify(r)); } if(s.shot){ await p.evaluate(()=>{ const L=window.LAB; Object.assign(L.cam,L.goal); L.S.camDirty=1; L.S.fly=0; L.R.dirty=true; L.tickState(0.001,1000); }); await p.screenshot({path:s.shot,type:'jpeg',quality:88}); } }catch(e){console.log('FEHLER',e.message.slice(0,600));} console.log((s.shot||s.n||'js')+' '+(Date.now()-t)+' ms'); }
await b.close();
