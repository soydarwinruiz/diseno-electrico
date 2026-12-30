// Pruebas automáticas del programa. Uso:  cd tests && npm install && npx playwright install chromium && npm test
// Cada prueba abre el programa en Chromium (sin pantalla) y comprueba un comportamiento con assert.
const {chromium}=require('playwright');
const assert=require('assert/strict');
const fs=require('fs'),path=require('path'),os=require('os');
const APP='file://'+path.resolve(__dirname,'../app/DisenoElectrico.html');
const TMP=fs.mkdtempSync(path.join(os.tmpdir(),'de-pruebas-'));
const pruebas=[];const prueba=(n,f)=>pruebas.push({n,f});

async function abrir(browser,{sample=true}={}){
 const ctx=await browser.newContext({viewport:{width:1440,height:860},acceptDownloads:true});const p=await ctx.newPage();
 p.errores=[];p.on('pageerror',e=>p.errores.push(e.message));
 p.on('dialog',d=>d.accept(d.type()==='prompt'?'12':undefined));
 await p.route('https://api.github.com/**',r=>r.abort());
 await p.goto(APP);await p.waitForFunction(()=>typeof state==='object'&&typeof render==='function');
 // El temporizador de bienvenida empieza después del primer frame; en CI puede tardar más de 500 ms.
 await p.locator('#continueDesign').waitFor({state:'visible',timeout:30000});
 await p.click('#continueDesign');
 await p.evaluate(s=>{closeModal();if(tourI>=0)tourEnd();settings.autoSw=false;if(s){buildSample();state.pid=uid();changed()}},sample);
 return p}

// ---------------------------------------------------------------- tablero y canalización
prueba('2.7.1 · trasladar una toma de C2 a C7 cambia las conexiones y se deshace',async b=>{
 const p=await abrir(b);
 const info=await p.evaluate(()=>{
  const d=state.devices.find(d=>d.c===state.circuits[1].id&&isOutlet(d));
  d.plug=6;sel=new Set(['d:'+d.id]);sideTab='prop';changed();
  return {id:d.id,target:state.circuits[6].id,original:ser()};
 });
 await p.selectOption('#dC',info.target);
 const r=await p.evaluate(({id})=>{
  const from=state.circuits[1],to=state.circuits[6],sim=simulate();
  const counts=loadTable().rows;
  const off=c=>{c.on=false;const on=simulate().dev[id].on;c.on=true;return on};
  const result=[counts[1].to,counts[6].to,sim.amps[to.id],off(to),off(from),check().some(x=>x.l==='error')];
  undo();
  return {result,restored:ser()};
 },info);
 assert.deepEqual(r.result,[7,9,10,false,true,false]);
 assert.equal(r.restored,info.original);
 assert.ok(await p.evaluate(({id,target})=>{
  const d=dev(id);wiresAt(id,'F')[0].fixedColor=true;
  const before=ser();assignDevices([d],target);
  if(before!==ser())return false;
  d.c=target;
  return check().some(i=>i.ref==='d:'+id&&i.l==='error'&&i.m.includes('C2')&&i.m.includes('C7'));
 },info));
 return p;
});
prueba('2.7.1 · sobrecarga con el multímetro y tensión indeterminada',async b=>{
 const p=await abrir(b);
 const data=await p.evaluate(()=>{
  setMode('meter');changeGrid('A');
  const panel=getPanel(),pair=state.circuits.find(c=>c.poles===2);
  meterP={r:{d:panel.id,t:'C'+pair.id+'a'},b:{d:panel.id,t:'C'+pair.id+'b'}};
  const unavailable=meterRead().v;
  changeGrid('normal');
  const c=state.circuits[1];
  state.devices.filter(d=>d.c===c.id&&isOutlet(d)).slice(0,4).forEach(d=>d.plug=6);
  changed();return [unavailable,simRes.amps[c.id],c.breaker];
 });
 assert.deepEqual(data,[null,40,20]);
 await p.waitForFunction(()=>mode==='meter'&&state.circuits[1].tripped,null,{timeout:6500});
 assert.ok(await p.evaluate(()=>!JSON.parse(ser()).circuits[1].tripped));
 return p;
});
prueba('2.7.1 · caída de tensión por calibre de ida y retorno',async b=>{
 const p=await abrir(b);
 const v=await p.evaluate(()=>{
  const c=state.circuits[1],first=vdrops()[c.id],ws=first.route.map(wireById);
  const bigger=GAUGES[GAUGES.indexOf(c.gauge)+1];if(!bigger)throw new Error('El ejemplo no deja calibre superior para la prueba');
  ws.filter(w=>w.role==='fase').forEach(w=>w.gauge=bigger);
  const second=vdrops()[c.id];
  ws.filter(w=>w.role==='neutro').forEach(w=>w.gauge=bigger);
  return [first.vd,second.vd,vdrops()[c.id].vd];
 });
 assert.ok(v[0]>v[1]&&v[1]>v[2],JSON.stringify(v));
 return p;
});
prueba('2.7.1 · las canalizaciones incluyen diagonales y agrupan sentidos opuestos',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(()=>{
  const runs=conduits();
  const gap=Math.abs(runs.reduce((n,r)=>n+r.ws.length*r.len,0)-state.wires.reduce((n,w)=>n+wireLen(w)/100,0));
  const a={id:'da',type:'derivacion',x:0,y:0},b={id:'db',type:'derivacion',x:300,y:400};
  state.devices.push(a,b);
  const wire={id:'w1',a:{d:a.id,t:'J'},b:{d:b.id,t:'J'},gauge:'12',pts:[]};
  state.wires=[wire,{...wire,id:'w2',a:wire.b,b:wire.a}];
  const diagonal=conduits();
  return [gap,diagonal.length,diagonal[0]?.len,diagonal[0]?.ws.length,conduitSVG().includes('NaN')];
 });
 assert.ok(result[0]<1e-6);
 assert.deepEqual(result.slice(1),[1,5,2,false]);
 return p;
});
prueba('2.7.1 · pago de un taco al completar su ficha y reabrir',async b=>{
 const p=await abrir(b);
 await p.click('[data-tab=cost]');
 await p.check('[data-bk="Taco sencillo 1P 15 A"]');
 await p.fill('[data-rk="Taco sencillo 1P 15 A"]','85000');await p.keyboard.press('Tab');
 await p.click('[data-tab=panel]');
 await p.locator('[data-details] summary').first().click();
 await p.locator('[data-f=interruptKA]').first().selectOption('6');
 await p.reload();await p.waitForFunction(()=>typeof budgetRows==='function');
 const result=await p.evaluate(()=>{
  const rows=budgetRows();
  return [budgetTotals(rows).paid,rows.find(r=>r.bought).k];
 });
 assert.equal(result[0],85000);assert.match(result[1],/6 kA/);
 return p;
});
prueba('2.7.1 · un toque en un taco pequeño amplía antes de accionarlo',async b=>{
 const p=await abrir(b);
 await p.setViewportSize({width:390,height:844});await p.locator('#cv').focus();await p.keyboard.press('t');
 const taco=p.locator('#gridArt [data-pb]').first();
 await taco.click();
 assert.ok(await p.evaluate(()=>state.circuits[0].on));
 assert.ok((await taco.boundingBox()).height>=44);
 await taco.click();
 assert.equal(await p.evaluate(()=>state.circuits[0].on),false);
 await p.click('[data-zoom="0"]');
 await p.click('#gridFocus');
 assert.ok((await taco.boundingBox()).height>=44);
 return p;
});

