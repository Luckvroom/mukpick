// 재료를 도형으로 그린다. 48x48 SVG, 남색 윤곽선 + 단색 채움.
const INK = "#18223A";

function shapeBody(shape, c) {
  const s = `fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
  switch (shape) {
    case "circle": return `<circle cx="24" cy="25" r="16" ${s}/>`;
    case "oval": return `<ellipse cx="24" cy="25" rx="12.5" ry="17" ${s}/>`;
    case "ovalw": return `<ellipse cx="24" cy="26" rx="18" ry="12" ${s}/>`;
    case "rect": return `<rect x="7" y="13" width="34" height="23" rx="4" ${s}/>`;
    case "square": return `<rect x="10" y="10" width="28" height="28" rx="3" ${s}/>`;
    case "roundsq": return `<rect x="9" y="10" width="30" height="29" rx="11" ${s}/>`;
    case "triangle": return `<path d="M24 7 L41 39 L7 39 Z" ${s}/>`;
    case "bar": return `<rect x="5" y="19" width="38" height="11" rx="5.5" transform="rotate(-32 24 24)" ${s}/>`;
    case "leaf": return `<path d="M24 5 C39 14 40 32 24 43 C8 32 9 14 24 5 Z" ${s}/><path d="M24 12 V38" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    case "drop": return `<path d="M24 6 C31 17 38 23 38 31 A14 14 0 0 1 10 31 C10 23 17 17 24 6 Z" ${s}/>`;
    case "crescent": return `<path d="M9 13 C12 35 33 44 43 29 C30 34 17 27 15 11 Z" ${s}/>`;
    case "semicircle": return `<path d="M6 28 A18 16 0 0 1 42 28 Z" ${s}/><path d="M9 33 H39" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    case "mushroom": return `<rect x="19" y="24" width="10" height="16" rx="3" fill="#F3E6D3" stroke="${INK}" stroke-width="2.5"/><path d="M6 26 A18 16 0 0 1 42 26 Z" ${s}/>`;
    case "cloud": return `<rect x="21" y="28" width="7" height="14" rx="2" fill="#7CB342" stroke="${INK}" stroke-width="2.5"/><circle cx="16" cy="22" r="9" ${s}/><circle cx="32" cy="22" r="9" ${s}/><circle cx="24" cy="15" r="9" ${s}/>`;
    case "heart": return `<path d="M24 41 C9 30 6 20 10 14 C14 8 21 9 24 15 C27 9 34 8 38 14 C42 20 39 30 24 41 Z" ${s}/>`;
    case "chili": return `<path d="M12 12 C16 30 28 40 41 41 C30 34 22 24 19 10 Z" ${s}/><path d="M13 12 L9 6" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case "sprout": return `<path d="M24 42 C24 30 22 22 16 15" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M24 42 C24 30 22 22 16 15" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="15" cy="12" rx="6" ry="4.5" ${s}/>`;
    case "wave": return `<path d="M7 16 Q13 10 19 16 T31 16 T43 16 V34 Q37 40 31 34 T19 34 T7 34 Z" ${s}/>`;
    case "can": return `<rect x="10" y="14" width="28" height="24" rx="3" ${s}/><ellipse cx="24" cy="14" rx="14" ry="4" ${s}/><path d="M10 26 H38" stroke="${INK}" stroke-width="2"/>`;
    case "carton": return `<path d="M13 16 L18 7 H30 L35 16 V42 H13 Z" ${s}/><path d="M13 16 H35" stroke="${INK}" stroke-width="2.5"/><rect x="17" y="24" width="14" height="10" rx="2" fill="#7EB6E8" stroke="${INK}" stroke-width="2"/>`;
    case "cup": return `<path d="M10 16 H38 L34 41 H14 Z" ${s}/><rect x="8" y="11" width="32" height="6" rx="2" fill="${INK}"/>`;
    case "jar": return `<rect x="11" y="15" width="26" height="27" rx="6" ${s}/><rect x="14" y="8" width="20" height="8" rx="2" fill="${INK}"/>`;
    case "bread": return `<path d="M11 41 V22 C6 20 6 9 15 9 H33 C42 9 42 20 37 22 V41 Z" ${s}/>`;
    default: // 직접 입력한 재료: 반찬통
      return `<rect x="7" y="16" width="34" height="23" rx="5" ${s}/><rect x="5" y="11" width="38" height="7" rx="3" fill="${INK}"/>`;
  }
}

const SHINE = {
  circle: [18, 18], oval: [19, 16], ovalw: [16, 21], rect: [14, 19], square: [16, 16],
  roundsq: [17, 17], drop: [19, 27], heart: [15, 18], can: [16, 21], jar: [17, 22], cup: [16, 22],
};

function shapeSVG(shape, color, size = 48) {
  const sh = SHINE[shape];
  const shine = sh
    ? `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="4" ry="2.4" fill="#fff" opacity=".6" transform="rotate(-25 ${sh[0]} ${sh[1]})"/>`
    : "";
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false">${shapeBody(shape, color)}${shine}</svg>`;
}
