'use strict';
/* flora.js — trees and shrubs. A tree is a branching trunk, a few dark hearts of foliage, and leaf cards all over them, cut from one painted sheet. */

const TL = { BROAD: 0, SMALL: 1, BOUGH: 2, STRAND: 3, TUFT: 4, STAR: 5, BLOOM: 6, FROND: 7, TWIG: 8 };
/* The sheet: red is where there is leaf, green how light each leaf is, blue its veins (or the heart of a blossom). */
function leafSheet() {
  const T = 256,
    cv = document.createElement('canvas');
  cv.width = T * 4;
  cv.height = T * 3;
  const x = cv.getContext('2d'),
    r = rng(404),
    R2 = () => r() - 0.5;
  x.fillStyle = '#000';
  x.fillRect(0, 0, cv.width, cv.height);
  const cell = (i, f) => {
    x.save();
    x.beginPath();
    x.rect((i & 3) * T + 3, (i >> 2) * T + 3, T - 6, T - 6);
    x.clip();
    x.translate((i & 3) * T + T / 2, (i >> 2) * T + T / 2);
    f();
    x.restore();
  };
  const ink = (v, b = 0) => `rgb(255,${clamp(v, 0, 255) | 0},${b})`;
  const blade = (px, py, a, L, w, v, vein = 1) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.beginPath();
    x.moveTo(-L / 2, 0);
    x.bezierCurveTo(-L * 0.28, -w * 1.25, L * 0.16, -w * 1.05, L / 2, 0);
    x.bezierCurveTo(L * 0.16, w * 1.05, -L * 0.28, w * 1.25, -L / 2, 0);
    x.fillStyle = ink(v);
    x.fill();
    if (vein) {
      x.strokeStyle = ink(v * 0.58);
      x.lineWidth = 1.5;
      x.stroke();
      x.strokeStyle = ink(v * 0.8, 170);
      x.lineWidth = 1.7;
      x.beginPath();
      x.moveTo(-L * 0.42, 0);
      x.lineTo(L * 0.34, 0);
      x.stroke();
    }
    x.restore();
  };
  cell(TL.BROAD, () => {
    for (const [n, q, lo, hi, from] of [
      [34, 97, 78, 130, 0.45],
      [30, 84, 112, 180, 0.12],
      [26, 74, 160, 255, 0],
    ])
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + r() * 0.7,
          d = q * Math.sqrt(from + (1 - from) * ((i + r()) / n));
        blade(Math.cos(a) * d, Math.sin(a) * d, a + R2() * 2.6, 46 + r() * 16, 13 + r() * 4, lerp(lo, hi, r()));
      }
  });
  cell(TL.SMALL, () => {
    const C = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + r() * 0.6,
        d = i % 3 ? 70 + r() * 18 : 22;
      C.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    for (const [n, lo, hi] of [
      [90, 80, 140],
      [80, 125, 200],
      [56, 180, 255],
    ])
      for (let i = 0; i < n; i++) {
        const c = C[i % 9],
          a = r() * TAU,
          d = Math.sqrt(r()) * 32;
        blade(c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, a + R2() * 1.4, 22 + r() * 9, 7.5 + r() * 2.5, lerp(lo, hi, r()));
      }
  });
  /* a fir bough: root at the top, tip at the bottom, needled fingers to both sides */
  cell(TL.BOUGH, () => {
    const F = [];
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) F.push([i / 12, s]);
    F.sort((a, b) => b[0] - a[0]);
    for (const [t, s] of F) {
      const y = -118 + t * 196,
        L = lerp(104, 36, Math.pow(t, 1.2)) * (t < 0.1 ? 0.72 : 1) * (0.88 + r() * 0.2),
        a = Math.PI / 2 - s * lerp(1.12, 0.62, t),
        c = Math.cos(a),
        q = Math.sin(a),
        v = lerp(95, 215, t) + R2() * 50;
      for (let k = 0; k < 11; k++) {
        const u = k / 10,
          px = c * L * u,
          py = y + q * L * u;
        for (const e of [-1, 1]) blade(px + c * 6, py + q * 6, a + e * 0.62, 27 * (1 - u * 0.45), 3.6, v + R2() * 60 + u * 36, 0);
      }
      blade(c * L * 0.5, y + q * L * 0.5, a, L, 6.5, v * 0.8, 0);
    }
    blade(0, 84, Math.PI / 2, 62, 11, 235, 0);
    blade(0, 0, Math.PI / 2, 226, 3, 70, 0);
  });
  cell(TL.STRAND, () => {
    for (let i = 0; i < 6; i++) {
      const x0 = -102 + i * 41 + R2() * 12,
        len = 176 + r() * 66,
        w = r() * 6;
      for (let y = 0; y < len; y += 9) {
        const px = x0 + Math.sin(y * 0.022 + w) * 9,
          k = y / len;
        for (const s of [-1, 1])
          blade(
            px + s * 9,
            -122 + y + r() * 6,
            Math.PI / 2 - s * (0.42 + R2() * 0.3),
            40 * (1 - k * 0.35),
            4.6,
            lerp(100, 235, k) + R2() * 70,
            0,
          );
      }
    }
  });
  cell(TL.TUFT, () => {
    for (let i = 0; i < 250; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * 44,
        L = 46 + r() * 34;
      blade(Math.cos(a) * (d + L * 0.4), Math.sin(a) * (d + L * 0.4), a + R2() * 0.7, L, 2.9, lerp(90, 200, i / 250) + R2() * 90, 0);
    }
  });
  cell(TL.STAR, () => {
    const P = [
      [-Math.PI / 2, 1],
      [-0.62, 0.92],
      [0.16, 0.6],
      [Math.PI - 0.16, 0.6],
      [Math.PI + 0.62, 0.92],
    ];
    for (const [n, q, lo, hi, from] of [
      [26, 95, 78, 135, 0.4],
      [24, 82, 118, 190, 0.1],
      [19, 70, 170, 255, 0],
    ])
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + r() * 0.7,
          d = q * Math.sqrt(from + (1 - from) * ((i + r()) / n)),
          s = 30 + r() * 7,
          v = lerp(lo, hi, r());
        x.save();
        x.translate(Math.cos(a) * d, Math.sin(a) * d);
        x.rotate(a + Math.PI / 2 + R2() * 1.6);
        x.beginPath();
        P.forEach(([b, k], j) => {
          const m = [-1.12, -0.26, 0.9, Math.PI - 0.9 + TAU * 0, Math.PI + 0.26][j],
            n2 = j === 2 ? Math.PI / 2 : null;
          x.lineTo(Math.cos(b) * s * k, Math.sin(b) * s * k);
          if (n2 !== null) {
            x.lineTo(Math.cos(0.9) * s * 0.34, Math.sin(0.9) * s * 0.34);
            x.lineTo(0, s * 0.3);
            x.lineTo(Math.cos(Math.PI - 0.9) * s * 0.34, Math.sin(Math.PI - 0.9) * s * 0.34);
          } else if (j !== 3 && j !== 4) x.lineTo(Math.cos(m) * s * 0.44, Math.sin(m) * s * 0.44);
          else if (j === 3) x.lineTo(Math.cos(Math.PI + 0.26) * s * 0.44, Math.sin(Math.PI + 0.26) * s * 0.44);
          else x.lineTo(Math.cos(-Math.PI / 2 - 0.45) * s * 0.44, Math.sin(-Math.PI / 2 - 0.45) * s * 0.44);
        });
        x.closePath();
        x.fillStyle = ink(v);
        x.fill();
        x.strokeStyle = ink(v * 0.6);
        x.lineWidth = 1.6;
        x.stroke();
        x.strokeStyle = ink(v * 0.8, 170);
        x.lineWidth = 1.5;
        x.beginPath();
        for (const [b, k] of P) {
          x.moveTo(0, s * 0.12);
          x.lineTo(Math.cos(b) * s * k * 0.7, Math.sin(b) * s * k * 0.7);
        }
        x.stroke();
        x.restore();
      }
  });
  cell(TL.BLOOM, () => {
    const C = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + r() * 0.5,
        d = i % 4 ? 72 + r() * 16 : 24;
      C.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    for (const [n, lo, hi] of [
      [54, 110, 160],
      [50, 150, 215],
      [38, 205, 255],
    ])
      for (let i = 0; i < n; i++) {
        const c = C[i % 8],
          a = r() * TAU,
          d = Math.sqrt(r()) * 34,
          px = c[0] + Math.cos(a) * d,
          py = c[1] + Math.sin(a) * d,
          s = 7.5 + r() * 2.5,
          v = lerp(lo, hi, r()),
          b = r() * TAU;
        x.fillStyle = ink(v * 0.72);
        x.beginPath();
        x.arc(px, py, s * 1.62, 0, TAU);
        x.fill();
        for (let k = 0; k < 5; k++) {
          x.fillStyle = ink(v + R2() * 24);
          x.beginPath();
          x.arc(px + Math.cos(b + (k * TAU) / 5) * s * 0.82, py + Math.sin(b + (k * TAU) / 5) * s * 0.82, s * 0.66, 0, TAU);
          x.fill();
        }
        x.fillStyle = ink(235, 255);
        x.beginPath();
        x.arc(px, py, s * 0.34, 0, TAU);
        x.fill();
      }
  });
  cell(TL.FROND, () => {
    for (let i = 16; i >= 0; i--) {
      const t = i / 16,
        y = -112 + t * 206,
        L = Math.sin(Math.min(1, t * 1.25 + 0.22) * Math.PI) * 88 + 16;
      for (const s of [-1, 1]) {
        const a = Math.PI / 2 - s * lerp(1.25, 0.8, t);
        blade(Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5, a, L, 8.5, lerp(110, 235, t) + R2() * 40);
      }
    }
    blade(0, 100, Math.PI / 2, 44, 7, 240);
    blade(0, -4, Math.PI / 2, 220, 2.6, 90, 0);
  });
  /* bare twigs, for winter: the lighter stretches are where snow settles */
  cell(TL.TWIG, () => {
    x.lineCap = 'round';
    const go = (px, py, a, L, w, d) => {
      const n = 4;
      let X = px,
        Y = py;
      for (let i = 0; i < n; i++) {
        a += R2() * 0.5;
        const q = L / n,
          nx = X + Math.cos(a) * q,
          ny = Y + Math.sin(a) * q;
        x.strokeStyle = ink(r() < 0.42 ? 225 + r() * 30 : 70 + r() * 60);
        x.lineWidth = w * (1 - (i / n) * 0.45);
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(nx, ny);
        x.stroke();
        X = nx;
        Y = ny;
        if (d < 3 && i > 0) go(X, Y, a + (i & 1 ? 1 : -1) * (0.45 + r() * 0.5), L * (0.62 - i * 0.06), w * 0.66, d + 1);
      }
    };
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + r() * 0.5;
      go(Math.cos(a) * 6, Math.sin(a) * 6, a, 92 + r() * 24, 9, 0);
    }
  });
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 5);
  return t;
}

