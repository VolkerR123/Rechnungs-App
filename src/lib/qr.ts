export interface QrMatrix {
  size: number;
  modules: boolean[][];
}

const EXP = new Array<number>(512);
const LOG = new Array<number>(256);
for (let i = 0; i < 8; i++) EXP[i] = 1 << i;
for (let i = 8; i < 256; i++) EXP[i] = EXP[i - 4] ^ EXP[i - 5] ^ EXP[i - 6] ^ EXP[i - 8];
for (let i = 0; i < 256; i++) EXP[i + 255] = EXP[i];
for (let i = 0; i < 255; i++) LOG[EXP[i]] = i;

function gmul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
}

function polyMul(p: number[], q: number[]): number[] {
  const r = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++)
    for (let j = 0; j < q.length; j++) r[i + j] ^= gmul(p[i], q[j]);
  return r;
}

function generatorPoly(degree: number): number[] {
  let p = [1];
  for (let i = 0; i < degree; i++) p = polyMul(p, [1, EXP[i]]);
  return p;
}

type RsSpec = [ecPerBlock: number, g1Blocks: number, g1Data: number, g2Blocks: number, g2Data: number];

const RS_TABLE: Record<number, RsSpec> = {
  1: [10, 1, 16, 0, 0], 2: [16, 1, 28, 0, 0], 3: [26, 1, 44, 0, 0], 4: [18, 2, 32, 0, 0],
  5: [24, 2, 43, 0, 0], 6: [16, 4, 27, 0, 0], 7: [18, 4, 31, 0, 0], 8: [22, 2, 38, 2, 39],
  9: [22, 3, 36, 2, 37], 10: [26, 4, 43, 1, 44], 11: [30, 1, 50, 4, 51], 12: [22, 2, 32, 6, 33],
  13: [26, 4, 39, 2, 40], 14: [30, 3, 36, 4, 37], 15: [22, 5, 41, 5, 42], 16: [24, 5, 47, 5, 48],
  17: [28, 1, 50, 10, 51], 18: [30, 5, 48, 5, 49], 19: [28, 3, 36, 10, 37], 20: [28, 3, 40, 11, 41],
};

const ALIGNMENT: Record<number, number[]> = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38],
  8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58],
  13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74],
  17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90],
};

const FORMAT_INFO_MASK = 0x5412;
const FORMAT_INFO_ECC_M = 0b00_000;

function pickVersion(byteLength: number): number {
  for (let v = 1; v <= 20; v++) {
    const t = RS_TABLE[v];
    const dataCodewords = t[1] * t[2] + t[3] * t[4];
    const capacityBits = dataCodewords * 8;
    const headerBits = 4 + (v < 10 ? 8 : 16);
    if (headerBits + byteLength * 8 <= capacityBits) return v;
  }
  throw new Error('Text zu lang für QR-Code (max. Version 20)');
}

export function encodeQr(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  const version = pickVersion(bytes.length);
  const t = RS_TABLE[version];
  const size = 17 + 4 * version;

  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  push(4, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) push(bytes[i], 8);
  const dataCodewords = t[1] * t[2] + t[3] * t[4];
  push(0, Math.min(4, dataCodewords * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const pads = [0xec, 0x11];
  let pi = 0;
  while (bits.length < dataCodewords * 8) push(pads[pi++ % 2], 8);
  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }

  const blocks: { data: number[]; ecc: number[] }[] = [];
  let off = 0;
  for (let g = 0; g < 2; g++) {
    const n = g === 0 ? t[1] : t[3];
    const d = g === 0 ? t[2] : t[4];
    for (let i = 0; i < n; i++) {
      const data = codewords.slice(off, off + d);
      off += d;
      const gp = generatorPoly(t[0]);
      const mod = data.concat(new Array<number>(t[0]).fill(0));
      for (let j = 0; j < data.length; j++) {
        const c = mod[j];
        if (c !== 0)
          for (let k = 0; k < gp.length; k++) mod[j + k] ^= gmul(gp[k], c);
      }
      blocks.push({ data, ecc: mod.slice(data.length) });
    }
  }
  const final: number[] = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxData; i++)
    for (const b of blocks) if (i < b.data.length) final.push(b.data[i]);
  for (let i = 0; i < t[0]; i++) for (const b of blocks) final.push(b.ecc[i]);

  const m: (boolean | null)[][] = Array.from({ length: size }, () => new Array<boolean | null>(size).fill(null));
  const reserved: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, v: boolean) => {
    m[r][c] = v;
    reserved[r][c] = true;
  };
  const finder = (r: number, c: number) => {
    for (let dr = -1; dr <= 7; dr++)
      for (let dc = -1; dc <= 7; dc++) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        set(
          rr, cc,
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)),
        );
      }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const ap = ALIGNMENT[version];
  const apLast = ap[ap.length - 1];
  for (const r of ap)
    for (const c of ap) {
      if ((r === 6 && c === 6) || (r === 6 && c === apLast) || (r === apLast && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++)
        for (let dc = -2; dc <= 2; dc++)
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }

  let rem = FORMAT_INFO_ECC_M;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  const fmt = ((FORMAT_INFO_ECC_M << 10) | rem) ^ FORMAT_INFO_MASK;
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >> i) & 1) === 1;
    if (i < 6) set(i, 8, bit);
    else if (i < 8) set(i + 1, 8, bit);
    else set(size - 15 + i, 8, bit);
  }
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >> i) & 1) === 1;
    if (i < 8) set(8, size - i - 1, bit);
    else if (i < 9) set(8, 15 - i, bit);
    else set(8, 14 - i, bit);
  }
  set(size - 8, 8, true);

  if (version >= 7) {
    let vrem = version;
    for (let i = 0; i < 12; i++) vrem = (vrem << 1) ^ ((vrem >> 11) * 0x1f25);
    const vbits = (version << 12) | vrem;
    for (let i = 0; i < 18; i++) {
      const bit = ((vbits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      set(a, size - 11 + b, bit);
      set(size - 11 + b, a, bit);
    }
  }

  const allBits: number[] = [];
  for (const b of final)
    for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1);
  let bi = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const r = (right + 1) % 4 < 2 ? size - 1 - vert : vert;
        if (reserved[r][c]) continue;
        let bit = bi < allBits.length ? allBits[bi++] : 0;
        if ((r + c) % 2 === 0) bit ^= 1;
        m[r][c] = bit === 1;
      }
    }
  }

  return {
    size,
    modules: m.map((row) => row.map((v) => v === true)),
  };
}

export function renderQrToDataUrl(text: string, scale = 8, quietZone = 4): string {
  const qr = encodeQr(text);
  const total = (qr.size + quietZone * 2) * scale;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = total;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas nicht verfügbar');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, total, total);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < qr.size; r++)
    for (let c = 0; c < qr.size; c++)
      if (qr.modules[r][c]) ctx.fillRect((c + quietZone) * scale, (r + quietZone) * scale, scale, scale);
  return canvas.toDataURL('image/png');
}
