export function centerOf(coord, gridCfg) {
  if (gridCfg.orientation !== 'pointy-top') {
    throw new Error(`Unsupported orientation: ${gridCfg.orientation}`);
  }
  const size = gridCfg.hexSize;
  const width = Math.sqrt(3) * size;
  const xOffset = (coord.row & 1) ? width / 2 : 0;
  return {
    x: gridCfg.origin.x + coord.col * width + width / 2 + xOffset,
    y: gridCfg.origin.y + coord.row * 1.5 * size + size,
  };
}

export function cornersOf(coord, gridCfg) {
  const center = centerOf(coord, gridCfg);
  const size = gridCfg.hexSize;
  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 180 * (30 + 60 * i);
    corners.push({
      x: center.x + size * Math.cos(angle),
      y: center.y + size * Math.sin(angle),
    });
  }
  return corners;
}

const LABEL_RE = /^([A-Z]+)-(\d+)$/;

export function labelFromCoord({ row, col }) {
  return `${rowLetters(row)}-${col}`;
}

export function coordFromLabel(label) {
  const m = LABEL_RE.exec(label);
  if (!m) throw new Error(`Invalid hex label: ${label}`);
  return { row: lettersToRow(m[1]), col: Number(m[2]) };
}

function rowLetters(row) {
  let n = row;
  let s = '';
  while (true) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return s;
}

function lettersToRow(letters) {
  let n = 0;
  for (const c of letters) {
    n = n * 26 + (c.charCodeAt(0) - 64);
  }
  return n - 1;
}

const EVEN_ROW_DIRS = [
  [0,  1], [1,  0], [1, -1], [0, -1], [-1, -1], [-1,  0],
];
const ODD_ROW_DIRS = [
  [0,  1], [1,  1], [1,  0], [0, -1], [-1,  0], [-1,  1],
];

export function neighbors(coord) {
  const dirs = (coord.row & 1) ? ODD_ROW_DIRS : EVEN_ROW_DIRS;
  return dirs.map(([dr, dc]) => ({ row: coord.row + dr, col: coord.col + dc }));
}
