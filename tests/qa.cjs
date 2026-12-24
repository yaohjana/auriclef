const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const pure=js.slice(js.indexOf('function nextResponse('),js.indexOf('function handleTestResponse('));
const next=vm.runInNewContext(pure+';nextResponse',{MAX_TRIALS:18,MIN_LEVEL:1,MAX_LEVEL:7});
const state=l=>({currentLevel:l,trialCount:0,responseCounts:{}});
let st=state(3);assert.equal(next(st,'not_heard').status,undefined);assert.equal(st.currentLevel,3);next(st,'not_heard');assert.equal(st.currentLevel,4);next(st,'heard');assert.equal(next(st,'heard').status,'heard');
st=state(7);next(st,'unsure');assert.equal(next(st,'unsure').status,'uncertain');
st=state(7);next(st,'not_heard');assert.equal(next(st,'not_heard').status,'unheard');
st=state(3);next(st,'heard');assert.equal(next(st,'not_heard').status,'uncertain');
console.log('PASS algorithm: repeated confirmation, ceiling, uncertainty, contradiction');
const server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(file===root)file=path.join(root,'index.html');if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.json')?'application/json':file.endsWith('.svg')?'image/svg+xml':'image/png');res.end(b);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox','--mute-audio']});
try{
const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{Math.random=()=>.1;});
await page.goto(url);
await page.locator('#acceptFirstVisitBtn').click();
const view=id=>page.locator('#view-'+id);
const prep=async()=>{await page.locator('#noRedFlags').check();for(const c of await page.locator('.prep-step-check').all())await c.check();await page.locator('#disclaimerAgreeCheck').check();};
await page.locator('[data-start-mode="quick"]').first().click();
const checkLock=async(p,flagged)=>{
  assert(await p.locator('#prepLockOverlay').isVisible());
  assert(await p.locator('#prepLockedControls').evaluate(el=>el.disabled&&el.hasAttribute('inert')));
  assert(await p.locator('#prepLockedControls').evaluate(el=>[...el.querySelectorAll('button,input,select,textarea')].every(c=>c.matches(':disabled'))));
  assert(await p.locator('#prepLockRegion').evaluate(el=>{const a=el.querySelector('fieldset').getBoundingClientRect(),b=el.querySelector('.prep-lock-overlay').getBoundingClientRect();return b.top<=a.top+1&&b.bottom>=a.bottom-1&&b.left<=a.left+1&&b.right>=a.right-1;}));
  assert.equal(await p.locator('#urgentMedicalAdvice').isVisible(),flagged);
  assert.equal(await p.locator('#noRedFlags').isDisabled(),flagged);
  assert(await p.locator('#globalStopBtn').isEnabled());
  assert(await p.locator('#view-prep [data-nav="home"]').isEnabled());
};
await checkLock(page,false);
for(const flag of await page.locator('#redFlagChecks input').all()){
  await flag.check();await checkLock(page,true);
  await flag.uncheck();await checkLock(page,false);
}
await page.locator('#noRedFlags').check();
assert(await page.locator('#prepLockOverlay').isHidden());
assert(await page.locator('[data-select-mode="low"]').isEnabled());
await page.locator('#redFlagChecks input').first().check();await checkLock(page,true);
assert.equal(await page.locator('#noRedFlags').isChecked(),false);
const mode=page.locator('[data-select-mode="low"]');
await mode.scrollIntoViewIfNeeded();
const modeBox=await mode.boundingBox();
await page.mouse.click(modeBox.x+modeBox.width/2,modeBox.y+modeBox.height/2);
assert.equal(await mode.evaluate(el=>el.classList.contains('selected')),false);
const details=page.locator('#prepLockedControls details');
await details.locator('summary').scrollIntoViewIfNeeded();
const summaryBox=await details.locator('summary').boundingBox();
await page.mouse.click(summaryBox.x+summaryBox.width/2,summaryBox.y+summaryBox.height/2);
assert.equal(await details.evaluate(el=>el.open),false);
await details.locator('summary').evaluate(el=>el.click());assert.equal(await details.evaluate(el=>el.open),false);
await page.locator('#redFlagChecks input').last().focus();
for(let i=0;i<12;i++){
  await page.keyboard.press('Tab');
  assert(await page.evaluate(()=>!document.querySelector('#prepLockedControls').contains(document.activeElement)));
}
await page.locator('#globalStopBtn').click();
for(const width of [320,375,390,430,768,1024,1440]){
  await page.setViewportSize({width,height:900});await checkLock(page,true);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'prep overflow '+width);
}
await page.locator('#themeToggleBtn').click();await checkLock(page,true);await page.locator('#themeToggleBtn').click();
await page.setViewportSize({width:390,height:844});
console.log('PASS all five red flags, full-area lock, mouse/keyboard, focus, dark mode, 320–1440 viewport');
await page.locator('#redFlagChecks input').first().uncheck();await checkLock(page,false);
await prep();assert(await page.locator('#prepLockOverlay').isHidden());
assert(await page.locator('#prepLockedControls').evaluate(el=>!el.disabled&&!el.hasAttribute('inert')));
assert(await page.locator('#channelVerifiedCheck').isDisabled());assert(await page.locator('#beginTestBtn').isDisabled());
await page.locator('#verifyLeftBtn').click();await page.locator('[data-verify-answer="L"]').waitFor();await page.waitForFunction(()=>!document.querySelector('[data-verify-answer="L"]').disabled);await page.locator('[data-verify-answer="L"]').click();
await page.waitForTimeout(550);await page.locator('#verifyLeftBtn').click();await page.waitForFunction(()=>!document.querySelector('[data-verify-answer="R"]').disabled);await page.locator('[data-verify-answer="R"]').click();assert(await page.locator('#beginTestBtn').isEnabled());console.log('PASS stereo verification and prep');
await page.locator('#beginTestBtn').click();assert(await view('test').isVisible());
await page.waitForTimeout(550);await page.locator('#playToneBtn').click();await page.waitForFunction(()=>!document.querySelector('#respHeardBtn').disabled);
await page.locator('#respHeardBtn').click();assert(await page.locator('#respHeardBtn').isDisabled()); assert.match(await page.locator('#testLevelVal').innerText(),/3 \/ 7/);
await page.waitForTimeout(550);await page.locator('#playToneBtn').click();await page.locator('#stopToneBtn').click();await page.waitForTimeout(1700);assert(await page.locator('#respHeardBtn').isDisabled());console.log('PASS trial completion and interruption');
await page.locator('#endTestBtn').click();await page.getByRole('button',{name:'儲存目前進度並查看結果'}).click();assert(await view('results').isVisible());
assert.match(await page.locator('#resultMetaSummary').innerText(),/未完成/);
const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('auriclef_records_v1')));assert.equal(stored[0].schemaVersion,2);assert.equal(stored[0].completionStatus,'partial');
const dl=page.waitForEvent('download');await page.locator('#exportCsvBtn').click();assert.match((await dl).suggestedFilename(),/\.csv$/);console.log('PASS partial result, local history, CSV download');
for(const width of [320,375,390,430,768,1024,1440]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);}
console.log('PASS result viewport overflow 320–1440');
await page.locator('#brandHomeBtn').click();
for(const width of [320,375,390,430,768,1024,1440]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'home overflow '+width);}
console.log('PASS home viewport overflow 320–1440');
// A separate touch-enabled context checks the shared studio safety route.
const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
try{
  const touch=await mobile.newPage();await touch.goto(url);
  await touch.locator('#acceptFirstVisitBtn').click();
  await touch.locator('.mobile-nav-btn[data-nav="studio"]').tap();
  assert(await touch.locator('#view-prep').isVisible());
  await touch.locator('#redFlagChecks input').first().check();await checkLock(touch,true);
  const button=touch.locator('[data-select-mode="low"]');await button.scrollIntoViewIfNeeded();
  const box=await button.boundingBox();await touch.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  assert.equal(await button.evaluate(el=>el.classList.contains('selected')),false);
  assert(await touch.locator('#beginTestBtn').isDisabled());
  await touch.locator('#view-prep [data-nav="home"]').tap();assert(await touch.locator('#view-home').isVisible());
  console.log('PASS mobile touch, studio safety route and return home');
}finally{await mobile.close();}

await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await context.setOffline(true);await page.reload();assert(await view('home').isVisible());console.log('PASS service-worker offline reload');
assert.deepEqual(errors,[]);console.log('PASS no page errors');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
