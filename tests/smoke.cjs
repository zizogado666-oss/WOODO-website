const {chromium,devices}=require('playwright');const B=process.env.BASE_URL||'http://localhost:3000';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();await ctx.route('https://wa.me/**',r=>r.fulfill({body:'wa'}));const p=await ctx.newPage();
// 1. crawl all internal links on both languages
const seen=new Set(),q=['/en','/ar'];const bad=[];
while(q.length){const u=q.shift();if(seen.has(u))continue;seen.add(u);const r=await p.goto(B+u);if(!r||r.status()!==200){bad.push(u+' '+(r&&r.status()));continue}
 const hrefs=await p.$$eval('a[href]',as=>as.map(a=>a.getAttribute('href')));
 for(const h of hrefs){if(h.startsWith('/')&&!h.startsWith('/_next')){const k=h.split('#')[0];if(!seen.has(k))q.push(k)}else if(!/^(https:\/\/wa\.me\/201009956677|tel:|mailto:|#|\?)/.test(h))bad.push(u+' -> '+h)}
 const imgs=await p.$$eval('img',is=>is.filter(i=>i.getAttribute('alt')===null).length);if(imgs)bad.push(u+' img without alt');
 const h1=await p.$$eval('h1',h=>h.length);if(h1!==1)bad.push(u+' h1 count '+h1);
 const t=await p.title();if(!t)bad.push(u+' no title');}
ok(bad.length===0,`crawled ${seen.size} pages, problems: ${bad.join('; ')||'none'}`);
await p.goto(B+'/en',{waitUntil:'networkidle'});const broken=await p.$$eval('img',is=>is.filter(i=>i.complete&&i.naturalWidth===0).length);ok(broken===0,'no broken images on home');
ok((await p.goto(B+'/')).url().endsWith('/en'),'/ redirects to /en');
ok((await p.goto(B+'/fr')).status()===404,'unknown locale is 404');
ok((await p.goto(B+'/en/collection/nope')).status()===404,'unknown product is 404');
await p.goto(B+'/en/collection/studio-desk');await p.click('header a[hreflang="ar"]');await p.waitForURL('**/ar/collection/studio-desk');ok(await p.getAttribute('html','dir')==='rtl','language switch keeps page and sets rtl');
await p.goto(B+'/en/collection');await p.click('button:has-text("Office")');await p.waitForURL('**c=office');ok((await p.$$('main a[href*="/en/collection/"]')).length===2,'office filter shows 2 pieces');
await p.goto(B+'/en/collection?c=outdoor');await p.waitForTimeout(300);ok((await p.$$('main a[href*="/en/collection/"]')).length===1,'filter from URL works');
await p.goto(B+'/en/custom?product=studio-desk');ok(await p.isVisible('text=Based on'),'product prefilled from link');
const [pop0]=await Promise.all([ctx.waitForEvent('page',{timeout:1500}).catch(()=>null),p.click('button[type=submit]')]);
ok(!pop0&&(await p.$$('[aria-invalid=true]')).length>=3,'empty submit is blocked with errors');
await p.fill('#name','Test Person');await p.fill('#phone','01001234567');await p.fill('#desc','A desk 140 cm wide');await p.fill('#w','140');await p.check('input[value=Walnut]');
const [pop]=await Promise.all([ctx.waitForEvent('page'),p.click('button[type=submit]')]);
const url=pop.url();await pop.close();const txt=decodeURIComponent(url.split('text=')[1]||'');
ok(url.includes('201009956677')&&txt.includes('Test Person')&&txt.includes('Atelier Desk')&&txt.includes('Width: 140')&&txt.includes('Walnut'),'custom order opens WhatsApp with full details');
ok(await p.isVisible('text=WhatsApp is opening'),'success state shown');
await p.goto(B+'/ar/contact');await p.fill('#name','زياد');await p.fill('#phone','+201001234567');await p.fill('#desc','سؤال');
const [pop2]=await Promise.all([ctx.waitForEvent('page'),p.click('button[type=submit]')]);ok(decodeURIComponent(pop2.url()).includes('زياد'),'arabic contact form opens WhatsApp');await pop2.close();
const m=await b.newContext({...devices['iPhone 13']});const mp=await m.newPage();await mp.goto(B+'/en');
await mp.click('button[aria-controls=mnav]');await mp.click('#mnav >> text=Projects');await mp.waitForURL('**/en/projects');await mp.waitForTimeout(300);ok(!(await mp.isVisible('#mnav')),'mobile menu navigates and closes');
for(const u of ['/en','/ar','/en/custom','/ar/collection/arch-bookcase','/en/projects/cafe','/ar/about']){await mp.goto(B+u);ok(!(await mp.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth)),'phone no overflow '+u)}
const t=await b.newContext({viewport:{width:820,height:1180}});const tp=await t.newPage();for(const u of ['/en','/ar/custom','/en/collection']){await tp.goto(B+u);ok(!(await tp.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth)),'tablet no overflow '+u)}
await b.close()})();
