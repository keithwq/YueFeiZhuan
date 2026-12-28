/**
 * 《岳飞传：千里江山》2026 宋代立志传 · 零外部依赖静态服务器
 * 默认监听 127.0.0.1:5179（可通过环境变量 PORT 覆盖）
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

export function createStaticServer(rootDir = ROOT_DIR) {
  return http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === '/') relPath = '/index.html';
      const safePath = path.normalize(path.join(rootDir, relPath));
      if (!safePath.startsWith(rootDir)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Not Found: ${relPath}`);
        return;
      }
      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(safePath).pipe(res);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(err));
    }
  });
}

function openStandaloneGameWindow(url) {
  import('node:child_process').then(({ spawn }) => {
    const candidates = [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    ];
    const browserExe = candidates.find((p) => fs.existsSync(p));
    if (browserExe) {
      const child = spawn(browserExe, [`--app=${url}`, '--window-size=1440,900'], {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();
      return;
    }
    const fallback = spawn('cmd.exe', ['/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore'
    });
    fallback.unref();
  }).catch(() => {});
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const host = '127.0.0.1';
  const shouldOpen = process.argv.includes('--open');
  const preferred = Number(process.env.PORT || 5186);
  const candidatePorts = [...new Set([preferred, 5186, 5187, 5189, 5191, 5192, 5179])];

  const tryListen = (idx) => {
    if (idx >= candidatePorts.length) {
      console.error('[YueFeiZhuan] 无法绑定本地预览端口，请指定环境变量 PORT 后重试。');
      process.exit(1);
    }
    const port = candidatePorts[idx];
    const server = createStaticServer(ROOT_DIR);
    server.once('error', (err) => {
      if (err && (err.code === 'EADDRINUSE' || err.code === 'EACCES')) {
        tryListen(idx + 1);
        return;
      }
      throw err;
    });
    server.listen(port, host, () => {
      const url = `http://${host}:${port}`;
      console.log(`[YueFeiZhuan] Static server listening at ${url}`);
      if (shouldOpen) {
        openStandaloneGameWindow(url);
      }
    });
  };

  tryListen(0);
}
