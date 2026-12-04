/*
 * 演示用的原创占位图。
 *
 * 全部是内联 data: SVG，不加载任何官方图片；只在 *.demo.vue 里使用，
 * 组件本身不 import 这个文件，也不会进 npm 包。
 */

const svg = (body: string, viewBox = "0 0 128 128") =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`,
  )}`;

/** 协议棱柱：三块叠起来的晶体，冷色高光。 */
export const prism = svg(`
  <defs>
    <linearGradient id="p" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#effcff"/>
      <stop offset=".45" stop-color="#7fd8e8"/>
      <stop offset="1" stop-color="#3a7ea6"/>
    </linearGradient>
    <linearGradient id="q" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9f2ff"/>
      <stop offset="1" stop-color="#2a5b8a"/>
    </linearGradient>
  </defs>
  <path d="M64 10 106 46 82 114 42 114 22 46Z" fill="url(#p)" stroke="#d9fbff" stroke-width="2"/>
  <path d="M64 10 82 114 42 114Z" fill="url(#q)" opacity=".65"/>
  <path d="M22 46 64 64 106 46M64 64v50" fill="none" stroke="#ffffff" stroke-opacity=".65" stroke-width="2"/>
  <path d="M34 30 52 22 48 46Z" fill="#ffffff" opacity=".5"/>
`);

/** 晶体外壳：一个偏绿的六边形壳。 */
export const crystalShell = svg(`
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e8ffd8"/>
      <stop offset=".55" stop-color="#a7cf57"/>
      <stop offset="1" stop-color="#4a6a24"/>
    </linearGradient>
  </defs>
  <path d="M64 8 108 36v56L64 120 20 92V36Z" fill="url(#s)" stroke="#eaffd4" stroke-width="2"/>
  <path d="M64 8v56l44-28M64 64l-44-28M64 64v56" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="2"/>
  <circle cx="46" cy="42" r="8" fill="#ffffff" opacity=".35"/>
`);

/** 赤铜瓶：带瓶颈与高光的金属瓶。 */
export const bottle = svg(`
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#6d3a22"/>
      <stop offset=".35" stop-color="#d98d5f"/>
      <stop offset=".62" stop-color="#9a4f2f"/>
      <stop offset="1" stop-color="#542817"/>
    </linearGradient>
  </defs>
  <path d="M52 16h24v22l16 20v50c0 8-6 12-14 12H50c-8 0-14-4-14-12V58l16-20Z" fill="url(#b)" stroke="#f3b489" stroke-width="2"/>
  <rect x="48" y="8" width="32" height="12" rx="3" fill="#b86b45" stroke="#f3b489" stroke-width="2"/>
  <path d="M44 62h40v46c0 5-4 8-9 8H53c-5 0-9-3-9-8Z" fill="#2d1a12" opacity=".55"/>
  <path d="M44 38v50" stroke="#ffffff" stroke-opacity=".35" stroke-width="3"/>
`);

/** 瓶内液体：单独一层，演示 80/180 的内容缩放。 */
export const bottleContent = svg(`
  <defs>
    <linearGradient id="l" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9bffdf"/>
      <stop offset="1" stop-color="#0b8f8a"/>
    </linearGradient>
  </defs>
  <path d="M10 60h160v60c0 20-18 32-40 32H50c-22 0-40-12-40-32Z" fill="url(#l)"/>
  <path d="M10 60h160" stroke="#d8fff4" stroke-width="4"/>
`, "0 0 180 180");

/** 折金票：一张带齿边的金色票据。 */
export const goldTicket = svg(`
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff4b0"/>
      <stop offset=".5" stop-color="#e6b833"/>
      <stop offset="1" stop-color="#8c6412"/>
    </linearGradient>
  </defs>
  <path d="M18 34h92l16 16-16 16H18l12-16Z" fill="url(#g)" stroke="#fff8c9" stroke-width="2"/>
  <path d="M18 34v32M110 34v32" stroke="#6b4c09" stroke-width="2" stroke-dasharray="4 4"/>
  <circle cx="64" cy="50" r="13" fill="none" stroke="#7a5710" stroke-width="3"/>
  <path d="M58 50h12M64 44v12" stroke="#7a5710" stroke-width="3"/>
`);

/** 开屏演示用的原创标记：和默认遮罩同构，但改用彩色。 */
export const splashLogo = svg(`
  <rect width="214" height="233" fill="#0d1112"/>
  <path d="M18 0h62l104 119-33 40L18 0Z" fill="#fffa00"/>
  <path d="M18 84h54l71 82-32 40L18 84Z" fill="#d9ff55"/>
  <path d="M18 170h42l34 39-24 24L18 170Z" fill="#00d8c0"/>
`, "0 0 214 233");
