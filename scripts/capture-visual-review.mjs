import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PURIN_QA_PLAYWRIGHT||'../.qa-tools/node_modules/playwright/index.mjs');
const base=process.env.PURIN_QA_URL||'http://127.0.0.1:5188';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844}, serviceWorkers:'block'});
p.setDefaultTimeout(6500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const btn=name=>p.getByRole('button',{name,exact:true}),shot=name=>p.screenshot({path:'.qa-artifacts/visual-review/'+name+'.png'}),go=id=>p.goto(base+'/#/app/'+id);
const label=base.includes('github.io')?'pages':'build';
const root='.qa-artifacts/visual-review/'+label;
await mkdir(root,{recursive:true});
const shots=[];
async function capture(id){
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:root+'/'+id+'.png'});
  shots.push(id);
}
await p.goto(base+'/');
await btn('自定义图标').waitFor();
await capture('desktop');
await btn('应用商店').click();
await p.locator('.store-row').first().waitFor();
const ids=await p.locator('.store-row').evaluateAll(rows=>rows.map(r=>r.dataset.appId));
assert.equal(ids.length,23);
while(await btn('安装').count())await btn('安装').first().click();
await p.locator('.toast-layer').waitFor({state:'hidden',timeout:15000});
await btn('返回桌面').click();await p.locator('.home-grid').waitFor();
for(let i=1;i<=4;i++){
 await capture('all-'+i);
 if(await btn('下一页桌面').isDisabled())break;
 await btn('下一页桌面').click();
}
await btn('自定义图标').click();await capture('icons');await btn('取消').click();
for(const id of ['chat','contacts','settings','store',...ids]){
 await p.goto(base+'/#/');
 await p.locator('.home-grid').waitFor();
 await go(id);
 await p.locator('.app-host > :visible:not(.app-loading)').first().waitFor({timeout:15000});
 await p.locator('.app-loading').waitFor({state:'hidden'});
 if(id==='weather') await p.locator('.forecast-refresh:enabled').waitFor({timeout:16000});
 assert.equal(await p.locator('.app-error').count(),0,id);
 const host=p.locator('.app-host');
 const info=await host.evaluate(el=>({w:el.clientWidth,sw:el.scrollWidth,text:el.innerText.trim().slice(0,28)}));
 assert(info.text && info.sw<=info.w+1,JSON.stringify({id,info}));
 await capture(id);
}
await writeFile(root+'/inventory.json',JSON.stringify({base,shots,errors},null,2));
const board=await browser.newPage({viewport:{width:1200,height:1120}});
for(let i=0;i<shots.length;i+=10){
 const group=shots.slice(i,i+10);
 const cards=await Promise.all(group.map(async name=>'<div>'+name+'<img src="data:image/png;base64,'+(await readFile(root+'/'+name+'.png')).toString('base64')+'"></div>'));
 await board.setContent('<style>body{margin:0;background:#e1e1e7;display:grid;grid-template-columns:repeat(5,240px);font:16px/30px system-ui;text-align:center}img{display:block;width:232px;margin:0 auto 12px}</style>'+cards.join(''));
 await board.screenshot({path:root+'/review-'+i+'.png'});
}
console.log(label,shots.length,errors);
assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close();}
