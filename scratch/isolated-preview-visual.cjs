const express = require('express');
const { chromium } = require('./browser-qa/node_modules/playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const app = express();
  const root = path.join(__dirname, 'isolated-preview-src', 'dist');
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      return res.status(503).set('Cache-Control', 'no-store').json({error:'Visual preview only: the store backend is disabled.'});
    }
    next();
  });
  app.use(express.static(root));
  app.use((_req, res) => res.sendFile(path.join(root, 'index.html')));
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const output = path.join(__dirname, 'visual-only-preview');
  fs.mkdirSync(output, {recursive:true});
  let browser;
  try {
    browser = await chromium.launch({headless:true, executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
    for (const width of [375,768,1024,1440]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
      await page.goto(base, {waitUntil:'networkidle'});
      assert.equal(await page.getByRole('status').filter({hasText:'Visual preview only'}).count(), 1);
      const geometry = await page.evaluate(() => ({viewport:document.documentElement.clientWidth, content:document.documentElement.scrollWidth, copyRight:document.querySelector('.editorialHeroCopy').getBoundingClientRect().right, artworkLeft:document.querySelector('.editorialHeroVisual').getBoundingClientRect().left}));
      await page.screenshot({path:path.join(output, `home-${width}.png`),fullPage:true});
      console.log(JSON.stringify({width,geometry,errors}));
      await page.close();
      assert.ok(geometry.content <= geometry.viewport, 'Page must not overflow horizontally');
      if (width > 650) assert.ok(geometry.copyRight <= geometry.artworkLeft, 'Hero copy must not overlap the image');
      assert.deepEqual(errors, []);
    }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exit(1); });
