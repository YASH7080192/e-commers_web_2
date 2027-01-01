const express = require('express');
const {chromium} = require('./browser-qa/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const app = express(), root = path.join(process.cwd(),'dist');
  app.use(express.static(root));
  app.use((_req,res)=>res.sendFile(path.join(root,'index.html')));
  const server = await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
  const base=`http://127.0.0.1:${server.address().port}`;
  const category={_id:'qa-category',name:'QA Gallery',slug:'qa-gallery'};
  const variants=[{_id:'v1',size:'A4',paperQuality:'Matte',finish:'Unframed',price:299,stock:5,active:true},{_id:'v2',size:'A3',paperQuality:'Matte',finish:'Framed',frame:'Natural',price:499,stock:3,active:true}];
  const products=Array.from({length:4},(_,i)=>({_id:`qa-product-${i}`,slug:`qa-print-${i}`,name:`QA Print ${i+1}`,description:'Synthetic local-only testing fixture.',category:category.name,images:['/custom-print-editorial.png'],variants,featured:true,active:true,inventoryVerified:true}));
  const out='scratch/frontend-gallery-qa';fs.mkdirSync(out,{recursive:true});let browser;
  try {
    browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
    for(const width of [375,768,1024,1440]){
      const context=await browser.newContext({viewport:{width,height:900}});
      await context.addInitScript(()=>localStorage.setItem('pjpw_token','synthetic-ui-only'));
      await context.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==base)return route.abort();
        if(!url.pathname.startsWith('/api/'))return route.continue();
        const name=url.pathname.slice(5);let body;
        if(name==='auth/me')body={user:{id:'qa-admin',role:'admin',name:'QA Admin',email:'qa@example.test'}};
        else if(name==='categories')body={categories:[category]};
        else if(name==='banners')body={banners:[]};
        else if(name==='store-config')body={codCharge:79,onlineDiscount:0,shippingCharge:79,freeShippingMinimum:999};
        else if(name==='products'||name==='products/by-ids')body={products,pagination:{page:1,pages:1,total:4}};
        else if(/^products\/qa-print-\d+$/.test(name))body={product:products[Number(name.slice(-1))]};
        else if(name==='admin/dashboard')body={summary:{revenue:1200,orders:4,newOrders:2,pending:2,processing:0,shipped:1,completed:1,customers:3,products:4,lowStock:0},monthly:[{_id:'2026-10',revenue:500,orders:2},{_id:'2026-11',revenue:700,orders:2}],orders:[],products:[]};
        else if(name==='account/addresses')body={addresses:[{label:'QA home',name:'QA Customer',phone:'9999999999',line1:'10 Test Street',city:'Test City',state:'Test State',postalCode:'110001'}]};
        else if(name==='coupons/validate')body={coupon:{code:'QA10',type:'fixed',value:10}};
        else if(name==='wishlist')body={products:[],items:[]};
        else if(name==='cart')body={cart:{items:[]}};
        else if(name.includes('/reviews'))body={reviews:[]};
        else if(name.includes('/questions'))body={questions:[]};
        else body={};
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
      });
      const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
      const routes=[['home','/'],['shop','/search'],['product','/product/qa-print-0'],['checkout','/checkout'],['admin','/admin']];
      if(width===375||width===1440)routes.push(['cart','/cart'],['wishlist','/wishlist'],['account','/account'],['track','/track'],['custom','/custom-poster'],['about','/about'],['contact','/contact'],['login','/login'],['register','/register']);
      for(const [label,route] of routes){
        await page.goto(base+route,{waitUntil:'networkidle'});
        if(label==='shop'){await page.getByRole('heading',{name:'Art for the walls you love'}).waitFor();await page.locator('.productCard').first().waitFor();if(width<=650){await page.getByRole('button',{name:'Filters'}).click();assert.equal(await page.locator('.catalogFilters.open').count(),1);await page.getByRole('button',{name:'Close filters'}).first().click();}}
        if(label==='product'){try{await page.getByRole('heading',{name:'QA Print 1'}).waitFor({timeout:8000});}catch(error){console.log('product page:',(await page.locator('body').innerText()).slice(0,1800),'errors:',errors);throw error}await page.getByRole('button',{name:/A3/}).click();assert.match(await page.locator('.printPrice').innerText(),/499/);await page.getByRole('button',{name:/Add to cart/}).first().click();await page.locator('.cartDrawer').waitFor();await page.locator('.drawerHead button').click();}
        if(label==='checkout'){await page.getByRole('heading',{name:'Delivery details'}).waitFor();await page.getByRole('option',{name:/QA home/}).waitFor({state:'attached'});assert.equal(await page.locator('.checkoutPage form').evaluate(form=>form.checkValidity()),false);await page.getByLabel('Delivery address').selectOption('0');assert.equal(await page.locator('.checkoutSavedAddress').count(),1);assert.equal(await page.locator('.checkoutPage form').evaluate(form=>form.checkValidity()),true);await page.getByLabel('Coupon code').fill('QA10');await page.getByRole('button',{name:'Apply'}).click();await page.getByText('Coupon QA10 applied:',{exact:false}).waitFor();await page.getByLabel('Coupon code').fill('OTHER');assert.equal(await page.getByText('Coupon QA10 applied:',{exact:false}).count(),0);}
        if(label==='admin'){await page.getByText('Revenue over time').waitFor();assert.equal(await page.locator('.adminRevenueBar').count(),2);}
        assert.equal(await page.locator('footer.homeFooter').count(),label==='admin'?0:1,`Footer count for ${label}`);
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:`${out}/${label}-${width}.png`,fullPage:true});
        const geometry=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
        console.log(JSON.stringify({label,width,...geometry}));assert.ok(geometry.content<=geometry.viewport,`${label} overflows at ${width}`);
      }
      assert.deepEqual(errors,[]);await context.close();
    }
  } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exit(1)});
