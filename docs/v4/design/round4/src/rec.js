const { chromium } = require(process.argv[2]);
(async () => { const b = await chromium.launch({ channel: 'chrome' }); const c = await b.newContext({ viewport: { width: 1340, height: 1000 }, recordVideo: { dir: __dirname + '/v', size: { width: 1340, height: 1000 } } });
 const p = await c.newPage(); await p.goto('file://' + __dirname + '/sheet.html'); await p.evaluate(() => window.scrollTo(0, 130)); await p.waitForTimeout(2200);
 await p.evaluate(() => document.body.classList.add('swipe')); await p.waitForTimeout(1400); await c.close(); await b.close(); })();
