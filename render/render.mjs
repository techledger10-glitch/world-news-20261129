import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire('/workspace/mf/tools/node_modules/');
const puppeteer = require('puppeteer-core');

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const day = JSON.parse(readFileSync(join(root, 'data', 'day.json'), 'utf8'));

const ICONS = {
  ballot: '<rect x="3" y="10" width="20" height="12" fill="none" stroke-width="1.8"/><rect x="9" y="10" width="8" height="4" fill="none" stroke-width="1.8"/><path d="M8 10 L13 4 L18 10" fill="none" stroke-width="1.8" stroke-linejoin="round"/>',
  quake: '<path d="M2 17 H7 L9 9 L12 21 L15 12 L17 17 H24" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M5 5 L7 7 M20 4 L18 6" stroke-width="1.6" stroke-linecap="round"/>',
  health: '<path d="M13 22 C13 22 3 16 3 9.5 A5 5 0 0 1 13 6 A5 5 0 0 1 23 9.5 C23 16 13 22 13 22 Z" fill="none" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 10 V15 M10.5 12.5 H15.5" stroke-width="1.8" stroke-linecap="round"/>',
  gavel: '<path d="M4 22 H14" stroke-width="2" stroke-linecap="round"/><rect x="7" y="4" width="9" height="7" transform="rotate(45 11.5 7.5)" fill="none" stroke-width="1.8"/><path d="M12 12 L18 18" stroke-width="2" stroke-linecap="round"/>',
  ship: '<path d="M3 16 H23 L20 22 H6 Z" fill="none" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 16 V9 H18 V16" fill="none" stroke-width="1.6"/><path d="M12 9 V4" stroke-width="1.6"/><path d="M14 2 L18 5 L14 8 Z" fill="currentColor"/>',
};

let html = readFileSync(join(here, 'page.html'), 'utf8')
  .replace(/\{\{DATE\}\}/g, day.date.toUpperCase())
  .replace(/\{\{STRAPLINE\}\}/g, day.strapline.toUpperCase())
  .replace(/\{\{LEAD_REGION\}\}/g, day.lead.region.toUpperCase())
  .replace(/\{\{LEAD_FIELD\}\}/g, day.lead.field.toUpperCase())
  .replace(/\{\{LEAD_COUNTRY\}\}/g, day.lead.country.toUpperCase())
  .replace(/\{\{LEAD_STATUS\}\}/g, day.lead.status)
  .replace(/\{\{LEAD_HEADLINE\}\}/g, day.lead.headline)
  .replace(/\{\{LEAD_DECK\}\}/g, day.lead.deck)
  .replace(/\{\{LEAD_FACTS\}\}/g, day.lead.facts.slice(0, 2).map(f => `<li>${f}</li>`).join('\n'))
  .replace(/\{\{LEAD_GRAPHIC_LABEL\}\}/g, day.lead.graphicLabel)
  .replace(/\{\{LEAD_STAMP\}\}/g, day.lead.stamp)
  .replace(/\{\{LEAD_CHIPS\}\}/g, day.lead.chips.map(c => `<span class="chip-party">${c}</span>`).join(''))
  .replace(/\{\{SECONDS\}\}/g, day.seconds.map((s, i) => `
    <article class="card second" id="second-${i}">
      <div class="card-kicker"><span class="chipx">${s.region.toUpperCase()} &middot; ${s.field.toUpperCase()}</span><span class="status">${s.status}</span><span class="card-country">${s.country.toUpperCase()}</span></div>
      <h3>${s.headline}</h3>
      <p class="deck">${s.deck}</p>
      <ul class="facts">${s.facts.slice(0, 2).map(f => `<li>${f}</li>`).join('')}</ul>
    </article>`).join('\n'))
  .replace(/\{\{BRIEFS\}\}/g, day.briefs.map(b => `
    <article class="card brief">
      <div class="card-kicker"><svg class="pict" viewBox="0 0 26 26" aria-hidden="true">${ICONS[b.icon] || ''}</svg><span class="card-country brief-country">${b.country}</span></div>
      <h4>${b.headline}</h4>
      <p>${b.text}</p>
    </article>`).join('\n'))
  .replace(/\{\{NUMBERS\}\}/g, day.numbers.map(n => `
      <div class="num"><div class="num-figure">${n.figure}</div><div class="num-label">${n.label}</div></div>`).join('\n'))
  .replace(/\{\{SPORT\}\}/g, `<strong>SPORT &mdash; ${'SECOND TEST'}:</strong> ${day.sport.headline}`)
  .replace(/\{\{DATE_CHECK\}\}/g, day.dateCheck)
  .replace(/\{\{SOURCES\}\}/g, `Sources: ${day.sources} &nbsp;&middot;&nbsp; ${day.tally}`);

const css = readFileSync(join(here, 'style.css'), 'utf8');
const js = readFileSync(join(here, 'graphics.js'), 'utf8');
html = html
  .replace('<link rel="stylesheet" href="style.css">', `<style>\n${css}\n</style>`)
  .replace('<script src="graphics.js"></script>', `<script>window.DAY = ${JSON.stringify({regions: day.regions})};\n${js}</script>`);
writeFileSync(join(here, 'page.rendered.html'), html);

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1024, height: 1024, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await new Promise(r => setTimeout(r, 300));
const guard = await page.evaluate(() => {
  let maxBottom = 0, maxRight = 0, worst = '';
  for (const el of document.querySelectorAll('.page *')) {
    const r = el.getBoundingClientRect();
    if (r.bottom > maxBottom) { maxBottom = r.bottom; worst = el.className || el.tagName; }
    if (r.right > maxRight) maxRight = r.right;
  }
  const bands = [...document.querySelector('.page').children].map(k => {
    const r = k.getBoundingClientRect();
    return { cls: k.className.split(' ')[0], top: Math.round(r.top), bottom: Math.round(r.bottom) };
  });
  return {
    scrollH: document.body.scrollHeight, scrollW: document.body.scrollWidth,
    maxBottom: Math.round(maxBottom), maxRight: Math.round(maxRight), worst, bands,
  };
});
console.log('guard', JSON.stringify(guard));
if (guard.scrollH > 1024 || guard.maxBottom > 1024 || guard.maxRight > 1024 || guard.scrollW > 1024) {
  console.error(`GUARD FAIL: scrollHeight=${guard.scrollH} maxBottom=${guard.maxBottom} (${guard.worst}) maxRight=${guard.maxRight}`);
  await browser.close();
  process.exit(1);
}
await page.screenshot({ path: join(root, 'entry.png'), type: 'png' });
await browser.close();
console.log('wrote entry.png');