/* ---------- building blocks ---------- */
/* A leaf card that always faces the viewer. One byte holds its corner, which leaf, and which way up. */
Geo.prototype.card = function (p, n, size, tile, rot, shade) {
  const b = this.v.length / 10;
  for (let k = 0; k < 4; k++) this.vert(p, n, [(k | (tile << 2) | ((rot & 7) << 5)) / 255 + 0.001, size / 2.55, shade], 5);
  this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
};
/* A bough or strand that hangs where it is put: points from root to tip, a width at each, and the way across. */
Geo.prototype.frond = function (P, W, side, tile, sh, N) {
  const b = this.v.length / 10,
    n = P.length;
  for (let k = 0; k < n; k++)
    for (const s of [0, 1])
      this.vert(
        [0, 1, 2].map((a) => P[k][a] + side[a] * (s - 0.5) * W[k]),
        Array.isArray(N[0]) ? N[k] : N,
        [(s | (tile << 2)) / 255 + 0.001, k / (n - 1), sh[k]],
        6,
      );
  for (let k = 0; k < n - 1; k++) {
    const o = b + k * 2;
    this.i.push(o, o + 1, o + 3, o, o + 3, o + 2);
  }
};
/* A blade or spine seen from both sides, lit by the normal given: root a, tip b, half width w across s */
function spine(g, a, b, s, w, n, c0, c1, m = 0, mid) {
  const o = V3.mul(s, w),
    q = mid || null,
    L = [[V3.sub(a, o), V3.add(a, o)]];
  if (q) L.push([V3.sub(q, o), V3.add(q, o)]);
  const I = g.v.length / 10;
  L.forEach(([u, v], k) => {
    const c = mix3(c0, c1, k * 0.55);
    g.vert(u, n, c, m);
    g.vert(v, n, c, m);
  });
  const t = g.vert(b, n, c1, m),
    e = I + (q ? 2 : 0);
  if (q) g.i.push(I, I + 1, I + 3, I, I + 3, I + 2, I + 3, I + 1, I, I + 2, I + 3, I);
  g.i.push(e, e + 1, t, t, e + 1, e);
}
/* Where an axe goes through a trunk, in the tree's own measure. While a tree that can be felled is being made, every stem that rises out of the ground is parted here:
   its foot is marked, so that it can be left out when the rest comes down, and is kept as a stump. The face of the cut is kept too, for the end of the trunk */
