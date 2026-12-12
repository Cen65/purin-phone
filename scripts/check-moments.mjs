import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PURIN_QA_PLAYWRIGHT||'../.qa-tools/node_modules/playwright/index.mjs');
const base=process.env.PURIN_QA_URL||'http://127.0.0.1:5188';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844}, serviceWorkers:'block'});
p.setDefaultTimeout(6500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const btn=name=>p.getByRole('button',{name,exact:true}),shot=name=>p.screenshot({path:'.qa-artifacts/visual-review/'+name+'.png'}),go=id=>p.goto(base+'/#/app/'+id);
let fail=true;
await p.route('https://qa.invalid/**',r=>r.fulfill(fail?{status:503,body:'offline'}:{json:{choices:[{message:{content:'一起去看晚霞吧。'}}]}}));
await go('settings?section=ai');
await p.getByPlaceholder('https://example.com/v1').fill('https://qa.invalid/v1');
await p.getByPlaceholder('sk-…').fill('qa-placeholder');
await p.getByPlaceholder('例如 deepseek-chat').fill('qa-model');
await go('moments');await btn('发动态').click();
assert(await btn('发表').isDisabled());
const upload=p.getByLabel('动态照片');
await upload.setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});
await p.getByRole('alert').waitFor();
await p.locator('.moment-write textarea').fill('沿着湖边走，刚好赶上日落。 #周末');
await upload.setInputFiles({name:'lake.png',mimeType:'image/png',buffer:await p.evaluate(()=>{const c=document.createElement('canvas');c.width=500;c.height=255;const ctx=c.getContext('2d');const sky=ctx.createLinearGradient(0,0,0,255);sky.addColorStop(0,'#98abc6');sky.addColorStop(.65,'#ffbd85');sky.addColorStop(.66,'#62778e');sky.addColorStop(1,'#b9bbc8');ctx.fillStyle=sky;ctx.fillRect(0,0,500,255);ctx.fillStyle='ivory';ctx.beginPath();ctx.arc(320,123,30,0,Math.PI*2);ctx.fill();return c.toDataURL().split(',')[1]}).then(s=>Buffer.from(s,'base64'))});
await p.getByAltText('待发配图').waitFor();await shot('moments-compose');
await btn('发表').click();await btn('点赞').click();await btn('写评论').click();
await p.getByPlaceholder('评论一句…').fill('下次再来');await btn('评论').click();
await p.reload();await btn('取消点赞').waitFor();await p.getByText(/下次再来/).waitFor();await p.getByAltText('动态配图').waitFor();
for(const width of [360,390,430,1280]){await p.setViewportSize({width,height:844});assert(await p.locator('.moment-timeline').evaluate(el=>el.scrollWidth<=el.clientWidth));await shot('moments-'+width)}
await btn('取消点赞').click();await btn('谁发一条').click();await p.locator('.moment-status').waitFor();fail=false;await btn('谁发一条').click();await p.getByText('一起去看晚霞吧。',{exact:true}).first().waitFor();
await btn('我的动态').click();assert.equal(await p.locator('.moment-card').count(),1);
p.once('dialog',d=>d.accept());await btn('删除动态').click();await p.locator('.moment-empty').waitFor();
assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close();}
