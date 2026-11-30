// Reconstruye build/icon.png desde assets/*.b64
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
for (const f of ['icon.png']) {
  const src = path.join(root, 'assets', f + '.b64');
  if (fs.existsSync(src)) fs.writeFileSync(path.join(root, 'build', f), Buffer.from(fs.readFileSync(src, 'utf8').trim(), 'base64'));
}
