// 웹 버전(../index.html)을 토스용으로 바꿔 src/에 만들어요. 원본 파일은 건드리지 않아요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const src = path.join(here, 'src');

fs.rmSync(src, { recursive: true, force: true });
fs.mkdirSync(path.join(src, 'fonts'), { recursive: true });

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const must = (cond, what) => { if (!cond) { console.error('[prepare] 찾지 못했어요: ' + what); process.exit(1); } };

// 1) 토스 안에서 실행된다는 표시를 가장 먼저
must(html.includes('<head>'), '<head>');
html = html.replace('<head>', '<head>\n<script>window.__AIT__ = true;</script>');

// 2) 핀치 줌 막기
must(/<meta name="viewport"[^>]*>/.test(html), 'viewport meta');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">');

// 3) 웹 전용(홈 화면 앱·아이콘) 연결 빼기
html = html.replace(/<link rel="manifest"[^>]*>\n?/g, '');
html = html.replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n?/g, '');

// 4) 외부 글꼴 대신 앱 안의 글꼴
html = html.replace(/<link rel="preconnect"[^>]*>\n?/g, '');
html = html.replace(/<link rel="stylesheet" href="https:\/\/[^"]*"[^>]*>\n?/g, '');
html = html.replace('</head>', '<link rel="stylesheet" href="./fonts.css">\n<style>html, body { touch-action: pan-x pan-y; }</style>\n</head>');

// 5) 본문 스크립트는 토스 저장소를 다 읽은 뒤에 실행되도록 함수로 감싸기
const mainStart = "<script>\n(function () {\n  'use strict';";
must(html.includes(mainStart), '본문 스크립트 시작');
html = html.replace(mainStart, "<script>\nwindow.__appMain = function () {\n(function () {\n  'use strict';");
const lastClose = html.lastIndexOf('</script>');
must(lastClose > 0, '본문 스크립트 끝');
html = html.slice(0, lastClose) + '};\n' + html.slice(lastClose);

// 6) 토스 연결 코드
html = html.replace('</body>', '<script type="module" src="./bridge.js"></script>\n</body>');

fs.writeFileSync(path.join(src, 'index.html'), html);
fs.copyFileSync(path.join(here, 'bridge.js'), path.join(src, 'bridge.js'));

// 글꼴
const fonts = [
  ['Pretendard', 400, 'Pretendard-Regular.woff2'],
  ['Pretendard', 500, 'Pretendard-Medium.woff2'],
  ['Pretendard', 600, 'Pretendard-SemiBold.woff2'],
  ['Pretendard', 700, 'Pretendard-Bold.woff2'],
  ['Pretendard', 800, 'Pretendard-ExtraBold.woff2'],
  ['JetBrains Mono', 500, 'JetBrainsMono-500.woff2'],
  ['JetBrains Mono', 600, 'JetBrainsMono-600.woff2'],
  ['JetBrains Mono', 700, 'JetBrainsMono-700.woff2'],
];
let css = '';
for (const [family, weight, file] of fonts) {
  fs.copyFileSync(path.join(here, 'fonts', file), path.join(src, 'fonts', file));
  css += `@font-face { font-family: '${family}'; font-weight: ${weight}; font-style: normal; font-display: swap; src: url('./fonts/${file}') format('woff2'); }\n`;
}
fs.writeFileSync(path.join(src, 'fonts.css'), css);
console.log('[prepare] src/ 준비 완료');
