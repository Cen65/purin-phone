import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PURIN_QA_PLAYWRIGHT||'../.qa-tools/node_modules/playwright/index.mjs');
const base=process.env.PURIN_QA_URL||'http://127.0.0.1:5188';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844}, serviceWorkers:'block'});
p.setDefaultTimeout(6500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const btn=name=>p.getByRole('button',{name,exact:true}),shot=name=>p.screenshot({path:'.qa-artifacts/visual-review/'+name+'.png'}),go=id=>p.goto(base+'/#/app/'+id);
await p.goto(base+'/');
await btn('展开月历').click();await btn('下个月').click();
assert.equal(await p.locator('.pocket-days [aria-current=date]').count(),0);
await btn('上个月').click();assert.equal(await p.locator('.pocket-days [aria-current=date]').count(),1);
assert(await p.locator('.pocket-calendar').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.home-dock').getBoundingClientRect().top));await shot('month-open');await btn('收起月历').click();
await btn('自定义图标').click();await btn('月白').click();await btn('取消').click();
assert.equal(await p.locator('.home-dock [data-finish=gel]').count(),3);
await btn('自定义图标').click();await btn('雾面').click();await btn('选择世界书图标').click();
const file=p.getByLabel('上传桌面图标');await file.setInputFiles({name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not a picture')});await p.getByRole('alert').waitFor();
const buffer=await p.locator('.studio-modes button').first().locator('svg').screenshot();
await file.setInputFiles({name:'heart.png',mimeType:'image/png',buffer});await p.locator('.studio-grid .beauty-app-icon').waitFor();await shot('icons-custom');await btn('保存').click();await p.reload();
await p.locator('.home-grid .beauty-app-icon').waitFor();assert.equal(await p.locator('.home-dock [data-finish=mist]').count(),3);
await btn('自定义图标').click();await btn('选择世界书图标').click();await btn('恢复默认').click();await btn('果冻').click();await btn('保存').click();await p.reload();await btn('自定义图标').click();await shot('icons-studio');assert.equal(await p.locator('.studio-grid .beauty-app-icon').count(),0);
await btn('取消').click();await btn('管理小组件').click();await btn('添加时钟').click();await btn('完成小组件').click();await btn('自定义图标').click();await btn('月白').click();await btn('保存').click();await p.reload();await p.locator('.widget-clock').waitFor();assert.equal(await p.locator('.home-dock [data-finish=ink]').count(),3);
assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close();}