const SESSION='#de=47500.'+'9'.repeat(64);
// En file: se reemplaza una copia temporal como lo hace el lanzador.
// Al probar desde un servidor de desarrollo, Playwright simula el mismo cambio.
async function simulatedDownload(p){
 const original=fs.readFileSync(path.resolve(__dirname,'../app/DisenoElectrico.html'),'utf8');
 const next=original.replace(/const APP_VERSION='[\d.]+'/,"const APP_VERSION='99.1.2'");
 if(p.url().startsWith('file:')){
  const file=path.join(fs.mkdtempSync(path.join(TMP,'update-')),'DisenoElectrico.html');
  fs.writeFileSync(file,original);
  const {search,hash}=new URL(p.url());
  await p.goto(require('node:url').pathToFileURL(file).href+search+hash);
  await p.waitForTimeout(650);
  await p.evaluate(()=>{closeModal();if(tourI>=0)tourEnd()});
  fs.writeFileSync(file,next);
 }else{
  await p.route('**/DisenoElectrico.html?*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:next}));
 }
}
async function updatePage(b,auto,respond){
 const p=await b.newPage({viewport:{width:1280,height:800}});p.errores=[];
 p.on('pageerror',e=>p.errores.push(e.message));
 await p.route('https://api.github.com/**',r=>{p.errores.push('consulta duplicada');return r.abort()});
 await p.route('http://127.0.0.1:47500/**',async r=>{
  const req=r.request();
  if(req.method()!=='POST'||req.headers()['x-de-session']!=='9'.repeat(64))p.errores.push('sesión incorrecta');
  await r.fulfill({json:respond(new URL(req.url()).pathname)});
 });
 await p.goto(APP+'?exe=1&auto='+auto+SESSION);
 await p.waitForTimeout(650);
 await p.evaluate(()=>{closeModal();if(tourI>=0)tourEnd()});
 return p;
}
prueba('Actualizaciones de Windows · manual sin activar las automáticas, reintento y preferencias',async b=>{
 let auto=false,tries=0;
 const p=await updatePage(b,false,path=>{
  if(path==='/enable'||path==='/disable')auto=path==='/enable';
  if(path==='/check'&&++tries===1)return {phase:'error',message:'Compruebe la conexión',auto};
  return {phase:tries?'current':'idle',auto};
 });
 assert.equal(tries,0);
 await p.evaluate(()=>help());
 assert.match(await p.innerText('#hUpdStatus'),/Desactivadas/);
 await p.click('#hUpd');
 await p.waitForSelector('#updateInfo:has-text("Compruebe la conexión")');
 assert.equal(auto,false);
 await p.click('#hUpd');
 await p.waitForSelector('#updateInfo:has-text("última versión")');
 assert.equal(tries,2);
 assert.equal(auto,false);
 await p.check('#hUpdAuto');
 await p.waitForFunction(()=>document.querySelector('#hUpdStatus').textContent.endsWith('Activadas')&&!document.querySelector('#hUpdAuto').disabled);
 assert.equal(auto,true);
 await p.uncheck('#hUpdAuto');
 await p.waitForSelector('#hUpdStatus:has-text("Desactivadas")');
 assert.equal(auto,false);
 assert.equal(await p.locator('#modalBox a[href*="releases"]').count(),0);
 return p;
});
prueba('Actualizaciones de Windows · progreso, más tarde y protección del proyecto sin guardar',async b=>{
 let n=0;
 const p=await updatePage(b,true,()=>({auto:true,version:'99.1.2',phase:++n<3?'downloading':'ready',notes:'- Mejoras <img src="x">'}));
 await p.evaluate(()=>help());
 assert.ok(await p.isVisible('#updateInfo progress'));
 await p.evaluate(()=>closeModal());
 await p.waitForSelector('#ubApply',{timeout:5500});
 assert.equal(await p.locator('#updBar a, #updBar img').count(),0);
 await p.click('#ubL');
 assert.equal(await p.isVisible('#updBar'),false);
 await p.evaluate(()=>{state.name='Cambios sin guardar durante la descarga';help();Storage.prototype.setItem=()=>{throw Error('cuota')}});
 await p.click('#hUpd');
 assert.match(await p.innerText('#toast'),/No se pudo guardar/);
 assert.ok(!p.url().includes('actualizado='));
 assert.equal(await p.evaluate(()=>autoUpdates()),true);
 return p;
});
prueba('Actualizaciones de Windows · guardar, aplicar en la misma ventana y recuperar el proyecto',async b=>{
 const p=await updatePage(b,true,()=>({phase:'ready',version:'99.1.2',auto:true}));
 await simulatedDownload(p);
 await p.waitForSelector('#ubApply');
 const id=await p.evaluate(()=>{state.name='Vivienda Santander';state.view={x:102,y:122,z:0.83,rotation:35};state.northAngle=325;return state.pid});
 await p.click('#ubApply');
 await p.waitForFunction(()=>typeof APP_VERSION!=='undefined'&&APP_VERSION==='99.1.2'&&typeof state==='object',null,{timeout:5500});
 assert.deepEqual(await p.evaluate(()=>[state.pid,state.name]),[id,'Vivienda Santander']);
 await p.waitForTimeout(850);
 assert.match(await p.innerText('#toast'),/actualizado a v99.1.2/);
 assert.deepEqual(await p.evaluate(()=>state.view),{x:102,y:122,z:0.83,rotation:35});
 assert.equal(await p.evaluate(()=>projectNorthAngle()),325);
 assert.equal(await p.locator('#compassGraphic [data-compass-angle]').getAttribute('data-compass-angle'),'0');
 assert.equal(await p.isVisible('#updBar'),false);
 return p;
});
prueba('Actualizaciones de Windows · lanzador anterior reconoce el archivo local verificado',async b=>{
 const p=await abrir(b);
 await p.goto(APP+'?exe=1&auto=true');
 await p.evaluate(()=>closeModal());
 assert.equal(await p.evaluate(()=>diskVersion()),await p.evaluate(()=>APP_VERSION));
 await simulatedDownload(p);
 await p.evaluate(()=>checkUpdate(true));
 assert.equal(await p.innerText('#ubApply'),'Actualizar ahora');
 await p.evaluate(()=>{state.name='Cambio pendiente';refreshUpdateSaveAction()});
 assert.equal(await p.innerText('#ubApply'),'Guardar y actualizar');
 assert.equal(await p.locator('#updBar a').count(),0);
 return p;
});

prueba('Actualizaciones del HTML portátil: se rechaza el archivo alterado antes de escribir',async b=>{
 const p=await abrir(b);
 await p.route('https://api.github.com/**',r=>r.fulfill({json:{tag_name:'v99.1.2',body:'- Mejora\n---\nHuella SHA-256 de DisenoElectrico.html: `'+'0'.repeat(64)+'`'}}));
 await p.route('https://raw.githubusercontent.com/**',r=>r.fulfill({body:"const APP_VERSION='99.1.2';"}));
 await p.evaluate(()=>{
  window.attempted=false;
  window.showOpenFilePicker=async()=>[{
   getFile:async()=>new File(["const APP_VERSION='"+APP_VERSION+"'"],'DisenoElectrico.html'),
   requestPermission:async()=>'granted',createWritable:async()=>{window.attempted=true}
  }];
  help();
 });
 await p.click('#hUpd');
 await p.click('#hUpd:has-text("Actualizar HTML")');
 await p.waitForSelector('#toast:has-text("No se pudo verificar")');
 assert.equal(await p.evaluate(()=>window.attempted),false);
 return p;
});
prueba('Actualizaciones del HTML portátil: la preferencia de avisos se conserva',async b=>{
 const p=await abrir(b);
 await p.evaluate(()=>help());
 await p.uncheck('#hUpdAuto');
 assert.equal(await p.evaluate(()=>autoUpdates()),false);
 await p.evaluate(()=>{closeModal();help()});
 assert.equal(await p.isChecked('#hUpdAuto'),false);
 await p.check('#hUpdAuto');
 assert.equal(await p.evaluate(()=>autoUpdates()),true);
 return p;
});

prueba('Acometida: corte, totalizador y medidor de sesión',async b=>{
 const p=await abrir(b);
 await p.click('[data-a=pview]');
 assert.ok(await p.isVisible('#service'));
 const watts=()=>p.evaluate(()=>simRes.W);
 const running=await watts();
 assert.ok(running>0);
 const original=await p.evaluate(()=>ser());
 await p.click('#gridCut');
 assert.equal(await watts(),0);
 assert.equal(await p.evaluate(()=>simRes.live.size),0);
 assert.equal(await p.evaluate(()=>ser()),original);
 assert.equal(await p.textContent('#gridDial'),'—');
 await p.click('#gridCut');
 assert.equal(await watts(),running);
 await p.click('#gridArt [data-pmain]');
 assert.equal(await watts(),0);
 assert.match(await p.innerText('#gridStatus'),/Entrada con tensión/);
 assert.match(await p.innerText('#gridMeter'),/240 V/);
 await p.click('#gridSwitch');
 assert.equal(await watts(),running);
 const energy=await p.evaluate(()=>{
  const before=gridSession.kWh;
  tickGrid(gridSession.at+3600000);
  return gridSession.kWh-before;
 });
 assert.ok(Math.abs(energy-running/1000)<1e-8);
 await p.click('#gridZero');
 assert.ok(await p.evaluate(()=>gridSession.kWh<0.00001));
 await p.click('#gridCut');
 await p.keyboard.press('Escape');
 assert.ok(await p.isVisible('#gridWarning'));
 assert.equal(await p.evaluate(()=>{setMode('meter');return simRes.W}),0);
 assert.equal(await p.evaluate(()=>{setMode('select');setMode('sim');return simRes.W}),running);
 assert.ok(await p.isHidden('#gridWarning'));
 return p;
});
prueba('Acometida: caída de una fase, tensión por polo y carga bipolar',async b=>{
 const p=await abrir(b);
 const cases=await p.evaluate(()=>{
  const c=state.circuits.find(c=>c.poles===2);
  const load=state.devices.find(d=>d.c===c.id&&CAT[d.type].kind==='t220');
  load.use=true;setMode('sim');
  const v=t=>{
   meterP={r:{d:getPanel().id,t:'C'+c.id+t},b:{d:getPanel().id,t:'N'}};
   const voltage=meterRead().v;return voltage==null?null:Math.round(voltage);
  };
  return ['split','star'].map(profile=>{
   PNL().supply=profile;syncFases();render();
   return ['normal','A','B','off','normal'].map(f=>{
    changeGrid(f);
    return [v('a'),v('b'),simRes.dev[load.id].act,!!simRes.amps[c.id],diagnose(load).some(x=>x.m.includes('Proveedor'))];
   });
  });
 });
 for(const list of cases)assert.deepEqual(list,[[120,120,true,true,false],[null,120,false,false,true],[120,null,false,false,true],[null,null,false,false,true],[120,120,true,true,false]]);
 return p;
});
prueba('Acometida: luces, toma, taco y circuito en el plano',async b=>{
 const p=await abrir(b);
 await p.click('[data-tab=panel]');await p.click('#openService');
 const watts=()=>p.evaluate(()=>simRes.W);
 const before=await watts();
 await p.locator('#gridPlug [data-key]').first().click();
 assert.notEqual(await watts(),before);
 const base=await watts();
 await p.locator('#gridRows [data-pick]').nth(1).click();
 await p.selectOption('#gridAppliance','6');
 assert.equal(await watts(),base+1200);
 await p.locator('#gridArt [data-pb]').nth(1).click();
 assert.equal(await watts(),base);
 await p.click('#gridBreaker');
 assert.equal(await watts(),base+1200);
 await p.click('#gridPlan');
 assert.ok(await p.evaluate(()=>!desk.open&&mode==='sim'&&settings.viewC===state.circuits[1].id));
 return p;
});
prueba('Acometida: tablero DIN bifilar en móvil, zoom y regreso al interior',async b=>{
 const p=await abrir(b);
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>{
  Object.assign(PNL(),{style:'riel',slots:24,supply:'mono'});
  state.circuits.forEach(c=>c.slot=null);
  changed();
 });
 await p.keyboard.press('t');
 assert.equal(await p.locator('#gridFault option').count(),2);
 assert.equal(await p.locator('#gridArt [data-pmain]').count(),1);
 assert.ok(await p.evaluate(()=>desk.scrollWidth===desk.clientWidth&&$('#gridSide').scrollWidth===$('#gridSide').clientWidth));
 await p.click('[data-zoom="1"]');
 assert.ok(await p.evaluate(()=>$('#gridScroll').scrollWidth>$('#gridScroll').clientWidth));
 await p.click('#gridInside');
 assert.ok(await p.evaluate(()=>pv.open&&pv.level==='interior'&&!desk.open));
 await p.click('#pvFeed');await p.click('#gridEdit');
 assert.ok(await p.isVisible('#supply'));
 return p;
});

