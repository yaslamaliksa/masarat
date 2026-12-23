// يقدّم dist محليًا مع gzip وترويسات public/_headers، ليشبه الاستضافة الفعلية: npm run serve
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
// يقرأ BASE_PATH من الإعدادات ليطابق مكان الرفع
const root = process.env.BASE_PATH || readFileSync('src/data/site.ts', 'utf8').match(/BASE_PATH \|\| '(.*?)'/)[1];
const rules = [];
for (const line of readFileSync('dist/_headers', 'utf8').split(/\r?\n/)) {
  if (line.startsWith('/')) rules.push([line.trim().replace('*', ''), []]);
  else if (line.trim()) rules.at(-1)[1].push(line.trim().split(/:\s(.*)/).slice(0, 2));
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const inside = path.startsWith(root);
  let file = inside ? join('dist', normalize('/' + path.slice(root.length))) : '';
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const found = inside && existsSync(file);
  if (!found) file = 'dist/404.html';
  const headers = { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' };
  for (const [prefix, list] of rules) if (path.startsWith(prefix)) for (const [k, v] of list) headers[k] = v;
  let body = readFileSync(file);
  if (/html|js|css|xml|txt/.test(extname(file))) {
    body = gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
  }
  res.writeHead(found ? 200 : 404, headers).end(body);
}).listen(4322, () => console.log('http://localhost:4322' + root));
