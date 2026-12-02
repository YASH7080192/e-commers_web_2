const {chromium} = require(process.env.TEMP + '/pjpw-browser-qa/node_modules/playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try {
    const results = [];
    for (const [name,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
      const page = await browser.newPage({viewport:{width,height}});
      await page.goto(pathToFileURL(path.resolve('scratch/catalogue-review.html')).href, {waitUntil:'load'});
      const info = await page.evaluate(() => ({images:[...document.images].map(x=>({loaded:x.complete && x.naturalWidth>0,width:x.naturalWidth,height:x.naturalHeight})),cards:document.querySelectorAll('article').length, pageOverflow:document.documentElement.scrollWidth>innerWidth}));
      if (info.cards !== 3 || info.images.length !== 4 || info.images.some(x=>!x.loaded) || info.pageOverflow) throw new Error(`Report check failed for ${name}: ${JSON.stringify(info)}`);
      if (name === 'desktop') {
        const card = page.locator('[data-product="maha"]');
        await card.locator('[data-field="name"]').fill('Review QA title');
        await card.locator('[data-confirm]').check();
        await card.locator('[data-save]').click();
        if (!await card.locator('.review-status').textContent().then(x=>x.includes('Confirmed in this browser'))) throw new Error('Local confirmation did not save');
        await page.reload();
        if (await card.locator('[data-field="name"]').inputValue() !== 'Review QA title' || !await card.locator('[data-confirm]').isChecked()) throw new Error('Local review did not persist');
        await card.locator('[data-field="name"]').fill('Changed after review');
        if (await card.locator('[data-confirm]').isChecked()) throw new Error('Edits must clear review confirmation');
        await page.locator('#make-summary').click();
        const summary = JSON.parse(await page.locator('#review-summary').inputValue());
        if (summary.decisions[0].status !== 'not reviewed' || !summary.note.includes('No production')) throw new Error('Summary did not reflect cleared review');
      }
      results.push({viewport:name,...info});
      await page.close();
    }
    console.log(JSON.stringify(results));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error.message);process.exitCode=1});