prueba('Tablero 2.5: suministro, multímetro, cargas y proyectos anteriores',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(()=>{
  const old=JSON.parse(ser());delete old.panel.supply;adoptState(old);
  const initial=supply().label;
  const pair=state.circuits.find(c=>c.poles===2);
  const panel=getPanel();
  const run=key=>{
   PNL().supply=key;syncFases();
   const loads=loadTable(),line=loads.rows.find(r=>r.c===pair);
   simRes=simulate();
   meterP={r:{d:panel.id,t:'C'+pair.id+'a'},b:{d:panel.id,t:'C'+pair.id+'b'}};
   const voltage=meterRead().v,v=voltage==null?null:Math.round(voltage);
   return {v,current:line.I,va:line.va,tot:loads.tot,neutral:Math.round(neutralCurrent({nA:10,nB:10})),
    label:unifilarSVG().includes('Acometida '+supply().label),blocked:check().some(i=>i.m.includes('requiere dos líneas'))};
  };
  return {initial,split:run('split'),star:run('star'),mono:run('mono')};
 });
 assert.equal(result.initial,'120/240 V');
 assert.deepEqual([result.split.v,result.star.v,result.mono.v],[240,208,null]);
 assert.equal(result.split.current,result.split.va/240);
 assert.equal(result.star.current,result.star.va/208);
 assert.equal(result.star.neutral,10);assert.equal(result.split.neutral,0);
 assert.equal(result.star.tot,null);assert.equal(result.mono.current,null);assert.ok(result.mono.blocked);
 assert.ok(result.split.label&&result.star.label&&result.mono.label);
 return p;
});
prueba('Tablero 2.5: posición DIN, RCBO, fase y ficha guardada',async b=>{
 const p=await abrir(b);
 await p.click('[data-tab=panel]');
 await p.selectOption('#tbmS','riel');
 await p.selectOption('#tbmN','24');
 await p.selectOption('#supply','star');
 await p.locator('[data-f=bk]').first().selectOption('rcbo');
 await p.locator('[data-f=dinPhase]').first().selectOption('B');
 await p.locator('[data-details] summary').first().click();
 await p.locator('[data-f=curve]').first().selectOption('C');
 await p.locator('[data-f=sensitivity]').first().selectOption('30');
 await p.locator('[data-f=interruptKA]').first().selectOption('6');
 const result=await p.evaluate(()=>{
  const c=state.circuits[0];
  c.slot=20; Object.assign(PNL(),{busA:40,faultKA:8,mainKA:5,reference:'TD-01'});
  changed();
  const issues=check().map(i=>i.m);
  const bill=Object.keys(materials().brk);
  const width=panelLayout().pos[c.id].n;
  const colors=state.wires.filter(w=>w.c===c.id&&w.role==='fase').map(w=>w.color);
  return {width,issues,bill,colors};
 });
 assert.equal(result.width,2);
 assert.ok(result.colors.length&&result.colors.every(c=>c==='rojo'));
 assert.ok(result.issues.some(m=>m.includes('supera el barraje')));
 assert.ok(result.issues.some(m=>m.includes('corte del totalizador')));
 assert.ok(result.issues.some(m=>m.includes('poder de corte')));
 assert.ok(result.bill.some(m=>m.includes('RCBO')&&m.includes('6 kA')&&m.includes('30 mA')));
 await p.reload();
 await p.waitForFunction(()=>typeof state==='object'&&state.panel.reference==='TD-01',null,{timeout:10000});
 assert.deepEqual(await p.evaluate(()=>{const c=state.circuits[0];return [supply().ll,c.slot,c.fase,c.bk,c.sensitivity,c.interruptKA,c.curve]}),[208,20,'B','rcbo',30,6,'C']);
 return p;
});
prueba('Tablero 2.5: canalización sin capacidad queda fuera del costo y se identifica en el plano',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(()=>{
  const cable=state.wires[0];
  state.wires=Array.from({length:14},(_,i)=>({...cable,id:'tramo'+i,gauge:'4',pts:[[20,30],[470,30]]}));
  const cost=budgetRows().filter(r=>r.g==='Tubería').map(r=>r.k);
  return {atLimit:pipeFor(state.wires.slice(0,13)),overflow:pipeFor(state.wires),unknown:pipeFor([{gauge:'otro'}]),
   visible:conduitSVG().includes('⚠'),review:check().some(i=>i.l==='error'&&i.m.includes('canalización insuficiente')),
   warning:pipeWarning(),cost,items:Object.keys(materials().tub)};
 });
 assert.equal(result.atLimit,'2"');assert.equal(result.overflow,null);assert.equal(result.unknown,null);
 assert.ok(result.review&&result.visible);
 assert.match(result.warning,/Presupuesto parcial/);
 assert.ok([...result.cost,...result.items].every(s=>!s.includes('null')&&!s.includes('PVC 2"')));
 return p;
});

prueba('Tablero 2.5: esquema interior, identificación manual y tierra del unifilar',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(()=>{
  const c=state.circuits.find(c=>c.poles===1&&state.wires.filter(w=>w.c===c.id&&w.role==='fase').length>1);
  const wires=state.wires.filter(w=>w.c===c.id&&w.role==='fase');
  wires[0].color='cafe';wires[0].fixedColor=true;
  PNL().style='riel';c.dinPhase='B';syncFases();
  pv.level='interior';
  const original=pvSVGdin();
  PNL().bond='here';
  const declared=pvSVGdin();
  state.devices=state.devices.filter(d=>d.type!=='varilla');cleanWires();
  return {fixed:wires[0].color,automatic:wires[1].color,diagram:unifilarSVG().includes('SPT por verificar'),
   bars:original.includes('BORNERA DE NEUTRO')&&original.includes('BORNERA DE TIERRA'),changed:original!==declared};
 });
 assert.deepEqual(result,{fixed:'cafe',automatic:'rojo',diagram:true,bars:true,changed:true});
 return p;
});

// ---------------------------------------------------------------- simulación
prueba('Casa de ejemplo: abre sin errores y la revisión no tiene errores graves',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>({dev:state.devices.length,wires:state.wires.length,err:check().filter(i=>i.l==='error').map(i=>i.m)}));
 assert.ok(r.dev>40&&r.wires>50,'la casa de ejemplo debe tener aparatos y cables');assert.deepEqual(r.err,[]);return p});
prueba('Interruptor sencillo enciende y apaga el bombillo',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{setMode('sim');const k=state.devices.find(d=>d.type==='int_sencillo'&&roomOf(d)&&roomOf(d).type==='cocina'),l=state.devices.find(d=>d.type==='bombillo'&&roomOf(d)&&roomOf(d).type==='cocina');
  const on=()=>{render();return !!(simRes.dev[l.id]&&simRes.dev[l.id].on)};k.st[0]=false;const a=on();k.st[0]=true;const c=on();return [a,c]});
 assert.deepEqual(r,[false,true]);return p});
prueba('Conmutables y cruce: el bombillo cambia con cada uno de los 3 interruptores',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{setMode('sim');const l=state.devices.find(d=>d.type==='bombillo'&&roomOf(d).type==='alcoba');
  const sw=[...state.devices.filter(d=>d.type==='int_conmutable'&&roomOf(d).type==='alcoba'),state.devices.find(d=>d.type==='int_cruce')];
  const on=()=>{render();return !!(simRes.dev[l.id]&&simRes.dev[l.id].on)};const s=[on()];sw.forEach(x=>{x.st[0]=!x.st[0];s.push(on())});return {n:sw.length,s}});
 assert.equal(r.n,3);for(let i=1;i<r.s.length;i++) assert.notEqual(r.s[i],r.s[i-1],'cada interruptor debe cambiar el bombillo');return p});
prueba('Tomacorrientes energizados y con tierra',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{setMode('sim');render();return state.devices.filter(d=>CAT[d.type].kind==='toma').map(d=>simRes.dev[d.id]).filter(x=>!x||!x.on||!x.gnd).length});
 assert.equal(r,0);return p});
prueba('Cortocircuito: dispara el taco al instante',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{const t=state.devices.find(d=>d.type==='toma_doble');state.wires.push({id:'x',a:{d:t.id,t:'F'},b:{d:t.id,t:'N'},pts:[],color:'negro',gauge:'12'});
  const res=simulate();return {msg:res.msgs.join(' '),n:res.trips.size}});
 assert.equal(r.n,1);assert.match(r.msg,/Cortocircuito/);return p});
prueba('Falla a tierra en circuito con diferencial: dispara el diferencial',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{const t=state.devices.find(d=>d.type==='toma_gfci');const c=circ(t.c);c.dif=true;
  state.wires.push({id:'x',a:{d:t.id,t:'F'},b:{d:t.id,t:'T'},pts:[],color:'negro',gauge:'12'});const res=simulate();return {msg:res.msgs.join(' '),trip:res.trips.has(c.id)}});
 assert.equal(r.trip,true);assert.match(r.msg,/diferencial/i);return p});
prueba('GFCI: TEST corta el tomacorriente y RESET lo restablece',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{setMode('sim');const t=state.devices.find(d=>d.type==='toma_gfci');const on=()=>{render();return !!simRes.dev[t.id].on};
  const a=on();gfciTest(t);const c=on();gfciReset(t);return [a,c,on()]});
 assert.deepEqual(r,[true,false,true]);return p});
prueba('Sobrecarga: el taco se calienta y se dispara',async b=>{
 const p=await abrir(b);await p.evaluate(()=>{setMode('sim');const ts=state.devices.filter(d=>d.type==='toma_doble'&&roomOf(d)&&roomOf(d).type==='sala');ts.forEach(t=>t.plug=APPL.findIndex(a=>a&&a.w>=1500));changed()});
 await p.waitForFunction(()=>state.circuits.some(c=>c.tripped),null,{timeout:20000});return p});

// ---------------------------------------------------------------- diseño
prueba('Diseño automático de una casa de 4 alcobas: rápido y sin errores graves',async b=>{
 const p=await abrir(b,{sample:false});const r=await p.evaluate(()=>{state=newState();state.pid=uid();insertTemplate('casa4',true);RW=roomWalls();state.devices.push({id:'P',type:'tablero',x:150,y:120,r:0,st:[]});defaultCircuits();
  const t=performance.now();autoDesignAll('todo');const ms=performance.now()-t;render();return {ms,dev:state.devices.filter(isElec).length,wires:state.wires.length,err:check().filter(i=>i.l==='error').length}});
 assert.ok(r.dev>40&&r.wires>80,JSON.stringify(r));assert.ok(r.ms<3000,'demasiado lento: '+r.ms);assert.equal(r.err,0);return p});
prueba('Deshacer y rehacer',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{const n=state.devices.length;pushUndo();state.devices.push({id:'zz',type:'bombillo',x:10,y:10,r:0});changed();undo();const a=state.devices.length;redo();return [n,a,state.devices.length]});
 assert.deepEqual(r,[r[0],r[0],r[0]+1]);return p});
prueba('Tablero: cambiar el número de espacios se refleja en el plano',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{const P=getPanel();const h0=document.querySelector('#layer').innerHTML.length;PNL().slots=24;changed();return [h0!==document.querySelector('#layer').innerHTML.length,PNL().slots]});
 assert.deepEqual(r,[true,24]);return p});
prueba('Cuadro de cargas, materiales, presupuesto, unifilar e impresión se generan',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{const L=loadTable(),M=materials(),R=budgetRows(),U=unifilarSVG();return {l:L.rows?L.rows.length:Object.keys(L).length,m:Object.keys(M.dev).length,r:R.length,u:U.length}});
 assert.ok(r.l>0&&r.m>0&&r.r>0&&r.u>1000,JSON.stringify(r));
 await p.evaluate(()=>{window.print=()=>window.printed=true;printDoc()});
 await p.waitForFunction(()=>window.printed);
 assert.equal(await p.locator('#print .pg').count(),4);
 assert.equal(await p.locator('#print .reportDiagram tbody tr').count(),r.l);
 assert.equal(await p.locator('#print .reportFinding').count(),await p.evaluate(()=>check().length));
 const pdf=await p.pdf({preferCSSPageSize:true});
 assert.ok(pdf.length>5000);
 return p;
});

