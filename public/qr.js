"use strict";
/* ClubKit QR encoder — self-hosted on purpose.
   The wait-board QR used to load a library from a CDN, but the site CSP is
   script-src 'self', so the QR silently never rendered in production.
   This is a small encoder written for ClubKit: error-correction level M,
   versions 1-6, alphanumeric or UTF-8 byte mode. That covers the public
   board URL (uppercase alphanumeric, version 4) with room to spare, and
   keeps the CSP strict with no third-party request. Correctness is checked
   by decoding the generated matrix with an independent decoder in tests. */
(function (global) {
  // EC level M block table for versions 1-6: [ecCodewordsPerBlock, numBlocks].
  // In this range every block has the same data length, so no group split.
  const BLOCKS_M = { 1: [10, 1], 2: [16, 1], 3: [26, 1], 4: [18, 2], 5: [24, 2], 6: [16, 4] };
  const TOTAL_CW = { 1: 26, 2: 44, 3: 70, 4: 100, 5: 134, 6: 172 };
  const ALIGN_CENTERS = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };
  const REMAINDER_BITS = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7 };
  const ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

  // GF(256) with primitive polynomial x^8+x^4+x^3+x^2+1 (0x11d).
  const GF_EXP = new Array(512);
  const GF_LOG = new Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();
  const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

  function rsGenerator(degree) {
    // Polynomial with roots alpha^0 .. alpha^(degree-1), highest degree first.
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= gfMul(poly[j], GF_EXP[i]); // times alpha^i (constant side)
        next[j + 1] ^= poly[j];               // times x
      }
      poly = next;
    }
    return poly; // length degree+1, last coefficient is 1 (x^degree)
  }

  function rsRemainder(data, gen) {
    const degree = gen.length - 1;
    const rem = new Array(degree).fill(0);
    for (const byte of data) {
      const factor = byte ^ rem.shift();
      rem.push(0);
      if (factor !== 0) {
        for (let i = 0; i < degree; i++) {
          // gen is lowest-degree first (gen[degree] is the x^degree term);
          // rem[0] is the highest-degree remainder coefficient.
          rem[i] ^= gfMul(gen[degree - 1 - i], factor);
        }
      }
    }
    return rem;
  }

  function dataCodewords(text, version, mode, bytes) {
    const [ecPerBlock, numBlocks] = BLOCKS_M[version];
    const dataCw = TOTAL_CW[version] - ecPerBlock * numBlocks;
    const bits = [];
    const push = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    };
    if (mode === "alnum") {
      push(0b0010, 4);
      push(text.length, 9);
      for (let i = 0; i < text.length; i += 2) {
        if (i + 1 < text.length) push(ALNUM.indexOf(text[i]) * 45 + ALNUM.indexOf(text[i + 1]), 11);
        else push(ALNUM.indexOf(text[i]), 6);
      }
    } else {
      push(0b0100, 4);
      push(bytes.length, 8);
      for (const b of bytes) push(b, 8);
    }
    const capacity = dataCw * 8;
    if (bits.length > capacity) return null;
    // Terminator, byte alignment, then alternating pad bytes 0xEC / 0x11.
    push(0, Math.min(4, capacity - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8);
    const out = [];
    for (let i = 0; i < bits.length; i += 8) {
      out.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
    }
    return out;
  }

  function interleavedCodewords(text) {
    const bytes = new TextEncoder().encode(text);
    const mode = [...text].every((ch) => ALNUM.includes(ch)) ? "alnum" : "byte";
    for (let version = 1; version <= 6; version++) {
      const data = dataCodewords(text, version, mode, bytes);
      if (!data) continue;
      const [ecPerBlock, numBlocks] = BLOCKS_M[version];
      const perBlock = data.length / numBlocks;
      const gen = rsGenerator(ecPerBlock);
      const blocks = [];
      for (let b = 0; b < numBlocks; b++) {
        const blockData = data.slice(b * perBlock, (b + 1) * perBlock);
        blocks.push({ data: blockData, ec: rsRemainder(blockData, gen) });
      }
      const out = [];
      for (let i = 0; i < perBlock; i++) for (const block of blocks) out.push(block.data[i]);
      for (let i = 0; i < ecPerBlock; i++) for (const block of blocks) out.push(block.ec[i]);
      return { version, codewords: out };
    }
    throw new Error("text too long for QR version 6-M");
  }

  const MASKS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  function buildMatrix(text, mask) {
    const { version, codewords } = interleavedCodewords(text);
    const size = 17 + version * 4;
    const modules = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, dark) => {
      if (x >= 0 && x < size && y >= 0 && y < size) {
        modules[y][x] = !!dark;
        isFunction[y][x] = true;
      }
    };

    // Timing patterns.
    for (let i = 0; i < size; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    // Finder patterns with separators.
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          set(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }
    // Alignment patterns (skip the three finder corners).
    const centers = ALIGN_CENTERS[version];
    for (const cy of centers) {
      for (const cx of centers) {
        const corner =
          (cx === centers[0] && cy === centers[0]) ||
          (cx === centers[centers.length - 1] && cy === centers[0]) ||
          (cx === centers[0] && cy === centers[centers.length - 1]);
        if (corner && centers.length > 1) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }
    // Reserve format-information areas (filled after masking).
    const drawFormat = (maskId) => {
      // EC level M indicator bits are 00; 5 data bits = level(2) + mask(3).
      const data = maskId;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;
      const bit = (i) => ((bits >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6));
      set(8, 8, bit(7));
      set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true); // dark module
    };
    drawFormat(0);

    // Data placement: two-column zigzag from the bottom right, skipping
    // the vertical timing column (x = 6). Mask applies to data modules only.
    const bits = [];
    for (const cw of codewords) for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
    for (let i = 0; i < REMAINDER_BITS[version]; i++) bits.push(0);
    let bitIndex = 0;
    let pairIndex = 0;
    for (let right = size - 1; right >= 1; right -= 2, pairIndex++) {
      if (right === 6) right = 5;
      const upward = pairIndex % 2 === 0;
      for (let vert = 0; vert < size; vert++) {
        const y = upward ? size - 1 - vert : vert;
        for (const x of [right, right - 1]) {
          if (isFunction[y][x]) continue;
          let dark = bitIndex < bits.length ? bits[bitIndex++] === 1 : false;
          if (MASKS[mask](y, x)) dark = !dark;
          modules[y][x] = dark;
        }
      }
    }
    drawFormat(mask);
    return { version, size, modules };
  }

  // Mask penalty score (ISO rules, simplified rule 3). Any mask is valid;
  // this only picks the most scannable one.
  function penalty(modules) {
    const size = modules.length;
    let score = 0;
    const lines = [];
    for (let y = 0; y < size; y++) lines.push(modules[y]);
    for (let x = 0; x < size; x++) lines.push(modules.map((row) => row[x]));
    for (const line of lines) {
      let runColor = line[0];
      let runLen = 1;
      for (let i = 1; i <= size; i++) {
        if (i < size && line[i] === runColor) { runLen++; continue; }
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = line[i];
        runLen = 1;
      }
      const s = line.map((v) => (v ? "1" : "0")).join("");
      for (const pattern of ["00001011101", "10111010000"]) {
        let at = s.indexOf(pattern);
        while (at !== -1) { score += 40; at = s.indexOf(pattern, at + 1); }
      }
    }
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const v = modules[y][x];
        if (v === modules[y][x + 1] && v === modules[y + 1][x] && v === modules[y + 1][x + 1]) score += 3;
      }
    }
    const dark = modules.flat().filter(Boolean).length;
    const percent = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }

  function matrix(text) {
    let best = null;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = buildMatrix(text, mask);
      const score = penalty(candidate.modules);
      if (!best || score < best.score) best = { ...candidate, mask, score };
    }
    return best;
  }

  function toCanvas(canvas, text, pixelSize = 232) {
    const { size, modules } = matrix(text);
    const quiet = 4;
    const scale = Math.max(1, Math.floor(pixelSize / (size + quiet * 2)));
    const dimension = (size + quiet * 2) * scale;
    canvas.width = dimension;
    canvas.height = dimension;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dimension, dimension);
    ctx.fillStyle = "#000000";
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[y][x]) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
      }
    }
    return canvas;
  }

  const api = { matrix, toCanvas };
  global.ClubKitQR = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
