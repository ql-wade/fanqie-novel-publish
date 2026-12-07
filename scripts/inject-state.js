// 注入 storage state 到新 Chrome 实例并验证登录
const { chromium } = require('playwright');
const state = require(process.env.FQ_STORAGE_STATE || './state/fanqie-storage-state.json');

(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const ctx = browser.contexts()[0];
  if (state.cookies) await ctx.addCookies(state.cookies);
  // localStorage 逐 origin 注入
  for (const o of (state.origins || [])) {
    for (const [k, v] of Object.entries(o.localStorage || {})) {
      await ctx.addInitScript(
        'if (window.location.origin === "' + o.origin + '") { try { localStorage.setItem("' + k.replace(/"/g, '\\"') + '", ' + JSON.stringify(v) + '); } catch(e){} }'
      );
    }
  }
  const page = await ctx.newPage();
  await page.goto('https://fanqienovel.com/main/writer/center', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  const t = await page.evaluate(() => document.body.innerText.slice(0, 300));
  const logged = /工作台|作家|登录/.test(t);
  console.log('logged in:', logged);
  if (!logged) console.log('page text:', t.slice(0, 100));
  await page.close();
  await browser.close();
  process.exit(0);
})();
