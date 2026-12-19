// 수업 링크용 QR 코드 생성기 (외부 서비스·패키지 없이 기기에서 만든다)
// 바이트 모드, 오류 복원 수준 M, 버전 1~10 (최대 213바이트)

const EC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const TOTAL_CODEWORDS = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const ALIGN: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 0x80 ? 0x11d : 0);
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function generator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    poly.forEach((c, j) => {
      next[j] ^= c;
      next[j + 1] ^= mul(c, EXP[i]);
    });
    poly = next;
  }
  return poly;
}

function errorCorrection(data: number[], degree: number): number[] {
  const gen = generator(degree);
  const rem = [...data, ...new Array(degree).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const factor = rem[i];
    if (factor) gen.forEach((g, j) => { rem[i + j] ^= mul(g, factor); });
  }
  return rem.slice(data.length);
}

function encodeData(bytes: Uint8Array): { version: number; codewords: number[] } {
  let version = 1;
  const capacity = (v: number) => TOTAL_CODEWORDS[v] - EC_PER_BLOCK[v] * BLOCKS[v];
  const headerBits = (v: number) => 4 + (v < 10 ? 8 : 16);
  while (version <= 10 && headerBits(version) + bytes.length * 8 > capacity(version) * 8) version++;
  if (version > 10) throw new Error('QR_TOO_LONG');

  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(4, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  const maxBits = capacity(version) * 8;
  push(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < capacity(version); pad ^= 0xec ^ 0x11) data.push(pad);

  // 블록으로 나눠 섞기
  const blockCount = BLOCKS[version];
  const short = Math.floor(data.length / blockCount);
  const longBlocks = data.length % blockCount;
  const blocks: number[][] = [];
  for (let i = 0, offset = 0; i < blockCount; i++) {
    const size = short + (i >= blockCount - longBlocks ? 1 : 0);
    blocks.push(data.slice(offset, offset + size));
    offset += size;
  }
  const ecc = blocks.map((b) => errorCorrection(b, EC_PER_BLOCK[version]));
  const codewords: number[] = [];
  for (let i = 0; i <= short; i++) blocks.forEach((b) => { if (i < b.length) codewords.push(b[i]); });
  for (let i = 0; i < EC_PER_BLOCK[version]; i++) ecc.forEach((b) => codewords.push(b[i]));
  return { version, codewords };
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  let dark = 0;
  const lines = [m, m.map((_, c) => m.map((row) => row[c]))];
  for (const grid of lines) {
    for (const line of grid) {
      let run = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && line[i] === line[i - 1]) run++;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
      const s = line.map((v) => (v ? '1' : '0')).join('');
      for (let i = 0; i + 11 <= n; i++) {
        const part = s.slice(i, i + 11);
        if (part === '10111010000' || part === '00001011101') score += 40;
      }
    }
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c]) dark++;
      if (r + 1 < n && c + 1 < n && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
}

/** 글자를 QR 격자(true = 검은 칸)로 바꾼다. 너무 길면 예외를 던진다. */
export function createQrMatrix(text: string): boolean[][] {
  const { version, codewords } = encodeData(new TextEncoder().encode(text));
  const n = version * 4 + 17;
  const base: (boolean | null)[][] = Array.from({ length: n }, () => new Array(n).fill(null));

  const finder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        if (row + r < 0 || row + r >= n || col + c < 0 || col + c >= n) continue;
        const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        base[row + r][col + c] = d !== 2 && d !== 4;
      }
    }
  };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (const r of ALIGN[version]) {
    for (const c of ALIGN[version]) {
      if (base[r][c] !== null) continue;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) base[r + y][c + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1;
    }
  }
  for (let i = 8; i < n - 8; i++) { base[6][i] = i % 2 === 0; base[i][6] = i % 2 === 0; }

  const drawFormat = (m: (boolean | null)[][], mask: number) => {
    // 오류 복원 수준 M 의 값은 0
    let rem = mask;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((mask << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) m[i][8] = bit(i);
    m[7][8] = bit(6); m[8][8] = bit(7); m[8][7] = bit(8);
    for (let i = 9; i < 15; i++) m[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) m[8][n - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) m[n - 15 + i][8] = bit(i);
    m[n - 8][8] = true;
  };
  drawFormat(base, 0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      base[b][a] = base[a][b] = ((bits >>> i) & 1) === 1;
    }
  }

  const free = base.map((row) => row.map((v) => v === null));
  let index = 0;
  const total = codewords.length * 8;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < n; v++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? n - 1 - v : v;
        if (!free[r][c]) continue;
        base[r][c] = index < total ? ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) === 1 : false;
        index++;
      }
    }
  }

  let best: boolean[][] | null = null;
  let bestScore = Infinity;
  MASKS.forEach((fn, mask) => {
    const m = base.map((row, r) => row.map((v, c) => (free[r][c] && fn(r, c) ? !v : !!v)));
    drawFormat(m, mask);
    const score = penalty(m);
    if (score < bestScore) { bestScore = score; best = m; }
  });
  return best!;
}
