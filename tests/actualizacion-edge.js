// Prueba real file: → lanzador local → descarga verificada → recarga en Edge.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const p=await browser.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>console.error(e.message));
  p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  await p.goto(process.argv[2]);
  await p.waitForTimeout(750);
  await p.evaluate(()=>{closeModal();if(tourI>=0)tourEnd();help()});
  assert.equal(await p.evaluate(()=>diskVersion()),await p.evaluate(()=>APP_VERSION));
  assert.equal(await p.isChecked('#hUpdAuto'),false);
  const pid=await p.evaluate(()=>{state.name='Vivienda Santander';saveLocal();return state.pid});
  await p.click('#hUpd');
  await p.waitForSelector('#updateInfo:has-text("lista para usar")');
  assert.equal(await p.locator('#updateInfo a').count(),0);
  assert.equal(await p.innerText('#hUpd'),'Actualizar ahora');
  await p.evaluate(()=>{state.name+=' · Plano A';refreshUpdateSaveAction()});
  assert.equal(await p.innerText('#hUpd'),'Guardar y actualizar');
  await p.click('#hUpd');
  await p.waitForSelector('#appVer:has-text("v99.1.2")');
  assert.deepEqual(await p.evaluate(()=>[state.pid,state.name,autoUpdates()]),[pid,'Vivienda Santander · Plano A',false]);
  assert.equal(p.context().pages().length,1);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
