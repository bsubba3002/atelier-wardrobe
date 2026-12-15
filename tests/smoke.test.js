// Smoke test: loads the app at phone, tablet and laptop widths, opens every tab, checks overflow and console errors.
// Setup: npm install && npx playwright install chromium   Run: npm test
const { chromium } = require('playwright'); const path = require('path'); const assert = require('assert');
const URL_ = 'file://' + path.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const w of [320, 375, 768, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } }); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(URL_); await p.waitForSelector('#app h2');
    for (const t of await p.$$eval('#nav [data-tab]', n => n.map(x => x.dataset.tab))) {
      if (w < 700) await p.click('#navtog'); await p.click(`#nav [data-tab=${t}]`);
      assert((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `overflow on ${t} at ${w}px`);
    }
    console.log('ok -', w + 'px'); await p.close();
  }
  assert.deepStrictEqual(errs, []); await b.close(); console.log('ALL CHECKS PASSED');
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
