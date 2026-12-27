'use strict';
/* bridges.js — five bridges, each built its own way: mossy stone, a bowed timber arch, rope and planks, a covered bridge, and a red one with lanterns.
   Built in the bridge's own frame: x runs along it, y is the real height, z runs across. */

const deckY = (b, f) => b.y + b.arch * (1 - (f / (b.L / 2)) ** 2);
const underBridge = (b, f, z = 0) => hAt(b.x + b.sx * f - b.sz * z, b.z + b.sz * f + b.sx * z);
/* where the deck leaves the bank at each end, so nothing is built inside the hill */
function spanOf(b) {
  const o = [];
  for (const s of [-1, 1]) {
    let f = 0;
    while (f < b.L / 2 && deckY(b, f) > Math.max(underBridge(b, f * s, -b.half * 0.8), underBridge(b, f * s, b.half * 0.8)) - 0.05)
      f += 0.1;
    o.push(f * s);
  }
  return [o[0], o[1]];
}
/* a face with a given outward side, whichever way round its corners come */
function faceN(g, a, b, c, d, N, col, m = 0, col2 = col) {
  const q = V3.cross(V3.sub(b, a), V3.sub(d, a)),
    i = V3.dot(q, N) >= 0 ? [a, b, c, d, col, col, col2, col2] : [b, a, d, c, col, col, col2, col2],
    k = g.vert(i[0], N, i[4], m);
  g.vert(i[1], N, i[5], m);
  g.vert(i[2], N, i[6], m);
  g.vert(i[3], N, i[7], m);
  g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
/* a squared timber or rail carried through a line of points: w across, h deep */
function sweep(g, P, w, h, col, m = 0, side) {
  const n = P.length,
    F = P.map((p, k) => {
      const t = V3.norm(V3.sub(P[Math.min(k + 1, n - 1)], P[Math.max(k - 1, 0)])),
        s = side || V3.norm(V3.cross(t, [0, 1, 0])),
        u = V3.norm(V3.cross(s, t)),
        at = (i, j) => p.map((v, a) => v + s[a] * w * 0.5 * i + u[a] * h * 0.5 * j);
      return { s, u, t, c: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)] };
    }),
    L = [col.map((v) => v * 0.66), col.map((v) => v * 0.88), col.map((v) => v * 1.08), col.map((v) => v * 0.88)];
  for (let k = 0; k < n - 1; k++) {
    const A = F[k],
      B = F[k + 1];
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4,
        N = [V3.mul(A.u, -1), A.s, A.u, V3.mul(A.s, -1)][e];
      faceN(g, A.c[e], A.c[f], B.c[f], B.c[e], N, L[e], m);
    }
  }
  for (const [q, s] of [
    [F[0], -1],
    [F[n - 1], 1],
  ])
    faceN(
      g,
      q.c[0],
      q.c[1],
      q.c[2],
      q.c[3],
      V3.mul(q.t, s),
      col.map((v) => v * 1.12),
      m,
    );
}
/* a box turned and leaned into place. b: [w, h, d], base at the origin */
const setBox = (g, x, y, z, ry, rx, rz, b, col, m = 0, taper = 1) => {
  g.push(M4.chain(M4.t(x, y, z), M4.ry(ry), M4.rz(rz), M4.rx(rx)));
  g.box(0, 0, 0, b[0], b[1], b[2], col, m, taper);
  g.pop();
};
const WOODS = [
    [0.8, 0.64, 0.44],
    [0.74, 0.58, 0.39],
    [0.86, 0.71, 0.51],
    [0.69, 0.54, 0.37],
    [0.78, 0.63, 0.45],
  ],
  DARKW = [0.38, 0.27, 0.19],
  HEMP = [0.86, 0.76, 0.56];
/* the planks of a deck: uneven widths, a gap between, ends not quite in line */
function planks(g, b, f0, f1, half, r, o = {}) {
  const T = o.tones || WOODS;
  let f = f0;
  while (f < f1) {
    const w = (o.w || 0.5) * (0.8 + r() * 0.45),
      a = f,
      c = Math.min(f1 + 0.2, f + w),
      y0 = deckY(b, a),
      y1 = deckY(b, c),
      z0 = -half - r() * 0.16,
      z1 = half + r() * 0.16,
      q = 0.9 + r() * 0.17,
      k = pick(T, r).map((v) => v * q),
      th = 0.13,
      dip = (r() - 0.5) * 0.025,
      tw = (r() - 0.5) * 0.05,
      e = V3.norm([y0 - y1, c - a, 0]),
      A = [a, y0 + dip, z0],
      B = [c + tw, y1 + dip, z0],
      C1 = [c - tw, y1 - dip, z1],
      D = [a, y0 - dip, z1],
      dn = (p) => [p[0], p[1] - th, p[2]],
      lo = k.map((v) => v * 0.58);
    faceN(g, A, B, C1, D, e, k, 0);
    faceN(g, dn(A), dn(B), dn(C1), dn(D), V3.mul(e, -1), lo, 0);
    faceN(
      g,
      A,
      B,
      dn(B),
      dn(A),
      [0, 0, -1],
      k.map((v) => v * 0.86),
      0,
      lo,
    );
    faceN(
      g,
      D,
      C1,
      dn(C1),
      dn(D),
      [0, 0, 1],
      k.map((v) => v * 0.86),
      0,
      lo,
    );
    faceN(g, B, C1, dn(C1), dn(B), [1, 0, 0], lo, 0);
    faceN(g, A, D, dn(D), dn(A), [-1, 0, 0], lo, 0);
    f = c + (o.gap || 0.055);
  }
}
/* a pole from the deck down into the river bed */
const pile = (g, b, f, z, r0, col, lean = 0.12, top = -0.2) => {
  const y = deckY(b, f) + top,
    s = Math.sign(z) || 0,
    y0 = underBridge(b, f, z) - 1.2,
    z1 = z + s * lean * (y - y0);
  if (y - y0 < 1.4) return;
  g.cyl(
    [f, y0, z1],
    [f, y, z],
    r0 * 1.15,
    r0,
    7,
    col,
    0,
    false,
    col.map((v) => v * 1.12),
  );
};
let lamps = [];
const lantern = (g, x, y, z, k = 1) => {
  lamps.push([x, y + 0.2 * k, z]);
  g.cyl([x, y, z], [x, y + 0.05 * k, z], 0.15 * k, 0.15 * k, 6, DARKW);
  g.cyl([x, y + 0.05 * k, z], [x, y + 0.34 * k, z], 0.115 * k, 0.135 * k, 6, [1, 0.86, 0.52], MAT.GLOW, false);
  g.cyl([x, y + 0.34 * k, z], [x, y + 0.52 * k, z], 0.2 * k, 0.03 * k, 6, DARKW);
};
const lash = (g, x, y, z, q, n = 3) => {
  for (let i = 0; i < n; i++)
    g.cyl([x, y + i * 0.075, z], [x, y + i * 0.075 + 0.065, z], q, q, 8, i % 2 ? HEMP.map((v) => v * 0.86) : HEMP);
};

