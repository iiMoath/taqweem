// Runs test/browser.html in headless Chrome and prints the results.
// Usage: node scripts/browser-tests.mjs [path-to-chrome]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript' };

const installed = [
  process.argv[2],
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
// Fall back to a name on PATH (Linux CI images ship google-chrome).
const chrome = installed.find((c) => existsSync(c)) ?? 'google-chrome';

const server = createServer(async (req, res) => {
  const path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!path.startsWith(normalize(root))) return res.writeHead(403).end();
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

server.listen(0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/test/browser.html`;
  const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=5000', '--dump-dom', url];
  execFile(chrome, args, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout) => {
    server.close();
    if (err && !stdout) {
      console.error(`Could not run Chrome (${chrome}): ${err.message}`);
      process.exit(1);
    }
    const m = /<pre id="result">([\s\S]*?)<\/pre>/.exec(stdout);
    const text = m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') : 'NO RESULT';
    console.log(text);
    process.exit(text.startsWith('PASSED') ? 0 : 1);
  });
});