// ---------------------------------------------------------------- archivos y seguridad
prueba('Guardar y volver a abrir un archivo conserva el proyecto',async b=>{
 const p=await abrir(b);await p.evaluate(()=>window.showSaveFilePicker=undefined);
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>saveFile(false))]);const f=path.join(TMP,'p.elec.json');await dl.saveAs(f);
 const before=await p.evaluate(()=>[state.devices.length,state.wires.length,state.circuits.length]);
 await p.evaluate(()=>{newProject('vacío')});await p.setInputFiles('#fileIn',f);await p.waitForTimeout(600);
 assert.deepEqual(await p.evaluate(()=>[state.devices.length,state.wires.length,state.circuits.length]),before);return p});
prueba('Archivo malicioso: no ejecuta código',async b=>{
 const p=await abrir(b);const evil=await p.evaluate(()=>{const s=JSON.parse(ser());const X='"><img src=x onerror="window.__pw=(window.__pw||0)+1">';
  s.name=X;s.rooms[0].name=X;s.circuits[0].name=X;s.devices[3].label=X;s.devices[4].x='0" onmouseover="window.__pw++';s.colors.retorno='azul" onload="window.__pw++';
  s.bg={src:'x" onload="window.__pw++" y="',x:0,y:0,w:100,h:100,op:.5};s.wires[0].c=X;s.info={dir:X};return JSON.stringify(s)});
 const f=path.join(TMP,'evil.json');fs.writeFileSync(f,evil);await p.setInputFiles('#fileIn',f);await p.waitForTimeout(400);
 await p.evaluate(()=>{['prop','panel','check','mat','cost'].forEach(t=>{sideTab=t;try{renderSide()}catch(e){}})});await p.waitForTimeout(600);
 assert.equal(await p.evaluate(()=>window.__pw||0),0);return p});
prueba('Archivo dañado: no se abre y el proyecto actual queda intacto',async b=>{
 const p=await abrir(b);const n=await p.evaluate(()=>state.devices.length);
 for(const [k,txt] of [['a','{"devices":['],['b','{"devices":[{"type":"bombillo"}],"rooms":"x"}'],['c','[1,2,3]'],['d','{"devices":"x"}']]){
  const f=path.join(TMP,k+'.json');fs.writeFileSync(f,txt);await p.setInputFiles('#fileIn',f);await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>state.devices.length),n,'archivo '+k);assert.match(await p.textContent('#toast'),/No se abrió/)}
 await p.evaluate(()=>render());return p});
prueba('Imagen de fondo grande: se reduce y se guarda aparte del proyecto',async b=>{
 const p=await abrir(b);const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=5000;c.height=3500;const g=c.getContext('2d');for(let i=0;i<4000;i++){g.fillStyle='hsl('+i+',70%,50%)';g.fillRect(Math.random()*5000,Math.random()*3500,50,50)}return c.toDataURL('image/png')});
 const f=path.join(TMP,'plano.png');fs.writeFileSync(f,Buffer.from(png.split(',')[1],'base64'));await p.setInputFiles('#imgIn',f);
 await p.waitForFunction(()=>state.bg&&state.bg.img,null,{timeout:10000});
 const r=await p.evaluate(()=>({kb:JSON.stringify(state).length/1024,img:!!document.querySelector('#layer image'),w:BGI[state.bg.img].length}));
 assert.ok(r.img&&r.kb<200,'el proyecto no debe incluir la imagen: '+r.kb);
 await p.reload();await p.waitForFunction(()=>document.querySelector('#layer image'),null,{timeout:10000});return p});
prueba('Respaldo completo y restauración en un navegador limpio',async b=>{
 const p=await abrir(b);await p.evaluate(()=>{state.name='Proyecto respaldado';changed();openLib()});
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('#lbBk')]).catch(async e=>{throw new Error('toast='+await p.textContent('#toast')+' errs='+p.errores)});const f=path.join(TMP,'respaldo.json');await dl.saveAs(f);
 const q=await abrir(b,{sample:false});await q.setInputFiles('#bkIn',f);await q.waitForFunction(()=>/restaurado/.test(document.querySelector('#toast').textContent),null,{timeout:10000});
 assert.ok(await q.evaluate(()=>libIndex().some(x=>x.name==='Proyecto respaldado')));await q.context().close();return p});
prueba('Versiones del proyecto: guardar y restaurar',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{sideTab='prop';sel.clear();renderSide();const n=state.devices.length;$('#snapNew').click();state.devices.splice(0,5);changed();renderSide();document.querySelector('[data-sr]').click();return [n,state.devices.length]});
 assert.equal(r[0],r[1]);return p});

prueba('Recorrido de bienvenida: aparece la primera vez y recorre los 8 pasos',async b=>{
 const ctx=await b.newContext({viewport:{width:1366,height:768}});const p=await ctx.newPage();p.errores=[];p.on('pageerror',e=>p.errores.push(e.message));await p.route('https://api.github.com/**',r=>r.abort());
 await p.goto(APP);await p.click('#welcomeNew');await p.waitForSelector('#tourBox',{timeout:5000});let n=1;
 while(await p.$('#tourNext')){const t=await p.textContent('#tourNext');await p.click('#tourNext');if(t==='Terminar')break;n++}
 assert.equal(n,8);assert.equal(await p.$('#tourBox'),null);
 await p.reload();await p.waitForTimeout(800);assert.equal(await p.$('#tourBox'),null,'no debe repetirse');return p});

prueba('Restaurar el proyecto abierto conserva el original y crea una copia',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(async()=>{
  saveLocal();
  const id=state.pid, original=state.name;
  const copy={...state,name:'Versión anterior'};
  await restoreBackup(JSON.stringify({app:'DisenoElectrico-respaldo',items:{[PKEY(id)]:JSON.stringify(copy)}}));
  openLib();
  return {original,stored:JSON.parse(localStorage.getItem(PKEY(id))).name,copies:libIndex().filter(x=>x.name==='Versión anterior (restaurado)').length};
 });
 assert.equal(result.stored,result.original);
 assert.equal(result.copies,1);
 return p;
});
prueba('El plano sigue disponible y Ayuda devuelve el foco en pantalla estrecha',async b=>{
 const p=await abrir(b);
 await p.setViewportSize({width:390,height:844});
 assert.ok((await p.locator('#wrap').boundingBox()).width>350);
 const help=p.locator('[data-m=help]');
 await help.focus();
 await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'modal');
 await p.keyboard.press('Escape');
 assert.equal(await p.locator('#modal').isVisible(),false);
 assert.equal(await help.evaluate(el=>el===document.activeElement),true);
 await p.locator('[data-panel-target=palette]').click();
 assert.equal(await p.locator('#palette').isVisible(),true);
 return p;
});
prueba('El disparo de simulación no se guarda en el proyecto',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(()=>{
  const t=state.devices.find(d=>d.type==='toma_doble');
  state.wires.push({id:'prueba',a:{d:t.id,t:'F'},b:{d:t.id,t:'N'},pts:[],color:'negro',gauge:'12'});
  setMode('sim');
  const live=state.circuits.some(c=>c.tripped);
  saveLocal();
  const stored=JSON.parse(localStorage.getItem(PKEY(state.pid))).circuits.some(c=>c.tripped);
  setMode('select');
  return {live,stored,after:state.circuits.some(c=>c.tripped)};
 });
 assert.deepEqual(result,{live:true,stored:false,after:false});
 return p;
});

prueba('Revisión identifica el tablero en un baño y el diseño sin cablear',async b=>{
 const p=await abrir(b);
 const findings=await p.evaluate(()=>{
  const board=getPanel(), bath=state.rooms.find(room=>room.type==='bano');
  board.x=bath.x+bath.w/2;
  board.y=bath.y+bath.h/2;
  const issue=check().find(item=>item.ref==='d:'+board.id&&item.m.includes('baño'));
  buildSample();
  state.wires=[];
  sideTab='check';
  renderSide();
  return {level:issue?.l,review:document.querySelector('#sideBody').textContent};
 });
 assert.equal(findings.level,'error');
 assert.match(findings.review,/Diseño incompleto/);
 assert.doesNotMatch(findings.review,/No se encontraron errores/);
 return p;
});

prueba('La copia conserva sus versiones aunque se elimine el proyecto abierto',async b=>{
 const p=await abrir(b);
 const original=await p.evaluate(()=>state.pid);
 await p.click('#snapNew');
 await p.click('[data-m=lib]');
 await p.click('[data-ld="'+original+'"]');
 const copy=await p.evaluate(()=>libIndex().find(x=>x.name.endsWith('(copia)')));
 await p.click('[data-lx="'+original+'"]');
 await p.reload();
 await p.waitForSelector('#snapNew');
 assert.equal(await p.evaluate(id=>libIndex().some(x=>x.id===id)||!!localStorage.getItem(PKEY(id)),original),false);
 await p.evaluate(id=>openProject(id),copy.id);
 await p.evaluate(()=>{
  const target=state.devices.find(isElec);
  sel=new Set(['d:'+target.id]);
  delSel();
 });
 assert.equal(await p.evaluate(()=>state.devices.filter(isElec).length),copy.devs-1);
 await p.click('[data-sr]');
 assert.equal(await p.evaluate(()=>state.devices.filter(isElec).length),copy.devs);
 assert.equal(await p.evaluate(()=>state.pid),copy.id);
 assert.match(await p.locator('#toast').innerText(),/restaurada/i);
 return p;
});

prueba('El recordatorio de respaldo espera a que termine la confirmación activa',async b=>{
 const p=await abrir(b);
 const message=await p.evaluate(async()=>{
  window.showDirectoryPicker=undefined;
  toast('Versión restaurada',false,350);
  await bkAuto();
  return $('#toast').textContent;
 });
 assert.equal(message,'Versión restaurada');
 await p.waitForFunction(()=>$('#toast').textContent.includes('Respaldar biblioteca'));
 const pending=await p.evaluate(async()=>{
  toast('Guardado');
  await bkAuto();
  bkMark();
  return backupReminderPending;
 });
 assert.equal(pending,false);
 return p;
});

