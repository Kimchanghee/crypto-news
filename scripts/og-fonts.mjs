// Font resolution for build-time OG image rendering.
// resvg-js `loadSystemFonts` finds nothing in minimal Linux containers (no fontconfig cache),
// which silently produced text-less cards. Explicit font files keep the cards readable.
import { existsSync } from 'node:fs';

const LATIN = [
  // macOS
  '/System/Library/Fonts/Supplemental/Georgia.ttf',
  '/System/Library/Fonts/Supplemental/Georgia Bold.ttf',
  '/System/Library/Fonts/Supplemental/Courier New.ttf',
  '/System/Library/Fonts/Supplemental/Courier New Bold.ttf',
  // Linux (Liberation)
  '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
];

const KOREAN = [
  '/System/Library/Fonts/AppleSDGothicNeo.ttc',
  '/usr/share/fonts/truetype/nanum/NanumGothic.ttf',
  '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
  process.env.OG_KOREAN_FONT || '',
  '/workspace/.fonts/NotoSansKR-Regular.otf',
  '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
  '/usr/share/fonts/opentype/unifont/unifont.otf',
];

export function fontOptions({ korean = false, defaultFontFamily } = {}) {
  const fontFiles = [...LATIN, ...(korean ? KOREAN : [])].filter((f) => f && existsSync(f));
  return {
    loadSystemFonts: true,
    fontFiles,
    ...(defaultFontFamily ? { defaultFontFamily } : {}),
  };
}

export function hasFonts(options) {
  return Array.isArray(options.fontFiles) && options.fontFiles.length > 0;
}
