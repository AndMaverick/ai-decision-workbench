'use strict';
// Builds the two single file pages from the sources in src/.
//   node build.js          writes index.html and mao/index.html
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

const VARIANTS = {
  leland: { file: 'index.html', leadin: LELAND_LEADIN, note: "''" },
  mao: { file: path.join('mao', 'index.html'), leadin: MAO_LEADIN, note: MAO_NOTE }
};

function build(name) {
  const v = VARIANTS[name];
  const ui = read('ui_core.js') + read('ui_views.js') + read('ui_draw.js');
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