prueba('El respaldo incluye cambios pendientes si se agota la cuota',async b=>{
 const p=await abrir(b);
 const result=await p.evaluate(async()=>{
  const original=Storage.prototype.setItem;
  try{
   Storage.prototype.setItem=function(key,value){
    if(key===PKEY(state.pid))throw new DOMException('Cuota','QuotaExceededError');
    original.call(this,key,value);
   };
   state.name='Última edición';
   saveLocal();
   const data=JSON.parse(await backupData());
   return [JSON.parse(data.items[PKEY(state.pid)]).name,document.querySelector('#saveRecovery').hidden];
  }finally{Storage.prototype.setItem=original}
 });
 assert.deepEqual(result,['Última edición',false]);
 return p;
});

prueba('El gasto pagado se conserva al cambiar la tarifa y recargar',async b=>{
 const p=await abrir(b);
 await p.click('[data-tab=cost]');
 await p.locator('[data-bk]').first().check();
 const paid=p.locator('[data-rk]').first();
 const amount=await paid.inputValue();
 assert.ok(+amount>0);
 const price=p.locator('[data-pk]').first();
 await price.fill(String(+amount+10000));
 await price.press('Tab');
 assert.equal(await paid.inputValue(),amount);
 await p.reload();
 await p.click('[data-tab=cost]');
 assert.equal(await paid.inputValue(),amount);
 return p;
});

// ---------------------------------------------------------------- interfaz
prueba('Catálogo: buscar con teclado y conservar favoritos y tema',async b=>{
 const p=await abrir(b);
 await p.fill('#psearch','bombillo');
 await p.locator('.pg [data-favorite=bombillo]').click();
 await p.press('#psearch','Enter');
 assert.equal(await p.evaluate(()=>placeType),'bombillo');
 await p.click('#theme');
 await p.reload();
 await p.waitForSelector('#shortcutsCatalog [data-type=bombillo]',{timeout:5000});
 assert.ok(await p.evaluate(()=>document.documentElement.classList.contains('dark')));
 return p;
});
prueba('Proyectos recientes: abrir desde una miniatura en pantalla estrecha',async b=>{
 const p=await abrir(b);
 await p.setViewportSize({width:390,height:844});
 const id=await p.evaluate(()=>{
  const id=state.pid;
  newProject('Segundo plano');
  openLib();
  return id;
 });
 assert.ok(await p.locator('#modalBox').evaluate(box=>box.scrollWidth<=box.clientWidth+1));
 await p.locator('[data-recent="'+id+'"] svg').click({timeout:5000});
 assert.equal(await p.evaluate(()=>state.pid),id);
 assert.equal(await p.isVisible('#modal'),false);
 return p;
});
prueba('Zoom táctil: dos dedos amplían sin insertar aparatos',async b=>{
 const p=await abrir(b);
 await p.setViewportSize({width:390,height:844});
 const client=await p.context().newCDPSession(p);
 await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await p.click('[data-panel-target=palette]');
 await p.fill('#psearch','bombillo');
 await p.locator('.pg [data-type=bombillo]').click();
 assert.ok((await p.locator('#wrap').boundingBox()).height>550);
 const measure=()=>p.evaluate(()=>({z:state.view.z,n:state.devices.length}));
 const before=await measure();
 for(const [type,xs] of [['touchStart',[150,240]],['touchMove',[100,290]],['touchEnd',[]]]){
  await client.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:400,id}))});
 }
 const after=await measure();
 assert.ok(after.z>before.z*1.5);
 assert.equal(after.n,before.n);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:210,y:435,id:0}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal((await measure()).n,before.n+1);
 return p;
});

prueba('Propuesta automática: cancelar mantiene el original y aplicar se deshace en un paso',async b=>{
 const p=await abrir(b,{sample:false});
 const initial=await p.evaluate(()=>{
  state=newState();state.pid=uid();resetSession();insertTemplate('estudio',true);
  state.devices.push({id:'P',type:'tablero',x:120,y:130,r:0,st:[]});
  defaultCircuits();changed();
  return ser();
 });
 await p.click('#adA');
 const changes=await p.locator('.designTotals b').allTextContents();
 assert.ok(Number(changes[0])>0&&Number(changes[1])>0);
 await p.click('#cancelDesign');
 assert.equal(await p.evaluate(()=>ser()),initial);
 assert.equal(await p.evaluate(()=>undoS.length),0);
 await p.click('#adA');await p.click('#applyDesign');
 assert.equal(await p.evaluate(()=>state.wires.length),Number(changes[1]));
 assert.equal(await p.evaluate(()=>undoS.length),1);
 await p.keyboard.press('Control+z');
 assert.equal(await p.evaluate(()=>ser()),initial);
 return p;
});
prueba('Revisión: filtrar, seguir la caída de tensión y volver al mismo plano',async b=>{
 const p=await abrir(b);
 const before=await p.evaluate(()=>{fitView();return {view:state.view,project:ser()}});
 await p.click('[data-tab=check]');
 await p.click('[data-level=warn]');
 assert.equal(await p.locator('.iss.l-info').count(),0);
 const target=await p.evaluate(()=>check().find(i=>i.drop));
 assert.ok(target.drop.route.length>0);
 await p.locator('.iss').filter({hasText:'Ver recorrido'}).first().click();
 assert.equal(await p.locator('#reviewLayer polyline').count(),target.drop.route.length);
 assert.equal(await p.locator('#reviewLayer circle').count(),1);
 assert.equal(await p.evaluate(()=>reviewFocus.circuit),target.ref.slice(2));
 await p.click('#editIssue');
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.ci),target.ref.slice(2));
 await p.click('#returnReview');
 assert.deepEqual(await p.evaluate(()=>state.view),before.view);
 assert.equal(await p.evaluate(()=>ser()),before.project);
 assert.equal(await p.locator('#reviewLayer *').count(),0);
 assert.equal(await p.locator('[data-level=warn]').getAttribute('aria-pressed'),'true');
 return p;
});
prueba('Revisión móvil: centrar el aviso y regresar a la lista',async b=>{
 const p=await abrir(b);
 await p.setViewportSize({width:390,height:844});
 await p.click('#mobileCheck');
 await p.locator('button.iss').first().click();
 assert.equal(await p.isVisible('#side'),false);
 assert.equal(await p.isVisible('#returnReview'),true);
 await p.click('#returnReview');
 assert.equal(await p.isVisible('#side'),true);
 assert.equal(await p.evaluate(()=>sideTab),'check');
 return p;
});

// ---------------------------------------------------------------- 3D
prueba('Vista 3D: se construye y dibuja',async b=>{
 const p=await abrir(b);const r=await p.evaluate(()=>{v3Open();return new Promise(ok=>setTimeout(()=>ok({open:!!V3&&!!V3.scene,n:V3.scene?V3.scene.children.length:0}),800))});
 assert.ok(r.open&&r.n>5,JSON.stringify(r));
 const client=await p.context().newCDPSession(p);
 await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 const distance=()=>p.evaluate(()=>V3.orbit.dist);
 const before=await distance();
 for(const [type,xs] of [['touchStart',[490,590]],['touchMove',[440,640]],['touchEnd',[]]]){
  await client.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:420,id}))});
 }
 assert.ok(await distance()<before*.8);
 await p.click('[data-v3=fit]');
 assert.equal(await distance(),before);
 await p.evaluate(()=>v3Close());
 return p;
});

prueba('2.9 · guardar, prolongar y derivar un cable curvo',async b=>{
 const p=await abrir(b,{sample:false});
 await p.evaluate(()=>{
  state=newState();
  newDev('toma_doble',{x:100,y:100});
  newDev('toma_doble',{x:450,y:200});
  setMode('wire');
 });
 await p.selectOption('#cableShape','pen');
 await p.evaluate(()=>{
  wireClick({hit:'term',id:state.devices[0].id,t:'F'});
  wireClick({},{x:250,y:150});
 });
 await p.click('#leaveTip');
 // Simula un cable guardado por v2.9, con bend antiguo en lugar de tiradores.
 await p.evaluate(()=>{const w=state.wires[0];delete w.pen;delete w.controls;delete w.nodeTypes;w.bend=1;changed()});
 const saved=await p.evaluate(()=>{
  adoptState(JSON.parse(ser()));
  const w=state.wires[0],tip=dev(w.b.d);
  return [tip.type,tip.x,tip.y,check().some(i=>i.ref==='d:'+tip.id&&i.m.includes('Punta libre')),
   wireLen(w)>dist(...wireNodes(w))];
 });
 assert.deepEqual(saved,['punta',250,150,true,true]);
 const result=await p.evaluate(()=>{
  const original=state.wires[0];
  wireClick({hit:'term',id:original.b.d,t:'J'});
  wireClick({hit:'term',id:state.devices[1].id,t:'F'});
  const connected=state.wires.length===1&&state.devices.length===2&&original.b.d===state.devices[1].id;
  undo();
  const restored=dev(state.wires[0].b.d).type;
  redo();
  const w=state.wires[0],length=wireLen(w);
  splitWire(w,wirePts(w)[8]);
  return [connected,restored,state.wires.length,Math.abs(state.wires.reduce((sum,x)=>sum+wireLen(x),0)-length)<1];
 });
 assert.deepEqual(result,[true,'punta',2,true]);
 return p;
});

prueba('Curva · cada tramo Bézier se ajusta sin alterar los demás; guardar y deshacer',async b=>{
 const p=await abrir(b,{sample:false});
 const before=await p.evaluate(()=>{
  state=newState();
  const a=newDev('toma_doble',{x:100,y:100});
  const b=newDev('toma_doble',{x:460,y:100});
  state.wires.push({id:uid(),a:{d:a.id,t:'F'},b:{d:b.id,t:'F'},pts:[[360,100]],bend:1,color:'negro',gauge:'12'});
  setMode('select');
  sel=new Set(['w:'+state.wires[0].id]);
  changed();fitView();
  const w=state.wires[0],segments=editableSegments(w);
  return {first:segmentPoint(segments[0],.5),second:segments[1].control,pts:w.pts};
 });
 assert.equal(await p.locator('[data-hit="curve"]').count(),2);
 assert.equal(await p.locator('[data-hit="vtx"]').count(),1);
 const handle=p.locator('[data-hit="curve"][data-i="0"]');
 const box=await handle.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-100,{steps:5});await p.mouse.up();
 const result=await p.evaluate(()=>{
  const w=state.wires[0],saved=sanitizeProject(JSON.parse(ser())).wires[0];
  return {first:segmentPoint(editableSegments(w)[0],.5),second:w.controls[1],controls:w.controls,saved:saved.controls,pts:w.pts};
 });
 assert.ok(Math.abs(result.first.y-before.first.y)>5);
 assert.equal(result.controls[0].length,4);
 assert.deepEqual(result.second,before.second);
 assert.deepEqual(result.controls,result.saved);
 assert.deepEqual(result.pts,before.pts);
 await p.evaluate(()=>undo());
 assert.equal(await p.evaluate(()=>wireBend(state.wires[0])),1);
 assert.equal(await p.evaluate(()=>state.wires[0].controls),undefined);
 return p;
});

