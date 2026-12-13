const { chromium } = require(process.argv[2]);
(async () => { const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1840, height: 1000 }, deviceScaleFactor: 2 });
 await p.goto('file://' + __dirname + '/sheet.html'); await p.waitForTimeout(1800); await p.screenshot({ path: __dirname + '/home4.png', fullPage: true }); await b.close(); })();
