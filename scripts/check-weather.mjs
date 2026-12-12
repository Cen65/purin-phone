import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PURIN_QA_PLAYWRIGHT||'../.qa-tools/node_modules/playwright/index.mjs');
const base=process.env.PURIN_QA_URL||'http://127.0.0.1:5188';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844}, serviceWorkers:'block'});
p.setDefaultTimeout(6500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const btn=name=>p.getByRole('button',{name,exact:true}),shot=name=>p.screenshot({path:'.qa-artifacts/visual-review/'+name+'.png'}),go=id=>p.goto(base+'/#/app/'+id);
let fail=false;
await p.route('https://api.open-meteo.com/**',route=>{
const sh=route.request().url().includes('latitude=31.23');
return route.fulfill(fail?{status:503}:{json:{current:{temperature_2m:sh?24:15,relative_humidity_2m:59,apparent_temperature:17,weather_code:1,wind_speed_10m:8},daily:{time:Array.from({length:7},(_,i)=>'2026-12-1'+i),weather_code:[1,2,61,0,0,1,2],temperature_2m_max:[18,19,16,21,22,24,23],temperature_2m_min:[8,7,10,12,11,9,10]}}})});
await go('store');await p.locator('[data-app-id=weather]').getByText('安装',{exact:true}).click();await go('weather');
await btn('刷新天气').waitFor();await p.locator('.toast').first().waitFor({state:'hidden'});
assert.equal(await p.locator('.sky strong').innerText(),'15°');assert.equal(await p.locator('.weather-week>div').count(),7);
for(const width of [390,360,430,1280]){await p.setViewportSize({width,height:844});await shot('weather-'+width);assert(await p.locator('.forecast-body').evaluate(el=>el.scrollWidth<=el.clientWidth))}
await p.setViewportSize({width:390,height:844});await btn('切换城市').click();await shot('weather-list');
await p.getByLabel('搜索城市').fill('shang');fail=true;await btn('上海').click();await btn('重试').waitFor();
assert.equal(await p.locator('.sky strong').count(),0);fail=false;await btn('重试').click();await btn('刷新天气').waitFor();assert.equal(await p.locator('.sky strong').innerText(),'24°');
fail=true;await p.reload();await p.getByText(/显示上次保存/).waitFor();assert.equal(await p.locator('.sky strong').innerText(),'24°');assert.equal(await p.locator('.sky h1').innerText(),'上海');
assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close();}