prueba('Medidas · calcula expresiones en el editor y conserva el valor si la operación es inválida',async b=>{
 const p=await abrir(b,{sample:false});
 await p.evaluate(()=>{
  state=newState();state.rooms=[{id:'testroom',name:'Espacio de prueba',type:'alcoba',x:0,y:0,w:520,h:520}];
  setMode('select');sel=new Set(['r:testroom']);sideTab='prop';changed();
 });
 const width=p.locator('#rW'),length=p.locator('#rH');
 await width.fill('(2,5 + 1,5) × 3 ÷ 2 - 1');
 await width.press('Enter');
 assert.equal(await width.inputValue(),'5');
 await length.fill('7 / 2');
 await length.press('Tab');
 assert.equal(await p.evaluate(()=>state.rooms[0].h),350);
 await width.fill('5/0');
 await width.press('Enter');
 assert.equal(await width.inputValue(),'5');
 await width.fill('1 + Math.random()');
 await width.press('Enter');
 assert.equal(await p.evaluate(()=>state.rooms[0].w),500);
 assert.equal(await width.inputValue(),'5');
 await p.evaluate(()=>{state.devices.push({id:uid(),type:'puerta',x:400,y:0,r:0,w:90,st:[]});changed()});
 await width.fill('3');await width.press('Enter');
 assert.equal(await p.evaluate(()=>state.rooms[0].w),500);
 assert.equal(await width.inputValue(),'5');
 assert.match(await p.innerText('#toast'),/abertura fuera del muro/);
 assert.deepEqual(await p.locator('#appIcon').evaluate(img=>[img.complete,img.naturalWidth]),[true,256]);
 return p;
});

prueba('2.9 · revisar una punta con tensión y borrar el tramo pendiente',async b=>{
 const p=await abrir(b);
 const levels=await p.evaluate(()=>{
  const c=state.circuits[0];
  setMode('wire');
  wireClick({hit:'term',id:getPanel().id,t:'C'+c.id+'a'});
  wireClick({},{x:1500,y:1500});
  leaveTip();
  const tip=state.wires.at(-1).b.d;
  const issue=()=>check().find(i=>i.ref==='d:'+tip);
  const live=issue().l;
  c.on=false;
  const off=issue().l;
  delSel();
  return [live,off,!!dev(tip)];
 });
 assert.deepEqual(levels,['error','warn',false]);
 return p;
});

prueba('2.9 · abrir y restaurar solo el tramo compartido de una pared',async b=>{
 const p=await abrir(b,{sample:false});
 await p.evaluate(()=>{
  state=newState();
  state.rooms=[{id:'a',name:'A',type:'alcoba',x:0,y:0,w:300,h:300},
   {id:'b',name:'B',type:'alcoba',x:300,y:0,w:300,h:500}];
  sel=new Set(['r:a']);sideTab='prop';changed();
 });
 const wall=()=>p.evaluate(()=>roomWalls().filter(w=>w.ax==='v'&&w.c===300).map(w=>[w.a,w.b]));
 assert.deepEqual(await wall(),[[0,300],[300,500]]);
 await p.uncheck('[data-room-side="1"]');
 assert.deepEqual(await wall(),[[300,500]]);
 await p.evaluate(()=>{adoptState(JSON.parse(ser()));sel=new Set(['r:a']);sideTab='prop';renderSide()});
 assert.deepEqual(await wall(),[[300,500]]);
 await p.check('[data-room-side="1"]');
 assert.deepEqual(await wall(),[[0,300],[300,500]]);
 await p.evaluate(()=>undo());
 assert.deepEqual(await wall(),[[300,500]]);
 return p;
});

prueba('Orientación · norte fijo, geometría intacta, giro individual y reapertura',async b=>{
 const p=await abrir(b);
 const before=await p.evaluate(()=>JSON.stringify([state.rooms,state.walls,state.devices,state.wires]));
 await p.click('#northSettings');await p.fill('#projectOrientation','90');await p.click('#applyProjectOrientation');
 assert.equal(await p.evaluate(()=>viewRotation()),90);
 assert.equal(await p.evaluate(()=>projectNorthAngle()),270);
 assert.equal(await p.evaluate(()=>JSON.stringify([state.rooms,state.walls,state.devices,state.wires])),before);
 assert.equal(await p.locator('#compassGraphic [data-compass-angle]').getAttribute('data-compass-angle'),'0');
 await p.evaluate(()=>undo());
 assert.equal(await p.evaluate(()=>viewRotation()),0);
 await p.evaluate(()=>redo());
 assert.equal(await p.evaluate(()=>viewRotation()),90);
 const device=await p.evaluate(()=>{
  const d=state.devices.find(d=>d.type==='bombillo');
  // La selección real del plano llama tanto a render como a renderSide.
  // Render actualiza los botones de la barra (incluido Rotar).
  setMode('select');sel=new Set(['d:'+d.id]);render();renderSide();return {id:d.id,r:d.r||0};
 });
 assert.ok(await p.locator('[data-a=rot]').isEnabled(),'El botón Rotar debe habilitarse al seleccionar un elemento editable');
 await p.click('[data-a=rot]');await p.fill('#rotateAmount','45');await p.click('#confirmRotate');
 assert.equal(await p.evaluate(id=>dev(id).r,device.id),(device.r+45)%360);
 assert.equal(await p.evaluate(()=>viewRotation()),90);
 await p.evaluate(()=>saveLocal());await p.reload();
 await p.waitForFunction(()=>typeof state==='object'&&viewRotation()===90);
 assert.equal(await p.evaluate(()=>projectNorthAngle()),270);
 assert.equal(await p.locator('#compassGraphic [data-compass-angle]').getAttribute('data-compass-angle'),'0');
 return p;
});
prueba('Actualizaciones · no recargar si no se puede conservar la sesión',async b=>{
 const p=await updatePage(b,true,()=>({phase:'ready',version:'99.1.2',auto:true}));
 await p.waitForSelector('#ubApply');
 await p.evaluate(()=>{const proto=Storage.prototype,write=proto.setItem;proto.setItem=function(k,v){if(this===sessionStorage)throw Error('sesión no disponible');return write.call(this,k,v)}});
 await p.click('#ubApply');
 assert.match(await p.innerText('#toast'),/No se pudo conservar la sesión/);
 assert.ok(!p.url().includes('actualizado='));
 return p;
});

prueba('Cable · dos modos, preferencias antiguas y geometría de curvas guardadas',async b=>{
 const p=await abrir(b,{sample:false});
 assert.deepEqual(await p.locator('#cableShape option').evaluateAll(xs=>xs.map(x=>x.value)),['pen','0']);
 const result=await p.evaluate(()=>{
  state=newState();
  const a=newDev('toma_doble',{x:100,y:100}),b=newDev('toma_doble',{x:500,y:300});
  const w1={id:uid(),a:{d:a.id,t:'F'},b:{d:b.id,t:'F'},pts:[[300,150]],bend:1,bow:1.3,color:'negro',gauge:'12'};
  const w2={...w1,id:uid(),bend:-1,bow:.8};state.wires=[w1,w2];
  const sample=()=>state.wires.map(w=>({nodes:wirePts(w),length:wireLen(w)}));
  const before=sample();adoptState(JSON.parse(ser()));
  const after=sample();
  const migrated=['1','-1','0','pen'].map(cableShape=>validateControlSettings({cableShape}).cableShape);
  sel=new Set(['w:'+state.wires[0].id]);sideTab='prop';setMode('select');renderSide();
  return {before,after,migrated,shape:$('#wShape').value};
 });
 assert.deepEqual(result.before,result.after);
 assert.deepEqual(result.migrated,['pen','pen','0','pen']);
 assert.equal(result.shape,'pen');
 assert.deepEqual(await p.locator('#wShape option').evaluateAll(xs=>xs.map(x=>x.value)),['pen','0']);
 await p.selectOption('#wShape','0');
 assert.ok(await p.evaluate(()=>wireSegments(state.wires[0]).every(s=>!s.control&&(Math.abs(s.a.x-s.b.x)<1e-7||Math.abs(s.a.y-s.b.y)<1e-7))));
 await p.evaluate(()=>undo());
 assert.deepEqual(await p.evaluate(()=>({nodes:wirePts(state.wires[0]),length:wireLen(state.wires[0])})),result.before[0]);
 return p;
});

prueba('Cable · alternar Bézier y Ortogonal mantiene el borrador y las curvas',async b=>{
 const p=await abrir(b,{sample:false});
 const ids=await p.evaluate(()=>{
  state=newState();const a=newDev('toma_doble',{x:100,y:100}),b=newDev('toma_doble',{x:600,y:400});
  setMode('wire');return [a.id,b.id];
 });
 await p.selectOption('#cableShape','pen');
 const before=await p.evaluate(ids=>{
  wireClick({hit:'term',id:ids[0],t:'F'});wireClickWithHistory({},{x:250,y:150});
  wireDraft.handles[0].out=[40,-45];wireDraft.handles[1].in=[-35,25];wireDraft.handles[1].out=[35,-25];
  return JSON.parse(JSON.stringify(penDraftSegments(false)[0]));
 },ids);
 await p.selectOption('#cableShape','0');
 assert.ok(await p.evaluate(()=>wireDraft&&wireDraft.pts.length===1&&wireDraft.traceMode==='0'));
 const ortho=await p.evaluate(()=>{
  wireClickWithHistory({},{x:400,y:185});
  return JSON.parse(JSON.stringify(penDraftSegments(false)));
 });
 assert.deepEqual(ortho[0],before);assert.equal(ortho[1].control,null);
 assert.equal(ortho[1].a.y,ortho[1].b.y);
 await p.selectOption('#cableShape','pen');
 assert.ok(await p.evaluate(()=>wireDraft&&wireDraft.pts.length===2&&wireDraft.traceMode==='pen'));
 await p.evaluate(()=>wireClickWithHistory({},{x:470,y:240}));
 await p.selectOption('#cableShape','0');
 const final=await p.evaluate(ids=>{
  wireClick({hit:'term',id:ids[1],t:'F'});
  const w=state.wires[0],segments=wireSegments(w);
  return {count:state.wires.length,draft:wireDraft,first:segments[0],rest:segments.slice(3),length:wireLen(w),saved:sanitizeProject(JSON.parse(ser())).wires[0].controls};
 },ids);
 assert.equal(final.count,1);assert.equal(final.draft,null);assert.deepEqual(final.first,before);
 assert.ok(final.rest.every(s=>!s.control&&(Math.abs(s.a.x-s.b.x)<1e-7||Math.abs(s.a.y-s.b.y)<1e-7)));
 assert.ok(final.length>0&&final.saved[0].length===4);
 return p;
});

