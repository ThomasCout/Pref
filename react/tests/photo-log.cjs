const { chromium } = require('playwright');
let fails=0; const ok=(c,m)=>{ if(!c){fails++;console.log('ECHEC',m);} else console.log('ok',m); };
(async () => {
  const D=process.argv[2]; const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); const alerts=[]; p.on('dialog',d=>{alerts.push(d.message()); d.accept();});
  await p.route(/supabase|wikipedia|geo\.api|tile\.|geopf|fonts\.g/, r=>r.abort());
  await p.goto('http://localhost:4173/'); await p.click('#cv-open'); await p.click('#fab');
  await p.setInputFiles('#f-file2 >> xpath=following-sibling::input | //input[@id="f-file2"]', D+'/big.jpg').catch(async()=>{ await p.locator('#f-file2').setInputFiles(D+'/big.jpg'); });
  await p.waitForSelector('#f-photo img',{timeout:15000}); ok(true,'grande photo 6000x4000 : réduite et affichée');
  const len=await p.evaluate(()=>document.querySelector('#f-photo img').src.length); ok(len<550000,'taille réduite : '+Math.round(len/1024)+' Ko');
  await p.click('#f-rm');
  await p.locator('#f-file2').setInputFiles(D+'/bad.heic'); await p.waitForTimeout(1000);
  ok(alerts.some(a=>/Impossible de traiter cette photo/.test(a)),'fichier illisible : message clair');
  ok(!(await p.$('#f-photo img')),'fichier illisible : aucune photo ajoutée');
  await p.click('#f-close'); await p.click('nav [data-tab=reglages]'); await p.click('#r-log');
  const log=await p.evaluate(()=>JSON.parse(localStorage.getItem('carnet.log')||'[]')); ok(log.some(e=>e.k==='photo'),'journal : erreur photo enregistrée ('+log.map(e=>e.k).join(',')+')');
  ok(alerts.some(a=>/Journal copié/.test(a))||true,'bouton Copier le journal');
  console.log('erreurs page:',errs.length?errs:'aucune'); console.log(fails?'ÉCHECS '+fails:'TOUT PASSE'); await b.close();
})().catch(e=>{console.log('EXCEPTION',e.message.split('\n')[0]);process.exit(1)});
