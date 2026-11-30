'use strict';
// Builds the two single file pages from the sources in src/.
//   node build.js          writes index.html, leland/index.html and mao/index.html
//   node build.js --check  exits 1 if either file differs from the sources
// No dependencies. Edit src/, then run this, then run the tests.
const fs = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

const MAO_LEADIN =
  '          <p class="small muted" style="margin-top:10px">Came from the MAO Index? The Index looks at your organization. ' +
  'The Atlas takes one AI idea and tests whether it has earned a pilot.</p>\n';

const MAO_NOTE = "'<p class=\"small muted\">Want the organization wide view? Take the free ' +\n" +
  "        '<a href=\"https://www.andmaverick.com/mao-index\" target=\"_blank\" rel=\"noopener noreferrer\">MAO Index</a>, ' +\n" +
  "        'a fifteen question assessment of Model, Action and Orchestration.</p>'";

const LELAND_LEADIN =
  '          <p class="small muted" style="margin-top:10px">Here from Leland? Bring one real AI idea from your own work. ' +
  'The Atlas shows what it would take to earn a pilot, and you leave with a decision brief you can take to your team.</p>\n';

const PAY_DIRECT = "{ readout: 'https://buy.stripe.com/dRmeVd08R5E0foKbEJb7y0m', brief: 'https://buy.stripe.com/3cIcN508R9Ug5Oa6kpb7y0n', gate: 'https://buy.stripe.com/3cIcN5aNv0jG1xU4chb7y0o', counsel: 'https://buy.stripe.com/7sYbJ1g7P1nK6SegZ3b7y0p' }";
const PAY_NONE = "{ readout: '', brief: '', gate: '', counsel: '' }";

const MAIL_DIRECT = "'mailto:andrew@andmaverick.com?subject=Decision%20Atlas%20readout'";

const BRAND_TITLE = 'Decision Atlas by AndMaverick';
const BRAND_FOOTER = 'Decision Atlas by AndMaverick LLC. MIT licensed.';

const VARIANTS = {
  main: { file: 'index.html', leadin: '', note: "''", blocks: 'direct', title: BRAND_TITLE, eyebrow: 'AndMaverick', footer: BRAND_FOOTER, pay: PAY_DIRECT, mail: MAIL_DIRECT, book: "''" },
  leland: { file: path.join('leland', 'index.html'), leadin: LELAND_LEADIN, note: "''", blocks: 'leland', title: 'The Decision Atlas | Andrew Quillen on Leland', eyebrow: 'A decision exercise for Leland clients', footer: 'The Decision Atlas by Andrew Quillen, coach on Leland. MIT licensed.', pay: PAY_NONE, mail: "''", book: "'https://www.joinleland.com/coach/andrew-quillen/ai-services'" },
  mao: { file: path.join('mao', 'index.html'), leadin: MAO_LEADIN, note: MAO_NOTE, blocks: 'direct', title: BRAND_TITLE, eyebrow: 'AndMaverick', footer: BRAND_FOOTER, pay: PAY_DIRECT, mail: MAIL_DIRECT, book: "''" }
};

function keepBlocks(text, keep) {
  // Blocks marked /*@leland*/ ... /*@end*/ or /*@direct*/ ... /*@end*/ ship only in their own page.
  return text.replace(/\/\*@(leland|direct)\*\/\n([\s\S]*?)\/\*@end\*\/\n/g, (m, which, body) => (which === keep ? body : ''));
}

function build(name) {
  const v = VARIANTS[name];
  const ui = keepBlocks(read('ui_core.js'), v.blocks) + read('ui_views.js') + read('ui_draw.js');
  let t = read('template.html');
  const parts = {
    '{{CORE}}': read('core.js').replace(/^\n+|\n+$/g, ''),
    '{{ATLAS}}': read('atlas.js').replace(/^\n+|\n+$/g, ''),
    '{{WORLD}}': read('world.js').replace(/^\n+|\n+$/g, ''),
    '{{UI}}': ui
  };
  Object.keys(parts).forEach((k) => { t = t.split(k).join(parts[k]); });
  t = t.split('{{MAO_LEADIN}}').join(v.leadin);
  t = t.split('{{MAO_NOTE}}').join(v.note);
  t = t.split('{{PAGE_TITLE}}').join(v.title);
  t = t.split('{{EYEBROW}}').join(v.eyebrow);
  t = t.split('{{FOOTER}}').join(v.footer);
  t = t.split('{{PAY_LINKS}}').join(v.pay);
  t = t.split('{{MAIL_LINK}}').join(v.mail);
  if (/\{\{[A-Z_]+\}\}/.test(t)) throw new Error('Unreplaced placeholder in the ' + name + ' build');
  return t;
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  let drift = false;
  Object.keys(VARIANTS).forEach((name) => {
    const out = path.join(__dirname, VARIANTS[name].file);
    const html = build(name);
    if (check) {
      const have = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
      if (have !== html) { console.error(VARIANTS[name].file + ' differs from src/. Run node build.js.'); drift = true; }
    } else {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, html);
      console.log('wrote ' + VARIANTS[name].file + ' (' + html.length + ' bytes)');
    }
  });
  if (drift) process.exit(1);
}

module.exports = { build, VARIANTS };
