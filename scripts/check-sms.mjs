import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PURIN_QA_PLAYWRIGHT||'../.qa-tools/node_modules/playwright/index.mjs');
const browser=await chromium.launch({channel:'chrome',headless:true});
const base=process.env.PURIN_QA_URL||'http://127.0.0.1:5188';
try {
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}); const errors=[];p.on('pageerror',e=>errors.push(e.message));let calls=0,last;
 await p.route('https://qa.invalid/**',r=>{calls++;last=r.request().postDataJSON();return r.fulfill(calls===1?{status:503,body:'unavailable'}:{contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'短信收到，我们约好周六散步'}}]})});});
 await p.goto(base+'/#/app/settings');await p.getByPlaceholder('https://example.com/v1').fill('https://qa.invalid/v1');await p.getByPlaceholder('sk-…').fill('qa-placeholder');await p.getByPlaceholder('例如 deepseek-chat').fill('qa-model');
 await p.goto(base+'/#/app/store');const card=p.locator('.store-row').filter({has:p.locator('.store-row-name',{hasText:'短信'})});await card.getByRole('button',{name:'安装',exact:true}).click();
 await p.goto(base+'/#/app/sms');await p.getByLabel('短信联系人',{exact:true}).selectOption({label:'布丁兔'});await p.getByLabel('短信正文',{exact:true}).fill('周六一起散步');await p.getByRole('button',{name:'发送短信',exact:true}).click();
 await p.getByRole('button',{name:'让角色回复短信',exact:true}).click();await p.getByRole('alert').waitFor();assert.equal(await p.locator('[aria-label="短信记录"] article').count(),1);
 await p.getByRole('button',{name:'让角色回复短信',exact:true}).click();await p.locator('[aria-label="短信记录"] article').filter({hasText:'短信收到'}).waitFor();assert.equal(await p.locator('[aria-label="短信记录"] article').count(),2);assert(last.messages[0].content.includes('当前渠道：短信'));
 await p.reload();await p.getByLabel('短信联系人',{exact:true}).selectOption({label:'布丁兔'});assert.equal(await p.locator('[aria-label="短信记录"] article').count(),2);
 await p.goto(base+'/#/app/chat');await p.getByText('布丁兔',{exact:true}).first().click();await p.getByPlaceholder(/发消息给/).fill('还记得短信吗');await p.getByRole('button',{name:'发送',exact:true}).click();await p.getByPlaceholder(/发消息给/).waitFor();assert(last.messages[0].content.includes('周六一起散步'));
 await p.goto(base+'/#/app/sms');await p.getByLabel('短信联系人',{exact:true}).selectOption({label:'布丁兔'});p.once('dialog',d=>d.dismiss());await p.getByRole('button',{name:'删除短信周六一起散步',exact:true}).click();assert.equal(await p.locator('[aria-label="短信记录"] article').count(),2);p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'删除短信周六一起散步',exact:true}).click();assert.equal(await p.locator('[aria-label="短信记录"] article').count(),1);
 for(const width of [360,390,430]){await p.setViewportSize({width,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await p.goto(base+'/#/app/store');p.once('dialog',d=>d.accept());await card.getByRole('button',{name:'卸载',exact:true}).click();await card.getByRole('button',{name:'安装',exact:true}).click();await p.goto(base+'/#/app/sms');await p.getByLabel('短信联系人',{exact:true}).selectOption({label:'布丁兔'});assert.equal(await p.locator('[aria-label="短信记录"] article').count(),1);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({task:'T11',result:'PASS',checks:['install','outgoing','failure retry no duplicate','incoming','reload','shared chat context','delete cancel and confirm','responsive','uninstall retains data'],errors}));
}finally{await browser.close();}
