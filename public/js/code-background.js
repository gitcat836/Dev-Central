/* Dev Central — animated code background (vanilla port of the CodeBackground component) */
(function () {
  const SNIPPETS = [
    'const path = require("path");',
    'import { useState } from "react";',
    'if (!config.exists) return null;',
    'app.listen(3000, () => log("ready"));',
    'export default async function main() {',
    '  const res = await fetch(url);',
    '  return res.json();',
    '}',
    'console.log("Dev Central >_");',
    'const [state, setState] = useState(0);',
    'router.get("/api/users", handler);',
    'try { await db.connect(); }',
    'catch (err) { logger.error(err); }',
    'let total = items.reduce((a, b) => a + b, 0);',
    'for (const file of files) await build(file);',
    'git commit -m "feat: ship it"',
    'npm run build && npm run deploy',
    'SELECT * FROM users WHERE active = 1;',
    'fn main() { println!("hello"); }',
    'def fib(n): return n if n < 2 else fib(n-1)+fib(n-2)',
    'docker compose up -d --build',
    'while (true) { tick(); }',
    'const https = require("https");',
    'localhost:5173 → ready in 230ms',
    'type Props = { children: ReactNode };',
    'export const api = createClient(env.URL);',
    '// TODO: refactor this later',
    '@app.route("/health") def ok(): return 200',
    'const server = http.createServer(app);',
    'process.on("exit", cleanup);',
    'await Promise.all(tasks.map(run));',
    'return <Component {...props} />;',
    'interface User { id: string; name: string }',
    'const token = jwt.sign(payload, secret);',
    '#include <stdio.h>',
    'public static void main(String[] args)',
    'echo "deploying..." && ./deploy.sh',
    'const ws = new WebSocket(endpoint);',
    'cache.set(key, value, { ttl: 60 });',
    'export * from "./utils";'
  ];

  const KEYWORDS = new Set([
    'const', 'let', 'var', 'import', 'export', 'default', 'async', 'await',
    'function', 'return', 'if', 'else', 'for', 'while', 'try', 'catch', 'fn',
    'def', 'type', 'interface', 'class', 'public', 'static', 'void', 'new',
    'from', 'SELECT', 'FROM', 'WHERE', 'true', 'false', 'null', 'echo'
  ]);

  const COLORS = {
    keyword: '#5b8def',
    string: '#f5b83d',
    func: '#4cc38a',
    error: '#e5484d',
    comment: '#5a6478',
    plain: '#b6bfd3',
    punct: '#7d879c'
  };

  function tokenize(line) {
    if (line.trim().startsWith('//') || line.trim().startsWith('#')) {
      return [{ text: line, color: COLORS.comment }];
    }
    const tokens = [];
    const re = /("[^"]*"|'[^']*'|`[^`]*`)|([A-Za-z_][\w.]*)(?=\()|([A-Za-z_][\w]*)|(\d+)|(\s+)|(.)/g;
    let m;
    while ((m = re.exec(line))) {
      if (m[1]) tokens.push({ text: m[1], color: COLORS.string });
      else if (m[2]) tokens.push({ text: m[2], color: COLORS.func });
      else if (m[3]) {
        const w = m[3];
        let color = COLORS.plain;
        if (KEYWORDS.has(w)) color = COLORS.keyword;
        else if (/^(err|error|catch|Error)$/i.test(w)) color = COLORS.error;
        tokens.push({ text: w, color });
      } else if (m[4]) tokens.push({ text: m[4], color: COLORS.string });
      else if (m[5]) tokens.push({ text: m[5], color: COLORS.plain });
      else tokens.push({ text: m[6], color: COLORS.punct });
    }
    return tokens;
  }

  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function makeLine() {
    const text = pick(SNIPPETS);
    return { tokens: tokenize(text), typed: 0, total: text.length };
  }

  function makeColumn(x, height) {
    const fontSize = rand(12, 16);
    const lineHeight = fontSize * 1.6;
    const count = Math.ceil(height / lineHeight) + 1;
    const lines = Array.from({ length: count }, () => {
      const l = makeLine();
      l.typed = l.total;
      return l;
    });
    const last = lines[lines.length - 1];
    last.typed = 0;
    return {
      x,
      y: rand(0, lineHeight),
      speed: rand(0.15, 0.55),
      lines,
      alpha: rand(0.35, 0.9),
      fontSize,
      lineHeight,
      typeSpeed: rand(0.4, 1.2)
    };
  }

  function init() {
    const host = document.querySelector('.hero.hero-home');
    if (!host || host.querySelector('#code-bg')) return;

    const wrap = document.createElement('div');
    wrap.id = 'code-bg';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML =
      '<canvas class="cb-canvas"></canvas>' +
      '<div class="cb-glow cb-glow-a"></div>' +
      '<div class="cb-glow cb-glow-b"></div>' +
      '<div class="cb-vignette"></div>' +
      '<div class="cb-scanlines"></div>';
    host.insertBefore(wrap, host.firstChild);

    const canvas = wrap.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let columns = [];
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const mono = (getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace').trim() || 'monospace';

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(host.clientWidth, 320);
      height = Math.max(host.clientHeight, 320);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const colWidth = 300;
      const count = Math.max(3, Math.ceil(width / colWidth) + 1);
      columns = Array.from({ length: count }, (_, i) =>
        makeColumn(i * colWidth + rand(-40, 40), height)
      );
    };

    const drawLine = (col, line, y) => {
      let x = col.x;
      let remaining = Math.floor(line.typed);
      ctx.font = col.fontSize + 'px ' + mono;
      for (const t of line.tokens) {
        if (remaining <= 0) break;
        const text = t.text.slice(0, remaining);
        ctx.fillStyle = t.color;
        ctx.fillText(text, x, y);
        x += ctx.measureText(text).width;
        remaining -= text.length;
      }
      if (line.typed < line.total) {
        ctx.fillStyle = '#f5b83d';
        ctx.fillRect(x + 1, y - col.fontSize * 0.8, col.fontSize * 0.55, col.fontSize);
      }
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = 'alphabetic';
      const col = columns[0];
      if (col) {
        for (let i = 0; i < col.lines.length; i++) {
          drawLine(col, col.lines[i], 30 + i * col.lineHeight);
        }
      }
    };

    let last = performance.now();

    const frame = (now) => {
      const dt = Math.min((now - last) / 16.67, 3);
      last = now;

      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = 'alphabetic';

      for (const col of columns) {
        ctx.globalAlpha = col.alpha;
        col.y += col.speed * dt;

        if (col.y >= col.lineHeight) {
          col.y -= col.lineHeight;
          const recycled = col.lines.shift();
          recycled.typed = 0;
          col.lines.push(recycled);
        }

        const lastLine = col.lines[col.lines.length - 1];
        if (lastLine.typed < lastLine.total) {
          lastLine.typed += col.typeSpeed * dt;
        }

        for (let i = 0; i < col.lines.length; i++) {
          const y = i * col.lineHeight - col.y;
          if (y < -col.lineHeight * 1.5 || y > height + col.lineHeight * 1.5) continue;
          drawLine(col, col.lines[i], y);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    resize();
    if (prefersReduced) drawStatic();
    else raf = requestAnimationFrame(frame);

    const onResize = () => {
      resize();
      if (prefersReduced) drawStatic();
    };
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(host);
    else window.addEventListener('resize', onResize);

    if (!prefersReduced) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(raf);
        else { last = performance.now(); raf = requestAnimationFrame(frame); }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
