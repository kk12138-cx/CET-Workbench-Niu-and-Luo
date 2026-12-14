/**
 * Builds a single self-contained HTML file that can be opened by double-clicking
 * (file://), without starting a local server.
 *
 * Output: CET-4/离线版/index.html
 * - JS is bundled as an IIFE and inlined (file:// blocks external ES modules).
 * - CSS and all web fonts are inlined as data URIs.
 * - The favicon is inlined as a data URI.
 * - App content is static; learning data stays in the browser's localStorage.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const outDir = path.join(projectDir, 'dist-standalone');
const offlineDir = path.join(projectDir, '离线版');
const offlineFile = path.join(offlineDir, 'index.html');

await build({
  configFile: false,
  root: projectDir,
  base: './',
  plugins: [react()],
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    // Inline every font/image asset referenced by CSS into data URIs.
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});

const htmlPath = path.join(outDir, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const dataUri = (file, mime) =>
  `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;

const inlineCssFile = (href) => {
  const cssPath = path.resolve(outDir, href.replace(/^\.?\//, ''));
  let css = fs.readFileSync(cssPath, 'utf8');
  // Safety net: inline any remaining local url(...) references (fonts/images).
  css = css.replace(/url\((['"]?)(\.?\/?assets\/[^)'"]+)\1\)/g, (match, quote, ref) => {
    const assetPath = path.resolve(outDir, ref.replace(/^\.?\//, ''));
    if (!fs.existsSync(assetPath)) return match;
    const ext = path.extname(assetPath).toLowerCase();
    const mime =
      ext === '.woff2'
        ? 'font/woff2'
        : ext === '.woff'
          ? 'font/woff'
          : ext === '.svg'
            ? 'image/svg+xml'
            : ext === '.png'
              ? 'image/png'
              : 'application/octet-stream';
    return `url("${dataUri(assetPath, mime)}")`;
  });
  return css;
};

// Inline stylesheets, then remove the original link tags.
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (match, href) => {
    if (!href.startsWith('./') || href.startsWith('//')) return match;
    return `<style>\n${inlineCssFile(href)}\n</style>`;
  },
);

// Inline the IIFE bundle as a classic script so file:// can execute it.
// Classic inline scripts are not deferred, so the script is moved to the end of
// <body> where #root already exists (otherwise React's createRoot fails).
let inlineScript = '';
html = html.replace(
  /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (match, src) => {
    if (!src.startsWith('./') || src.startsWith('//')) return match;
    const jsPath = path.resolve(outDir, src.replace(/^\.\//, ''));
    const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
    inlineScript = `<script>\n${js}\n</script>`;
    return '';
  },
);
if (!inlineScript) {
  throw new Error('Standalone build failed: could not find the bundled script tag to inline.');
}

// Inline the favicon and drop modulepreload/crossorigin leftovers.
const faviconPath = path.join(projectDir, 'public', 'favicon.svg');
html = html.replace(
  /<link\s+rel="icon"[^>]*href="[^"]*"[^>]*>/,
  `<link rel="icon" type="image/svg+xml" href="${dataUri(faviconPath, 'image/svg+xml')}" />`,
);
html = html.replace(/<link\s+rel="modulepreload"[^>]*>/g, '');
html = html.replace(/\s+crossorigin(?=[\s>])/g, '');
// Use a function replacement: the JS bundle contains "$" sequences that would
// otherwise be interpreted as String.replace patterns and corrupt the script.
html = html.replace('</body>', () => `${inlineScript}\n  </body>`);

// Add a build stamp and a friendly offline note for view-source readers.
const stamp = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
}).format(new Date());
html = html.replace(
  '</head>',
  `  <!-- 晨读 · CET-4 学习工作台 · 离线单文件版 · 构建于 ${stamp}（Asia/Shanghai） -->\n  </head>`,
);

fs.mkdirSync(offlineDir, { recursive: true });
fs.writeFileSync(offlineFile, html, 'utf8');
fs.writeFileSync(
  path.join(offlineDir, '使用说明.txt'),
  [
    '晨读 · CET-4 学习工作台（离线单文件版）',
    '',
    '1. 直接双击本文件夹里的 index.html，用 Microsoft Edge 或 Chrome 打开即可使用。',
    '2. 不需要启动任何服务、不需要联网；页面、字体、脚本都在这一个 HTML 文件里。',
    '3. 学习进度保存在当前浏览器的 localStorage 中（按文件位置区分）：',
    '   - 请不要随意移动/重命名本文件夹，否则旧进度可能读不到；',
    '   - 换浏览器或清理站点数据会丢失记录，可先在「学习报告 → 导出记录」备份 JSON。',
    '4. 首次打开是示例进度；点右上角头像 →「学习设置」可以清空进度或重新载入示例。',
    '5. 如果双击后被文本编辑器打开，请右键 → 打开方式 → Microsoft Edge / Chrome。',
    '',
    '开发与测试请回上级目录，见 README.md。',
    '',
  ].join('\r\n'),
  'utf8',
);

fs.rmSync(outDir, { recursive: true, force: true });
const sizeMb = (fs.statSync(offlineFile).size / 1024 / 1024).toFixed(2);
console.log(`离线版已生成：${offlineFile}（${sizeMb} MB）`);