const CUT = 0.62;
let felling = null;
/* A bent, tapering limb through the points given. flute puts ridges on it, strongest at the root. */
function limb(g, P, Rr, col, m = 5, seg = 7, o = {}) {
  const e1 = P.length - 1,
    K = P.map((p, k) => ({ p, r: Rr[k], f: (o.flute || 0) * (1 - k / e1) ** 2, c: o.top ? mix3(col, o.top, k / e1) : col }));
  let at = 0;
  if (felling && P[0][1] < 0) {
    const k = K.findIndex((q, i) => i && K[i - 1].p[1] < CUT && q.p[1] > CUT + 0.01);
    if (k > 0) {
      const a = K[k - 1],
        b = K[k],
        t = (CUT - a.p[1]) / (b.p[1] - a.p[1]);
      K.splice((at = k), 0, { p: mix3(a.p, b.p, t), r: lerp(a.r, b.r, t), f: lerp(a.f, b.f, t) * 0.4, c: mix3(a.c, b.c, t) });
    }
  }
  const n = K.length,
    G = [];
  let u = null;
  for (let k = 0; k < n; k++) {
    const d = V3.norm(V3.sub(K[Math.min(k + 1, n - 1)].p, K[Math.max(k - 1, 0)].p));
    u = u ? V3.norm(V3.sub(u, V3.mul(d, V3.dot(u, d)))) : V3.norm(V3.cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
    const w = V3.cross(d, u),
      q = K[k],
      ring = [];
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * TAU,
        c = Math.cos(t),
        s = Math.sin(t),
        z = 1 + q.f * Math.cos(t * (o.ribs || 5)),
        e = [0, 1, 2].map((a) => u[a] * c + w[a] * s);
      ring.push([q.p.map((v, a) => v + e[a] * q.r * z), e]);
    }
    G.push(ring);
  }
  const lay = (h, a, b, m) => {
    const s = h.v.length / 10;
    for (let k = a; k <= b; k++) for (const [p, e] of G[k]) h.vert(p, e, K[k].c, m);
    for (let k = 0; k < b - a; k++)
      for (let i = 0; i < seg; i++) {
        const x = s + k * (seg + 1) + i,
          y = x + seg + 1;
        h.i.push(x, x + 1, y + 1, x, y + 1, y);
      }
  };
  if (at) {
    lay(g, 0, at, m + 0.1);
    lay(g, at, n - 1, m);
    lay(felling.S, 0, at, m);
    const d = V3.norm(V3.sub(K[at + 1].p, K[at - 1].p));
    cutFace(felling.S, G[at], K[at].p, d);
    cutFace(felling.E, G[at], K[at].p, V3.mul(d, -1));
    felling.stems.push({ r: K[at].r, rim: Math.max(...G[at].map(([p]) => Math.hypot(p[0], p[2]))), col, K });
  } else lay(g, 0, n - 1, m);
  if (felling) felling.limbs.push(K);
  if (o.cap) {
    const e = K[n - 1].p,
      N = V3.norm(V3.sub(e, K[n - 2].p)),
      c = g.vert(e, N, o.cap, 0);
    for (const [p] of G[n - 1]) g.vert(p, N, o.cap, 0);
    for (let i = 0; i < seg; i++) g.i.push(c, c + 1 + i, c + 2 + i);
  }
}
/* Fresh wood where the axe went through: a rim of bark, then pale wood and its rings. N: the way it looks */
const FACE = [
  [1, [0.44, 0.31, 0.21]],
  [0.91, [0.44, 0.31, 0.21]],
  [0.9, [0.95, 0.81, 0.58]],
  [0.66, [0.92, 0.77, 0.53]],
  [0.65, [0.77, 0.58, 0.37]],
  [0.6, [0.77, 0.58, 0.37]],
  [0.59, [0.93, 0.78, 0.54]],
  [0.35, [0.92, 0.76, 0.52]],
  [0.34, [0.78, 0.59, 0.38]],
  [0.28, [0.78, 0.59, 0.38]],
  [0.27, [0.9, 0.73, 0.48]],
  [0, [0.8, 0.6, 0.38]],
];
function cutFace(h, ring, c, N) {
  const s = h.v.length / 10,
    n = ring.length,
    up = N[1] > 0;
  for (const [k, col] of FACE)
    for (const [p] of ring)
      h.vert(
        p.map((v, a) => c[a] + (v - c[a]) * k),
        N,
        col,
        0,
      );
  for (let k = 0; k < FACE.length - 1; k++)
    for (let i = 0; i < n - 1; i++) {
      const a = s + k * n + i,
        b = a + n;
      up ? h.i.push(a, a + 1, b + 1, a, b + 1, b) : h.i.push(a, b + 1, a + 1, a, b, b + 1);
    }
}
/* Foliage: every tuft is [x, y, z, wide, tall, cards]. Cards that would sit inside another tuft are left out. */
function foliage(g, L, T, o) {
  const r = rng(o.seed || 1),
    all = T.map((t) => ({ c: [t[0], t[1], t[2]], r: [t[3], t[4], t[3]] })),
    lo = Math.min(...T.map((t) => t[1] - t[4])),
    hi = Math.max(...T.map((t) => t[1] + t[4])),
    mid = o.mid || [0, lerp(lo, hi, 0.35), 0];
  T.forEach((t, j) => {
    const { c, r: q } = all[j];
    if (o.heart !== 0)
      g.blob(
        c,
        q.map((v) => v * (o.heart || 0.7)),
        o.det ?? 1,
        [0.5, 0.56, 0.52],
        MAT.LEAF,
        { bump: 0.22, seed: j + 3, lo: [0.3, 0.36, 0.36] },
      );
    const n = t[5];
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 1.72,
        a = i * 2.39996 + j,
        h = Math.sqrt(Math.max(0, 1 - y * y)),
        k = 0.8 + r() * 0.26,
        d = [Math.cos(a) * h, y, Math.sin(a) * h],
        p = c.map((v, e) => v + d[e] * q[e] * k);
      if (all.some((b, e) => e !== j && Math.hypot((p[0] - b.c[0]) / b.r[0], (p[1] - b.c[1]) / b.r[1], (p[2] - b.c[2]) / b.r[2]) < 0.74))
        continue;
      const N = V3.norm(V3.add(V3.mul(V3.norm([d[0] / q[0], d[1] / q[1], d[2] / q[2]]), 0.75), V3.mul(V3.norm(V3.sub(p, mid)), 0.45)));
      L.card(
        p,
        N,
        o.size * (0.82 + r() * 0.36),
        Array.isArray(o.tile) ? o.tile[r() < (o.mix || 0.5) ? 0 : 1] : o.tile,
        (r() * 8) | 0,
        clamp(0.3 + 0.45 * (y * 0.5 + 0.5) + (0.32 * (p[1] - lo)) / (hi - lo) + (r() - 0.5) * 0.14, 0.05, 1),
      );
    }
  });
}
/* Tiers of drooping boughs round a straight trunk, for firs and cedars. T: [height, reach, count, droop] */
function tiers(L, T, o) {
  const r = rng(o.seed || 1),
    top = T[T.length - 1][0];
  for (const [y, R2, n, dr] of T) {
    const a0 = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + (r() - 0.5) * 0.5) / n) * TAU,
        q = R2 * (0.84 + r() * 0.32),
        c = Math.cos(a),
        s = Math.sin(a),
        y0 = y + (r() - 0.5) * 0.3,
        S = o.seg || 3,
        P = [],
        W = [],
        sh = [],
        N = [],
        roll = (r() - 0.5) * 0.7;
      for (let k = 0; k < S; k++) {
        const t = k / (S - 1),
          f = 0.04 + 0.96 * t;
        P.push([c * q * f, y0 + q * (0.1 * Math.sin(t * 2.2) - dr * t * t), s * q * f]);
        W.push(q * (o.wide || 0.82) * (k ? 1 : 0.8));
        sh.push(clamp(0.16 + 0.62 * t + 0.2 * (y / top) + (r() - 0.5) * 0.1, 0, 1));
        N.push(V3.norm([c * (0.35 + 0.5 * t), 0.85 - 0.25 * t, s * (0.35 + 0.5 * t)]));
      }
      L.frond(P, W, V3.norm([-s, roll, c]), TL.BOUGH, sh, N);
    }
  }
}
/* A boulder cut by flat faces, like quarried rock with worn edges. */
function hew(g, c, r, seed, o = {}) {
  const q = rng(seed),
    F = [];
  for (let i = 0; i < (o.faces || 11); i++) {
    const y = 1 - ((i + 0.5) / (o.faces || 11)) * 2,
      a = i * 2.4 + q() * 0.8,
      h = Math.sqrt(1 - y * y);
    F.push([V3.norm([Math.cos(a) * h + (q() - 0.5) * 0.3, y + (q() - 0.5) * 0.3, Math.sin(a) * h + (q() - 0.5) * 0.3]), 0.7 + q() * 0.28]);
  }
  const S = icoSphere(o.det || 2),
    P = S.p.map((p) => {
      let d = 9;
      for (const [n, k] of F) {
        const e = V3.dot(p, n);
        if (e > 0.02) d = Math.min(d, k / e);
      }
      d = Math.min(d, 1.16);
      return [c[0] + p[0] * d * r[0], c[1] + p[1] * d * r[1], c[2] + p[2] * d * r[2]];
    }),
    col = o.col || C.stone,
    lo = o.lo || C.stoneD;
  for (const f of S.f) {
    const a = P[f[0]],
      b = P[f[1]],
      d = P[f[2]],
      n = V3.norm(V3.cross(V3.sub(b, a), V3.sub(d, a))),
      t = clamp(((a[1] - c[1]) / r[1]) * 0.4 + 0.5 + n[1] * 0.25, 0, 1);
    g.tri(a, b, d, mix3(lo, col, t), o.m ?? MAT.TINT);
  }
}