prueba('Inspector · ocultar primeros pasos se conserva y Proyecto es independiente',async b=>{
 const p=await abrir(b);
 await p.evaluate(()=>{sideTab='prop';setMode('select');sel.clear();render();renderSide()});
 assert.equal(await p.locator('[data-inspector-section="firstSteps"]').count(),0);
 await p.click('#firstStepsToggle');
 assert.equal(await p.locator('[data-inspector-section="firstSteps"] .steps li').count(),6);
 await p.click('#firstStepsToggle');
 assert.equal(await p.locator('[data-inspector-section="firstSteps"]').count(),0);
 await p.reload();await p.waitForFunction(()=>typeof state==='object'&&document.querySelector('#firstStepsToggle'));
 await p.evaluate(()=>{closeModal();if(tourI>=0)tourEnd()});
 assert.equal(await p.locator('[data-inspector-section="firstSteps"]').count(),0);
 await p.evaluate(()=>{help()});
 assert.equal(await p.isChecked('#showFirstStepsPref'),false);
 await p.check('#showFirstStepsPref');
 await p.evaluate(()=>closeModal());
 assert.equal(await p.locator('[data-inspector-section="firstSteps"] .steps li').count(),6);
 await p.click('#firstStepsToggle');
 await p.evaluate(()=>{const d=state.devices.find(d=>d.type==='bombillo');sel=new Set(['d:'+d.id]);render();renderSide()});
 assert.equal(await p.locator('#inspectorHead').getAttribute('data-context'),'selection');
 assert.equal(await p.locator('#pName').count(),0);
 await p.click('[data-tab=project]');
 assert.equal(await p.locator('#pName').count(),1);
 assert.equal(await p.locator('[data-inspector-section="firstSteps"]').count(),0);
 assert.equal(await p.evaluate(()=>sel.size),1);
 await p.click('[data-tab=prop]');
 assert.equal(await p.locator('#inspectorHead').getAttribute('data-context'),'selection');
 return p;
});
prueba('Inspector · controles de cable sincronizados y herramientas de construcción únicas',async b=>{
 const p=await abrir(b);
 await p.evaluate(()=>{sideTab='prop';setMode('wire')});
 assert.equal(await p.innerText('#inspectorTitle'),'Cable');
 assert.equal(await p.locator('#pName').count(),0);
 await p.selectOption('#insCableShape','0');
 assert.equal(await p.inputValue('#cableShape'),'0');
 await p.selectOption('#cableShape','pen');
 assert.equal(await p.inputValue('#insCableShape'),'pen');
 await p.selectOption('#insCableGauge','14');
 assert.equal(await p.inputValue('#gaugeSel'),'14');
 await p.evaluate(()=>{setMode('room')});
 assert.equal(await p.innerText('#inspectorTitle'),'Espacio');
 assert.equal(await p.locator('#sideBody #buildRoomFields').count(),1);
 assert.equal(await p.locator('#buildRoomW').count(),1);
 await p.fill('#buildRoomW','3+1');
 await p.fill('#buildRoomH','3');
 await p.click('#buildRoomApply');
 assert.ok(await p.evaluate(()=>constructionRoomExact&&constructionSettings().roomW===400&&constructionSettings().roomH===300));
 await p.evaluate(()=>setMode('wall'));
 assert.equal(await p.locator('#sideBody #buildWallFields').count(),1);
 assert.equal(await p.locator('#buildPanel #buildRoomFields').count(),1);
 await p.click('[data-tab=project]');
 assert.equal(await p.locator('#sideBody #buildWallFields').count(),0);
 assert.equal(await p.locator('#buildPanel #buildWallFields').count(),1);
 await p.click('[data-tab=prop]');
 assert.equal(await p.locator('#sideBody #buildWallFields').count(),1);
 assert.equal(await p.locator('#buildWallFields').count(),1);
 await p.evaluate(()=>{setMode('measure');measure={a:{x:0,y:0},b:{x:300,y:400}};renderOv()});
 assert.equal(await p.innerText('#insMeasureStatus'),'Medición completada');
 assert.match(await p.innerText('#insMeasureValue'),/^5(?:[.,]0+)? m$/);
 await p.click('#insMeasureReset');assert.equal(await p.innerText('#insMeasureStatus'),'Marque el primer punto');
 return p;
});

prueba('Alturas 2.17 · bajantes compartidas, cálculo real, cambio de ruta y persistencia',async b=>{
 const p=await abrir(b,{sample:false});
 const r=await p.evaluate(()=>{
  state=newState();state.installation={plane:270,mode:'ceiling',labels:true,defaults:{}};
  state.rooms=[{id:'r',name:'Sala',type:'sala',x:0,y:0,w:600,h:400,height:270}];
  const a={id:'a',type:'toma_doble',x:100,y:100,mountZ:30},d={id:'b',type:'toma_doble',x:400,y:100,mountZ:120};
  state.devices=[a,d];state.wires=['F','N','T'].map((t,i)=>({id:'w'+i,a:{d:'a',t},b:{d:'b',t},pts:[],gauge:'12',color:['negro','blanco','verde'][i]}));
  const w=state.wires[0],plan=wireLen(w)/100,total=installedWireLength(w),runs=verticalRuns().map(x=>[x.len,x.ws.length,x.pipe]);
  const m=materials(),t=installedTubing();
  const saved=sanitizeProject(JSON.parse(ser()));state.installation.mode='floor';
  const floor=installedWireLength(w);
  return {plan,total,runs,floor,saved:saved.devices[0].mountZ,config:saved.installation,materials:m.cab,tube:t['½"']};
 });
 assert.ok(Math.abs(r.total-r.plan-3.9)<1e-7);
 assert.deepEqual(r.runs,[[2.4,3,'½"'],[1.5,3,'½"']]);
 assert.ok(Math.abs(r.floor-r.plan-1.5)<1e-7);
 assert.equal(r.saved,30);assert.equal(r.config.plane,270);
 assert.equal(r.materials['12 AWG Negro'],Math.ceil(r.total*1.1));
 assert.ok(r.tube>=3.9);
 return p;
});
prueba('Alturas 2.17 · inspector individual, múltiple y deshacer',async b=>{
 const p=await abrir(b);
 const ids=await p.evaluate(()=>{const ds=state.devices.filter(d=>d.type==='toma_doble').slice(0,2);setMode('select');sel=new Set(['d:'+ds[0].id]);render();renderSide();return ds.map(d=>d.id)});
 await p.selectOption('#mountPreset','1.50');await p.click('#mountApply');
 assert.equal(await p.evaluate(id=>dev(id).mountZ,ids[0]),150);
 await p.evaluate(ids=>{sel=new Set(ids.map(id=>'d:'+id));render();renderSide()},ids);
 await p.fill('#mountEdit','0,65');await p.click('#mountApply');
 assert.deepEqual(await p.evaluate(ids=>ids.map(id=>dev(id).mountZ),ids),[65,65]);
 await p.evaluate(()=>undo());
 assert.equal(await p.evaluate(id=>dev(id).mountZ,ids[0]),150);
 await p.evaluate(ids=>{sel=new Set(ids.map(id=>'d:'+id));render();renderSide()},ids);
 await p.fill('#mountEdit','999');await p.click('#mountApply');
 assert.equal(await p.evaluate(id=>dev(id).mountZ,ids[0]),150);
 return p;
});
prueba('Alturas 2.17 · techo individual, elevación y exportación',async b=>{
 const p=await abrir(b,{sample:false});
 await p.evaluate(()=>{
  state=newState();state.pid=uid();state.rooms=[{id:'r',name:'Sala',type:'sala',x:0,y:0,w:400,h:300,height:270}];
  newDev('toma_doble',{x:100,y:15});newDev('bombillo',{x:200,y:150});
  changed();setMode('select');sel=new Set(['r:r']);render();renderSide();
 });
 await p.fill('#roomCeiling','2,6');await p.press('#roomCeiling','Tab');
 assert.equal(await p.evaluate(()=>mountZ(state.devices.find(d=>d.type==='bombillo'))),260);
 await p.evaluate(()=>openElevation(state.devices.find(d=>d.type==='toma_doble')));
 await p.fill('[data-elevation-height="0"]','0.7');await p.click('[data-elevation-apply="0"]');
 assert.equal(await p.evaluate(()=>state.devices.find(d=>d.type==='toma_doble').mountZ),70);
 await p.click('#closeElevation');
 await p.evaluate(()=>{state.installation={plane:270,mode:'ceiling',labels:true,defaults:{}};changed();window.print=()=>{};printDoc()});
 assert.match(await p.locator('#print').innerText(),/Alturas de instalación/);
 assert.match(await p.evaluate(()=>exportSVG(false)),/Z 0,70 m/);
 return p;
});

prueba('Distribución 2.18 · alimentador, cargas, caída acumulada y persistencia',async b=>{
 const p=await abrir(b,{sample:false});
 const r=await p.evaluate(()=>{
  state=newState();state.pid=uid();newDev('tablero',{x:0,y:0});
  const sub=newDev('subtablero',{x:200,y:0});
  sub.feeder={breaker:30,gauge:'10',busA:40,slots:12,on:true,lengthM:20,groundGauge:'10'};
  const a=newDev('aire240',{x:500,y:200}),second=newDev('aire120',{x:700,y:200});
  const c=circ(a.c);c.boardId=sub.id;a.va=1800;a.inputW=1440;a.pf=.8;a.mca=12;a.mocp=25;a.use=true;
  autoConnect([a.id],true);
  const v=vdrops()[c.id],sim=simulate(),saved=sanitizeProject(JSON.parse(ser()));
  sub.feeder.on=false;const off=!simulate().dev[a.id].on;sub.feeder.on=true;
  sub.feeder.lengthM=500;a.mca=100;a.mocp=5;
  const messages=check().map(i=>i.m);
  PNL().serviceLength=500;PNL().serviceGauge='14';
  return {on:sim.dev[a.id].on,W:sim.W,off,owned:saved.circuits.find(x=>x.id===c.id).boardId===sub.id,other:a.c!==second.c,total:v.total,branch:v.vd,alerts:messages.some(m=>m.includes('MCA de placa'))&&messages.some(m=>m.includes('MOCP de placa'))&&messages.some(m=>m.includes('supera 5 %')),service:check().some(i=>i.m.includes('acometida')&&i.m.includes('supera 3 %')),fromSub:state.wires.some(w=>w.a.d===sub.id||w.b.d===sub.id)};
 });
 assert.equal(r.on,true);assert.equal(r.W,1440);assert.equal(r.off,true);assert.equal(r.owned,true);assert.equal(r.other,true);assert.ok(r.total>r.branch);assert.equal(r.alerts,true);assert.equal(r.service,true);assert.equal(r.fromSub,true);
 return p;
});
prueba('Distribución 2.18 · módulo de aprendizaje RETIE',async b=>{
 const p=await abrir(b,{sample:false});await p.evaluate(()=>openLearn('norma'));
 const txt=await p.locator('#modalBox').innerText();
 assert.match(txt,/40284/);assert.match(txt,/acometida ≤ 3 %/);assert.match(txt,/alimentadores \+ ramales ≤ 5 %/);
 return p;
});

