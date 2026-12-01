import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PURIN_QA_PLAYWRIGHT || '../.qa-tools/node_modules/playwright/index.mjs');
const base=process.env.PURIN_QA_URL||'http://127.0.0.1:5188';
const b=await chromium.launch({channel:'chrome',headless:true});
try {
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(base+'/#/app/contacts');
for(const tag of ['甲店主','乙老师']){await p.getByRole('button',{name:'新建角色',exact:true}).click();assert(await p.getByRole('button',{name:'保存',exact:true}).isDisabled());await p.getByPlaceholder('角色名字').fill('同名角色');await p.getByPlaceholder('例如：高冷的猫咖店主').fill(tag);await p.getByRole('button',{name:'保存',exact:true}).click();}
await p.reload();await p.getByText('同名角色',{exact:true}).first().waitFor();assert.equal(await p.locator('.contact-row').filter({hasText:'同名角色'}).count(),2);
const find=p.getByPlaceholder('搜索名字或简介');await find.fill('甲店主');assert.equal(await p.locator('.contact-row').count(),1);await p.getByRole('button',{name:'编辑 同名角色',exact:true}).click();await p.getByPlaceholder('角色名字').fill('改名角色');await p.getByRole('button',{name:'保存',exact:true}).click();
await p.getByPlaceholder('搜索名字或简介').fill('不存在');await p.getByText('没有找到匹配的联系人',{exact:true}).waitFor();await p.getByPlaceholder('搜索名字或简介').fill('改名');await p.locator('.contact-main').click();assert((await p.url()).includes('characterId='));
await p.goto(base+'/#/app/contacts');await p.getByRole('button',{name:'编辑 改名角色',exact:true}).click();p.once('dialog',d=>d.dismiss());await p.getByRole('button',{name:'删除',exact:true}).click();await p.getByPlaceholder('角色名字').waitFor();
p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'删除',exact:true}).click();await p.reload();await p.getByText('乙老师',{exact:true}).waitFor();assert.equal(await p.locator('.contact-row').filter({hasText:'改名角色'}).count(),0);assert.equal(await p.locator('.contact-row').filter({hasText:'乙老师'}).count(),1);
const state=await p.evaluate(()=>({characters:JSON.parse(localStorage.getItem('purin.characters')).state.characters,chat:JSON.parse(localStorage.getItem('purin.chat')||'{"state":{"messages":{}}}').state.messages}));assert(!state.characters.some(c=>c.name==='改名角色'));assert.deepEqual(errors,[]);console.log(JSON.stringify({task:'T02',result:'PASS',checks:['blank validation','same names independent','search name/tagline/empty','edit','open correct chat','delete cancel/confirm','reload persistence'],errors}));
}finally{await b.close();}