/* ---------- the trees ---------- */
const BK = {
  oak: [0.44, 0.33, 0.24],
  dark: [0.36, 0.27, 0.21],
  red: [0.5, 0.3, 0.2],
  pale: [0.6, 0.49, 0.38],
  grey: [0.52, 0.46, 0.4],
  pine: [0.46, 0.34, 0.27],
  amber: [0.74, 0.44, 0.24],
  white: [0.95, 0.93, 0.88],
  cherry: [0.4, 0.27, 0.25],
};
/* foliage on the horizon: it stays as a haze of twigs in winter instead of vanishing */
const FARLEAF = MAT.LEAF + 0.25;
function buildTrees() {
  const woody = new Set(KINDS.filter(([, p]) => p.wood).map(([, p]) => p.m[0]));
  const tree = (f, name) => {
      const g = new Geo(),
        L = new Geo();
      if (woody.has(name)) felling = { S: new Geo(), E: new Geo(), stems: [], limbs: [] };
      f(g, L);
      const m = g.build();
      if (L.i.length) m.card = L.build();
      if (felling) {
        felled(m, felling, g, L);
        felling = null;
      }
      return m;
    },
    B = 5,
    W = 6;
  /* what timber.js needs to know. r: the thickest stem at the cut, rim: how wide the whole foot is, len: how far up it is still a trunk, tall and wide: with the crown, taper: how thick at each height */
  const felled = (m, F, g, L) => {
    m.stump = F.S.build();
    m.butt = F.E.build();
    const q = F.stems.reduce((a, b) => (b.r > a.r ? b : a)),
      taper = q.K.filter((k) => k.p[1] >= CUT).map((k) => [k.p[1], k.r]);
    let len = 1.5,
      tall = 0,
      wide = 0;
    for (const K of F.limbs)
      for (let i = 1; i < K.length; i++) {
        const a = K[i - 1],
          b = K[i];
        if (a.r >= 0.1) len = Math.max(len, b.r >= 0.1 ? b.p[1] : lerp(a.p[1], b.p[1], (a.r - 0.1) / (a.r - b.r)));
      }
    for (const v of [g.v, L.v])
      for (let i = 0; i < v.length; i += 10) {
        tall = Math.max(tall, v[i + 1]);
        wide = Math.max(wide, Math.hypot(v[i], v[i + 2]));
      }
    m.tim = { r: q.r, rim: Math.max(...F.stems.map((s) => s.rim)), col: q.col, len, tall, wide, taper };
  };
  const cut = (T, k) => T.map((t) => [t[0], t[1], t[2], t[3], t[4], Math.max(2, Math.round(t[5] * k))]);
  /* crown: tufts, trunk builder, leaf, size. Makes the tree up close, farther off (F) and on the horizon (D) together, so they match */
  const pair = (name, T, trunk, far, o) => {
    MESH[name] = tree((g, L) => {
      trunk(g);
      foliage(g, L, T, o);
    }, name);
    MESH[name + 'F'] = tree((g, L) => {
      far(g);
      foliage(g, L, cut(T, o.far || 0.3), { ...o, size: o.size * (o.farSize || 1.55), heart: 0.88, det: 0 });
    });
    MESH[name + 'D'] = tree((g) => {
      far(g);
      distant(g, T);
    });
  };
  const distant = (g, T) =>
    T.forEach((t, j) =>
      g.blob(
        [t[0], t[1], t[2]],
        [t[3], t[4], t[3]].map((v) => v * 1.04),
        0,
        [0.92, 0.96, 0.84],
        FARLEAF,
        { bump: 0.22, seed: j + 3, lo: [0.5, 0.58, 0.56] },
      ),
    );
  const stick =
    (h, r, col, m = B) =>
    (g) =>
      limb(
        g,
        [
          [0, -0.4, 0],
          [0, h, 0],
        ],
        [r, r * 0.4],
        col,
        m,
        4,
      );

  /* a spreading oak: a flared trunk and a crown in layers */
  pair(
    'oak',
    [
      [2.15, 4.25, 0.5, 1.55, 0.92, 17],
      [0.55, 4.35, 2.15, 1.5, 0.9, 16],
      [-1.75, 4.55, 1.35, 1.6, 0.95, 17],
      [-1.85, 4.2, -1.1, 1.5, 0.9, 16],
      [0.55, 4.5, -2.0, 1.55, 0.92, 16],
      [0.95, 5.75, 0.55, 1.55, 0.95, 16],
      [-0.95, 5.95, -0.25, 1.5, 0.92, 16],
      [0.1, 7.0, 0.1, 1.35, 0.85, 15],
    ],
    (g) => {
      limb(
        g,
        [
          [0, -0.5, 0],
          [0.03, 0.25, 0],
          [0.1, 1.2, 0.05],
          [0.02, 2.4, 0],
          [0, 3.4, 0],
        ],
        [0.78, 0.52, 0.38, 0.34, 0.26],
        BK.oak,
        B,
        10,
        { flute: 0.26 },
      );
      for (const [a, y, l, h] of [
        [0.2, 2.3, 2.0, 1.9],
        [1.35, 2.7, 1.9, 1.7],
        [2.55, 2.4, 1.9, 2.0],
        [3.7, 2.7, 1.9, 1.6],
        [5.0, 2.5, 1.9, 1.9],
      ])
        limb(
          g,
          [
            [0.02, y, 0],
            [Math.cos(a) * l * 0.45, y + h * 0.42, Math.sin(a) * l * 0.45],
            [Math.cos(a) * l, y + h, Math.sin(a) * l],
          ],
          [0.17, 0.12, 0.05],
          BK.oak,
          B,
          6,
        );
      limb(
        g,
        [
          [0, 3.3, 0],
          [0.15, 4.8, 0.1],
          [0, 6.4, 0],
        ],
        [0.24, 0.15, 0.06],
        BK.oak,
        B,
        6,
      );
    },
    stick(4.6, 0.42, BK.oak),
    { tile: TL.BROAD, size: 0.66, seed: 11 },
  );
  /* a tall linden */
  pair(
    'oak2',
    [
      [1.15, 3.7, 0.6, 1.25, 1.0, 14],
      [-1.2, 3.9, 0.4, 1.25, 1.0, 14],
      [0.1, 3.8, -1.25, 1.2, 1.0, 13],
      [0.1, 4.2, 1.3, 1.15, 1.0, 12],
      [0.95, 5.6, -0.35, 1.25, 1.05, 14],
      [-0.85, 5.8, -0.4, 1.25, 1.05, 14],
      [0.0, 5.7, 0.95, 1.2, 1.0, 13],
      [0.1, 7.3, 0, 1.2, 1.05, 15],
      [0, 8.6, 0, 0.75, 0.8, 9],
    ],
    (g) => {
      limb(
        g,
        [
          [0, -0.5, 0],
          [0, 0.3, 0.02],
          [-0.05, 1.8, 0.06],
          [0.04, 4.0, 0],
          [0, 6.6, 0],
        ],
        [0.6, 0.38, 0.29, 0.2, 0.08],
        BK.grey,
        B,
        9,
        { flute: 0.18 },
      );
      for (const [a, y, l, h] of [
        [0.4, 2.3, 1.2, 1.5],
        [2.7, 2.5, 1.25, 1.5],
        [4.7, 2.4, 1.2, 1.5],
        [1.6, 3.4, 1.0, 1.4],
      ])
        limb(
          g,
          [
            [0, y, 0],
            [Math.cos(a) * l * 0.5, y + h * 0.5, Math.sin(a) * l * 0.5],
            [Math.cos(a) * l, y + h, Math.sin(a) * l],
          ],
          [0.13, 0.09, 0.04],
          BK.grey,
          B,
          5,
        );
    },
    stick(5, 0.34, BK.grey),
    { tile: TL.BROAD, size: 0.6, seed: 23 },
  );
  /* birches: white bark, and foliage in separate shelves with the sky between */
  const shelf = [
    [0.75, 3.3, 0.35, 1.05, 0.46, 13],
    [-0.85, 3.9, -0.15, 1.05, 0.46, 13],
    [0.15, 4.4, -0.85, 0.95, 0.44, 11],
    [0.7, 5.0, 0.45, 1.0, 0.46, 12],
    [-0.55, 5.6, 0.35, 0.95, 0.46, 12],
    [0.3, 6.3, -0.3, 0.9, 0.46, 11],
    [-0.05, 7.15, 0.05, 0.72, 0.5, 10],
  ];
  pair(
    'birch',
    shelf,
    (g) => {
      limb(
        g,
        [
          [0, -0.4, 0],
          [0.02, 0.25, 0],
          [0.1, 1.8, 0.03],
          [0.02, 3.8, 0],
          [-0.06, 5.6, 0.03],
          [0, 7.2, 0],
        ],
        [0.34, 0.2, 0.155, 0.125, 0.08, 0.025],
        BK.white,
        W,
        8,
        { flute: 0.14 },
      );
      for (const [x, y, z] of shelf.slice(0, 6))
        limb(
          g,
          [
            [0.03, y - 0.95, 0],
            [x * 0.5, y - 0.42, z * 0.5],
            [x * 0.95, y - 0.08, z * 0.95],
          ],
          [0.055, 0.038, 0.016],
          BK.white,
          W,
          5,
        );
    },
    stick(6.4, 0.2, BK.white, W),
    { tile: TL.SMALL, size: 0.56, seed: 31, heart: 0.62, far: 0.36 },
  );
  const clump3 = [
    [1.35, 3.6, 0.3, 1.0, 0.5, 12],
    [1.6, 4.9, 0.5, 0.9, 0.5, 11],
    [-1.1, 3.9, 0.9, 1.0, 0.5, 12],
    [-1.4, 5.2, 1.1, 0.9, 0.5, 11],
    [-0.25, 3.5, -1.2, 0.95, 0.48, 11],
    [-0.35, 5.0, -1.45, 0.9, 0.5, 11],
    [0.05, 6.0, 0, 1.0, 0.55, 13],
  ];
  pair(
    'birch2',
    clump3,
    (g) => {
      for (const [a, l, h] of [
        [0.25, 1.7, 5.4],
        [2.45, 1.8, 5.7],
        [4.5, 1.5, 5.4],
        [1.4, 0.25, 6.2],
      ])
        limb(
          g,
          [
            [Math.cos(a) * 0.1, -0.4, Math.sin(a) * 0.1],
            [Math.cos(a) * 0.22, 0.5, Math.sin(a) * 0.22],
            [Math.cos(a) * l * 0.55, h * 0.5, Math.sin(a) * l * 0.55],
            [Math.cos(a) * l, h, Math.sin(a) * l],
          ],
          [0.2, 0.135, 0.09, 0.025],
          BK.white,
          W,
          7,
        );
    },
    stick(5.2, 0.22, BK.white, W),
    { tile: TL.SMALL, size: 0.56, seed: 37, heart: 0.62, far: 0.36 },
  );

  /* firs: drooping boughs in tiers, with the trunk showing between them */
  const fir = (name, T, h, r0, col, o = {}) => {
    const y0 = T[0][0],
      n = T.length,
      reach = T[0][1],
      core = (g, seg, k) => {
        const m = 5;
        for (let i = 0; i < m; i++) {
          const a = i / m,
            b = (i + 1.25) / m,
            q = (y) => reach * k * (1 - a) + 0.06,
            ya = lerp(y0 - 0.15, h - 0.7, a),
            yb = lerp(y0 - 0.15, h - 0.7, Math.min(1, b));
          g.cyl([0, ya, 0], [0, yb, 0], q() * (seg > 5 ? 1 : 1.1), 0.05, seg, [0.4, 0.5, 0.48], MAT.TINT, false, [0.54, 0.62, 0.56]);
        }
      };
    MESH[name] = tree((g, L) => {
      limb(
        g,
        [
          [0, -0.5, 0],
          [0, 0.3, 0],
          [0.03, h * 0.4, 0],
          [0, h, 0],
        ],
        [r0 * 1.7, r0, r0 * 0.72, 0.03],
        col,
        B,
        8,
        { flute: 0.2 },
      );
      for (let i = 0; i < (o.snags || 0); i++) {
        const a = i * 2.1,
          y = y0 - 0.35 - i * 0.32;
        if (y > 0.7)
          limb(
            g,
            [
              [0, y, 0],
              [Math.cos(a) * r0 * 3.4, y + 0.05, Math.sin(a) * r0 * 3.4],
            ],
            [0.035, 0.012],
            col,
            B,
            4,
          );
      }
      core(g, 7, 0.3);
      tiers(L, T, { seed: o.seed, wide: o.wide || 1.12 });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI,
          y1 = h + 0.42;
        L.frond(
          [
            [0, h - 0.95, 0],
            [0, h - 0.3, 0],
            [0, y1, 0],
          ],
          [0.8, 0.72, 0.5],
          [Math.cos(a), 0, Math.sin(a)],
          TL.BOUGH,
          [0.6, 0.8, 1],
          [-Math.sin(a) * 0.3, 0.9, Math.cos(a) * 0.3],
        );
      }
    }, name);
    MESH[name + 'F'] = tree((g, L) => {
      limb(
        g,
        [
          [0, -0.4, 0],
          [0, h, 0],
        ],
        [r0, 0.04],
        col,
        B,
        4,
      );
      core(g, 5, 0.52);
      tiers(
        L,
        T.filter((_, i) => i % 2 === 0).map(([y, R2, c, d]) => [y, R2 * 1.06, Math.min(c, 5), d]),
        { seed: o.seed, seg: 2, wide: 1.5 },
      );
    });
    MESH[name + 'D'] = tree((g) => {
      limb(
        g,
        [
          [0, -0.4, 0],
          [0, y0 + 1, 0],
        ],
        [r0, r0 * 0.8],
        col,
        B,
        4,
      );
      for (let i = 0; i < 4; i++) {
        const a = i / 4,
          ya = lerp(y0 - 0.5, h - 1.2, a),
          yb = Math.min(h + 0.3, ya + (h - y0) * 0.42);
        g.cyl([0, ya, 0], [0, yb, 0], reach * (1 - a * 0.82) * 0.92, 0.05, 6, [0.5, 0.6, 0.56], MAT.TINT, false, [0.86, 0.94, 0.8]);
      }
    });
  };
  fir(
    'pine',
    [
      [1.65, 2.35, 9, 0.36],
      [2.35, 2.28, 9, 0.36],
      [3.05, 2.1, 8, 0.38],
      [3.75, 1.9, 8, 0.4],
      [4.45, 1.68, 8, 0.42],
      [5.15, 1.45, 7, 0.44],
      [5.8, 1.22, 7, 0.46],
      [6.45, 1.0, 6, 0.48],
      [7.05, 0.8, 6, 0.5],
      [7.6, 0.6, 5, 0.52],
      [8.1, 0.42, 5, 0.5],
      [8.5, 0.3, 4, 0.25],
    ],
    8.9,
    0.24,
    BK.red,
    { seed: 41, snags: 4 },
  );
  fir(
    'fir2',
    [
      [0.62, 1.8, 9, 0.3],
      [1.15, 1.72, 9, 0.32],
      [1.7, 1.55, 8, 0.34],
      [2.25, 1.36, 8, 0.36],
      [2.8, 1.15, 7, 0.38],
      [3.32, 0.94, 7, 0.4],
      [3.8, 0.74, 6, 0.42],
      [4.25, 0.55, 5, 0.44],
      [4.62, 0.38, 5, 0.4],
      [4.92, 0.26, 4, 0.15],
    ],
    5.2,
    0.17,
    BK.red,
    { seed: 47 },
  );
  fir(
    'cedar',
    [
      [6.4, 3.4, 8, 0.52],
      [7.5, 3.7, 9, 0.48],
      [8.6, 3.65, 9, 0.48],
      [9.7, 3.4, 9, 0.48],
      [10.8, 3.1, 8, 0.48],
      [11.9, 2.8, 8, 0.48],
      [13.0, 2.45, 8, 0.5],
      [14.1, 2.1, 7, 0.5],
      [15.1, 1.75, 7, 0.52],
      [16.1, 1.4, 6, 0.54],
      [17.0, 1.05, 6, 0.56],
      [17.8, 0.72, 5, 0.5],
      [18.4, 0.45, 4, 0.3],
    ],
    18.9,
    0.82,
    BK.red,
    { seed: 53, snags: 6 },
  );

  /* a willow, trailing to the ground */
  MESH.willow = tree((g, L) => {
    limb(
      g,
      [
        [0, -0.5, 0],
        [0.05, 0.3, 0],
        [0.22, 1.4, 0.08],
        [0.1, 2.5, 0],
      ],
      [0.8, 0.56, 0.44, 0.38],
      BK.grey,
      B,
      10,
      { flute: 0.24 },
    );
    for (const [a, l] of [
      [0.3, 1.7],
      [1.6, 1.6],
      [2.8, 1.8],
      [4.0, 1.6],
      [5.2, 1.7],
    ])
      limb(
        g,
        [
          [0.1, 2.3, 0],
          [Math.cos(a) * l * 0.5, 3.7, Math.sin(a) * l * 0.5],
          [Math.cos(a) * l, 4.7, Math.sin(a) * l],
        ],
        [0.23, 0.14, 0.06],
        BK.grey,
        B,
        6,
      );
    foliage(
      g,
      L,
      [
        [0.9, 4.9, 0.5, 1.6, 0.75, 15],
        [-1.0, 4.9, 0.6, 1.6, 0.75, 15],
        [0, 4.9, -1.1, 1.6, 0.75, 15],
        [0, 5.5, 0, 1.6, 0.75, 15],
      ],
      { tile: TL.SMALL, size: 0.66, seed: 61 },
    );
    const r = rng(62);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU * 2 + r() * 0.2,
        out = i % 2,
        q = out ? 2.5 + r() * 0.5 : 1.7 + r() * 0.4,
        c = Math.cos(a),
        s = Math.sin(a),
        e = 0.5 + r() * 1.3,
        h = 5.1 - out * 0.35,
        P = [
          [c * q * 0.62, h, s * q * 0.62],
          [c * q * 0.98, h - 0.75, s * q * 0.98],
          [c * q * 1.1, lerp(h, e, 0.58), s * q * 1.1],
          [c * q * 1.12, e, s * q * 1.12],
        ];
      L.frond(P, [1.15, 1.25, 1.2, 1.05], [-s, 0, c], TL.STRAND, [0.55, 0.8, 0.72, 0.92], [c * 0.9, 0.42, s * 0.9]);
    }
  }, 'willow');
  MESH.willowF = tree((g, L) => {
    stick(3.6, 0.46, BK.grey)(g);
    foliage(g, L, [[0, 4.9, 0, 2.3, 1.0, 9]], { tile: TL.SMALL, size: 1.2, seed: 61, heart: 0.9 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      L.frond(
        [
          [c * 1.7, 5.0, s * 1.7],
          [c * 2.8, 3.6, s * 2.8],
          [c * 2.9, 1.0, s * 2.9],
        ],
        [1.9, 2.1, 1.9],
        [-s, 0, c],
        TL.STRAND,
        [0.6, 0.8, 0.85],
        [c * 0.9, 0.42, s * 0.9],
      );
    }
  });
  MESH.willowD = tree((g) => {
    stick(3.6, 0.46, BK.grey)(g);
    distant(g, [
      [0.8, 4.9, 0.4, 1.9, 0.9],
      [-0.8, 4.9, -0.3, 1.9, 0.9],
    ]);
    g.cyl([0, 1.5, 0], [0, 4.9, 0], 2.8, 2.5, 8, [0.62, 0.7, 0.56], FARLEAF, false, [0.86, 0.92, 0.78]);
  });
  /* a poplar, straight as a post */
  pair(
    'poplar',
    [
      [0, 2.6, 0, 0.85, 1.0, 11],
      [0.12, 4.1, 0.1, 1.05, 1.15, 15],
      [-0.1, 5.8, 0, 1.12, 1.2, 16],
      [0.08, 7.5, -0.08, 1.02, 1.2, 15],
      [0, 9.2, 0.05, 0.82, 1.15, 13],
      [0, 10.7, 0, 0.52, 1.0, 9],
    ],
    (g) =>
      limb(
        g,
        [
          [0, -0.4, 0],
          [0, 0.3, 0],
          [0, 5, 0],
          [0, 10.8, 0],
        ],
        [0.38, 0.25, 0.16, 0.03],
        BK.pale,
        B,
        8,
        { flute: 0.16 },
      ),
    stick(9, 0.24, BK.pale),
    { tile: TL.SMALL, size: 0.58, seed: 71, mid: [0, 6, 0] },
  );
  /* a highland pine: a long bare trunk, amber near the top, under flat clouds of needles */
  const pads = [
    [1.55, 5.7, 0.4, 1.25, 0.46, 14],
    [-1.35, 6.3, 0.7, 1.25, 0.46, 14],
    [0.2, 6.6, -1.35, 1.2, 0.46, 13],
    [0.95, 7.5, 0.5, 1.2, 0.48, 13],
    [-0.65, 7.9, -0.25, 1.2, 0.5, 13],
    [0.15, 8.8, 0.1, 1.05, 0.5, 13],
  ];
  pair(
    'spine',
    pads,
    (g) => {
      limb(
        g,
        [
          [0, -0.5, 0],
          [0.05, 0.3, 0],
          [0.3, 2.4, 0.1],
          [0.1, 4.9, 0.05],
          [0.02, 7.0, 0],
          [0.1, 8.7, 0],
        ],
        [0.5, 0.32, 0.25, 0.2, 0.14, 0.05],
        BK.pine,
        B,
        9,
        { flute: 0.16, top: BK.amber },
      );
      for (const [x, y, z] of pads.slice(0, 5))
        limb(
          g,
          [
            [0.08, y - 1.0, 0.03],
            [x * 0.55, y - 0.35, z * 0.55],
            [x * 0.95, y - 0.08, z * 0.95],
          ],
          [0.1, 0.07, 0.03],
          BK.amber,
          B,
          5,
        );
      for (const [a, y] of [
        [1, 3.3],
        [4, 4.0],
        [2.5, 4.7],
      ])
        limb(
          g,
          [
            [0.18, y, 0.06],
            [Math.cos(a) * 0.75, y + 0.1, Math.sin(a) * 0.75],
          ],
          [0.05, 0.015],
          BK.pine,
          B,
          4,
        );
    },
    stick(7.6, 0.26, BK.pine),
    { tile: TL.TUFT, size: 0.6, seed: 83, heart: 0.72 },
  );
  pair(
    'maple',
    [
      [1.6, 3.6, 0.5, 1.35, 0.95, 15],
      [0.3, 3.7, 1.65, 1.3, 0.9, 14],
      [-1.45, 3.8, 0.9, 1.35, 0.95, 15],
      [-1.3, 3.7, -1.0, 1.3, 0.9, 14],
      [0.6, 3.7, -1.5, 1.3, 0.9, 14],
      [0.75, 5.0, 0.3, 1.4, 1.0, 15],
      [-0.75, 5.2, 0, 1.4, 1.0, 15],
      [0, 6.3, 0, 1.15, 0.85, 14],
    ],
    (g) => {
      limb(
        g,
        [
          [0, -0.5, 0],
          [0, 0.3, 0],
          [0.05, 1.3, 0.02],
          [0, 2.2, 0],
        ],
        [0.62, 0.42, 0.33, 0.3],
        BK.dark,
        B,
        9,
        { flute: 0.22 },
      );
      for (const [a, l, h] of [
        [0.4, 1.3, 2.0],
        [1.7, 1.3, 2.0],
        [2.9, 1.3, 2.1],
        [4.1, 1.2, 1.9],
        [5.3, 1.3, 2.0],
        [0.2, 0.1, 3.9],
      ])
        limb(
          g,
          [
            [0, 2.0, 0],
            [Math.cos(a) * l * 0.45, 2.0 + h * 0.5, Math.sin(a) * l * 0.45],
            [Math.cos(a) * l, 2.0 + h, Math.sin(a) * l],
          ],
          [0.17, 0.11, 0.045],
          BK.dark,
          B,
          6,
        );
    },
    stick(4, 0.36, BK.dark),
    { tile: TL.STAR, size: 0.64, seed: 91 },
  );
  /* a cherry in blossom */
  pair(
    'cherry',
    [
      [1.75, 3.2, 0.4, 1.15, 0.62, 15],
      [0.55, 3.4, 1.65, 1.1, 0.6, 14],
      [-1.45, 3.5, 1.0, 1.15, 0.62, 15],
      [-1.5, 3.2, -0.95, 1.1, 0.6, 14],
      [0.5, 3.3, -1.6, 1.1, 0.6, 14],
      [0.75, 4.25, 0.1, 1.2, 0.68, 15],
      [-0.6, 4.4, 0.1, 1.15, 0.66, 14],
    ],
    (g) => {
      limb(
        g,
        [
          [0, -0.4, 0],
          [0.04, 0.25, 0],
          [0.16, 1.0, 0.06],
          [0.05, 1.7, 0],
        ],
        [0.46, 0.31, 0.24, 0.22],
        BK.cherry,
        B,
        9,
        { flute: 0.18 },
      );
      for (const [a, l, h] of [
        [0.25, 1.5, 1.5],
        [1.25, 1.5, 1.7],
        [2.5, 1.5, 1.8],
        [3.7, 1.5, 1.4],
        [5.05, 1.5, 1.6],
        [0.8, 0.5, 2.4],
        [3.2, 0.5, 2.6],
      ])
        limb(
          g,
          [
            [0.05, 1.55, 0],
            [Math.cos(a) * l * 0.55, 1.55 + h * 0.42, Math.sin(a) * l * 0.55],
            [Math.cos(a) * l, 1.55 + h, Math.sin(a) * l],
          ],
          [0.13, 0.085, 0.03],
          BK.cherry,
          B,
          6,
        );
    },
    stick(3.2, 0.28, BK.cherry),
    { tile: TL.BLOOM, size: 0.56, seed: 97, heart: 0.6 },
  );
  /* a plains thorn, flat as a table */
  pair(
    'acacia',
    [
      [2.35, 5.25, 0.5, 1.75, 0.4, 17],
      [-1.9, 5.45, 1.2, 1.75, 0.4, 17],
      [-0.9, 5.2, -2.0, 1.65, 0.4, 15],
      [0.7, 5.7, 1.9, 1.6, 0.4, 14],
      [0.2, 5.95, -0.1, 1.9, 0.44, 18],
    ],
    (g) => {
      limb(
        g,
        [
          [0, -0.5, 0],
          [0.05, 0.3, 0],
          [0.2, 1.3, 0.05],
          [0.05, 2.2, 0],
        ],
        [0.52, 0.32, 0.24, 0.22],
        BK.pale,
        B,
        8,
        { flute: 0.18 },
      );
      for (const [a, l, h] of [
        [0.2, 2.2, 2.9],
        [2.55, 2.1, 3.1],
        [4.3, 2.0, 2.8],
        [1.2, 1.8, 3.3],
        [3.4, 0.3, 3.5],
      ])
        limb(
          g,
          [
            [0.06, 2.05, 0],
            [Math.cos(a) * l * 0.38, 2.05 + h * 0.55, Math.sin(a) * l * 0.38],
            [Math.cos(a) * l * 0.9, 2.05 + h, Math.sin(a) * l * 0.9],
          ],
          [0.15, 0.09, 0.035],
          BK.pale,
          B,
          6,
        );
    },
    stick(5, 0.28, BK.pale),
    { tile: TL.SMALL, size: 0.54, seed: 103, heart: 0.62 },
  );
  /* desert trees */
  pair(
    'juniper',
    [
      [0.65, 1.75, 0.2, 0.72, 0.55, 13],
      [-0.55, 1.95, 0.35, 0.72, 0.58, 13],
      [0.0, 1.7, -0.65, 0.66, 0.5, 11],
      [0.1, 2.55, 0.0, 0.75, 0.6, 14],
    ],
    (g) => {
      for (const [a, l, h, q] of [
        [0.4, 0.7, 1.8, 0.2],
        [2.4, 0.65, 2.0, 0.18],
        [4.5, 0.6, 1.7, 0.17],
        [0.0, 0.1, 2.5, 0.15],
      ])
        limb(
          g,
          [
            [0, -0.4, 0],
            [Math.cos(a + 1.3) * 0.22, 0.45, Math.sin(a + 1.3) * 0.22],
            [Math.cos(a) * l * 0.5, h * 0.55, Math.sin(a) * l * 0.5],
            [Math.cos(a) * l, h, Math.sin(a) * l],
          ],
          [q * 1.4, q, q * 0.7, 0.03],
          BK.grey,
          B,
          6,
          { flute: 0.18 },
        );
    },
    stick(1.8, 0.22, BK.grey),
    { tile: TL.TUFT, size: 0.42, seed: 107, heart: 0.74 },
  );
  const joshua = (g, far) => {
    const r = rng(109),
      E = [
        [0.95, 2.7, 0.3],
        [-0.85, 3.1, 0.45],
        [0.25, 3.7, -0.35],
        [-0.35, 2.5, -0.95],
        [1.05, 3.6, -0.55],
        [-1.15, 3.9, -0.2],
      ],
      col = [0.6, 0.48, 0.36];
    limb(
      g,
      [
        [0, -0.4, 0],
        [0.02, 0.7, 0],
        [0, 1.6, 0],
      ],
      [0.3, 0.21, 0.18],
      col,
      0,
      far ? 4 : 7,
    );
    E.forEach(([x, y, z], i) => {
      if (far && i > 3) return;
      limb(
        g,
        [
          [0, 1.45, 0],
          [x * 0.62, lerp(1.5, y, 0.45), z * 0.62],
          [x, y, z],
        ],
        [0.155, 0.14, 0.13],
        col,
        0,
        far ? 3 : 6,
      );
      const n = far ? 9 : 34;
      for (let k = 0; k < n; k++) {
        const v = 1 - ((k + 0.5) / n) * 1.5,
          a = k * 2.4 + i,
          h = Math.sqrt(Math.max(0, 1 - v * v)),
          d = [Math.cos(a) * h, v, Math.sin(a) * h],
          l = (0.58 + r() * 0.16) * (v < -0.1 ? 0.8 : 1),
          w = V3.norm(V3.cross(d, [0.3, 1, 0.2])),
          b = [x + d[0] * 0.07, y + d[1] * 0.07, z + d[2] * 0.07],
          t = [x + d[0] * l, y + d[1] * l + 0.02, z + d[2] * l],
          old = v < -0.15;
        spine(
          g,
          b,
          t,
          w,
          far ? 0.12 : 0.066,
          V3.norm([d[0], d[1] + 0.55, d[2]]),
          old ? [0.52, 0.44, 0.3] : [0.3, 0.42, 0.26],
          old ? [0.74, 0.64, 0.44] : [0.66, 0.76, 0.42],
        );
      }
    });
  };
  MESH.dead = tree((g) => {
    const c = [0.62, 0.52, 0.44];
    for (const [P, R_, n] of [
      [
        [
          [0, -0.3, 0],
          [0.08, 0.8, 0],
          [0.15, 1.8, 0],
          [-0.2, 3.6, 0.1],
        ],
        [0.25, 0.19, 0.15, 0.03],
        7,
      ],
      [
        [
          [0.1, 1.4, 0],
          [1.1, 2.6, 0.3],
        ],
        [0.09, 0.02],
        4,
      ],
      [
        [
          [0.05, 2.2, 0],
          [-0.9, 3.0, -0.4],
        ],
        [0.08, 0.02],
        4,
      ],
    ])
      limb(g, P, R_, c, 0, n);
  }, 'dead');
  MESH.joshua = tree((g) => joshua(g), 'joshua');
  MESH.joshuaF = tree((g) => joshua(g, 1));

  /* the orchard and wild apple tree */
  pair(
    'apple',
    [
      [0.95, 2.75, 0.25, 0.92, 0.66, 13],
      [-0.85, 2.8, 0.45, 0.92, 0.66, 13],
      [0.05, 2.75, -0.95, 0.9, 0.64, 12],
      [0.25, 2.85, 0.95, 0.85, 0.62, 11],
      [0.05, 3.55, 0.0, 1.0, 0.7, 14],
    ],
    (g) => {
      limb(
        g,
        [
          [0, -0.35, 0],
          [0.03, 0.25, 0],
          [0.12, 0.95, 0.04],
          [0.05, 1.45, 0],
        ],
        [0.42, 0.29, 0.23, 0.21],
        BK.pale,
        B,
        8,
        { flute: 0.16 },
      );
      for (const [a, l, h] of [
        [0.25, 0.9, 1.4],
        [1.4, 0.85, 1.45],
        [2.7, 0.85, 1.4],
        [4.7, 0.9, 1.35],
        [3.4, 0.1, 2.0],
      ])
        limb(
          g,
          [
            [0.05, 1.35, 0],
            [Math.cos(a) * l * 0.5, 1.35 + h * 0.45, Math.sin(a) * l * 0.5],
            [Math.cos(a) * l, 1.35 + h, Math.sin(a) * l],
          ],
          [0.13, 0.08, 0.035],
          BK.pale,
          B,
          6,
        );
    },
    stick(2.6, 0.25, BK.pale),
    { tile: TL.BROAD, size: 0.48, seed: 113 },
  );

  /* shrubs, ferns, toadstools and stumps */
  const shrub = (name, tile, mixv, seed) => {
    MESH[name] = tree((g, L) =>
      foliage(
        g,
        L,
        [
          [0, 0.52, 0, 0.68, 0.52, 14],
          [0.55, 0.36, 0.25, 0.48, 0.38, 10],
          [-0.48, 0.38, -0.22, 0.5, 0.4, 10],
          [-0.05, 0.3, 0.55, 0.42, 0.34, 8],
        ],
        { tile, mix: mixv, size: 0.36, seed, mid: [0, 0, 0] },
      ),
    );
    MESH[name + 'F'] = tree((g, L) =>
      foliage(g, L, [[0, 0.45, 0, 0.85, 0.55, 6]], { tile, mix: mixv, size: 0.62, seed, heart: 0.92, mid: [0, 0, 0] }),
    );
  };
  shrub('bush', TL.BROAD, 1, 127);
  shrub('rose', [TL.BLOOM, TL.BROAD], 0.42, 131);
  MESH.fern = tree((g, L) => {
    const r = rng(137);
    g.blob([0, 0.04, 0], [0.1, 0.06, 0.1], 0, [0.3, 0.24, 0.16]);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU * 2 + r() * 0.5,
        c = Math.cos(a),
        s = Math.sin(a),
        out = i % 2,
        q = (out ? 0.78 : 0.46) + r() * 0.22,
        h = (out ? 0.4 : 0.66) + r() * 0.16,
        tw = (r() - 0.5) * 0.8;
      L.frond(
        [
          [c * 0.03, 0.04, s * 0.03],
          [c * q * 0.5, h, s * q * 0.5],
          [c * q, h * (out ? 0.52 : 0.8), s * q],
        ],
        [0.4, 0.62, 0.5],
        V3.norm([-s, tw, c]),
        TL.FROND,
        [0.25, 0.7, 1],
        [c * 0.4, 0.9, s * 0.4],
      );
    }
  });
  MESH.mush = tree((g) => {
    const r = rng(139);
    for (const [x, z, h, q, red] of [
      [0, 0, 0.3, 0.17, 1],
      [0.24, 0.1, 0.2, 0.12, 1],
      [-0.18, 0.16, 0.15, 0.1, 1],
      [0.1, -0.22, 0.12, 0.09, 0],
      [-0.22, -0.12, 0.22, 0.13, 0],
    ]) {
      g.cyl([x, -0.05, z], [x + 0.015, h, z], 0.038, 0.03, 6, [0.93, 0.89, 0.8], 0, false);
      const n = 9,
        b = g.v.length / 10,
        col = red ? [0.82, 0.24, 0.17] : [0.7, 0.5, 0.32];
      for (const [v, k] of [
        [0.0, 0.3],
        [-0.02, 1],
        [0.045, 0.9],
        [0.085, 0.55],
        [0.1, 0],
      ])
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * TAU;
          g.vert(
            [x + Math.cos(a) * q * k, h + (v * q) / 0.17, z + Math.sin(a) * q * k],
            V3.norm([Math.cos(a) * k, v < 0 ? -0.2 : 1.1 - k * 0.7, Math.sin(a) * k]),
            v <= 0 ? [0.9, 0.84, 0.72] : col,
            0,
          );
        }
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < n; i++) {
          const a = b + j * (n + 1) + i,
            c = a + n + 1;
          g.i.push(a, c + 1, a + 1, a, c, c + 1);
        }
      if (red)
        for (let i = 0; i < 6; i++) {
          const a = r() * TAU,
            k = 0.25 + r() * 0.45;
          g.blob(
            [x + Math.cos(a) * q * k, h + ((0.105 - k * 0.055) * q) / 0.17, z + Math.sin(a) * q * k],
            [0.02, 0.01, 0.02],
            0,
            [0.97, 0.95, 0.9],
          );
        }
    }
  });
  MESH.stump = tree((g) => {
    limb(
      g,
      [
        [0, -0.4, 0],
        [0, 0.1, 0],
        [0.02, 0.34, 0.01],
        [0.03, 0.52, 0.01],
      ],
      [0.72, 0.5, 0.41, 0.4],
      BK.dark,
      B,
      11,
      { flute: 0.24, cap: [0.82, 0.66, 0.45] },
    );
    g.cyl([0.03, 0.522, 0.01], [0.03, 0.53, 0.01], 0.27, 0.27, 11, [0.74, 0.56, 0.37]);
    g.cyl([0.03, 0.528, 0.01], [0.03, 0.536, 0.01], 0.13, 0.13, 9, [0.84, 0.68, 0.47]);
    g.blob([-0.3, 0.44, 0.12], [0.2, 0.1, 0.24], 1, [0.42, 0.54, 0.24], 0, { bump: 0.3 });
    for (const [x, y, z, q] of [
      [0.44, 0.24, 0.1, 0.1],
      [0.42, 0.36, -0.06, 0.075],
    ])
      g.blob([x, y, z], [q, 0.022, q], 1, [0.86, 0.62, 0.34]);
  });

  /* a split log, lying along x, in the colour of its bark; and the bite of the axe, a little wider with every stroke, on the side that faces +z of a trunk one metre thick each way */
  MESH.billet = tree((g) => {
    const n = 8,
      ring = (x) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = (i / n) * TAU;
          return [
            [x, Math.cos(a) * 0.15, Math.sin(a) * 0.15],
            [0, Math.cos(a), Math.sin(a)],
          ];
        }),
      A = ring(-0.42),
      Z = ring(0.42),
      s = g.v.length / 10;
    for (const R_ of [A, Z]) for (const [p, e] of R_) g.vert(p, e, [1, 1, 1], MAT.TINT);
    for (let i = 0; i < n; i++) g.i.push(s + i, s + i + 1, s + n + 2 + i, s + i, s + n + 2 + i, s + n + 1 + i);
    for (const [R_, x] of [
      [A, -1],
      [Z, 1],
    ]) {
      const b = g.v.length / 10;
      for (const [k, col] of [
        [1, FACE[2][1]],
        [0.62, FACE[3][1]],
        [0.6, FACE[4][1]],
        [0.5, FACE[5][1]],
        [0.48, FACE[6][1]],
        [0, FACE[11][1]],
      ])
        for (const [p] of R_) g.vert([p[0], p[1] * k, p[2] * k], [x, 0, 0], col, 0);
      for (let k = 0; k < 5; k++)
        for (let i = 0; i < n; i++) {
          const a = b + k * (n + 1) + i,
            c = a + n + 1;
          x > 0 ? g.i.push(a, a + 1, c + 1, a, c + 1, c) : g.i.push(a, c + 1, a + 1, a, c, c + 1);
        }
    }
  });
  MESH.bite = [0.42, 0.66, 0.88, 1.08, 1.25].map((A) =>
    tree((g) => {
      const n = 9,
        H = 0.1 + A * 0.22,
        L = [
          [1, 0.62, [0.6, 0.43, 0.27]],
          [0.1, 1, [0.52, 0.36, 0.22]],
          [0.06, 1, [0.3, 0.19, 0.12]],
          [-0.06, 1, [0.3, 0.19, 0.12]],
          [-0.1, 1, [0.93, 0.78, 0.54]],
          [-1, 0.62, [0.98, 0.86, 0.64]],
        ],
        s = g.v.length / 10;
      for (const [h, , col] of L)
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * 2 - 1,
            a = t * A,
            y = h * H * Math.sqrt(1 - t * t * 0.98);
          g.vert(
            [Math.sin(a) * 1.03, y, Math.cos(a) * 1.03],
            V3.norm([Math.sin(a), h > 0.5 ? -0.5 : h < -0.5 ? 0.7 : 0, Math.cos(a)]),
            col,
            0,
          );
        }
      for (let k = 0; k < L.length - 1; k++)
        for (let i = 0; i < n; i++) {
          const a = s + k * (n + 1) + i,
            b = a + n + 1;
          g.i.push(b, b + 1, a + 1, b, a + 1, a);
        }
    }),
  );

  /* rock and reeds, to go with them */
  const g3 = (f) => {
    const g = new Geo();
    f(g);
    return g.build();
  };
  /* a lump of broken stone, in the colour of the rock it came from */
  MESH.lump = g3((g) => hew(g, [0, 0, 0], [0.19, 0.15, 0.17], 5, { det: 1, faces: 8 }));
  MESH.rock = g3((g) => {
    hew(g, [0, 0.16, 0], [0.6, 0.44, 0.52], 5, { det: 1, faces: 10 });
    hew(g, [0.56, 0.06, 0.24], [0.3, 0.24, 0.27], 9, { det: 1, faces: 9 });
  });
  MESH.boulder = g3((g) => {
    hew(g, [0, 0.62, 0], [1.75, 1.42, 1.5], 21, { det: 3, faces: 14 });
    hew(g, [1.45, 0.22, 0.85], [0.82, 0.66, 0.72], 13, { det: 2 });
    hew(g, [-1.35, 0.12, 0.95], [0.58, 0.44, 0.52], 17, { det: 1 });
    g.blob([-0.15, 1.86, -0.05], [0.62, 0.1, 0.52], 1, [0.46, 0.56, 0.27], 0, { bump: 0.5 });
  });
  MESH.boulderF = g3((g) => hew(g, [0, 0.62, 0], [1.75, 1.42, 1.5], 21, { det: 1, faces: 14 }));
  MESH.reed = g3((g) => {
    const r = rng(3);
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.52,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        y = 0.85 + r() * 0.95,
        b = a + (r() - 0.5) * 1.4,
        lean = 0.34 + r() * 0.26,
        lx = Math.cos(b) * lean * y,
        lz = Math.sin(b) * lean * y,
        f = r() * TAU,
        c1 = i % 4 ? LT : [1, 0.9, 0.66];
      spine(
        g,
        [x, -0.45, z],
        [x + lx, y * 0.94, z + lz],
        [Math.cos(f), 0, Math.sin(f)],
        0.03,
        V3.norm([lx * 0.5, 0.9, lz * 0.5]),
        c1.map((v) => v * 0.66),
        c1,
        MAT.TINT,
        [x + lx * 0.3, y * 0.62, z + lz * 0.3],
      );
    }
    for (const [x, z, y] of [
      [0.08, 0.06, 1.62],
      [-0.24, 0.15, 1.4],
      [0.2, -0.22, 1.85],
      [-0.1, -0.26, 1.52],
    ]) {
      g.cyl([x, -0.4, z], [x * 1.2, y, z * 1.2], 0.015, 0.011, 4, LT, MAT.TINT, false);
      g.cyl([x * 1.15, y - 0.33, z * 1.15], [x * 1.19, y - 0.07, z * 1.19], 0.044, 0.04, 7, [0.5, 0.31, 0.18]);
    }
  });
}
