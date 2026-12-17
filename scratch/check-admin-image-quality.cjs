const {chromium}=require(process.env.TEMP+'/pjpw-browser-qa/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{
    const page=await browser.newPage();
    await page.addInitScript(()=>localStorage.setItem('pjpw_token','mock-local-only'));
    let submitted;
    const product={_id:'mock',name:'Local UI fixture',slug:'mock',description:'Local UI fixture only',category:'Test category',images:['/mock.webp'],active:true,inventoryVerified:true,featured:false,discountPrice:10,variants:[{size:'A4',paperQuality:'Matte 250 GSM',finish:'Unframed',price:299,stock:1,active:true}]};
    await page.route('**/api/**',async route=>{
      const req=route.request(),url=new URL(req.url());
      let body={};
      if(url.pathname==='/api/auth/me')body={user:{role:'admin'}};
      else if(url.pathname==='/api/products')body={products:[]};
      else if(url.pathname==='/api/categories')body={categories:[{_id:'c',name:'Test category',slug:'test'}]};
      else if(url.pathname==='/api/store-config')body={imageUploadStorage:'local'};
      else if(url.pathname==='/api/admin/catalog-diagnostics')body={total:1,visible:1,inactive:0,unverified:0,withoutActiveVariants:0,missingImages:0};
      else if(url.pathname==='/api/admin/products'&&req.method()==='GET')body={products:[product],pagination:{page:1,pages:1,total:1}};
      else if(url.pathname==='/api/admin/products/mock'&&req.method()==='PUT'){submitted=req.postDataJSON();body={product};}
      else if(url.pathname==='/api/wishlist')body={products:[]};
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
    });
    await page.goto('http://127.0.0.1:43177/admin/products');
    await page.getByRole('button',{name:'Edit',exact:true}).click();
    await page.locator('label.uploadDrop input[type="file"]').setInputFiles('uploads/products/6c70d6e6-8c72-4072-9a43-77d0e15fcd9e.webp');
    await page.getByText('1096 × 1096 px', {exact:false}).waitFor();
    assert.equal(await page.getByText('Below 300 ppi for A4', {exact:false}).count(),1);
    assert.equal(await page.getByText('Customer-facing mockups are separate from print originals.', {exact:false}).count(),1);
    await page.getByRole('button',{name:'Remove',exact:true}).last().click();
    const discount=page.getByLabel('Discount selling price in ₹ (optional)');
    assert.equal(await discount.inputValue(),'10');
    await discount.fill('');
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('.adminProductEditor'));
    assert.equal(submitted.discountPrice,null);
    assert.equal(submitted.variants[0].price,299);
    console.log('Admin UI mock: image dimensions and low-resolution warning displayed; cleared override saved. No database requests made.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
