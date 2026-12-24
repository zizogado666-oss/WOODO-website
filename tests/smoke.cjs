const {chromium,devices}=require('playwright');const B=process.env.BASE_URL||'http://localhost:3000';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext();await ctx.route('https://wa.me/**',r=>r.fulfill({body:'wa'}));const p=await ctx.newPage();const cerr=[];p.on('pageerror',e=>cerr.push(String(e)));p.on('console',m=>{if(m.type()==='error')cerr.push(m.text())});
// 1. crawl all internal links on both languages
const seen=new Set(),q=['/en','/ar'];const bad=[];
while(q.length){const u=q.shift();if(seen.has(u))continue;seen.add(u);const r=await p.goto(B+u);if(!r||r.status()!==200){bad.push(u+' '+(r&&r.status()));continue}
 const hrefs=await p.$$eval('a[href]',as=>as.map(a=>a.getAttribute('href')));
 for(const h of hrefs){if(h.startsWith('/')&&!h.startsWith('/_next')){const k=h.split('#')[0];if(!seen.has(k))q.push(k)}else if(!/^(https:\/\/wa\.me\/201009956677|tel:|mailto:|#|\?)/.test(h))bad.push(u+' -> '+h)}
 const imgs=await p.$$eval('img',is=>is.filter(i=>i.getAttribute('alt')===null).length);if(imgs)bad.push(u+' img without alt');
 const h1=await p.$$eval('h1',h=>h.length);if(h1!==1)bad.push(u+' h1 count '+h1);
 const t=await p.title();if(!t)bad.push(u+' no title');}
ok(bad.length===0,`crawled ${seen.size} pages, problems: ${bad.join('; ')||'none'}`);
ok(cerr.length===0,'no console errors while crawling: '+(cerr.slice(0,3).join(' | ')||'none'));
await p.goto(B+'/en',{waitUntil:'networkidle'});const broken=await p.$$eval('img',is=>is.filter(i=>i.complete&&i.naturalWidth===0).length);ok(broken===0,'no broken images on home');
ok((await p.goto(B+'/')).url().endsWith('/en'),'/ redirects to /en');
ok((await p.goto(B+'/fr')).status()===404,'unknown locale is 404');
ok((await p.goto(B+'/en/collection/nope')).status()===404,'unknown product is 404');
await p.goto(B+'/en/collection/studio-desk');await p.click('header a[hreflang="ar"]');await p.waitForURL('**/ar/collection/studio-desk');ok(await p.getAttribute('html','dir')==='rtl','language switch keeps page and sets rtl');
await p.goto(B+'/en/collection');await p.click('main button:text-is("Office")');await p.waitForURL('**c=office');ok((await p.$$('main a[href*="/en/collection/"]')).length===2,'office filter shows 2 pieces');
await p.goto(B+'/en/collection?c=outdoor');await p.waitForTimeout(300);ok((await p.$$('main a[href*="/en/collection/"]')).length===1,'filter from URL works');
await p.goto(B+'/en/custom?product=studio-desk');ok(await p.isVisible('text=Based on'),'product prefilled from link');
const [pop0]=await Promise.all([ctx.waitForEvent('page',{timeout:1500}).catch(()=>null),p.click('button[type=submit]')]);
ok(!pop0&&(await p.$$('[aria-invalid=true]')).length>=3,'empty submit is blocked with errors');
await p.fill('#name','Test Person');await p.fill('#phone','01001234567');await p.fill('#desc','A desk 140 cm wide');await p.fill('#w','140');await p.check('input[value=Walnut]',{force:true});
const [pop]=await Promise.all([ctx.waitForEvent('page'),p.click('button[type=submit]')]);
const url=pop.url();await pop.close();const txt=decodeURIComponent(url.split('text=')[1]||'');
ok(url.includes('201009956677')&&txt.includes('Test Person')&&txt.includes('Atelier Desk')&&txt.includes('Width: 140')&&txt.includes('Walnut'),'custom order opens WhatsApp with full details');
ok(await p.isVisible('text=WhatsApp is opening'),'success state shown');
await p.goto(B+'/ar/contact');await p.fill('#name','زياد');await p.fill('#phone','+201001234567');await p.fill('#desc','سؤال');
const [pop2]=await Promise.all([ctx.waitForEvent('page'),p.click('button[type=submit]')]);ok(decodeURIComponent(pop2.url()).includes('زياد'),'arabic contact form opens WhatsApp');await pop2.close();

// Product configurator writes the chosen options into the WhatsApp message
await p.goto(B+'/en/collection/arch-bookcase');await p.click('label:has-text("Oak")');await p.click('label:has-text("Painted")');await p.click('label:has-text("Made to my size")');
const [pc]=await Promise.all([ctx.waitForEvent('page'),p.click('main a:has-text("Order on WhatsApp") >> visible=true')]);const pt=decodeURIComponent(pc.url());await pc.close();
ok(pt.includes('Qantara Bookcase')&&pt.includes('Oak')&&pt.includes('Painted')&&pt.includes('Made to my size'),'configurator options reach WhatsApp');
// Gallery: thumbnails switch, full-screen viewer opens and closes with Escape
await p.click('[role=tab] >> nth=1');ok(await p.getAttribute('[role=tab] >> nth=1','aria-selected')==='true','gallery thumbnail selects image');
await p.click('button[aria-label="Open full screen"]');ok(await p.isVisible('dialog[open]'),'full-screen viewer opens');await p.keyboard.press('ArrowRight');await p.click('button[aria-label="Zoom in"]');ok(await p.isVisible('button[aria-label="Zoom out"]'),'viewer zooms');await p.keyboard.press('Escape');ok(!(await p.isVisible('dialog[open]')),'viewer closes with Escape');
// Compare: pick two pieces, open the sheet, it lists both
await p.goto(B+'/en/collection');await p.evaluate(()=>localStorage.removeItem('woodo-compare'));await p.reload();
await p.click('button:has-text("Add to compare") >> nth=0');await p.click('button:has-text("Add to compare") >> nth=0');await p.click('button:text-is("Compare")');
ok((await p.$$('dialog[open] a[href*="/en/collection/"]')).length===2,'compare sheet shows 2 pieces');await p.keyboard.press('Escape');
await p.click('button[aria-label="List view"]');ok((await p.$$('main ul a[href*="/en/collection/"]')).length===8,'list view shows all pieces');
// Mega menu opens on hover and links to a family
await p.goto(B+'/en');await p.hover('header button[aria-controls=mega]');await p.waitForTimeout(400);ok(await p.getAttribute('#mega','inert')===null,'mega menu opens on hover');
await p.click('#mega a[href="/en/collection?c=office"]');await p.waitForURL('**c=office');ok(true,'mega menu link navigates');
// Search: English, Arabic spelling variants, empty result, keyboard shortcut
await p.goto(B+'/en');await p.waitForTimeout(500);await p.keyboard.press('/');await p.fill('dialog input[type=search]','desk');ok((await p.textContent('[data-hit]')).includes('Atelier Desk'),'search finds a piece');
await p.fill('dialog input[type=search]','zzzz');ok((await p.$$('[data-hit]')).length===0&&await p.isVisible('text=Nothing matches that'),'search explains an empty result');
await p.fill('dialog input[type=search]','terrace');await p.keyboard.press('Enter');await p.waitForURL(u=>!/\/en$/.test(u.href));await p.waitForTimeout(300);ok(!(await p.isVisible('dialog[open]')),'Enter opens the first result and closes search');
await p.goto(B+'/ar');await p.waitForTimeout(500);await p.click('header button[aria-label="بحث"]');await p.fill('dialog input[type=search]','مكتبه');ok((await p.$$('[data-hit]')).length>0,'Arabic search accepts ه for ة');
// Room and wood filters combine; an impossible mix explains itself and can be cleared
await p.goto(B+'/en/collection?room=dining');await p.waitForTimeout(300);const nd=(await p.$$('main a[href*="/en/collection/"]')).length;ok(nd>0&&nd<8,'room filter narrows the collection');
await p.goto(B+'/en/collection?c=outdoor&room=study');await p.waitForTimeout(300);ok(await p.isVisible('text=No piece fits all'),'empty filter state');await p.click('text=Clear filters');await p.waitForTimeout(400);ok((await p.$$('main a[href*="/en/collection/"]')).length===8,'filters clear');
// Studio: controls redraw the address, the message and the rules
const said=async()=>decodeURIComponent((await p.getAttribute('main a[href*="wa.me"]','href')).replace(/\+/g,' '));
await p.goto(B+'/en/studio?t=shelf&w=9999&h=abc&wood=oak');await p.waitForTimeout(500);ok(await p.inputValue('#s-w')==='240'&&await p.inputValue('#s-h')==='210','studio clamps a bad address');
ok(await p.isVisible('text=An arch needs'),'studio explains when an arch is not possible');
await p.focus('#s-w');await p.keyboard.press('Home');for(let i=0;i<60;i++)await p.keyboard.press('ArrowRight');await p.click('label:has-text("Arched")');
ok(p.url().includes('w=100')&&p.url().includes('top=arch'),'studio keeps the design in the address');
const sm=await said();ok(sm.includes('Width: 100 cm')&&sm.includes('Oak')&&sm.includes('/en/studio?'),'studio message carries the design and its link');
await p.waitForSelector('main canvas');ok((await p.$$eval('.dim',e=>e.map(x=>x.textContent))).includes('100 cm'),'3D labels follow the sliders');
await p.click('text=Take apart');ok(await p.isVisible('text=Put together'),'studio takes the piece apart');
// Saved list becomes one quote request
await p.click('main button:has-text("Add to my list")');await p.goto(B+'/en/collection/studio-desk');await p.click('main button:has-text("Add to my list") >> nth=0');await p.goto(B+'/en/list');await p.waitForTimeout(400);
ok((await p.$$('main ul li')).length===2,'list keeps a piece and a design');await p.click('button[aria-label="One more"] >> nth=1');
const lm=await said();ok(lm.includes('2 × Atelier Desk')&&lm.includes('W 100'),'list writes one quote message');
await p.click('main button[aria-label^="Remove"] >> nth=0');await p.click('main button[aria-label^="Remove"] >> nth=0');ok(await p.isVisible('text=Nothing here yet'),'empty list state');
// Consultation: required fields, no past day, message
await p.goto(B+'/en/consultation');await p.waitForTimeout(400);await p.click('button[type=submit]');ok((await p.$$('[aria-invalid=true]')).length>=3,'consultation needs its fields');
await p.fill('#name','Test Person');await p.fill('#phone','01001234567');await p.fill('#desc','A wall of shelves');await p.fill('input[type=date]','2020-01-01');await p.click('button[type=submit]');ok(await p.isVisible('text=Please choose today'),'consultation refuses a past day');
await p.fill('input[type=date]','2099-01-01');const [cp]=await Promise.all([ctx.waitForEvent('page'),p.click('button[type=submit]')]);const cm=decodeURIComponent(cp.url());await cp.close();ok(cm.includes('2099')&&cm.includes('Test Person'),'consultation opens WhatsApp with the day');
// Unknown addresses get the brand 404
await p.goto(B+'/en/nope');ok(await p.isVisible('text=We could not find that page'),'brand 404 page');
// Without WebGL the studio still works
const ng=await b.newContext();await ng.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});const np=await ng.newPage();await np.goto(B+'/en/studio');ok(await np.waitForSelector('text=needs WebGL',{timeout:8000}).then(()=>true,()=>false),'studio explains missing WebGL');await np.goto(B+'/en');await np.waitForTimeout(800);ok(await np.isVisible('h1'),'home works without WebGL');
const m=await b.newContext({...devices['iPhone 13']});const mp=await m.newPage();await mp.goto(B+'/en');
await mp.click('button[aria-controls=mnav]');await mp.click('#mnav >> text=Projects');await mp.waitForURL('**/en/projects');await mp.waitForTimeout(400);ok(await mp.getAttribute('#mnav','inert')!==null,'mobile menu navigates and closes');
for(const u of ['/en','/ar','/en/custom','/ar/collection/arch-bookcase','/en/projects/cafe','/ar/about','/en/studio','/ar/studio','/en/list','/ar/consultation','/en/nope']){await mp.goto(B+u);ok(!(await mp.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth)),'phone no overflow '+u)}
const t=await b.newContext({viewport:{width:820,height:1180}});const tp=await t.newPage();for(const u of ['/en','/ar/custom','/en/collection','/ar/studio','/en/consultation','/ar/collection/studio-desk']){await tp.goto(B+u);ok(!(await tp.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth)),'tablet no overflow '+u)}
await b.close()})();
