const { chromium } = require(process.argv[2]);
(async () => { const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 440, height: 1040 }, deviceScaleFactor: 2 });
 for (const k of ['A','B','C']) { await p.goto('file://' + __dirname + `/tone-${k}.html`); await p.waitForTimeout(1800); await p.screenshot({ path: __dirname + `/tone-${k}.png`, fullPage: true }); }
 await b.close(); })();
