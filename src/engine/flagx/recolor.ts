// Regla de color de los vídeos «¿Y si el AMARILLO / AZUL abandonara las banderas?» (copia exacta de tools/flagx/recolor.js).
// amarillo: tono 40-70°, saturación >= 0,35, brillo >= 0,45 (incluye dorado y oro)
// azul:     tono 180-255°, saturación >= 0,25, brillo >= 0,18 (incluye celeste, turquesa claro y azul marino)
export type Col = 'y' | 'b';
const NAMED: Record<string, string> = { red: '#ff0000', gold: '#ffd700', gray: '#808080', grey: '#808080', green: '#008000', olive: '#808000', maroon: '#800000', purple: '#800080', yellow: '#ffff00', blue: '#0000ff', navy: '#000080', white: '#ffffff', black: '#000000', orange: '#ffa500', silver: '#c0c0c0', aqua: '#00ffff', cyan: '#00ffff', teal: '#008080', lime: '#00ff00', fuchsia: '#ff00ff', skyblue: '#87ceeb', royalblue: '#4169e1' };
const hexToRgb = (h: string) => { h = h.replace('#', ''); if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join(''); h = h.slice(0, 6); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const hsv = ([r, g, b]: number[]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; };
export const isCol = (rgb: number[], col: Col) => { const [h, s, v] = hsv(rgb); if (col === 'y') return h >= 40 && h <= 70 && s >= 0.35 && v >= 0.45; return h >= 180 && h <= 255 && s >= 0.25 && v >= 0.18; };
const toRgb = (tok: string) => { const k = tok.toLowerCase(); if (k[0] === '#') return hexToRgb(k); if (k.startsWith('rgb')) { const m = k.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : null; } return NAMED[k] ? hexToRgb(NAMED[k]) : null; };
const COL = /url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|rgb\([^)]*\)|\b[a-zA-Z]+\b/g;
const apply = (svg: string, fix: (tok: string) => string) =>
  svg.replace(/((?:fill|stroke|stop-color|color)\s*=\s*")([^"]*)(")/g, (_m, a, v, b) => a + v.replace(COL, fix) + b)
     .replace(/((?:fill|stroke|stop-color)\s*:\s*)([^;"'}]*)/g, (_m, a, v) => a + v.replace(COL, fix));
/** El color se va: cada relleno de ese color pasa a blanco. */
export const recolor = (svg: string, col: Col, to = '#FFFFFF') =>
  apply(svg, (tok) => { if (tok.toLowerCase().startsWith('url(')) return tok; const rgb = toRgb(tok); return rgb && isCol(rgb, col) ? to : tok; });
/** Solo las piezas de ese color (el resto transparente): es la capa que "sale volando". */
export const isolate = (svg: string, col: Col) =>
  apply(svg, (tok) => { if (tok.toLowerCase().startsWith('url(')) return 'none'; if (tok === 'none') return tok; const rgb = toRgb(tok); return rgb && !isCol(rgb, col) ? 'none' : tok; })
    .replace(/<svg\b/, '<svg fill="none"');
