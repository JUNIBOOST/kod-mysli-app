'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const hero=html.indexOf('<section class="hero">');
const purchase=html.indexOf('<section class="purchase panel"');
const appLayout=html.indexOf('<div class="layout">');
const section=html.slice(purchase,html.indexOf('</section>',purchase));

assert.ok(hero>=0&&purchase>hero&&appLayout>purchase,'purchase section must follow the hero and precede the app');
assert.equal((html.match(/Koupit e-knihu – 179 Kč/g)||[]).length,1);
assert.match(section,/<a\b[^>]*href="https:\/\/kodmysli\.gumroad\.com\/l\/gohrrv"/);
assert.match(section,/<a\b[^>]*target="_blank"[^>]*rel="noopener"/);
assert.match(section,/<a\b[^>]*>Koupit e-knihu – 179 Kč<\/a>/);
assert.match(html,/\.purchase-cta\{[^}]*display:inline-flex[^}]*background:var\(--green\)[^}]*color:white/);
assert.match(html,/@media\(max-width:670px\)[\s\S]*?\.purchase-cta\{width:100%\}/);
assert.doesNotMatch(section,/\b(hidden|aria-hidden)\b/);

console.log('PASS: prominent purchase link is directly below the hero, targets Gumroad, and fills mobile width.');