prueba('Residencial 2.18.1 · símbolos RETIE, conservación y exportación',async b=>{
 const p=await abrir(b);
 const initial=await p.evaluate(()=>JSON.stringify([state.devices,state.wires,state.circuits,vdrops()]));
 await p.selectOption('#symMode','retie');
 assert.equal(await p.evaluate(()=>symbolMode()),'retie');
 assert.ok(await p.locator('#layer [data-symbol-type=tablero]').count());
 assert.ok(await p.locator('#layer [data-symbol-type=bombillo]').count());
 assert.equal(await p.evaluate(()=>JSON.stringify([state.devices,state.wires,state.circuits,vdrops()])),initial);
 assert.equal(await p.evaluate(()=>sanitizeProject(JSON.parse(ser())).symbolMode),'retie');
 assert.match(await p.evaluate(()=>exportSVG(false)),/data-symbol-type="tablero"/);
 await p.evaluate(()=>{window.print=()=>{};printDoc()});
 assert.match(await p.locator('#print').innerText(),/CONVENCIONES · RETIE/);
 await p.evaluate(()=>openLearn('simbolos'));assert.match(await p.locator('#modalBox').innerText(),/1.3.4.a/);
 await p.evaluate(()=>closeModal());await p.selectOption('#symMode','pictogram');
 assert.equal(await p.locator('#layer [data-symbol-type]').count(),0);
 return p;
});
prueba('Residencial 2.18.1 · electrodoméstico de placa y consumo individual',async b=>{
 const p=await abrir(b);
 const id=await p.evaluate(()=>{const d=state.devices.find(d=>d.type==='toma_doble');sel=new Set(['d:'+d.id]);sideTab='prop';setMode('select');renderSide();return d.id});
 const idx=await p.evaluate(()=>APPL.findIndex(a=>a?.n==='Congelador'));
 await p.selectOption('#applianceChoice',String(idx));await p.fill('#applianceW','330');await p.fill('#appliancePF','0.8');await p.click('#applianceApply');
 const r=await p.evaluate(id=>{const d=dev(id),sim=simulate(),o=sanitizeProject(JSON.parse(ser())).devices.find(x=>x.id===id);return [d.va,sim.dev[id].w,o.applianceW,o.appliancePF]},id);
 assert.deepEqual(r,[412.5,330,330,.8]);
 return p;
});
prueba('Residencial 2.18.1 · proyectos de ejemplo independientes y ocupación',async b=>{
 const p=await abrir(b,{sample:false});
 const r=await p.evaluate(()=>{
  const before=ser();
  const data=['estudio','casa1','casa3','casa4'].map(k=>{
   const candidate=buildProjectCandidate(()=>buildResidentialExample(k));
   const old=state;try{state=candidate;const rows=pipeInventory();return {rooms:state.rooms.length,wires:state.wires.length,errors:check().filter(i=>i.l==='error').map(i=>i.m),good:rows.length>0&&rows.every(r=>r.pct==null||r.pct<=r.max+1e-8),sub:subPanels().length,air:state.devices.filter(isAir).length}}finally{state=old}
  });return {data,unchanged:before===ser()};
 });
 assert.equal(r.unchanged,true);assert.equal(r.data.length,4);
 for(const x of r.data){assert.ok(x.rooms>1&&x.wires>20);assert.deepEqual(x.errors,[]);assert.equal(x.good,true)}
 assert.ok(r.data[2].sub&&r.data[2].air===3);assert.ok(r.data[3].sub&&r.data[3].air===4);
 return p;
});

prueba('Residencial 2.18.1 · excepciones RETIE y datos declarados',async b=>{
 const p=await abrir(b);
 const r=await p.evaluate(()=>{
  state.residential={area:45,kva:6,altitude:1800,hotWater:'other'};
  const c=state.circuits.find(c=>c.kind==='cocina'&&!state.devices.some(d=>d.c===c.id));if(c)state.circuits=state.circuits.filter(x=>x!==c);
  const alerts=check().map(x=>x.m);return {noTwo:!alerts.some(m=>m.includes('mínimo DOS circuitos')),noShower:!alerts.some(m=>m.includes('Altitud superior')),saved:sanitizeProject(JSON.parse(ser())).residential};
 });
 assert.equal(r.noTwo,true);assert.equal(r.noShower,true);assert.equal(r.saved.altitude,1800);return p;
});

prueba('Regreso 2.19.1 · conserva proyecto y orienta solo al ejecutable WebView2 anterior',async b=>{
 const p=await abrir(b);
 const old=await p.evaluate(()=>{state.name='Proyecto conservado';changed();return {id:state.pid,n:state.devices.length}});
 await p.evaluate(()=>openLib());
 assert.equal(await p.locator('#legacyReturn').count(),0);
 await p.evaluate(()=>closeModal());
 await p.goto(APP+'?exe=1&native=1&auto=false');
 await p.waitForFunction(()=>typeof state==='object'&&state.name==='Proyecto conservado');
 await p.evaluate(()=>openLib());
 assert.equal(await p.locator('#legacyReturn').count(),1);
 assert.equal(await p.locator('#lbBk').count(),1);
 assert.equal(await p.locator('#lbRs').count(),1);
 assert.deepEqual(await p.evaluate(()=>({id:state.pid,n:state.devices.length})),old);
 assert.equal(await p.locator('#desktopWorkspace').count(),0);
 return p;
});

prueba('RETIE 2.20 · origen, PE y hallazgos documentales',async b=>{
 const p=await abrir(b);
 const r=await p.evaluate(()=>{
  const base=normativeFindings().filter(i=>i.l==='error');
  const panel=getPanel();
  state.normative={regime:'TN-C-S',operator:'Afinia',operatorRef:'Documento por confirmar',earth:'absent',resistance:35,target:25,earthEvidence:'Ejemplo de ensayo',continuity:'failed',dps:'missing',dif:'failed',demandA:state.mainA+1,demandBasis:'Ejemplo',balanceLimit:0};
  PNL().bond='missing-bond';
  const issues=normativeFindings(), saved=sanitizeProject(JSON.parse(ser())).normative;
  const w=state.wires.find(w=>w.role==='tierra'&&circ(w.c));
  w.gauge='18';const pe=normativeFindings().some(i=>i.ref==='w:'+w.id&&i.l==='error'&&i.source.includes('250.122'));
  return {base,issues,saved,pe,min:[15,20,21,60,61,100,101,200,201,300,301].map(minPE)};
 });
 assert.deepEqual(r.base,[]);assert.deepEqual(r.min,[14,12,10,10,8,8,6,6,4,4,null]);
 assert.equal(r.saved.operator,'Afinia');assert.equal(r.saved.resistance,35);assert.ok(r.pe);
 for(const word of ['unión equipotencial','electrodos','continuidad','DPS','diferencial','totalizador'])assert.ok(r.issues.some(i=>i.l==='error'&&i.m.includes(word)),word);
 assert.ok(r.issues.some(i=>i.l==='warn'&&i.m.includes('35 Ω')));return p;
});
prueba('RETIE 2.20 · puente único y alimentadores separados',async b=>{
 const p=await abrir(b);
 const r=await p.evaluate(()=>{
  state=buildProjectCandidate(()=>buildResidentialExample('casa3'));
  const p=getPanel(),sub=subPanels()[0],f=feederCfg(sub);
  PNL().bond='here';
  const wire=(d)=>({id:uid(),a:{d:d.id,t:'N'},b:{d:d.id,t:'T'},pts:[],color:'verde',gauge:'10',role:'tierra',c:null});
  state.wires.push(wire(p));
  const valid=normativeFindings().filter(i=>i.l==='error');
  const bad=wire(sub);state.wires.push(bad);f.groundGauge='14';
  const invalid=normativeFindings().filter(i=>i.l==='error');
  state.wires.pop();f.groundGauge='10';PNL().bond='upstream';
  const contradictory=normativeFindings().some(i=>i.l==='error'&&i.m.includes('contradictorios'));
  return {valid,invalid,contradictory};
 });
 assert.deepEqual(r.valid,[]);assert.ok(r.invalid.some(i=>i.m.includes('Subtablero: neutro')));
 assert.ok(r.invalid.some(i=>i.m.includes('PE del alimentador')));assert.ok(r.contradictory);return p;
});
prueba('RETIE 2.20 · editor, guardado e informe descargable',async b=>{
 const p=await abrir(b);
 await p.evaluate(()=>{sideTab='project';renderSide()});
 await p.click('#normSetup');
 await p.selectOption('[data-norm="regime"]','TN-C-S');
 await p.fill('[data-norm="operator"]','Afinia');
 await p.fill('[data-norm="resistance"]','12.5');
 await p.selectOption('#normBond','here');
 await p.locator('#normForm button[type=submit]').click();
 assert.match(await p.locator('#modalBox').innerText(),/no equivale a una certificación/i);
 assert.match(await p.locator('#modalBox').innerText(),/Afinia/);
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#normCsv')]);
 assert.equal(dl.suggestedFilename(),'Revision_RETIE.csv');
 const csv=fs.readFileSync(await dl.path(),'utf8');assert.match(csv,/Afinia/);assert.match(csv,/12.5/);
 await p.evaluate(()=>closeModal());await p.reload();
 await p.waitForFunction(()=>typeof state==='object'&&state.normative?.operator==='Afinia');
 assert.equal(await p.evaluate(()=>state.normative.resistance),12.5);return p;
});

// ---------------------------------------------------------------- ejecutar
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let ok=0,mal=0;const solo=process.argv[2];
 for(const t of pruebas){if(solo&&!t.n.toLowerCase().includes(solo.toLowerCase()))continue;const t0=Date.now();let p;
  try{p=await t.f(b);if(p&&p.errores.length)throw new Error('errores de JavaScript: '+p.errores.join(' | '));ok++;console.log(`✔ ${t.n} (${Date.now()-t0} ms)`)}
  catch(e){mal++;console.log(`✘ ${t.n}\n   ${String(e.message).split('\n').slice(0,6).join('\n   ')}`)}
  finally{if(p)await p.context().close().catch(()=>{})}}
 await b.close();console.log(`\n${ok} pruebas correctas, ${mal} fallidas`);process.exit(mal?1:0)})();
