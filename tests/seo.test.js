const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
for (const f of ['index.html', 'kira.html', 'maas.html', 'test.html']) {
  const h = fs.readFileSync(path.join(root, f), 'utf8');
  test(f + ': FAQPage JSON-LD valid and matches visible text', () => {
    const blocks = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const faq = blocks.filter(b => b['@type'] === 'FAQPage');
    assert.equal(faq.length, 1);
    const me = faq[0].mainEntity;
    assert.ok(me.length >= 3 && me.length <= 5);
    for (const q of me) {
      assert.equal(q['@type'], 'Question'); assert.ok(q.name);
      assert.ok(q.acceptedAnswer && q.acceptedAnswer.text);
      const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      assert.ok(h.includes('<summary>' + esc(q.name) + '</summary><p>' + esc(q.acceptedAnswer.text) + '</p>'), 'visible FAQ mismatch: ' + q.name);
    }
  });
  test(f + ': meta description + canonical', () => {
    assert.match(h, /<meta name="description" content="[^"]{80,}"/);
    assert.match(h, /<link rel="canonical" href="https:\/\/repo-m\.github\.io\/araclar\/[^"]*">/);
  });
  test(f + ': no external scripts/styles/fonts', () => {
    assert.ok(!/<script[^>]+src=["']?(https?:)?\/\//i.test(h));
    assert.ok(!/<link[^>]+href=["']?(https?:)?\/\/(?!repo-m\.github\.io)/i.test(h.replace(/<link rel="canonical"[^>]*>/g, '')));
    assert.ok(!/<link[^>]+rel=["']?(stylesheet|preload|preconnect)[^>]+href=["']https?:/i.test(h));
    assert.ok(!/@font-face|fonts\.googleapis/.test(h));
  });
}
