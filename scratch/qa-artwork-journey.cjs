const {chromium}=require(process.env.TEMP+'/pjpw-browser-qa/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const base='http://127.0.0.1:43127', password='qa-customer-password-2026', email=`customer-${Date.now()}@example.test`;
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});await ctx.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.name));
  await p.goto(base+'/register',{waitUntil:'networkidle'});await p.getByLabel('Full name').fill('QA Customer');await p.getByLabel('Email').fill(email);await p.getByLabel('Mobile').fill('9876543210');await p.getByLabel('Password').fill(password);await p.getByRole('button',{name:'Create account'}).click();await p.waitForURL('**/account');
  await p.goto(base+'/search?q=Botanical',{waitUntil:'networkidle'});await p.getByRole('heading',{name:'QA Botanical Print'}).waitFor();await p.getByRole('link',{name:'View QA Botanical Print'}).click();await p.getByRole('heading',{name:'QA Botanical Print'}).waitFor();
  await p.getByRole('button',{name:/A3.*Matte.*Framed/}).click();await p.getByRole('button',{name:'Add to wishlist'}).click();await p.getByRole('button',{name:'Remove from wishlist'}).waitFor();await p.goto(base+'/wishlist',{waitUntil:'networkidle'});await p.getByRole('heading',{name:'QA Botanical Print'}).waitFor();await p.reload({waitUntil:'networkidle'});await p.getByRole('heading',{name:'QA Botanical Print'}).waitFor();
  await p.goto(base+'/product/qa-botanical-print',{waitUntil:'networkidle'});await p.getByRole('button',{name:/A3.*Matte.*Framed/}).click();await p.getByRole('button',{name:/Add to cart/}).click();await p.goto(base+'/cart',{waitUntil:'networkidle'});await p.getByRole('heading',{name:'QA Botanical Print'}).waitFor();await p.getByRole('link',{name:'Proceed to checkout'}).click();await p.waitForURL('**/checkout');
  for(const [label,value] of [['Full name','QA Customer'],['Mobile number','9876543210'],['Email address',email],['House / building and street','10 Test Road'],['City','New Delhi'],['State','Delhi'],['Six-digit pincode','110001']])await p.getByLabel(label).fill(value);
  await p.getByRole('button',{name:/Place order/}).click();await p.waitForURL('**/order-confirmation/**',{timeout:15000});const number=decodeURIComponent(new URL(p.url()).pathname.split('/').pop());assert.match(number,/^PJ-/);
  const product=await (await p.request.get(base+'/api/products/qa-botanical-print')).json();assert.equal(product.product.variants.find(v=>v.size==='A3').stock,3);
  await p.goto(base+'/orders',{waitUntil:'networkidle'});await p.getByText(number,{exact:false}).first().waitFor();
  const adminctx=await browser.newContext({viewport:{width:1440,height:900}});await adminctx.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());const a=await adminctx.newPage();a.on('pageerror',e=>errors.push(e.name));await a.goto(base+'/admin/login',{waitUntil:'networkidle'});await a.getByLabel('Email').fill('isolated-admin@example.test');await a.getByLabel('Password').fill('qa-admin-only-password');await a.getByRole('button',{name:'Sign in to admin'}).click();await a.waitForURL('**/admin');await a.goto(base+'/admin/orders',{waitUntil:'networkidle'});const order=a.locator('.orderCard').filter({hasText:number});await order.waitFor();await order.getByLabel('Status').selectOption('Delivered');await a.waitForFunction(async number=>{const t=localStorage.getItem('pjpw_token');const r=await fetch('/api/admin/orders?search='+encodeURIComponent(number),{headers:{Authorization:'Bearer '+t}});const j=await r.json();return j.orders?.some(o=>o.orderNumber===number&&o.status==='Delivered')},number);
  await p.goto(base+'/orders',{waitUntil:'networkidle'});await p.getByText('Delivered',{exact:false}).first().waitFor();
  const track=await p.request.get(base+'/api/orders/track/'+number);assert.equal(track.status(),200);assert.equal((await track.json()).order.status,'Delivered');
  await a.goto(base+'/admin/products',{waitUntil:'networkidle'});await a.getByText('QA Botanical Print',{exact:false}).first().waitFor();
  await a.locator('.adminProduct').filter({hasText:'QA Botanical Print'}).getByRole('button',{name:'Edit',exact:true}).click();
  const artwork=a.locator('.privateArtwork');await artwork.getByText('No private print original has been uploaded.').waitFor();
  const png=Buffer.from(await a.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;const context=canvas.getContext('2d');context.fillStyle='#336699';context.fillRect(0,0,1,1);return canvas.toDataURL('image/png').split(',')[1]}),'base64');
  await artwork.locator('input[type=file]').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:png});
  await artwork.getByText('Below 300 ppi for A4',{exact:false}).waitFor();
  await artwork.getByRole('button',{name:'Upload private original'}).click();await artwork.getByText('1 × 1 px · 1 stored version').waitFor();
  assert.deepEqual(errors,[]);console.log(JSON.stringify({registration:true,search:true,variants:true,accountWishlist:true,cart:true,codCheckout:true,stockDecrement:true,adminOrders:true,deliveryStatus:true,customerOrders:true,tracking:true,adminProduct:true,privateArtworkUpload:true,pageErrors:errors}));
  await adminctx.close();await ctx.close();
 }finally{await browser.close()}
})().catch(e=>{console.log('JOURNEY_FAILED '+e.message);process.exitCode=1});
