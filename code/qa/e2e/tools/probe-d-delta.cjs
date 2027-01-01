// 貂蝉 seq=304 §二 的 4 格 delta 复测（ed8955b → 现头），走陈圆圆 Playwright 通道，零真调
const { chromium } = require('@playwright/test');
const BASE = 'http://192.168.31.114:5175';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const mk = async (w, h) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    return { ctx, p };
  };

  // 1) #/ @1920 —— hero-layout 列比例（PR #40 加了 ≥1600 的 1.5:1）
  let { ctx, p } = await mk(1920, 1080);
  await p.goto(BASE + '/#/'); await p.waitForTimeout(5000);
  const h1920 = await p.evaluate(() => {
    const el = document.querySelector('.hero-layout');
    if (!el) return { present: false };
    const cs = getComputedStyle(el);
    const tracks = cs.gridTemplateColumns.split(' ').filter(Boolean);
    const px = tracks.map((t) => parseFloat(t));
    return { present: true, tracks, ratio: px.length === 2 ? (px[0] / px[1]).toFixed(3) : null, minW: getComputedStyle(document.querySelector('.hero-copy') || el).minWidth };
  });
  console.log('G1 #/ @1920 =', JSON.stringify(h1920));
  const note1920 = await p.evaluate(() => {
    const sheets = [...document.styleSheets];
    const hits = [];
    for (const s of sheets) { let r; try { r = [...(s.cssRules || [])]; } catch { continue; } for (const x of r) { if (x.media && /1600/.test(x.media.mediaText)) { for (const inner of [...(x.cssRules || [])]) if (/hero-layout/.test(inner.selectorText || '')) hits.push(inner.style.gridTemplateColumns); } } }
    return hits;
  });
  console.log('   ≥1600 hero-layout 规则原文 =', JSON.stringify(note1920));

  // 2) #/ @390 —— UI-R1.2-01 复确认
  await ctx.close();
  ({ ctx, p } = await mk(390, 844));
  await p.goto(BASE + '/#/'); await p.waitForTimeout(4500);
  const h390 = await p.evaluate(() => ({
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    heroCopyMinWidth: getComputedStyle(document.querySelector('.hero-copy') ?? document.body).minWidth,
    noticeCount: document.querySelectorAll('.hero-notice').length,
  }));
  console.log('G4 #/ @390 =', JSON.stringify(h390));
  await ctx.close();

  // 3) #/navs @1440 —— 筛选面板是否仍吸顶
  ({ ctx, p } = await mk(1440, 900));
  await p.goto(BASE + '/#/navs'); await p.waitForTimeout(5000);
  const navs = await p.evaluate(() => {
    const el = document.querySelector('aside.filter-panel[aria-label="站点分类"]');
    if (!el) return { present: false };
    const cs = getComputedStyle(el);
    return { present: true, position: cs.position, top: cs.top };
  });
  console.log('G2 #/navs @1440 filter-panel =', JSON.stringify(navs));
  await ctx.close();

  // 4) #/courses @1440 —— 自创蓝是否已回原型值
  ({ ctx, p } = await mk(1440, 900));
  await p.goto(BASE + '/#/courses'); await p.waitForTimeout(5000);
  const courses = await p.evaluate(() => {
    const want = 'rgba(4, 92, 242, 0.08)';
    const bad = 'rgba(20, 80, 242, 0.08)';
    let hitWant = 0; let hitBad = 0; const sample = [];
    for (const el of document.querySelectorAll('*')) {
      const bg = getComputedStyle(el).backgroundColor;
      if (bg === want) { hitWant++; if (sample.length < 3) sample.push((el.className || el.tagName) + '->' + bg); }
      else if (bg === bad) hitBad++;
    }
    return { hitProtoBlue: hitWant, hitSelfBlue: hitBad, sample };
  });
  console.log('G3 #/courses @1440 =', JSON.stringify(courses));
  await ctx.close();

  await browser.close();
})();
