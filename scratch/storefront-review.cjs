const { chromium } = require('./browser-qa/node_modules/playwright');
const fs = require('fs');
(async () => {
 const phase=process.argv[2]||'before'; fs.mkdirSync('scratch/storefront-review',{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const categories=['Spiritual','Nature','Music','Custom'].map((name,i)=>({_id:String(i+1),name,slug:name.toLowerCase(),image:'/custom-print-editorial.png'}));
 const products=Array.from({length:8},(_,i)=>({_id:String(i+1).padStart(24,'0'),name:'QA Poster '+(i+1),slug:'qa-poster-'+(i+1),description:'Isolated preview fixture.',category:categories[i%4].name,images:['/custom-print-editorial.png'],active:true,inventoryVerified:true,featured:i<4,variants:[{_id:'v'+i,size:'A4',paperQuality:'Matte',finish:'Unframed',price:299,stock:5,active:true}]}));
 for (const width of [375,768,1024,1440]) {
  const context=await browser.newContext({viewport:{width,height:900}}); const page=await context.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/**',async route=>{const url=new URL(route.request().url()),p=url.pathname;let data={};if(p==='/api/categories')data={categories};else if(p==='/api/products'){let list=products;if(url.searchParams.get('featured')==='true')list=products.slice(0,4);data={products:list,pagination:{page:1,pages:1,total:list.length}}}else if(p==='/api/banners')data={banners:[]};else if(p==='/api/store-config')data={codCharge:79,onlineDiscount:0,shippingCharge:79,freeShippingMinimum:999};else if(p==='/api/wishlist')data={products:[],ids:[]};else if(p==='/api/products/by-ids')data={products};await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)})});
  await page.goto('http://127.0.0.1:5188/',{waitUntil:'networkidle'});await page.screenshot({path:`scratch/storefront-review/${phase}-home-${width}.png`,fullPage:true});
  const info=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,heroHeight:Math.round(document.querySelector('.editorialHero').getBoundingClientRect().height),cards:document.querySelectorAll('.productCard').length,hero:document.querySelector('h1').innerText}));
  await page.goto('http://127.0.0.1:5188/search',{waitUntil:'networkidle'});await page.screenshot({path:`scratch/storefront-review/${phase}-shop-${width}.png`,fullPage:true});
  const grid=await page.locator('.catalogGrid').evaluate(el=>getComputedStyle(el).gridTemplateColumns); let interactions='not checked'; if(phase==='after'){const card=page.locator('.catalogGrid .productCard').first();await card.getByRole('button',{name:'Add to wishlist'}).click();if(await card.getByRole('button',{name:'Remove from wishlist'}).count()!==1)throw Error('wishlist did not update');await card.getByRole('button',{name:/Add QA Poster 1 to bag/}).click();await page.getByRole('heading',{name:'Poster collection'}).waitFor();if(!(await page.locator('.cartDrawer').innerText()).includes('QA Poster 1'))throw Error('cart did not update');interactions='wishlist and cart passed';}console.log(JSON.stringify({...info,grid,errors,interactions}));await context.close();
 }await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