const BUILDERS = {
  /* ---- a bowed timber arch: thick leaning posts, two dark rails, wide pale planks ---- */
  timber(b, g) {
    const r = rng(501),
      [f0, f1] = b.span,
      H = b.half,
      E = 0.8,
      line = (y, z) => {
        const P = [];
        const n = 26;
        for (let i = 0; i <= n; i++) {
          const f = lerp(f0 - E, f1 + E, i / n);
          P.push([f, deckY(b, f) + y, z]);
        }
        return P;
      };
    planks(g, b, f0 - E, f1 + E, H, r, { w: 0.56 });
    for (const s of [-1, 1]) {
      sweep(g, line(-0.36, s * (H + 0.02)), 0.34, 0.46, DARKW, 0, [0, 0, 1]);
      sweep(
        g,
        line(-0.3, s * H * 0.42),
        0.24,
        0.34,
        DARKW.map((v) => v * 0.9),
        0,
        [0, 0, 1],
      );
    }
    const n = Math.round((f1 - f0) / 4.1);
    for (let i = 0; i <= n; i++) {
      const f = lerp(f0 - 0.2, f1 + 0.2, i / n),
        end = i === 0 || i === n,
        y = deckY(b, f),
        sl = Math.atan((-8 * b.arch * f) / (b.L * b.L)) * 0.5;
      for (const s of [-1, 1]) {
        const h = end ? 2.05 : 1.52,
          w = end ? 0.44 : 0.36,
          z = s * (H + 0.2),
          lean = s * 0.115;
        setBox(g, f, y - 0.85, z, 0, lean, sl, [w, h + 0.85, w], [0.5, 0.36, 0.25], 0, 0.92);
        const X = f - Math.sin(sl) * h,
          Z = z + Math.sin(lean) * (h - 0.02),
          Y = y + h - 0.06;
        setBox(g, X, Y, Z, 0, lean, sl, [w * 1.16, 0.1, w * 1.16], [0.42, 0.3, 0.21]);
        setBox(g, X, Y + 0.1, Z, 0, lean, sl, [w * 1.0, 0.15, w * 1.0], [0.58, 0.43, 0.3], 0, 0.35);
        if (end) lash(g, f - Math.sin(sl) * 1.05, y + 1.02, z + Math.sin(lean) * 1.05, w * 0.6, 4);
      }
    }
    for (const s of [-1, 1]) {
      sweep(g, line(1.22, s * (H + 0.335)), 0.2, 0.19, [0.36, 0.24, 0.17], 0, [0, 0, 1]);
      sweep(g, line(0.66, s * (H + 0.27)), 0.15, 0.15, [0.36, 0.24, 0.17], 0, [0, 0, 1]);
    }
    for (const q of [-0.62, -0.24, 0.24, 0.62]) {
      const f = q * f1;
      for (const s of [-1, 1]) pile(g, b, f, s * (H - 0.25), 0.21, [0.4, 0.29, 0.21]);
      const y = deckY(b, f) - 0.62;
      sweep(
        g,
        [
          [f, y, -H - 0.3],
          [f, y, H + 0.3],
        ],
        0.3,
        0.3,
        DARKW,
      );
      const yb = Math.max(underBridge(b, f), 0) + 0.5;
      if (y - yb > 1.2) {
        g.cyl([f, yb, -H], [f, y, H - 0.3], 0.075, 0.075, 5, DARKW);
        g.cyl([f, yb, H], [f, y, -H + 0.3], 0.075, 0.075, 5, DARKW);
      }
    }
  },
  /* ---- old stone over the water, mossy, with ivy ---- */
  arch(b, g, L) {
    const r = rng(502),
      [f0, f1] = b.span,
      H = b.half,
      T = 0.5,
      ZO = H + T,
      up = 1.0,
      tone = (k) => {
        const v = k * (0.86 + r() * 0.24),
          w = (r() - 0.5) * 0.05;
        return [0.66 * v + w, 0.65 * v, 0.6 * v - w];
      },
      base = -1.2;
    const A = [
        { c: 0, a: 5.9, y: 0.1, h: 3.5 },
        { c: -10.9, a: 3.7, y: 0.1, h: 2.75 },
        { c: 10.9, a: 3.7, y: 0.1, h: 2.75 },
      ].filter((q) => Math.abs(q.c) + q.a < Math.max(-f0, f1) + 1),
      hole = (f) => {
        for (const q of A) {
          const d = Math.abs(f - q.c) / q.a;
          if (d < 1) return q.y + q.h * Math.sqrt(1 - d * d);
        }
        return base;
      };
    /* coursed blocks down both faces, cut round the arches */
    const row = 0.52;
    for (const s of [-1, 1])
      for (let y = base, k = 0; y < b.y + b.arch + up + 0.3; y += row, k++) {
        let f = f0 - 1.6 - (k % 2) * 0.55;
        while (f < f1 + 1.6) {
          const w = 0.85 + r() * 0.55,
            a = f,
            c = Math.min(f + w, f1 + 1.6);
          f = c;
          const m = 3,
            col = tone(1),
            out = r() * 0.05;
          for (let i = 0; i < m; i++) {
            const x0 = lerp(a, c, i / m),
              x1 = lerp(a, c, (i + 1) / m),
              t0 = Math.min(y + row, deckY(b, x0) + up),
              t1 = Math.min(y + row, deckY(b, x1) + up),
              b0 = Math.max(y, hole(x0)),
              b1 = Math.max(y, hole(x1));
            if (t0 <= b0 + 0.01 && t1 <= b1 + 0.01) continue;
            const z = s * (ZO + out),
              e = i === 0 ? 0.025 : 0,
              h = i === m - 1 ? 0.025 : 0;
            faceN(
              g,
              [x0 + e, Math.min(b0 + 0.02, t0), z],
              [x1 - h, Math.min(b1 + 0.02, t1), z],
              [x1 - h, Math.max(t1 - 0.02, Math.min(b1 + 0.02, t1)), z],
              [x0 + e, Math.max(t0 - 0.02, Math.min(b0 + 0.02, t0)), z],
              [0, 0, s],
              col.map((v) => v * 0.92),
              0,
              col,
            );
          }
        }
      }
    /* mortar behind the blocks, the parapet's inner side, its top, and the vault */
    const n = 90;
    for (let i = 0; i < n; i++) {
      const x0 = lerp(f0 - 1.6, f1 + 1.6, i / n),
        x1 = lerp(f0 - 1.6, f1 + 1.6, (i + 1) / n),
        t0 = deckY(b, x0) + up,
        t1 = deckY(b, x1) + up,
        h0 = hole(x0),
        h1 = hole(x1),
        dk = [0.4, 0.39, 0.36],
        col = tone(0.96);
      for (const s of [-1, 1]) {
        faceN(
          g,
          [x0, h0, s * (ZO - 0.03)],
          [x1, h1, s * (ZO - 0.03)],
          [x1, t1 - 0.02, s * (ZO - 0.03)],
          [x0, t0 - 0.02, s * (ZO - 0.03)],
          [0, 0, s],
          dk,
        );
        faceN(g, [x0, t0 - up - 0.1, s * H], [x1, t1 - up - 0.1, s * H], [x1, t1, s * H], [x0, t0, s * H], [0, 0, -s], tone(0.84), 0, col);
      }
      if (h0 > base || h1 > base) {
        const q = A.find((q) => Math.abs((x0 + x1) / 2 - q.c) < q.a + 0.3) || A[0],
          N = V3.norm([q.c - (x0 + x1) / 2, -(h0 + h1) * 0.5 + q.y - 0.6, 0]);
        faceN(g, [x0, h0, -ZO], [x1, h1, -ZO], [x1, h1, ZO], [x0, h0, ZO], N, tone(0.62));
      }
    }
    /* the ring of wedge stones over each arch */
    for (const q of A) {
      const m = q.a > 5 ? 19 : 11;
      for (let i = 0; i < m; i++) {
        const a0 = (i / m) * Math.PI,
          a1 = ((i + 1) / m) * Math.PI,
          e = 0.009,
          w = i === (m - 1) / 2 ? 0.86 : 0.62,
          P = (a, k) => [q.c - Math.cos(a) * (q.a + k), q.y + Math.sin(a) * (q.h + k)],
          c = tone(i % 2 ? 1.12 : 1.0),
          a = P(a0 + e, 0),
          d = P(a1 - e, 0),
          u = P(a1 - e, w),
          v = P(a0 + e, w);
        for (const s of [-1, 1]) {
          const z = s * (ZO + 0.11),
            z0 = s * (ZO - 0.05);
          faceN(
            g,
            [...a, z],
            [...d, z],
            [...u, z],
            [...v, z],
            [0, 0, s],
            c.map((k) => k * 0.93),
            0,
            c,
          );
          faceN(
            g,
            [...v, z0],
            [...u, z0],
            [...u, z],
            [...v, z],
            [0, 1, 0],
            c.map((k) => k * 1.08),
          );
          faceN(
            g,
            [...a, z0],
            [...d, z0],
            [...d, z],
            [...a, z],
            V3.norm([q.c - (a[0] + d[0]) / 2, q.y - (a[1] + d[1]) / 2, 0]),
            c.map((k) => k * 0.7),
          );
          faceN(
            g,
            [...a, z0],
            [...v, z0],
            [...v, z],
            [...a, z],
            [-Math.sin(a0) || -1, 0, 0],
            c.map((k) => k * 0.8),
          );
          faceN(
            g,
            [...d, z0],
            [...u, z0],
            [...u, z],
            [...d, z],
            [1, 0, 0],
            c.map((k) => k * 0.8),
          );
        }
      }
    }
    /* piers that part the water */
    for (const f of [-6.55, 6.55])
      if (f > f0 && f < f1)
        for (const s of [-1, 1]) {
          const w = 0.62,
            top = Math.min(2.2, deckY(b, f) - 0.7),
            p = [f, 0, s * (ZO + 1.25)],
            c = tone(1.02);
          for (const e of [-1, 1]) {
            const a = [f + e * w, 0, s * (ZO - 0.02)],
              N = V3.norm([e * 1.25, 0, s * w]);
            faceN(
              g,
              [a[0], base, a[2]],
              [p[0], base, p[2]],
              [p[0], top, p[2]],
              [a[0], top, a[2]],
              N,
              c.map((v) => v * 0.8),
              0,
              c,
            );
          }
          g.tri(
            ...(s > 0
              ? [
                  [f - w, top, s * ZO],
                  [p[0], top, p[2]],
                  [f + w, top, s * ZO],
                ]
              : [
                  [f + w, top, s * ZO],
                  [p[0], top, p[2]],
                  [f - w, top, s * ZO],
                ]),
            c.map((v) => v * 1.1),
            0,
          );
        }
    /* flagstones underfoot, copings along the top, a pillar at each corner */
    for (let f = f0 - 1.4; f < f1 + 1.4;) {
      const w = 0.72 + r() * 0.34,
        y = deckY(b, f + w / 2),
        sl = Math.atan((-8 * b.arch * (f + w / 2)) / (b.L * b.L));
      let z = -H + 0.02;
      while (z < H - 0.05) {
        let d = 0.72 + r() * 0.6;
        if (H - z - d < 0.5) d = H - z - 0.02;
        setBox(g, f + w / 2, y - 0.13 + r() * 0.035, z + d / 2, 0, 0, sl, [w - 0.05, 0.12, d - 0.05], tone(0.98), 0, 0.95);
        z += d;
      }
      f += w;
    }
    for (let i = 0; i < 24; i++) {
      const x0 = lerp(f0 - 1.6, f1 + 1.6, i / 24),
        x1 = lerp(f0 - 1.6, f1 + 1.6, (i + 1) / 24),
        y0 = deckY(b, x0) - 0.055,
        y1 = deckY(b, x1) - 0.055;
      faceN(g, [x0, y0, -H], [x1, y1, -H], [x1, y1, H], [x0, y0, H], [0, 1, 0], [0.5, 0.5, 0.4]);
    }
    for (const s of [-1, 1]) {
      for (let f = f0 - 1.0; f < f1 + 0.9;) {
        const w = 0.95 + r() * 0.5,
          m = f + w / 2;
        setBox(
          g,
          m,
          deckY(b, m) + up - 0.02,
          s * (H + T / 2),
          0,
          0,
          Math.atan((-8 * b.arch * m) / (b.L * b.L)),
          [w - 0.045, 0.17 + r() * 0.04, T + 0.2],
          tone(1.14),
          0,
          0.92,
        );
        if (r() < 0.34)
          g.blob([m, deckY(b, m) + up + 0.16, s * (H + T / 2) + (r() - 0.5) * 0.2], [w * 0.42, 0.07, 0.26], 1, [0.44, 0.54, 0.24], 0, {
            bump: 0.5,
            seed: m,
          });
        f += w;
      }
    }
    for (const f of [f0 - 1.25, f1 + 1.25])
      for (const s of [-1, 1]) {
        const y = deckY(b, f),
          z = s * (H + T / 2);
        setBox(g, f, y - 1.6, z, 0, 0, 0, [0.86, 3.15, 0.86], tone(1.02), 0, 0.96);
        setBox(g, f, y + 1.55, z, 0, 0, 0, [1.06, 0.18, 1.06], tone(1.16));
        setBox(g, f, y + 1.73, z, 0, 0, 0, [0.92, 0.3, 0.92], tone(1.05), 0, 0.3);
        g.blob([f + 0.1, y + 1.8, z], [0.36, 0.1, 0.32], 1, [0.44, 0.54, 0.24], 0, { bump: 0.4, seed: f });
      }
    for (let i = 0; i < 22; i++) {
      const f = lerp(f0, f1, r()),
        s = r() < 0.5 ? -1 : 1,
        y = hole(f) > base ? hole(f) + 0.2 : Math.max(underBridge(b, f, s * ZO), 0) + r() * 0.5;
      g.blob([f, y, s * (ZO + 0.04)], [0.35 + r() * 0.4, 0.16 + r() * 0.2, 0.09], 1, [0.4, 0.5, 0.22], 0, { bump: 0.5, seed: i });
    }
    /* ivy over the wall */
    for (const [f, s, q] of [
      [f0 + 2.5, 1, 1.3],
      [f1 - 2.2, -1, 1.2],
      [-3.4, -1, 0.9],
      [f1 - 4.5, 1, 1.0],
      [f0 + 5.5, -1, 1.1],
    ]) {
      const y = deckY(b, f) + up;
      for (let i = 0; i < 9; i++)
        L.card(
          [f + (r() - 0.5) * 2.6 * q, y - r() * 0.5 + 0.08, s * (ZO + 0.1)],
          V3.norm([(r() - 0.5) * 0.6, 0.55, s]),
          0.3 + r() * 0.16,
          TL.SMALL,
          (r() * 8) | 0,
          0.45 + r() * 0.45,
        );
      for (let i = 0; i < 4; i++) {
        const x = f + (i - 1.5) * 0.62 * q,
          h = (1.0 + r() * 1.3) * q;
        L.frond(
          [
            [x, y + 0.02, s * (ZO + 0.1)],
            [x + 0.05, y - h * 0.5, s * (ZO + 0.16)],
            [x, y - h, s * (ZO + 0.13)],
          ],
          [0.8, 0.8, 0.7],
          [1, 0, 0],
          TL.STRAND,
          [0.5, 0.55, 0.75],
          [0, 0.45, s * 0.9],
        );
      }
    }
  },
  /* ---- ropes, planks and little flags, hung across the canyon river ---- */
  rope(b, g) {
    const r = rng(503),
      [f0, f1] = b.span,
      H = b.half,
      a = f0 - 0.5,
      c = f1 + 0.5,
      n = 40,
      line = (y, z, sag = 0) => {
        const P = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            f = lerp(a, c, t);
          P.push([f, deckY(b, f) + y - sag * 4 * t * (1 - t), z]);
        }
        return P;
      },
      cord = (P, q, col = HEMP) => {
        for (let i = 0; i < P.length - 1; i++) g.cyl(P[i], P[i + 1], q, q, 5, col, 0, false);
      };
    planks(g, b, a, c, H - 0.1, r, {
      w: 0.42,
      gap: 0.11,
      tones: [
        [0.76, 0.6, 0.44],
        [0.68, 0.53, 0.39],
        [0.82, 0.67, 0.5],
        [0.62, 0.47, 0.35],
      ],
    });
    for (const s of [-1, 1]) {
      cord(
        line(-0.17, s * (H - 0.35)),
        0.055,
        HEMP.map((v) => v * 0.8),
      );
      cord(
        line(-0.17, s * H * 0.3),
        0.055,
        HEMP.map((v) => v * 0.8),
      );
      const top = line(1.75, s * (H + 0.16), 0.62),
        mid = line(0.95, s * (H + 0.1), 0.34),
        low = line(-0.05, s * (H + 0.02));
      cord(top, 0.055);
      cord(
        mid,
        0.036,
        HEMP.map((v) => v * 0.92),
      );
      for (let i = 1; i < n; i++)
        if (i % 2)
          cord(
            [low[i], mid[i], top[i]],
            0.024,
            HEMP.map((v) => v * 0.88),
          );
    }
    const PEN = [C.red, C.must, C.cream, C.roof];
    for (const s of [-1, 1]) {
      const T = line(1.75, s * (H + 0.16), 0.62);
      for (let i = 2; i < n - 1; i += 2) {
        const p = T[i],
          q = T[i + 1],
          m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.46, p[2] + s * 0.06],
          k = PEN[(i / 2) % 4];
        g.tri(p, q, m, k, MAT.CLOTH);
        g.tri(q, p, m, k, MAT.CLOTH);
      }
    }
    for (const [f, e] of [
      [a, -1],
      [c, 1],
    ]) {
      const y = deckY(b, f),
        yb = Math.min(underBridge(b, f, -H), underBridge(b, f, H)) - 1;
      for (const s of [-1, 1]) {
        const z = s * (H + 0.2);
        g.cyl(
          [f + e * 0.1, Math.min(yb, y - 1), z + s * 0.1],
          [f, y + 3.3, z],
          0.27,
          0.2,
          8,
          [0.56, 0.41, 0.3],
          0,
          true,
          [0.68, 0.52, 0.38],
        );
        lash(g, f, y + 1.62, z, 0.245, 4);
        lash(g, f, y + 2.55, z, 0.235, 3);
        const G0 = [f + e * 4.2, underBridge(b, f + e * 4.2, -z) + 0.1, z + s * 0.5];
        cord([[f, y + 2.7, z], G0], 0.045);
        g.cyl([G0[0], G0[1] - 0.6, G0[2]], [G0[0] + e * 0.12, G0[1] + 0.35, G0[2]], 0.09, 0.07, 6, [0.5, 0.36, 0.26]);
      }
      sweep(
        g,
        [
          [f, y + 2.98, -H - 0.75],
          [f, y + 2.98, H + 0.75],
        ],
        0.26,
        0.24,
        [0.6, 0.44, 0.32],
      );
      for (let i = 0; i < 9; i++) {
        const q0 = i / 9,
          q1 = (i + 1) / 9,
          P = (t) => [f + e * 0.16, y + 2.86 - 0.34 * 4 * t * (1 - t), lerp(-H, H, t)],
          p = P(q0),
          q = P(q1),
          k = PEN[i % 4],
          m = [p[0], (p[1] + q[1]) / 2 - 0.4, (p[2] + q[2]) / 2];
        cord([p, q], 0.018);
        g.tri(p, q, m, k, MAT.CLOTH);
        g.tri(q, p, m, k, MAT.CLOTH);
      }
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 1.15 + (r() - 0.5) * 0.4,
          x = f + e * (0.7 + r() * 0.5);
        hew(g, [x, underBridge(b, x, z) - 0.02, z * 1.45], [0.55 + r() * 0.3, 0.34 + r() * 0.2, 0.5], 60 + i + e, {
          det: 1,
          faces: 9,
          col: [0.8, 0.48, 0.34],
          lo: [0.56, 0.32, 0.24],
          m: 0,
        });
      }
    }
  },
  /* ---- a roof over the river in the deep woods. `lid` is what fades while you are under it ---- */
  covered(b, g, L, lid) {
    const r = rng(504),
      [f0, f1] = b.span,
      H = b.half,
      a = f0 - 0.6,
      c = f1 + 0.6,
      top = 4.25,
      n = Math.round((c - a) / 3.3),
      red = [0.62, 0.25, 0.19],
      beam = [0.4, 0.28, 0.2],
      line = (y, z, m = 18, e = 0) => {
        const P = [];
        for (let i = 0; i <= m; i++) {
          const f = lerp(a - e, c + e, i / m);
          P.push([f, deckY(b, f) + y, z]);
        }
        return P;
      };
    planks(g, b, a - 0.5, c + 0.5, H, r, {
      w: 0.46,
      tones: [
        [0.62, 0.47, 0.34],
        [0.56, 0.42, 0.3],
        [0.68, 0.53, 0.39],
        [0.52, 0.38, 0.28],
      ],
    });
    for (const s of [-1, 1]) sweep(g, line(-0.4, s * (H + 0.05), 18, 0.4), 0.38, 0.52, beam, 0, [0, 0, 1]);
    sweep(g, line(-0.36, 0), 0.3, 0.44, beam, 0, [0, 0, 1]);
    /* stone feet */
    for (const q of [-0.36, 0.36]) {
      const f = ((q * (c - a)) / 2) * 1.3,
        y0 = Math.min(underBridge(b, f, -H), underBridge(b, f, H)) - 1.4,
        y1 = deckY(b, f) - 0.66;
      const rows = Math.ceil((y1 - y0) / 0.5);
      for (let k = 0; k < rows; k++)
        for (let i = 0; i < 5; i++) {
          const w = (2 * H + 1.0) / 5,
            v = 0.84 + r() * 0.26;
          setBox(
            g,
            f + (r() - 0.5) * 0.07,
            y0 + (k * (y1 - y0)) / rows,
            -H - 0.5 + (i + 0.5) * w + (k % 2 ? 0.18 : -0.12),
            0,
            0,
            0,
            [1.35, (y1 - y0) / rows - 0.02, w - 0.04],
            [0.62 * v, 0.61 * v, 0.57 * v],
            0,
            0.97,
          );
        }
      g.blob([f + 0.6, Math.max(0.15, y0 + 1), H * 0.4], [0.25, 0.5, 1.1], 1, [0.4, 0.5, 0.22], 0, { bump: 0.5 });
    }
    for (const s of [-1, 1]) {
      const z = s * (H + 0.14); /* board wall to the waist, then open timbers */
      for (let f = a; f < c - 0.05;) {
        const w = 0.3 + r() * 0.12,
          m = f + w / 2,
          y = deckY(b, m),
          v = 0.86 + r() * 0.26;
        setBox(
          lid,
          m,
          y - 0.1,
          z + s * 0.1,
          0,
          0,
          0,
          [w - 0.025, 1.3 + r() * 0.05, 0.07],
          red.map((k) => k * v),
        );
        f += w;
      }
      sweep(lid, line(1.26, z + s * 0.1), 0.22, 0.13, beam, 0, [0, 0, 1]);
      for (let i = 0; i <= n; i++) {
        const f = lerp(a, c, i / n),
          y = deckY(b, f);
        setBox(lid, f, y - 0.5, z, 0, 0, 0, [0.3, top + 0.55, 0.28], beam);
        if (i < n) {
          const h = lerp(a, c, (i + 1) / n),
            y1 = deckY(b, h),
            k = i % 2;
          sweep(
            lid,
            [
              [f + 0.1, k ? y + 1.35 : y + top - 0.3, z],
              [h - 0.1, k ? y1 + top - 0.3 : y1 + 1.35, z],
            ],
            0.15,
            0.2,
            beam.map((v) => v * 1.12),
            0,
            [0, 0, 1],
          );
        }
      }
      sweep(lid, line(top, z), 0.34, 0.34, beam, 0, [0, 0, 1]);
      /* shingles in overlapping rows, not one of them level */
      const RW = 7,
        y0 = top - 0.32,
        z0 = H + 1.05,
        rise = 2.35;
      for (let k = 0; k < RW; k++) {
        const u0 = k / RW,
          u1 = (k + 1.22) / RW,
          m = 30;
        for (let i = 0; i < m; i++) {
          const x0 = lerp(a - 1.0, c + 1.0, i / m),
            x1 = lerp(a - 1.0, c + 1.0, (i + 1) / m),
            v = 0.8 + r() * 0.36,
            col = [0.33 * v, 0.37 * v, 0.36 * v],
            j = (r() - 0.5) * 0.05,
            P = (x, u, up) => [x, deckY(b, clamp(x, a, c)) + y0 + rise * u + up, s * z0 * (1 - u)],
            N = V3.norm([0, z0, s * rise]);
          const A = P(x0 + 0.015, u0 - 0.012 + j, 0.15),
            B = P(x1 - 0.015, u0 - 0.012 + j, 0.15),
            D = P(x1 - 0.015, Math.min(1, u1), 0.06),
            E = P(x0 + 0.015, Math.min(1, u1), 0.06);
          faceN(
            lid,
            A,
            B,
            D,
            E,
            N,
            col,
            0,
            col.map((q) => q * 1.16),
          );
          faceN(
            lid,
            A,
            B,
            [B[0], B[1] - 0.1, B[2]],
            [A[0], A[1] - 0.1, A[2]],
            [0, 0, s],
            col.map((q) => q * 0.6),
          );
        }
      }
      for (let i = 0; i < 24; i++) {
        const x0 = lerp(a - 1.0, c + 1.0, i / 24),
          x1 = lerp(a - 1.0, c + 1.0, (i + 1) / 24),
          Q = (x, u) => [x, deckY(b, clamp(x, a, c)) + y0 + rise * u, s * z0 * (1 - u)];
        faceN(lid, Q(x0, 0), Q(x1, 0), Q(x1, 1), Q(x0, 1), V3.norm([0, -z0, -s * rise]), [0.3, 0.22, 0.17]);
      }
      for (let i = 0; i < 9; i++) {
        const f = lerp(a, c, r()),
          u = r() * 0.7;
        lid.push(M4.chain(M4.t(f, deckY(b, f) + y0 + rise * u + 0.16, s * z0 * (1 - u)), M4.rx(s * Math.atan2(rise, z0))));
        lid.blob([0, 0, 0], [0.35 + r() * 0.55, 0.07, 0.25 + r() * 0.3], 1, [0.42, 0.53, 0.24], 0, { bump: 0.5, seed: i });
        lid.pop();
      }
    }
    sweep(lid, line(top - 0.32 + 2.35 + 0.16, 0, 18, 1.05), 0.3, 0.2, beam, 0, [0, 0, 1]);
    for (let i = 0; i <= n; i++) {
      const f = lerp(a, c, i / n),
        y = deckY(b, f) + top;
      sweep(
        lid,
        [
          [f, y, -H - 0.2],
          [f, y, H + 0.2],
        ],
        0.2,
        0.24,
        beam,
      );
      if (i % 2 === 1 || n < 4) {
        const z = (i % 4 === 1 ? 1 : -1) * (H - 0.62);
        lid.cyl([f, y - 0.1, z], [f, y - 0.52, z], 0.015, 0.015, 4, DARKW);
        lantern(lid, f, y - 1.02, z, 1.0);
      }
    }
    for (const [f, e] of [
      [a - 0.16, -1],
      [c + 0.16, 1],
    ]) {
      const y = deckY(b, f);
      /* gable ends, open below in a wide arch */ for (let i = 0; i < 16; i++) {
        const z0 = lerp(-H - 0.75, H + 0.75, i / 16),
          z1 = lerp(-H - 0.75, H + 0.75, (i + 1) / 16),
          h = (z) => y + top - 0.4 + 2.35 * (1 - Math.abs(z) / (H + 1.05)),
          lo = (z) => y + 3.55 + 0.55 * Math.sqrt(Math.max(0, 1 - (z / (H + 0.1)) ** 2)) - (Math.abs(z) > H + 0.05 ? 0.3 : 0),
          v = 0.88 + ((i * 5) % 4) * 0.07,
          col = red.map((k) => k * v);
        for (const q of [e, -e])
          faceN(
            lid,
            [f + q * 0.05, lo(z0), z0 + 0.012],
            [f + q * 0.05, lo(z1), z1 - 0.012],
            [f + q * 0.05, h(z1), z1 - 0.012],
            [f + q * 0.05, h(z0), z0 + 0.012],
            [q, 0, 0],
            col.map((k) => k * 0.9),
            0,
            col,
          );
      }
      for (const s of [-1, 1]) {
        sweep(
          lid,
          [
            [f + e * 0.08, y + top - 0.46, s * (H + 1.1)],
            [f + e * 0.08, y + top - 0.4 + 2.42, 0],
          ],
          0.16,
          0.24,
          [0.9, 0.85, 0.72],
          0,
          [1, 0, 0],
        );
        setBox(lid, f, y - 0.5, s * (H + 0.14), 0, 0, 0, [0.4, top + 0.3, 0.4], beam);
        lantern(lid, f + e * 0.34, y + 2.55, s * (H + 0.14), 1.1);
        sweep(
          lid,
          [
            [f, y + 3.02, s * (H + 0.14)],
            [f + e * 0.42, y + 3.12, s * (H + 0.14)],
          ],
          0.07,
          0.07,
          DARKW,
        );
      }
    }
  },
  /* ---- a high red arch by the cherry trees, with a lantern on every other post ---- */
  red(b, g) {
    const r = rng(505),
      [f0, f1] = b.span,
      H = b.half,
      E = 0.8,
      red = [0.8, 0.23, 0.16],
      dk = [0.56, 0.15, 0.12],
      line = (y, z) => {
        const P = [],
          n = 34;
        for (let i = 0; i <= n; i++) {
          const f = lerp(f0 - E, f1 + E, i / n);
          P.push([f, deckY(b, f) + y, z]);
        }
        return P;
      };
    planks(g, b, f0 - E, f1 + E, H, r, {
      w: 0.4,
      gap: 0.035,
      tones: [
        [0.62, 0.46, 0.34],
        [0.68, 0.51, 0.38],
        [0.58, 0.42, 0.31],
      ],
    });
    for (const s of [-1, 1]) {
      const z = s * (H + 0.1);
      sweep(g, line(-0.3, z), 0.26, 0.56, red, 0, [0, 0, 1]);
      sweep(g, line(-0.02, z + s * 0.02), 0.34, 0.1, dk, 0, [0, 0, 1]);
      sweep(g, line(1.28, z), 0.2, 0.15, red, 0, [0, 0, 1]);
      sweep(g, line(1.385, z), 0.26, 0.06, dk, 0, [0, 0, 1]);
      sweep(g, line(0.8, z), 0.11, 0.12, red, 0, [0, 0, 1]);
      sweep(g, line(0.36, z), 0.11, 0.12, red, 0, [0, 0, 1]);
    }
    const n = 2 * Math.round((f1 - f0) / 6.6);
    for (let i = 0; i <= n; i++) {
      const f = lerp(f0 - 0.1, f1 + 0.1, i / n),
        y = deckY(b, f),
        end = i === 0 || i === n,
        tall = i % 2 === 0;
      for (const s of [-1, 1]) {
        const z = s * (H + 0.1),
          h = end ? 1.95 : tall ? 1.62 : 1.34;
        g.cyl([f, y - 0.62, z], [f, y + h, z], 0.155, 0.15, 9, red, 0, false);
        if (tall) {
          g.cyl([f, y + h, z], [f, y + h + 0.07, z], 0.19, 0.19, 9, [0.88, 0.68, 0.28]);
          g.cyl([f, y + h + 0.07, z], [f, y + h + 0.15, z], 0.11, 0.11, 8, [0.2, 0.17, 0.2]);
          g.blob([f, y + h + 0.29, z], [0.155, 0.17, 0.155], 1, [0.24, 0.2, 0.24]);
          g.cyl([f, y + h + 0.4, z], [f, y + h + 0.56, z], 0.06, 0.005, 6, [0.24, 0.2, 0.24], 0, false);
          g.cyl([f, y + 0.02, z], [f, y + 0.16, z], 0.175, 0.175, 9, [0.88, 0.68, 0.28], 0, false);
        }
        if (!end && i % 4 === 2) {
          sweep(
            g,
            [
              [f, y + 1.5, z + s * 0.1],
              [f, y + 1.56, z + s * 0.52],
            ],
            0.05,
            0.05,
            DARKW,
          );
          lantern(g, f, y + 0.98, z + s * 0.48, 1.0);
        }
      }
    }
    for (const s of [-1, 1])
      for (const f of [f0 - 1.7, f1 + 1.7]) {
        const y = underBridge(b, f, s * (H + 0.95)),
          z = s * (H + 0.95),
          st = [0.64, 0.63, 0.6];
        setBox(g, f, y - 0.3, z, 0, 0, 0, [0.72, 0.5, 0.72], st, 0, 0.86);
        g.cyl(
          [f, y + 0.2, z],
          [f, y + 1.02, z],
          0.16,
          0.13,
          7,
          st.map((v) => v * 0.94),
        );
        setBox(
          g,
          f,
          y + 1.0,
          z,
          0,
          0,
          0,
          [0.52, 0.12, 0.52],
          st.map((v) => v * 1.06),
        );
        setBox(g, f, y + 1.12, z, 0, 0, 0, [0.34, 0.34, 0.34], [1, 0.86, 0.52], MAT.GLOW);
        lamps.push([f, y + 1.3, z]);
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          setBox(g, f + i * 0.17, y + 1.12, z + j * 0.17, 0, 0, 0, [0.08, 0.34, 0.08], st);
        setBox(
          g,
          f,
          y + 1.46,
          z,
          0,
          0,
          0,
          [0.8, 0.26, 0.8],
          st.map((v) => v * 1.02),
          0,
          0.28,
        );
        g.blob([f, y + 1.8, z], [0.09, 0.13, 0.09], 1, st);
      }
    for (const q of [-0.6, -0.22, 0.22, 0.6]) {
      const f = q * f1;
      for (const s of [-1, 1]) pile(g, b, f, s * (H - 0.15), 0.19, dk, 0.05);
      const y = deckY(b, f);
      sweep(
        g,
        [
          [f, y - 0.68, -H - 0.42],
          [f, y - 0.68, H + 0.42],
        ],
        0.24,
        0.26,
        red,
      );
      if (y > 3.4)
        sweep(
          g,
          [
            [f, 1.15, -H - 0.3],
            [f, 1.15, H + 0.3],
          ],
          0.17,
          0.2,
          red,
        );
    }
  },
};
/* everything about a bridge that has to be known before it is built */
function shapeBridges() {
  for (const b of BRIDGES) {
    const K = BRIDGE_KINDS[b.kind];
    Object.assign(b, { y: K.y, arch: K.arch, half: K.half });
    b.span = spanOf(b);
  }
}
function buildBridge(b) {
  const g = new Geo(),
    L = new Geo(),
    lid = new Geo(),
    K = BRIDGE_KINDS[b.kind];
  lamps = [];
  BUILDERS[K.n](b, g, L, lid);
  b.lamps = lamps.map(([f, y, z]) => [b.x + b.sx * f - b.sz * z, y, b.z + b.sz * f + b.sx * z]);
  const m = g.build();
  if (L.i.length) m.card = L.build();
  return { m, lid: lid.i.length ? lid.build() : null };
}
/* the covered bridge: its walls and roof fade only when they come between the camera and the rider */
function lidStep(dt) {
  for (const b of BRIDGES)
    if (b.lid) {
      const Q = (x, y, z) => {
          const dx = x - b.x,
            dz = z - b.z;
          return [dx * b.sx + dz * b.sz, y, -dx * b.sz + dz * b.sx];
        },
        A = Q(...cam.eye),
        P = Q(G.p.x, G.p.y + (W.ride ? 2 : 1.4), G.p.z),
        a = b.span[0] - 0.7,
        c = b.span[1] + 0.7;
      let t = 0;
      if (Math.max(Math.abs(A[0]), Math.abs(P[0])) < b.L) {
        const box = (p) => p[0] > a && p[0] < c && Math.abs(p[2]) < b.half + 0.2 && p[1] < deckY(b, p[0]) + 6.1 - Math.abs(p[2]) * 0.62,
          end = (p) => p[0] < a + 0.3 || p[0] > c - 0.3;
        let was = box(P),
          pp = P;
        for (let i = 1; i <= 24 && !t; i++) {
          const q = P.map((v, k) => lerp(v, A[k], i / 24)),
            is = box(q);
          if (is !== was && !(end(q) || end(pp))) t = 1;
          was = is;
          pp = q;
        }
      }
      b.lid.cut = damp(b.lid.cut, t, 7, dt);
      if (b.lid.cut < 0.01) b.lid.cut = 0;
    }
}
/* rails hold you on the deck, and off it. e: anything with x, y, z; r: how wide it is */
function railing(e, r) {
  for (const b of BRIDGES) {
    if (b.deck) continue;
    const dx = e.x - b.x,
      dz = e.z - b.z,
      f = dx * b.sx + dz * b.sz;
    if (f < b.span[0] - 0.4 || f > b.span[1] + 0.4) continue;
    const z = -dx * b.sz + dz * b.sx,
      q = Math.abs(z),
      s = z < 0 ? -1 : 1,
      y = deckY(b, f);
    if (q > b.half + r + 0.4 || e.y < y - 1.1 || e.y > y + 2.4) continue;
    const to = q < b.half + 0.1 ? Math.min(q, b.half - r) : Math.max(q, b.half + 0.45 + r);
    if (to !== q) {
      const d = (to - q) * s;
      e.x += -b.sz * d;
      e.z += b.sx * d;
    }
    return;
  }
}
/* a warm haze round every lantern after dark */
function lampGlow(P) {
  const n = sstep(18.6, 19.8, W.hour) + 1 - sstep(4.8, 6.4, W.hour);
  const o = [];
  lightGlow(o);
  if (n < 0.05) return o.length ? P.concat(o) : P;
  for (const b of BRIDGES)
    if (Math.hypot(b.x - G.p.x, b.z - G.p.z) < 150)
      for (const [x, y, z] of b.lamps || []) {
        const k = 0.92 + 0.08 * Math.sin(W.t * 7 + x * 3 + z);
        o.push(
          { x, y, z, s: 0.55 * k, c: [1, 0.8, 0.42], a: 0.3 * n, l: 1, L: 1 },
          { x, y, z, s: 1.7 * k, c: [1, 0.66, 0.3], a: 0.11 * n, l: 1, L: 1 },
        );
      }
  if (Math.hypot(G.p.x, G.p.z) < 220) yardGlow(o, n);
  folkGlow(o, n);
  return o.length ? P.concat(o) : P;
}
