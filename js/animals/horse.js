'use strict';
/* horse.js — the horse itself. Its anatomy, breed shaping, mane and tail, and the gallop and jump
   are carried over from the owner's own game "Appaloosa Downs". New here: the walk, trot and canter,
   grazing, rearing, bucking, foals, tack fitted to each breed, and this island's breeds.
   Units: 1 is the height at the withers. x is the horse's right, f is forward, y is up. */
const HORSE = (() => {
  const sst = sstep,
    buf = (d, t = gl.ARRAY_BUFFER, m = gl.STATIC_DRAW) => {
      const b = gl.createBuffer();
      gl.bindBuffer(t, b);
      gl.bufferData(t, d, m);
      return b;
    };
  const attr = (l, n, t, norm, st, off) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, n, t, norm, st, off);
  };
  const V = { ...V3, nrm: V3.norm };
  const mul4 = (a, b, o = new Float32Array(16), k = 0) => {
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[k + c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };

  /* ───────── the horse: sculpted to outlines measured from photographs ─────────
   One unit is the height at the withers.
   The trunk is a loft: the line of the back, the line of the belly and the half width are curves along the body.
   Muscles, joints, tendons and hooves are laid over it as simple solids, each melted in over its own distance. */
  const tab = (X, Y, n = 192) => {
    const a = X[0],
      b = X[X.length - 1],
      T = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) T[i] = crv(X, Y, lerp(a, b, i / n));
    return (x) => {
      const q = clamp((x - a) / (b - a), 0, 1) * n,
        i = Math.min(n - 1, q | 0);
      return T[i] + (T[i + 1] - T[i]) * (q - i);
    };
  };
  const LF = [-0.57, -0.52, -0.46, -0.38, -0.3, -0.21, -0.12, -0.03, 0.05, 0.12, 0.175, 0.23, 0.3, 0.37, 0.43, 0.47],
    BACK = tab(LF, [0.83, 0.893, 0.936, 0.968, 0.978, 0.964, 0.948, 0.941, 0.948, 0.972, 0.995, 0.996, 0.985, 0.955, 0.89, 0.8]),
    BELLY = tab(LF, [0.745, 0.655, 0.597, 0.58, 0.583, 0.556, 0.524, 0.503, 0.497, 0.5, 0.506, 0.516, 0.535, 0.565, 0.612, 0.68]),
    SIDE = tab(LF, [0.046, 0.088, 0.119, 0.144, 0.16, 0.171, 0.18, 0.184, 0.183, 0.174, 0.161, 0.147, 0.133, 0.116, 0.092, 0.055]);
  const trunkD = (x, f, y) => {
    const q = clamp(f, -0.57, 0.47),
      t = BACK(q),
      b = BELLY(q),
      w0 = SIDE(q),
      c = (t + b) * 0.5,
      h = (t - b) * 0.5,
      v = (y - c) / h,
      w = w0 * (1 - lerp(0.03, 0.15, sst(-0.32, 0.02, q)) * clamp(v, -1, 1)),
      X = x / w,
      k0 = Math.sqrt(X * X + v * v),
      d = k0 < 1e-4 ? -Math.min(w, h) : (k0 * (k0 - 1)) / Math.sqrt((X * X) / (w * w) + (v * v) / (h * h)),
      e = Math.abs(f - q);
    return e > 0 ? (d > 0 ? Math.hypot(d, e) : e) : d;
  };
  /* rod: from (x, forward, up, radius) to (x, forward, up, radius), melt, sideways squeeze. egg: centre, radii, melt */
  const SOLID = [
    /* withers, neck, crest and the underside of the neck */
    [[0, 0.07, 0.93, 0.042], [0, 0.25, 0.96, 0.046], 0.08],
    [[0, 0.275, 0.85, 0.15], [0, 0.595, 1.195, 0.07], 0.1, 1.42],
    [[0, 0.386, 0.805, 0.094], [0, 0.556, 1.115, 0.052], 0.08, 1.32],
    [[0, 0.2, 0.95, 0.04], [0, 0.585, 1.232, 0.042], 0.07, 1.3],
    /* breast, brisket, point of the shoulder, shoulder blade, triceps, point of the elbow */
    [[0.05, 0.39, 0.714], [0.072, 0.084, 0.118], 0.085],
    [[0, 0.39, 0.79, 0.082], [0, 0.382, 0.645, 0.066], 0.085],
    [[0, 0.37, 0.638, 0.058], [0, 0.225, 0.57, 0.06], 0.08],
    [[0.08, 0.352, 0.8, 0.058], [0.098, 0.396, 0.738, 0.046], 0.06],
    [[0.074, 0.2, 0.9, 0.048], [0.096, 0.342, 0.775, 0.058], 0.09],
    [[0.088, 0.252, 0.775, 0.066], [0.094, 0.274, 0.65, 0.057], 0.075],
    [[0.09, 0.258, 0.612, 0.034], [0.09, 0.266, 0.596, 0.03], 0.05],
    [[0.074, 0.262, 0.592, 0.034], [0.058, 0.2, 0.588, 0.044], 0.06],
    [[0.076, 0.372, 0.705, 0.056], [0.091, 0.35, 0.6, 0.05], 0.075],
    /* forearm: the bone, the extensor in front, the flexors behind */
    [[0.092, 0.33, 0.6, 0.056], [0.088, 0.342, 0.345, 0.032], 0.05],
    [[0.093, 0.36, 0.575, 0.038], [0.089, 0.358, 0.42, 0.026], 0.034],
    [[0.089, 0.304, 0.57, 0.038], [0.088, 0.323, 0.35, 0.027], 0.034],
    /* knee, cannon, tendons, fetlock, pastern */
    [[0.088, 0.336, 0.303], [0.0355, 0.0375, 0.052], 0.03],
    [[0.088, 0.31, 0.322, 0.0145], [0.088, 0.312, 0.3, 0.014], 0.028],
    [[0.088, 0.341, 0.262], [0.0305, 0.0315, 0.032], 0.022],
    [[0.087, 0.348, 0.262, 0.0195], [0.087, 0.345, 0.124, 0.019], 0.016],
    [[0.087, 0.325, 0.262, 0.013], [0.087, 0.322, 0.124, 0.0135], 0.018],
    [[0.087, 0.338, 0.101], [0.0285, 0.0335, 0.033], 0.022],
    [[0.087, 0.316, 0.101, 0.015], [0.087, 0.319, 0.09, 0.0145], 0.022],
    [[0.087, 0.345, 0.088, 0.0255], [0.087, 0.369, 0.05, 0.0275], 0.02],
    /* croup, point of the hip, hamstrings, between them, thigh, stifle, inner thigh */
    [[0.066, -0.4, 0.845], [0.094, 0.15, 0.112], 0.13],
    [[0.114, -0.29, 0.88, 0.03], [0.11, -0.31, 0.872, 0.032], 0.095],
    [[0.076, -0.505, 0.805, 0.08], [0.093, -0.494, 0.575, 0.056], 0.07],
    [[0, -0.505, 0.835, 0.066], [0, -0.43, 0.6, 0.05], 0.09],
    [[0.092, -0.375, 0.79, 0.084], [0.1, -0.378, 0.64, 0.062], 0.1],
    [[0.106, -0.352, 0.592], [0.033, 0.034, 0.042], 0.045],
    [[0.045, -0.43, 0.74, 0.085], [0.076, -0.44, 0.57, 0.052], 0.06],
    /* gaskin: the bone, the muscle in front, the calf, the Achilles tendon */
    [[0.1, -0.41, 0.585, 0.06], [0.092, -0.505, 0.415, 0.034], 0.045],
    [[0.099, -0.384, 0.56, 0.034], [0.091, -0.474, 0.415, 0.022], 0.032],
    [[0.095, -0.482, 0.59, 0.048], [0.092, -0.522, 0.47, 0.027], 0.045],
    [[0.092, -0.522, 0.485, 0.022], [0.09, -0.567, 0.408, 0.0145], 0.03],
    /* hock, cannon, tendons, fetlock, pastern */
    [[0.09, -0.529, 0.358], [0.0335, 0.044, 0.056], 0.026],
    [[0.09, -0.568, 0.408, 0.015], [0.09, -0.571, 0.385, 0.0165], 0.022],
    [[0.09, -0.568, 0.375, 0.016], [0.09, -0.566, 0.29, 0.0135], 0.022],
    [[0.09, -0.532, 0.31], [0.029, 0.03, 0.045], 0.022],
    [[0.09, -0.543, 0.29, 0.0205], [0.09, -0.54, 0.128, 0.0195], 0.016],
    [[0.09, -0.565, 0.29, 0.0125], [0.09, -0.563, 0.128, 0.0135], 0.018],
    [[0.09, -0.548, 0.104], [0.029, 0.034, 0.034], 0.022],
    [[0.09, -0.571, 0.103, 0.015], [0.09, -0.568, 0.092, 0.0145], 0.022],
    [[0.09, -0.541, 0.09, 0.0255], [0.09, -0.517, 0.05, 0.0275], 0.02],
    /* tail root */
    [[0, -0.505, 0.896, 0.034], [0, -0.57, 0.838, 0.023], 0.055],
  ].map(([a, b, k, sx = 1]) => {
    const egg = b.length < 4,
      q = { egg, ax: a[0], af: a[1], ay: a[2], k, sx };
    if (egg) {
      q.p = b[0];
      q.q = b[1];
      q.r = b[2];
      q.cx = a[0];
      q.cf = a[1];
      q.cy = a[2];
      q.R = Math.max(...b);
    } else {
      q.bx = b[0] - a[0];
      q.bf = b[1] - a[1];
      q.by = b[2] - a[2];
      q.L = 1 / (q.bx * q.bx + q.bf * q.bf + q.by * q.by);
      q.r0 = a[3];
      q.dr = b[3] - a[3];
      q.cx = (a[0] + b[0]) / 2;
      q.cf = (a[1] + b[1]) / 2;
      q.cy = (a[2] + b[2]) / 2;
      q.R = 0.5 / Math.sqrt(q.L) + Math.max(a[3], b[3]);
    }
    return q;
  });
  const solidD = (q, x, f, y) => {
    if (q.egg) {
      const X = (x - q.ax) / q.p,
        F = (f - q.af) / q.q,
        Y = (y - q.ay) / q.r,
        k0 = Math.sqrt(X * X + F * F + Y * Y);
      return k0 > 1e-5
        ? (k0 * (k0 - 1)) / Math.sqrt((X * X) / (q.p * q.p) + (F * F) / (q.q * q.q) + (Y * Y) / (q.r * q.r))
        : -Math.min(q.p, q.q, q.r);
    }
    const X = (q.sx === 1 ? x : q.cx + (x - q.cx) * q.sx) - q.ax,
      F = f - q.af,
      Y = y - q.ay,
      t = clamp((X * q.bx + F * q.bf + Y * q.by) * q.L, 0, 1),
      a = X - q.bx * t,
      b = F - q.bf * t,
      c = Y - q.by * t;
    return Math.sqrt(a * a + b * b + c * c) - q.r0 - q.dr * t;
  };
  /* hooves: a flat sole, a sloping wall and a rounded coronet. t is the middle of the coronet, b the middle of the sole */
  const HOOF = [
    { x: 0.087, t: 0.369, b: 0.388 },
    { x: 0.09, t: -0.516, b: -0.499 },
  ];
  const hoofD = (q, x, f, y) => {
    const t = clamp((y - 0.004) / 0.05, 0, 1),
      F = (f - lerp(q.b, q.t, t)) / lerp(0.04, 0.0335, t),
      X = (x - q.x) / lerp(0.0385, 0.0315, t),
      r = Math.sqrt(X * X + F * F),
      a = (r - 1) * 0.034,
      b = 0.004 - y,
      c = (y - 0.047 - (f - q.t) * 0.3) * 0.95,
      k = 0.01,
      m = (p, q) => {
        const h = Math.max(k - Math.abs(p - q), 0);
        return Math.max(p, q) + (h * h) / (4 * k);
      };
    return m(m(a, b), c);
  };
  /* ── the head, sculpted from photographs ──
   Local axes: u runs down the face from the poll (0) to the lips (.43), v is up off the face, x is to the side.
   From the photos: the jaw is nearly half as deep as the head is long, the head is widest across the eyes, the cheek is a broad flat disc,
   the nose narrows and then flares at the nostrils, and the lower lip and chin sit back under the upper lip. */
  const HO = [0.65, 1.272],
    HS = 0.93,
    HU = [0.69, -0.724],
    HV = [0.724, 0.69],
    toL = (f, y) => [(f - HO[0]) * HU[0] + (y - HO[1]) * HU[1], (f - HO[0]) * HV[0] + (y - HO[1]) * HV[1]],
    toW = (x, u, v) => [x, HO[0] + u * HU[0] + v * HV[0], HO[1] + u * HU[1] + v * HV[1]];
  const smin = (a, b, k) => {
      const h = Math.max(k - Math.abs(a - b), 0) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    },
    carve = (a, b, k) => -smin(-a, b, k);
  const egg = (x, u, v, a, b, c, p, q, r) => {
    const X = (x - a) / p,
      U = (u - b) / q,
      W = (v - c) / r,
      k0 = Math.sqrt(X * X + U * U + W * W),
      k1 = Math.sqrt((X * X) / (p * p) + (U * U) / (q * q) + (W * W) / (r * r));
    return k1 > 1e-5 ? (k0 * (k0 - 1)) / k1 : -Math.min(p, q, r);
  };
  const rod = (x, u, v, A, B, ra, rb) => {
    const X = B[0] - A[0],
      U = B[1] - A[1],
      W = B[2] - A[2],
      t = clamp(((x - A[0]) * X + (u - A[1]) * U + (v - A[2]) * W) / (X * X + U * U + W * W), 0, 1);
    return Math.hypot(x - A[0] - X * t, u - A[1] - U * t, v - A[2] - W * t) - lerp(ra, rb, t);
  };
  const bump = (x, u, v, a, b, c, r) => Math.exp(-((x - a) ** 2 + (u - b) ** 2 + (v - c) ** 2) / (r * r));
  /* an egg on any axes, for the eye opening and the nostril */
  const egg3 = (p, c, A, R) => {
    const q = V.sub(p, c),
      e = A.map((a, i) => V.dot(q, a) / R[i]),
      k0 = Math.hypot(...e),
      k1 = Math.hypot(e[0] / R[0], e[1] / R[1], e[2] / R[2]);
    return k1 > 1e-5 ? (k0 * (k0 - 1)) / k1 : -Math.min(...R);
  };
  function skull(x, u, v) {
    let a = egg(x, u, v, 0, 0.062, -0.078, 0.06, 0.078, 0.072);
    a = smin(a, egg(x, u, v, 0, 0.138, -0.075, 0.068, 0.104, 0.074), 0.03); // broad flat forehead running straight into the nose
    a = smin(a, egg(x, u, v, 0.044, 0.148, -0.063, 0.033, 0.05, 0.036), 0.034); // bone round the eye
    a = smin(a, rod(x, u, v, [0.049, 0.14, -0.074], [0.043, 0.05, -0.076], 0.0265, 0.023), 0.026); // cheekbone running back to the ear
    a = smin(a, rod(x, u, v, [0, 0.14, -0.052], [0, 0.368, -0.05], 0.051, 0.048), 0.028); // straight, deep nose
    a = smin(a, rod(x, u, v, [0.016, 0.17, -0.096], [0.012, 0.345, -0.078], 0.048, 0.041), 0.028);
    a = smin(a, egg(x, u, v, 0.028, 0.14, -0.133, 0.033, 0.094, 0.096), 0.022); // heavy cheek
    a = smin(a, rod(x, u, v, [0.056, 0.178, -0.082], [0.046, 0.268, -0.074], 0.0085, 0.005), 0.018); // facial crest
    a = smin(a, egg(x, u, v, 0, 0.382, -0.056, 0.047, 0.05, 0.054), 0.022); // square muzzle
    a = smin(a, egg(x, u, v, 0.033, 0.38, -0.034, 0.0205, 0.036, 0.028), 0.016); // nostril
    a = smin(a, egg(x, u, v, 0, 0.402, -0.072, 0.042, 0.029, 0.037), 0.016); // upper lip
    let b = rod(x, u, v, [0.02, 0.19, -0.176], [0.014, 0.338, -0.112], 0.033, 0.025); // lower jaw
    b = smin(b, egg(x, u, v, 0, 0.39, -0.1, 0.035, 0.031, 0.022), 0.012);
    b = smin(b, egg(x, u, v, 0, 0.362, -0.11, 0.032, 0.027, 0.024), 0.01); // lip, chin
    a = smin(a, b, lerp(0.024, 0.005, sst(0.34, 0.372, u)));
    return (
      a +
      0.002 * bump(x, u, v, 0.058, 0.098, -0.052, 0.026) +
      0.0025 * bump(x, u, v, 0.052, 0.3, -0.038, 0.036) +
      0.005 * bump(x, u, v, 0.054, 0.256, -0.118, 0.026) +
      0.0045 * bump(x, u, v, 0, 0.33, -0.14, 0.018)
    );
  }
  const EYE = (() => {
    const u = 0.156,
      v = -0.046;
    let x = 0.04;
    for (let i = 0; i < 40; i++) x -= skull(x, u, v) * 0.8;
    const p = toW(x, u, v),
      n = V.nrm([0.9, 0.36, 0.16]),
      e1 = V.nrm(V.sub([0, 0.975, -0.22], V.mul(n, V.dot([0, 0.975, -0.22], n)))),
      e2 = V.cross(n, e1);
    return { p, n, e1, e2: e2[2] < 0 ? V.mul(e2, -1) : e2, c: V.sub(p, V.mul(n, 0.016)), r: 0.017 };
  })();
  const NOS = (() => {
    const c = toW(0.041, 0.389, -0.0195),
      d = V.nrm(V.sub(toW(-0.36, 0.9, -0.26), toW(0, 0, 0))),
      n0 = V.nrm(V.sub(toW(0.7, 0.28, 0.66), toW(0, 0, 0))),
      n = V.nrm(V.sub(n0, V.mul(d, V.dot(n0, d))));
    return { c, d, n, w: V.cross(d, n) };
  })();
  const EAR = { b: [0.037, 0.645, 1.215], a: V.nrm([0.15, 0.17, 0.97]), L: 0.128 };
  EAR.n = (() => {
    const n = [0.5, 0.85, -0.1];
    return V.nrm(V.sub(n, V.mul(EAR.a, V.dot(n, EAR.a))));
  })();
  EAR.w = V.cross(EAR.a, EAR.n);
  function ear(p, sh, kw, kt, t0, t1, out = 0) {
    const q = V.sub(p, EAR.b),
      h = V.dot(q, EAR.a) / EAR.L,
      t = clamp(h, t0, t1),
      W = crv([0, 0.18, 0.42, 0.72, 1], [0.017, 0.0235, 0.0275, 0.0165, 0.0026], t) * kw,
      T = crv([0, 0.18, 0.42, 0.72, 1], [0.017, 0.018, 0.0165, 0.011, 0.0026], t) * kt,
      a = V.dot(q, EAR.w) / W,
      b = (V.dot(q, EAR.n) - (sh + out * sst(0.42, 0.96, t)) * T - 0.01 * t * t) / T,
      k = (Math.hypot(a, b) - 1) * Math.min(W, T),
      z = Math.abs(h - t) * EAR.L;
    return z > 0 ? Math.hypot(Math.max(k, 0), z) : k;
  }
  /* sculpted at one size, worn a little smaller */
  const wear = (p) => [p[0] * HS, HO[0] + (p[1] - HO[0]) * HS, HO[1] + (p[2] - HO[1]) * HS],
    headD = (x, f, y) => headU(x / HS, HO[0] + (f - HO[0]) / HS, HO[1] + (y - HO[1]) / HS) * HS;
  function headU(x, f, y) {
    const [u, v] = toL(f, y),
      far = Math.hypot(x, u - clamp(u, 0, 0.42), v + 0.06);
    if (far > 0.27) return far - 0.17;
    const p = [x, f, y];
    let d = skull(x, u, v);
    if (u < 0.12) d = smin(d, ear(p, 0, 1, 1, 0, 1), 0.012);
    if (u > 0.08 && u < 0.24) {
      d = smin(d, egg3(p, V.sub(EYE.p, V.mul(EYE.n, 0.0124)), [EYE.e1, EYE.e2, EYE.n], [0.033, 0.02, 0.01]), 0.036); // lids
      const br = V.add(EYE.p, V.add(V.mul(EYE.e2, 0.0165), V.mul(EYE.n, -0.0062)));
      d = smin(d, egg3(p, br, [EYE.e1, EYE.e2, EYE.n], [0.026, 0.0068, 0.0085]), 0.011); // brow fold
      d = carve(
        d,
        egg3(p, V.add(EYE.p, V.add(V.mul(EYE.e2, -0.001), V.mul(EYE.n, 0.001))), [EYE.e1, EYE.e2, EYE.n], [0.0218, 0.0104, 0.015]),
        0.0035,
      );
    }
    if (u < 0.12) d = carve(d, ear(p, 0.86, 0.66, 0.8, 0.16, 1, 1.5), 0.007);
    if (u > 0.3) d = carve(d, egg3(p, NOS.c, [NOS.d, NOS.w, NOS.n], [0.022, 0.0098, 0.0165]), 0.007);
    return d;
  }
  /* the solids that can matter near a spot, looked up by a coarse grid seen from the side */
  const BIN = [],
    NEARBY = (f, y) => {
      const i = clamp(((f + 0.96) * 16.67) | 0, 0, 63),
        j = clamp(((y + 0.12) * 16.67) | 0, 0, 63),
        k = i * 64 + j;
      if (BIN[k]) return BIN[k];
      const F = i * 0.06 - 0.96,
        Y = j * 0.06 - 0.12;
      return (BIN[k] = SOLID.filter((q) => Math.hypot(q.cf - clamp(q.cf, F, F + 0.06), q.cy - clamp(q.cy, Y, Y + 0.06)) - q.R < 0.21));
    };
  function body(x, f, y) {
    x = Math.abs(x);
    let d = trunkD(x, f, y);
    const L = NEARBY(f, y);
    for (let i = 0; i < L.length; i++) {
      const q = L[i],
        dx = x - q.cx,
        df = f - q.cf,
        dy = y - q.cy,
        m = d + q.k + q.R;
      if (m < 0 || dx * dx + df * df + dy * dy > m * m) continue;
      const e = solidD(q, x, f, y),
        h = q.k - Math.abs(d - e);
      d = Math.min(d, e);
      if (h > 0) d -= (h * h) / (4 * q.k);
    }
    if (y < 0.13)
      for (const q of HOOF) {
        const e = hoofD(q, x, f, y),
          h = 0.008 - Math.abs(d - e);
        d = Math.min(d, e);
        if (h > 0) d -= (h * h) / 0.032;
      }
    return f > 0.3 && y > 0.72 ? smin(d, headD(x, f, y), 0.026) : d;
  }
  /* which bone carries which flesh: bone, then a rod. Bones 28 to 31 are the hooves */
  const FLESH = [
    [0, 0, -0.3, 0.86, 0.13, 0, -0.5, 0.83, 0.11],
    [0, 0.07, -0.4, 0.9, 0.07, 0.06, -0.52, 0.88, 0.06],
    [0, 0, -0.36, 0.7, 0.12, 0, -0.46, 0.72, 0.1],
    [1, 0, -0.2, 0.76, 0.2, 0, 0.04, 0.74, 0.21],
    [2, 0, 0.07, 0.74, 0.205, 0, 0.27, 0.75, 0.18],
    [2, 0, 0.05, 0.93, 0.05, 0, 0.25, 0.96, 0.05],
    [2, 0.05, 0.36, 0.74, 0.105, 0.04, 0.41, 0.72, 0.1],
    [3, 0, 0.31, 0.87, 0.14, 0, 0.6, 1.2, 0.07],
    [3, 0, 0.4, 0.81, 0.095, 0, 0.56, 1.12, 0.052],
    [5, 0, -0.515, 0.898, 0.032, 0, -0.59, 0.842, 0.024],
    [8, 0.098, -0.44, 0.735, 0.085, 0.106, -0.39, 0.625, 0.085],
    [8, 0.09, -0.495, 0.72, 0.07, 0.098, -0.48, 0.62, 0.06],
    [9, 0.104, -0.405, 0.56, 0.056, 0.093, -0.53, 0.41, 0.036],
    [9, 0.098, -0.49, 0.545, 0.046, 0.09, -0.568, 0.405, 0.015],
    [10, 0.09, -0.55, 0.34, 0.032, 0.09, -0.548, 0.125, 0.026],
    [10, 0.09, -0.566, 0.385, 0.016, 0.09, -0.566, 0.3, 0.014],
    [11, 0.09, -0.548, 0.098, 0.028, 0.09, -0.518, 0.06, 0.024],
    [28, 0.09, -0.512, 0.036, 0.03, 0.09, -0.496, 0.012, 0.038],
    [16, 0.1, 0.287, 0.81, 0.07, 0.1, 0.288, 0.65, 0.064],
    [16, 0.094, 0.266, 0.615, 0.032, 0.094, 0.266, 0.605, 0.03],
    [17, 0.092, 0.327, 0.575, 0.056, 0.088, 0.343, 0.335, 0.034],
    [18, 0.087, 0.344, 0.28, 0.03, 0.087, 0.336, 0.125, 0.025],
    [19, 0.087, 0.339, 0.096, 0.028, 0.087, 0.367, 0.06, 0.024],
    [30, 0.087, 0.373, 0.036, 0.03, 0.087, 0.389, 0.012, 0.038],
  ];
  const fleshD = (q, x, f, y) => {
    const bx = q[5] - q[1],
      bf = q[6] - q[2],
      by = q[7] - q[3],
      t = clamp(((x - q[1]) * bx + (f - q[2]) * bf + (y - q[3]) * by) / (bx * bx + bf * bf + by * by), 0, 1);
    return Math.hypot(x - q[1] - bx * t, f - q[2] - bf * t, y - q[3] - by * t) - lerp(q[4], q[8], t);
  };
  /* ───────── the breeds ─────────
   Every horse starts from the stock-type body above and is reshaped to its own breed, skeleton included.
   1 means "same as the stock horse" for sizes, 0 for shifts. Shifts are in units of the height at the withers.
   head: size, len, prof (+ rounded nose, - dished), brow, jaw, face and nose (widths), muz, ear, eye
   neck: rise (how high it is set), arch, nlen, thick, crest, flex (nose tucked in)
   body: long (back), leg, wide (chest), rib, hip, rump, wth (withers), croup (+ level, - sloping), cp (height of the croup), dip (hollow of the back), tuck and deep (belly), chest (pushed forward), gul (where the neck meets the chest); bone, hoof
   hair: mane, mn (locks), wave, tail, full, feather.  way: up (neck carriage at speed), flag (tail carriage).  z: height, 1 is 15 hands */
  const STOCK = {
    z: 1,
    size: 1,
    len: 1,
    prof: 0,
    brow: 0,
    jaw: 1,
    face: 1,
    nose: 1,
    muz: 1,
    ear: 1,
    eye: 1,
    rise: 0,
    arch: 0,
    nlen: 1,
    thick: 1,
    crest: 0,
    flex: 0,
    long: 0,
    leg: 0,
    wide: 1,
    rib: 1,
    hip: 1,
    rump: 1,
    wth: 0,
    croup: 0,
    cp: 0,
    dip: 0,
    tuck: 0,
    deep: 0,
    chest: 0,
    gul: 0,
    bone: 1,
    hoof: 1,
    mane: 1,
    mn: 30,
    wave: 0,
    tail: 1,
    full: 1,
    feather: 0,
    up: 0,
    flag: 0,
  };
  /* the skeleton of the stock horse */
  const LEG0 = {
    h: { a: [-0.47, 0.835], b: [-0.412, 0.604], c: [-0.548, 0.362], p: [-0.546, 0.104], e: [-0.517, 0.044], mid: -0.528, x: 0.09 },
    f: { a: [0.318, 0.85], b: [0.304, 0.602], c: [0.344, 0.302], p: [0.342, 0.102], e: [0.369, 0.044], mid: 0.224, x: 0.087 },
  };
  const NK0 = [0.31, 0.86],
    HD0 = [0.65, 1.21],
    TL0 = [
      [-0.512, 0.893],
      [-0.622, 0.735],
      [-0.642, 0.5],
    ];
  /* how far the line of the back is moved at each point: dock, croup, loin, back, withers, crest */
  const BKF = [-0.58, -0.52, -0.46, -0.39, -0.31, -0.23, -0.12, -0.02, 0.07, 0.15, 0.22, 0.29, 0.36];
  /* builds the reshaping for one breed: at() moves any point of the stock horse, the rest is the matching skeleton */
  function breed(o) {
    const B = { ...STOCK, ...o },
      gs = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)),
      T0 = [-0.525, 0.893],
      /* neck: the centre line is bent and stretched, the flesh keeps its place around it */
      A = [0.335, 0.865],
      E = HD0,
      Ln = Math.hypot(E[0] - A[0], E[1] - A[1]),
      ef = (E[0] - A[0]) / Ln,
      ey = (E[1] - A[1]) / Ln,
      bend = (t) => B.rise * sst(0, 0.32, t) - (B.rise + 0.3) * B.arch * sst(0.4, 1.05, t),
      NS = 32,
      C = [A];
    for (let i = 0; i < NS; i++) {
      const t = (i + 0.5) / NS,
        a = bend(t),
        l = (Ln / NS) * lerp(1, B.nlen, sst(0, 0.25, t)),
        c = Math.cos(a),
        n = Math.sin(a);
      C.push([C[i][0] + l * (ef * c - ey * n), C[i][1] + l * (ey * c + ef * n)]);
    }
    const top = C[NS],
      along = (f, y) => ((f - A[0]) * ef + (y - A[1]) * ey) / Ln;
    const neck = (x, f, y) => {
      const t = along(f, y);
      if (t <= 0) return [x, f, y];
      let s = (f - A[0]) * -ey + (y - A[1]) * ef;
      const k = lerp(1, B.thick, sst(-0.05, 0.4, t)),
        u = Math.min(t, 1),
        i = Math.min(NS - 1, (u * NS) | 0),
        q = u * NS - i,
        a = bend(u),
        c = Math.cos(a),
        n = Math.sin(a),
        ov = (t - u) * Ln;
      s = s * k + B.crest * Math.sin(Math.PI * clamp(t * 0.95, 0, 1)) * sst(0, 0.055, s);
      const cf = lerp(C[i][0], C[i + 1][0], q),
        cy = lerp(C[i][1], C[i + 1][1], q);
      return [
        x * lerp(1, k, 0.75),
        cf + ov * (ef * c - ey * n) + s * (-ey * c - ef * n),
        cy + ov * (ey * c + ef * n) + s * (ef * c - ey * n),
      ];
    };
    const fc = Math.cos(-B.flex),
      fs = Math.sin(-B.flex),
      hz = HS * B.size;
    const head = (X, F, Y) => {
      const sg = X < 0 ? -1 : 1;
      let p = [Math.abs(X) / HS, HO[0] + (F - HO[0]) / HS, HO[1] + (Y - HO[1]) / HS];
      if (B.eye != 1) {
        const d = V.sub(p, EYE.p),
          k = (B.eye - 1) * sst(0.058, 0.018, Math.hypot(...d));
        p = V.add(p, V.mul(d, k));
      }
      if (B.ear != 1) {
        const d = V.sub(p, EAR.b),
          h = V.dot(d, EAR.a),
          rd = V.sub(d, V.mul(EAR.a, h)),
          m = sst(0.004, 0.05, h) * sst(0.062, 0.042, Math.hypot(...rd));
        p = V.add(p, V.add(V.mul(EAR.a, (B.ear - 1) * Math.max(h - 0.004, 0) * m), V.mul(rd, (B.ear - 1) * 0.55 * m)));
      }
      let x = p[0],
        [u, v] = toL(p[1], p[2]);
      const upr = sst(-0.105, -0.045, v),
        mz = sst(0.285, 0.365, u),
        vm = -0.068;
      x *=
        lerp(B.face, B.nose, sst(0.17, 0.28, u)) *
        lerp(1, B.muz, mz) *
        (1 + (B.jaw - 1) * 0.55 * gs(u, 0.14, 0.085) * sst(-0.07, -0.12, v));
      v = vm + (v - vm) * lerp(1, B.muz, mz);
      if (v < -0.07) v = -0.07 + (v + 0.07) * (1 + (B.jaw - 1) * gs(u, 0.15, 0.115));
      if (B.prof > 0) v += B.prof * (gs(u, 0.255, 0.1) * upr - 0.55 * sst(0.335, 0.43, u));
      else if (B.prof < 0) v += B.prof * (gs(u, 0.245, 0.064) - 0.35 * gs(u, 0.375, 0.045)) * upr;
      v += B.brow * gs(u, 0.105, 0.06) * upr;
      if (u > 0) u *= B.len;
      /* worn on the end of the neck, nose tucked in as the breed carries it */
      const f = HO[0] + hz * (u * HU[0] + v * HV[0]) - E[0],
        y = HO[1] + hz * (u * HU[1] + v * HV[1]) - E[1];
      return [sg * x * hz, top[0] + f * fc - y * fs, top[1] + f * fs + y * fc];
    };
    /* body and legs */
    const LK = {};
    for (const k in LEG0) {
      const l = LEG0[k];
      LK[k] = [l.e, l.p, l.c, l.b, l.a];
    }
    const axis = (k, y) => {
      const P = LK[k];
      if (y <= P[0][1]) return P[0][0];
      for (let i = 0; i < 4; i++) if (y <= P[i + 1][1]) return lerp(P[i][0], P[i + 1][0], (y - P[i][1]) / (P[i + 1][1] - P[i][1]));
      return P[4][0];
    };
    const lift = (y) => B.leg * crv([0, 0.3, 0.6, 0.8, 0.97], [0, 0.5, 1, 0.55, 0], y);
    const BK = [
        B.croup * 1.1,
        B.croup,
        B.croup * 0.86,
        B.croup * 0.55 + B.cp * 0.3,
        B.croup * 0.18 + B.cp * 0.8,
        B.cp,
        B.cp * 0.6 - B.dip * 0.4,
        -B.dip,
        -B.dip * 0.6 + B.wth * 0.5,
        B.wth,
        B.wth * 0.85,
        B.wth * 0.35,
        0,
      ],
      BO = tab(BKF, BK, 96);
    const back = (f, y) => (f < 0.36 ? BO(f) : 0) * sst(0.7, 0.93, y);
    const trunk = (X, f, y, lw) => {
      const sg = X < 0 ? -1 : 1,
        x = Math.abs(X),
        low = sst(1.06, 0.9, y),
        t = along(f, y);
      let F =
          f +
          B.long * (2 * sst(-0.22, 0.18, f) - 1) -
          (B.rump - 1) * 0.18 * sst(-0.42, -0.58, f) * sst(0.37, 0.64, y) * sst(1.0, 0.88, y) +
          B.chest * sst(0.27, 0.43, f) * sst(0.5, 0.6, y) * sst(0.94, 0.74, y) +
          B.gul * sst(0.3, 0.46, f) * sst(0.7, 0.83, y) * sst(1.04, 0.9, y),
        Yy =
          y +
          lift(y) +
          back(f, y) * (1 - sst(0.1, 0.45, t)) +
          B.tuck * sst(0.12, -0.22, f) * sst(0.76, 0.6, y) -
          B.deep * sst(0.76, 0.58, y) * sst(-0.4, -0.2, f) * sst(0.48, 0.32, f);
      const kx = lerp(1, crv([-0.52, -0.32, -0.04, 0.16, 0.34, 0.48], [B.hip, B.hip, B.rib, B.rib, B.wide, B.wide], f), low);
      let x1 = x * kx;
      if (lw > 0) {
        const h = f < 0,
          k = h ? 'h' : 'f',
          a = axis(k, y),
          w = h ? B.hip : B.wide,
          m = h ? B.rump : lerp(1, B.wide, 0.55);
        let kb = lerp(B.bone, m, h ? sst(0.4, 0.58, y) : sst(0.38, 0.58, y));
        kb = lerp(B.hoof, kb, sst(0.045, 0.085, y));
        const xa = LEG0[k].x;
        x1 = lerp(x1, Math.max(xa * w + (x - xa) * kb, 0), lw);
        F = lerp(F, a + (h ? -1 : 1) * B.long + (f - a) * kb, lw);
        Yy = lerp(Yy, y + lift(y) + (h ? back(f, y) : 0), lw);
      }
      return [sg * x1, F, Yy];
    };
    const td = trunk(0, ...T0, 0),
      tm = [td[1] - T0[0], td[2] - T0[1]];
    const at = (x, f, y, hw = 0, lw = 0, tw = 0) => {
      if (tw > 0.98) return [x, f + tm[0], y + tm[1]];
      const q = trunk(x, f, y, lw);
      let n = [x, f, y];
      if (hw < 1) n = neck(x, f, y);
      if (hw > 0) {
        const g = head(x, f, y);
        n = n.map((v, i) => lerp(v, g[i], hw));
      }
      const o = [q[0] + n[0] - x, q[1] + n[1] - f, q[2] + n[2] - y];
      return tw > 0 ? [lerp(o[0], x, tw), lerp(o[1], f + tm[0], tw), lerp(o[2], y + tm[1], tw)] : o;
    };
    const pt = (p, ...w) => at(0, p[0], p[1], ...w).slice(1),
      leg = {};
    for (const k in LEG0) {
      const l = LEG0[k],
        n = (leg[k] = {}),
        sg = k == 'h' ? -1 : 1;
      for (const j of 'abcpe') {
        n[j] = [l[j][0] + sg * B.long, l[j][1] + lift(l[j][1])];
      }
      const P = [n.a, n.b, n.c, n.p, n.e];
      n.l = [0, 1, 2, 3].map((i) => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
      n.r = [0, 1, 2, 3].map((i) => Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]));
      n.eh = n.e[1];
      n.toe = 0.059 * B.hoof;
      n.heel = 0.021 * B.hoof;
      n.mid = l.mid + sg * B.long;
      n.x = l.x * (k == 'h' ? B.hip : B.wide);
    }
    return {
      B,
      z: B.z,
      at,
      leg,
      nk: pt(NK0),
      hd: [top[0] + B.long, top[1]],
      tl: TL0.map((p) => [p[0] + tm[0], p[1] + tm[1]]),
      up: B.up,
      flag: B.flag,
      flex: B.flex,
    };
  }
  /* this island's breeds, each shaped from the stock horse */
  const SHAPES = {
    meadow: {
      z: 0.87,
      size: 0.96,
      len: 0.95,
      prof: -0.014,
      brow: 0.006,
      jaw: 1.08,
      face: 1.05,
      muz: 0.86,
      ear: 0.88,
      eye: 1.14,
      rise: 0.17,
      arch: 0.72,
      nlen: 1.01,
      thick: 1,
      crest: 0.026,
      flex: 0.32,
      leg: -0.004,
      wide: 1.02,
      rib: 1.02,
      hip: 1.02,
      rump: 0.94,
      croup: 0.044,
      cp: -0.002,
      dip: -0.016,
      tuck: 0.05,
      deep: -0.024,
      chest: 0.01,
      bone: 0.94,
      mane: 1.25,
      mn: 36,
      full: 1.2,
      wave: 0.004,
      tail: 1.06,
      flag: 0.45,
    },
    runner: {
      z: 1.02,
      size: 0.94,
      len: 1,
      jaw: 1.1,
      face: 1.03,
      nose: 0.98,
      muz: 0.95,
      ear: 0.95,
      rise: -0.3,
      nlen: 1.1,
      thick: 1.05,
      flex: 0.12,
      long: 0.022,
      leg: -0.03,
      wide: 1.08,
      rib: 1.05,
      hip: 1.1,
      rump: 1.28,
      cp: -0.016,
      dip: 0.01,
      croup: -0.05,
      deep: 0.014,
      chest: -0.004,
      bone: 1.05,
      hoof: 1,
      mane: 0.98,
      tail: 1.06,
      mn: 40,
      full: 1.15,
      gul: 0.03,
    },
    mustang: {
      z: 0.96,
      prof: 0.006,
      face: 1.05,
      muz: 0.91,
      ear: 0.95,
      nlen: 0.95,
      thick: 1.07,
      crest: 0.008,
      rise: 0.06,
      arch: 0.3,
      long: -0.014,
      leg: -0.004,
      wide: 0.95,
      rib: 1.03,
      rump: 1.02,
      wth: 0.004,
      croup: -0.026,
      bone: 1.05,
      hoof: 1.07,
      mane: 1.2,
      mn: 36,
      full: 1.15,
      chest: 0,
      deep: 0.006,
      flex: 0.06,
      gul: 0.01,
    },
    cob: {
      z: 0.97,
      size: 1.08,
      len: 0.98,
      prof: 0.008,
      jaw: 1.1,
      muz: 1.08,
      ear: 0.84,
      rise: -0.02,
      arch: 0.6,
      nlen: 0.98,
      thick: 1.28,
      crest: 0.024,
      flex: 0.2,
      long: 0.008,
      leg: -0.024,
      wide: 1.16,
      rib: 1.15,
      hip: 1.16,
      rump: 1.16,
      cp: 0.034,
      croup: 0.024,
      dip: -0.008,
      deep: -0.002,
      chest: 0.006,
      bone: 1.26,
      hoof: 1.28,
      mane: 2.05,
      mn: 52,
      wave: 0.01,
      tail: 1.24,
      full: 1.9,
      feather: 1.12,
      up: 0.2,
      gul: 0.012,
    },
    frostmane: {
      z: 0.99,
      len: 0.96,
      prof: -0.004,
      jaw: 1.06,
      face: 1.05,
      muz: 1.0,
      ear: 0.8,
      eye: 1.06,
      rise: 0.12,
      arch: 0.75,
      nlen: 0.94,
      thick: 1.22,
      crest: 0.03,
      flex: 0.18,
      long: -0.008,
      leg: -0.03,
      wide: 1.1,
      rib: 1.1,
      hip: 1.08,
      rump: 1.1,
      croup: -0.014,
      bone: 1.16,
      hoof: 1.15,
      mane: 2,
      mn: 48,
      wave: 0.014,
      tail: 1.18,
      full: 1.7,
      feather: 0.75,
      up: 0.35,
      chest: 0.002,
      deep: 0.012,
      cp: 0.01,
    },
    charger: {
      z: 1.15,
      size: 1.03,
      len: 1.04,
      prof: 0.014,
      jaw: 1.05,
      muz: 1.05,
      ear: 0.92,
      eye: 0.96,
      rise: 0.14,
      arch: 0.65,
      nlen: 1.0,
      thick: 1.17,
      crest: 0.02,
      flex: 0.16,
      leg: -0.022,
      wide: 1.2,
      rib: 1.14,
      hip: 1.18,
      rump: 1.2,
      wth: 0.008,
      croup: -0.016,
      bone: 1.28,
      hoof: 1.34,
      mane: 1.35,
      mn: 42,
      tail: 1,
      full: 1.5,
      feather: 1,
      up: 0.2,
      chest: 0.008,
      deep: 0.016,
      cp: 0.008,
      gul: 0.012,
    },
    silver: {
      z: 0.98,
      size: 0.94,
      len: 0.95,
      prof: -0.018,
      brow: 0.008,
      jaw: 1.06,
      face: 1.03,
      nose: 0.93,
      muz: 0.84,
      ear: 0.84,
      eye: 1.16,
      rise: 0.27,
      arch: 0.9,
      nlen: 1.06,
      thick: 0.92,
      crest: 0.014,
      flex: 0.22,
      long: -0.008,
      leg: 0.01,
      wide: 0.97,
      rib: 1.0,
      hip: 0.97,
      rump: 0.98,
      wth: 0.008,
      croup: 0.04,
      tuck: 0.034,
      bone: 0.95,
      hoof: 0.97,
      mane: 1.45,
      mn: 38,
      wave: 0.01,
      tail: 1.16,
      full: 1.3,
      up: 0.5,
      flag: 1,
      chest: 0.002,
      cp: -0.004,
      dip: -0.006,
      deep: -0.016,
    },
    ember: {
      z: 1.03,
      len: 1.03,
      prof: 0.011,
      muz: 0.92,
      nose: 0.96,
      ear: 0.92,
      rise: 0.24,
      arch: 1,
      nlen: 1.05,
      thick: 1.1,
      crest: 0.028,
      flex: 0.24,
      long: -0.006,
      leg: 0.004,
      wide: 1.06,
      rib: 1.02,
      hip: 1.05,
      rump: 1.08,
      wth: 0.01,
      croup: -0.018,
      cp: 0.006,
      bone: 1.0,
      mane: 1.55,
      mn: 42,
      wave: 0.013,
      tail: 1.16,
      full: 1.45,
      up: 0.5,
      chest: 0.002,
      deep: 0.004,
    },
    foal: {
      z: 0.92,
      size: 1.1,
      len: 0.8,
      prof: -0.012,
      brow: 0.012,
      jaw: 0.96,
      face: 1.1,
      muz: 0.86,
      ear: 1.16,
      eye: 1.36,
      nlen: 0.86,
      thick: 0.82,
      long: -0.05,
      leg: 0.098,
      wide: 0.84,
      rib: 0.82,
      hip: 0.84,
      rump: 0.86,
      cp: 0.01,
      tuck: 0.03,
      bone: 0.8,
      hoof: 0.82,
      mane: 0.4,
      mn: 26,
      tail: 0.52,
      full: 0.55,
      deep: -0.02,
      chest: -0.012,
    },
  };
  const MS = { base: {}, kind: {} };
  const KIND = {};
  for (const k in SHAPES) KIND[k] = breed(SHAPES[k]);

  /* the head is meshed finer than the body; the two overlap by a cell at a plane behind the jaw */
  const nape = (f, y) => (f - 0.552) * 0.958 - (y - 1.03) * 0.287;
  const grad = (x, f, y, e = 0.004) =>
    V.nrm([body(x + e, f, y) - body(x - e, f, y), body(x, f + e, y) - body(x, f - e, y), body(x, f, y + e) - body(x, f, y - e)]);
  /* the stock horse at one level of detail: trunk and neck, a finer head, and finer legs below LEGY. The pieces overlap by a cell */
  const LEGY = 0.44;
  function stockHorse(h, hh, hl) {
    const P = [],
      Nn = [],
      ix = [],
      E = [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [0, 2],
        [1, 3],
        [4, 6],
        [5, 7],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7],
      ],
      B = 4;
    const net = (h, lo, hi, keep, e, twin) => {
      const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1),
        F = new Float32Array(n[0] * n[1] * n[2]),
        at = (i, j, k) => i + n[0] * (j + n[1] * k);
      for (let c = 0; c < n[2]; c += B)
        for (let b = 0; b < n[1]; b += B)
          for (let a = 0; a < n[0]; a += B) {
            const f1 = lo[1] + (b + 1.5) * h,
              y1 = lo[2] + (c + 1.5) * h,
              d =
                keep(f1, y1) || keep(f1 - B * h, y1 - B * h) || keep(f1 + B * h, y1 + B * h) || keep(f1, y1 + B * h) || keep(f1, y1 - B * h)
                  ? body(lo[0] + (a + 1.5) * h, f1, y1)
                  : 1,
              far = Math.abs(d) > h * 3.9 + 0.034;
            for (let k = c; k < Math.min(c + B, n[2]); k++)
              for (let j = b; j < Math.min(b + B, n[1]); j++)
                for (let i = a; i < Math.min(a + B, n[0]); i++)
                  F[at(i, j, k)] = far ? d : body(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
          }
      const id = new Int32Array(F.length).fill(-1),
        s0 = P.length,
        x0 = ix.length;
      for (let k = 0; k < n[2] - 1; k++)
        for (let j = 0; j < n[1] - 1; j++)
          for (let i = 0; i < n[0] - 1; i++) {
            const v = [];
            let m = 0;
            for (let q = 0; q < 8; q++) {
              v[q] = F[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
              if (v[q] < 0) m |= 1 << q;
            }
            if (m == 0 || m == 255 || !keep(lo[1] + (j + 0.5) * h, lo[2] + (k + 0.5) * h)) continue;
            let x = 0,
              y = 0,
              z = 0,
              c = 0;
            for (const [a, b] of E)
              if (v[a] < 0 != v[b] < 0) {
                const t = v[a] / (v[a] - v[b]);
                x += lerp(a & 1, b & 1, t);
                y += lerp((a >> 1) & 1, (b >> 1) & 1, t);
                z += lerp(a >> 2, b >> 2, t);
                c++;
              }
            id[at(i, j, k)] = P.length;
            P.push([lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h]);
          }
      for (let i = s0; i < P.length; i++) {
        const p = P[i],
          g = grad(...p, e),
          d = clamp(body(...p), -h * 0.6, h * 0.6);
        p[0] -= g[0] * d;
        p[1] -= g[1] * d;
        p[2] -= g[2] * d;
        Nn.push(g);
      }
      const quad = (a, b, c, d, fl) => {
        if (a < 0 || b < 0 || c < 0 || d < 0) return;
        fl ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d);
      };
      for (let k = 1; k < n[2] - 1; k++)
        for (let j = 1; j < n[1] - 1; j++)
          for (let i = 1; i < n[0] - 1; i++) {
            const a = F[at(i, j, k)] < 0;
            if (a != F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
            if (a != F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)], a);
            if (a != F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a);
          }
      if (twin) {
        const m = P.length - s0,
          x1 = ix.length;
        for (let i = 0; i < m; i++) {
          const p = P[s0 + i],
            g = Nn[s0 + i];
          P.push([-p[0], p[1], p[2]]);
          Nn.push([-g[0], g[1], g[2]]);
        }
        for (let i = x0; i < x1; i += 3) ix.push(ix[i] + m, ix[i + 2] + m, ix[i + 1] + m);
      }
    };
    net(
      h,
      [-0.27, -0.7, LEGY - h * 3],
      [0.27, 0.84, 1.38],
      (f, y) => y > LEGY - h * 1.1 && (nape(f, y) < h * 0.9 || (y < 0.95 + h * 1.6 && f < 0.64 + h)),
      0.004,
    );
    net(
      hh,
      [-0.115, 0.49, 0.83],
      [0.115, 1.02, 1.43],
      (f, y) => nape(f, y) > -hh * 1.5 && !(y < 0.95 - hh * 1.5 && f < 0.64 - hh * 1.5),
      0.0022,
    );
    for (const [a, b] of [
      [0.19, 0.42],
      [-0.63, -0.35],
    ])
      net(hl, [0.012, a, -hl * 2.5], [0.175, b, LEGY + hl * 4], (f, y) => y < LEGY + hl * 1.2, 0.0026, 1);
    const nf = ix.length,
      out = [],
      push = (p, g, w, b, c, u, mt) => out.push(p[0], p[2], -p[1], g[0], g[2], -g[1], ...w, ...b, ...c, u, mt);
    P.forEach((p, i) => {
      const g = Nn[i],
        [x, f, y] = p,
        ax = Math.abs(x),
        D = new Array(32).fill(9);
      for (const q of FLESH) {
        let b = q[0];
        if (x < 0 && b >= 8) b += b >= 28 ? 1 : 4;
        const d = fleshD(q, ax, f, y);
        if (d < D[b]) D[b] = d;
      }
      if (f > 0.38 && y > 0.8) {
        /* the head's hold on the skin fades out smoothly down the throat */ const [u, v] = toL(
          HO[0] + (f - HO[0]) / HS,
          HO[1] + (y - HO[1]) / HS,
        );
        D[4] = headD(ax, f, y) + 0.3 * sst(0.14, 0.262, Math.hypot(x / HS, u - clamp(u, 0, 0.42), v + 0.06));
      }
      /* legs let go of the skin smoothly towards the middle line, or the two sides would tear apart */ if (ax < 0.06) {
        const k = 0.13 * sst(0.06, 0.006, ax);
        for (let b = 8; b < 24; b++) D[b] += k;
      }
      const mn = Math.min(...D),
        sm =
          y < 0.13
            ? 0.009
            : y < 0.42
              ? 0.013
              : lerp(lerp(0.034, 0.02, sst(0.14, 0.24, f) * sst(0.76, 0.64, y)), 0.048, sst(-0.26, -0.38, f)),
        o = D.map((d, b) => [Math.exp(-(d - mn) / sm), b])
          .sort((a, b) => b[0] - a[0])
          .slice(0, 4),
        S = o.reduce((s, q) => s + q[0], 0);
      let head = 0,
        leg = 0;
      for (const [w, b] of o) {
        if (b == 4) head += w / S;
        else if ((b >= 8 && b < 24) || b > 27) leg += w / S;
      }
      /* two things the light needs: how shut in a spot is, and whether the flesh swells or folds there */
      let oc = 0;
      for (const [t, w] of [
        [0.022, 0.4],
        [0.055, 0.34],
        [0.12, 0.26],
      ])
        oc += w * clamp(1 - body(x + g[0] * t, f + g[1] * t, y + g[2] * t) / t, 0, 1);
      const yq = sst(0.34, 0.6, y) * (1 - sst(0.1, 0.6, head)),
        e = lerp(0.011, 0.022, yq),
        bn =
          (body(x + e, f, y) +
            body(x - e, f, y) +
            body(x, f + e, y) +
            body(x, f - e, y) +
            body(x, f, y + e) +
            body(x, f, y - e) -
            6 * body(x, f, y)) /
          e;
      push(
        p,
        g,
        o.map((q) => q[0] / S),
        o.map((q) => q[1]),
        [head * 255, leg * 255, clamp(1 - oc, 0, 1) * 255, clamp(0.5 + bn * lerp(0.35, 0.62, yq), 0, 1) * 255],
        0,
        0,
      );
    });
    let base = P.length;
    const add = (p, g, w, b, c, u, mt) => {
      push(p, g, w, b, c, u, mt);
      return base++;
    };
    /* eyeballs sit behind carved lids; colour channels carry where each point faces */
    for (const s of [-1, 1]) {
      const m = (v) => [v[0] * s, v[1], v[2]],
        c = m(wear(EYE.c)),
        n = m(EYE.n),
        e1 = m(EYE.e1),
        e2 = m(EYE.e2),
        R = hh < 0.01 ? 12 : 7,
        S = hh < 0.01 ? 18 : 10,
        b = base;
      for (let i = 0; i <= R; i++)
        for (let j = 0; j <= S; j++) {
          const t = (i / R) * 1.75,
            u = (j / S) * TAU,
            d = V.add(V.mul(n, Math.cos(t)), V.add(V.mul(e1, Math.sin(t) * Math.cos(u)), V.mul(e2, Math.sin(t) * Math.sin(u))));
          add(
            V.add(c, V.mul(d, EYE.r * HS)),
            d,
            [1, 0, 0, 0],
            [4, 0, 0, 0],
            [clamp(V.dot(d, n), 0, 1) * 255, (V.dot(d, e1) * 0.5 + 0.5) * 255, (V.dot(d, e2) * 0.5 + 0.5) * 255, 0],
            0,
            1,
          );
        }
      for (let i = 0; i < R; i++)
        for (let j = 0; j < S; j++) {
          const a = b + i * (S + 1) + j;
          ix.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2);
        }
    }
    return { out, ix, nf };
  }
  /* mane, tail and feather: strips of hair, cut into strands in the shader */
  /* style: m natural, short, roach, button, running, braids; t natural, banged, braid, knot. Braids are strung from beads (mat 11), ribbons are mat 12 */
  function hairFor(B, m = 'natural', tl = 'natural') {
    if (m === 'short') B = { ...B, mane: B.mane * 0.5, wave: 0 };
    const plait = m === 'button' || m === 'running' || m === 'braids';
    const ix = [],
      out = [],
      hr = rng(12),
      skin = (f, y, g = 0.01) => {
        let x = 0;
        for (let i = 0; i < 16; i++) x += Math.max(g - body(x, f, y), 0) * 0.95;
        return x;
      };
    let base = 0;
    const strip = (pts, wd, ws, rn, len, dp = () => 0, nr) => {
      const s1 = base,
        n = pts.length;
      pts.forEach((p, i) => {
        const u = i / (n - 1);
        for (let k = 0; k < 2; k++) {
          const q = wd(u, k ? 1 : -1),
            [w, b] = ws(u),
            g = nr ? (typeof nr === 'function' ? nr(i) : nr) : V.nrm([p[0] >= 0 ? 0.7 : -0.7, -0.2, 0.65]);
          out.push(
            p[0] + q[0],
            p[2] + q[2],
            -p[1] - q[1],
            g[0],
            g[2],
            -g[1],
            ...w,
            ...b,
            k * 255,
            rn * 255,
            Math.min(dp(u), 1) * 255,
            Math.min(len, 1) * 255,
            Math.max(u, 0.004),
            4,
          );
          base++;
        }
      });
      for (let i = 0; i < n - 1; i++) {
        const a = s1 + i * 2;
        ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    };
    const bead = (p, r, ws, mt, sh = 0.5, sq = [1, 1, 1]) => {
      const S = icoSphere(1),
        b = base,
        w = ws.slice();
      while (w.length < 4) w.push([0, 0]);
      for (const q of S.p) {
        out.push(
          p[0] + q[0] * r * sq[0],
          p[2] + q[1] * r * sq[2],
          -(p[1] + q[2] * r * sq[1]),
          q[0],
          q[1],
          -q[2],
          ...w.map((e) => e[1]),
          ...w.map((e) => e[0]),
          (sh + 0.35 * q[1]) * 255,
          0,
          255,
          255,
          0,
          mt,
        );
        base++;
      }
      for (const f of S.f) ix.push(b + f[0], b + f[1], b + f[2]);
    };
    const crest = (t) => {
        const A = [lerp(0.262, 0.648, t), lerp(0.905, 1.212, t)];
        let q = 0.02;
        for (let k = 0; k < 14; k++) q += Math.max(0.002 - body(0, A[0] - 0.72 * q, A[1] + 0.69 * q), -0.006) * 0.9;
        return [A[0] - 0.72 * q, A[1] + 0.69 * q];
      },
      hold = (t) => {
        const w = sst(0, 0.34, t);
        return t > 0.93
          ? [
              [3, 0.5],
              [4, 0.5],
            ]
          : [
              [3, w],
              [2, 1 - w],
            ];
      };
    if (m === 'button')
      for (let i = 0; i < 13; i++) {
        const t = i / 12,
          c = crest(t);
        bead([0.012, c[0] - 0.012, c[1] + 0.012], 0.024, hold(t), 11, 0.5, [0.8, 1, 1]);
        bead([0.012, c[0] - 0.004, c[1] - 0.004], 0.013, hold(t), 12);
      }
    if (m === 'running')
      for (let i = 0; i < 34; i++) {
        const t = i / 33,
          c = crest(t),
          y = c[1] - 0.045 - 0.018 * Math.sin(i * 1.57),
          f = c[0] + 0.014;
        bead([skin(f, y, 0.012) + 0.004, f, y], 0.021, hold(t), i % 8 === 7 ? 12 : 11, i % 2 ? 0.35 : 0.6, [0.7, 1.1, 1]);
        if (i % 2) bead([0.004, c[0] - 0.002, c[1] + 0.002], 0.017, hold(t), 11, 0.45);
      }
    if (m === 'braids')
      for (let i = 0; i < 18; i++) {
        const t = i / 17,
          c = crest(t),
          s = i % 2 ? -1 : 1,
          n = 10 + (B.mane > 1.3 ? 4 : 0);
        for (let j = 0; j < n; j++) {
          const y = c[1] - 0.004 - j * 0.0165,
            f = c[0] - 0.01 * Math.sin(j * 0.35) + 0.003 * j + (j % 2 ? 0.003 : -0.003);
          bead(
            [s * (skin(f, y, 0.01) + 0.003), f, y],
            lerp(0.0165, 0.0105, j / n),
            hold(t),
            j === n - 1 ? 12 : 11,
            j % 2 ? 0.3 : 0.62,
            [0.8, 1.05, 0.95],
          );
        }
      }
    if (plait) {
      for (let j = 0; j < 5; j++)
        bead(
          wear(
            toW(
              0,
              0.012 + j * 0.022,
              (() => {
                let v = -0.06;
                for (let k = 0; k < 26; k++) v += clamp(0.008 - skull(0, 0.012 + j * 0.022, v), -0.006, 0.02) * 0.9;
                return v;
              })(),
            ),
          ),
          lerp(0.015, 0.009, j / 4),
          [[4, 1]],
          j === 4 ? 12 : 11,
          j % 2 ? 0.35 : 0.6,
        );
    }
    if (m === 'roach') {
      const R = Math.round(B.mn * 1.6);
      for (let i = 0; i < R; i++) {
        const t = i / (R - 1),
          c = crest(t),
          L = 0.07 + 0.012 * Math.sin(t * 3.1),
          lean = (hr() - 0.5) * 0.01,
          pts = [];
        for (let j = 0; j <= 3; j++) {
          const u = j / 3;
          pts.push([lean * u, c[0] - 0.72 * L * u * 0.8 + 0.01, c[1] + 0.69 * L * u - 0.008]);
        }
        const w = hold(t);
        strip(
          pts,
          (u, k) => [0.004 * k, 0.69 * 0.02 * k * (1 - 0.25 * u), 0.72 * 0.02 * k * (1 - 0.25 * u)],
          () => [
            [...w.map((e) => e[1]), 0, 0],
            [...w.map((e) => e[0]), 0, 0],
          ],
          hr(),
          0.03,
        );
      }
    }
    const M = plait || m === 'roach' ? 0 : Math.round(B.mn * 1.3),
      J = B.wave ? 10 : 6;
    for (let i = 0; i < M; i++) {
      const t = i / (M - 1),
        c = crest(t),
        c0 = crest(Math.max(t - 0.04, 0)),
        c1 = crest(Math.min(t + 0.04, 1)),
        cl = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]),
        dw = [(c1[0] - c0[0]) / cl, (c1[1] - c0[1]) / cl],
        s = i % 5 == 1 || i % 5 == 3 ? -1 : 1,
        L = (0.25 + 0.07 * hr()) * (0.55 + 0.45 * sst(0, 0.22, t)) * B.mane,
        pts = [],
        ns = [],
        o1 = hr() * TAU;
      /* it grows along the crest, turns over the top of the neck and then hangs */
      const ci = [c[0] + 0.72 * 0.04, c[1] - 0.69 * 0.04];
      for (const th of [-0.3, 0.25, 0.75]) {
        const d = [s * Math.sin(th), -0.72 * Math.cos(th), 0.69 * Math.cos(th)];
        let r = 0.042;
        for (let k = 0; k < 12; k++) r += clamp(0.0065 - body(d[0] * r, ci[0] + d[1] * r, ci[1] + d[2] * r), -0.012, 0.012) * 0.9;
        pts.push([d[0] * r, ci[0] + d[1] * r, ci[1] + d[2] * r]);
        ns.push(V.nrm([d[0] + s * 0.25, d[1] * 0.6, d[2] + 0.25]));
      }
      const h0 = pts[2];
      let xm = 0;
      for (let j = 1; j <= J; j++) {
        const u = j / J,
          q = Math.pow(u, 1.15),
          f = h0[1] - 0.045 * u + 0.01 * (Math.sin(u * 6 + i) - Math.sin(i)) + B.wave * Math.sin(u * 10 + o1) * u,
          y = h0[2] - L * q;
        xm = Math.max(xm * 0.985, Math.min(skin(f, y, 0.009 + 0.012 * u), xm ? xm + 0.03 : 1), Math.abs(h0[0]) * 0.9);
        pts.push([s * (xm + B.wave * 0.5 * u * (1 + Math.sin(u * 9 + o1))), f, y]);
        ns.push(V.nrm([s * lerp(0.8, 0.35, sst(0.8, 0.95, t)), -0.15, lerp(0.6, 0.35, u)]));
      }
      strip(
        pts,
        (u, k) => [
          0,
          dw[0] * lerp(0.052, 0.036, sst(0.1, 0.4, t)) * k * (1 - 0.2 * u),
          dw[1] * lerp(0.052, 0.036, sst(0.1, 0.4, t)) * k * (1 - 0.2 * u),
        ],
        () => {
          const w = sst(0, 0.34, t);
          return t > 0.93
            ? [
                [0.5, 0.5, 0, 0],
                [3, 4, 0, 0],
              ]
            : [
                [w, 1 - w, 0, 0],
                [3, 2, 0, 0],
              ];
        },
        hr(),
        L / 0.32,
        (u) => Math.max(0.004, (L * Math.pow(clamp((u * (J + 2) - 2) / J, 0, 1), 1.25)) / 0.35),
        (k) => ns[k],
      );
    }
    const fl = Math.pow(B.mane, 0.6);
    for (let i = 0; i < (plait || m === 'roach' ? 0 : 13); i++) {
      const x0 = (i - 6) * 0.004 + (hr() - 0.5) * 0.004,
        ln = (0.14 + 0.06 * hr() - Math.abs(i - 6) * 0.006) * fl,
        dr = (hr() - 0.5) * 0.03 + x0 * 0.5,
        pts = [];
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          u = -0.012 + ln * t,
          x = x0 + dr * t * t + B.wave * 0.5 * Math.sin(t * 8 + i) * t;
        let v = -0.06;
        for (let k = 0; k < 26; k++) {
          v += clamp(0.0045 + 0.006 * Math.sin(t * 3) + 0.0012 * (i % 4) - skull(Math.abs(x), u, v), -0.006, 0.02) * 0.9;
        }
        pts.push(wear(toW(x, u, v)));
      }
      strip(
        pts,
        (u, k) => [0.0105 * k * (1 - 0.45 * u), 0, 0],
        () => [
          [1, 0, 0, 0],
          [4, 0, 0, 0],
        ],
        hr(),
        0.2,
        () => 0,
        V.nrm([x0 * 12, 0.7, 0.55]),
      );
    }
    const TP = [
        [-0.498, 0.912],
        [-0.576, 0.86],
        [-0.618, 0.735],
        [-0.636, 0.585],
        [-0.642, 0.44],
        [-0.64, 0.3],
        [-0.634, 0.18],
      ],
      K = B.wave ? 12 : 6,
      fq = Math.sqrt(B.full),
      tb = (u) => {
        const v = u * 2.6;
        return v < 1
          ? [
              [5, 1 - v * 0.5],
              [6, v * 0.5],
            ]
          : v < 2
            ? [
                [5, 0.5 * (2 - v)],
                [6, 0.5],
                [7, 0.5 * (v - 1)],
              ]
            : [
                [6, 0.5 - 0.4 * (v - 2)],
                [7, 0.5 + 0.4 * (v - 2)],
              ];
      },
      tp = (u) => {
        const q = Math.min(5, (u * 6) | 0),
          e = u * 6 - q;
        return [lerp(TP[q][0], TP[q + 1][0], e), lerp(TP[q][1], TP[q + 1][1], e)];
      };
    if (tl === 'banged') B = { ...B, tail: B.tail * 0.66 };
    if (tl === 'braid') {
      const n = 26;
      for (let j = 0; j < n; j++) {
        const u = (j / n) * 0.86,
          [f, y] = tp(u);
        bead(
          [0.015 * (j % 2 ? 1 : -1), f, y],
          lerp(0.038, 0.022, j / n),
          tb(u),
          j === n - 1 || j === 4 ? 12 : 11,
          j % 2 ? 0.3 : 0.62,
          [0.92, 1, 0.8],
        );
      }
    }
    if (tl === 'knot') {
      for (let j = 0; j < 7; j++) {
        const u = (j / 7) * 0.34,
          [f, y] = tp(u);
        bead([0.012 * (j % 2 ? 1 : -1), f, y], 0.04, tb(u), 11, j % 2 ? 0.35 : 0.6);
      }
      const [f, y] = tp(0.4);
      bead([0, f, y], 0.066, tb(0.4), 11, 0.5, [1, 0.9, 0.85]);
      bead([0, f + 0.004, y + 0.048], 0.03, tb(0.36), 12);
    }
    const TN = tl === 'knot' ? 0 : tl === 'braid' ? 7 : Math.round(24 * B.full);
    for (let i = 0; i < TN; i++) {
      const a = hr() * TAU,
        R = 0.4 + 0.6 * hr(),
        yd = hr() * 0.03,
        pts = [],
        ang = hr() * Math.PI,
        u0 = tl === 'braid' ? 0.8 : 0;
      for (let j = 0; j <= K; j++) {
        const u = lerp(u0, 1, j / K),
          q = Math.min(5, (u * 6) | 0),
          e = u * 6 - q,
          f = lerp(TP[q][0], TP[q + 1][0], e),
          y = lerp(TP[q][1], TP[q + 1][1], e),
          k = 0.031 * (1 - sst(0, 0.42, u)) + 0.05 * Math.sin(Math.min(u * 1.25, 1) * Math.PI * 0.62) * R * lerp(1, fq * 1.15, u),
          wv = B.wave * 0.8 * Math.sin(u * 13 + a) * u;
        pts.push([Math.cos(a) * k + wv, f + Math.sin(a) * k * 0.9 + wv * 0.6, 0.905 - (0.905 - y) * lerp(1, B.tail, u) - yd * u]);
      }
      strip(
        pts,
        (v0, k) => {
          const u = lerp(u0, 1, v0),
            w = 0.026 * (0.55 + 0.75 * Math.sin(Math.min(1, u * 1.3) * Math.PI * 0.8)) * lerp(1, fq, u);
          return [Math.cos(ang) * w * k, Math.sin(ang) * w * k, 0];
        },
        (v0) => {
          const v = lerp(u0, 1, v0) * 2.6;
          return v < 1
            ? [
                [1 - v * 0.5, v * 0.5, 0, 0],
                [5, 6, 0, 0],
              ]
            : v < 2
              ? [
                  [0.5 * (2 - v), 0.5, 0.5 * (v - 1), 0],
                  [5, 6, 7, 0],
                ]
              : [
                  [0.5 - 0.4 * (v - 2), 0.5 + 0.4 * (v - 2), 0, 0],
                  [6, 7, 0, 0],
                ];
        },
        hr(),
        0.95,
        () => 0,
        V.nrm([Math.cos(a) * 0.75, -0.45 + 0.2 * Math.sin(a), 0.42]),
      );
    }
    /* feather: grows down the back of the cannon from just below the knee and hock, then spills out over the whole hoof like a bell */
    if (B.feather)
      FEET.forEach((F, n) => {
        const s = Math.sign(F.x),
          hd = F.h,
          x0 = hd ? 0.09 : 0.087,
          ax = hd ? -0.547 : 0.342,
          hx = hd ? -0.514 : 0.373,
          N = 40;
        for (let i = 0; i < N; i++) {
          const a = (((i + 0.5) / N) * 2 - 1) * Math.PI + (hr() - 0.5) * 0.1,
            back = Math.cos(a),
            deep = i % 2,
            y0 = lerp(0.145, hd ? 0.32 : 0.278, sst(-0.25, 0.85, back)) * (deep ? 0.86 : 1) + 0.016 * hr(),
            pts = [];
          for (let j = 0; j <= 6; j++) {
            const u = j / 6,
              y = lerp(y0, 0.004 + 0.012 * hr(), u),
              fl = Math.pow(sst(0.245, 0.012, y), 0.85) * B.feather,
              R = lerp(lerp(0.023, 0.034, sst(0, 0.25, u)), lerp(0.066, 0.098, back * 0.5 + 0.5) * (deep ? 0.8 : 1), fl),
              cx = lerp(ax, hx - 0.012, sst(0.115, 0.03, y));
            pts.push([s * x0 + Math.sin(a) * R * 0.92, cx - back * R, y]);
          }
          strip(
            pts,
            (u, k) => [Math.cos(a) * 0.0125 * k * (0.75 + u * 1.35), Math.sin(a) * 0.0125 * k * (0.75 + u * 1.35), 0],
            (u) => {
              const y = lerp(y0, 0.01, u),
                w = 0.72 * sst(0.15, 0.095, y);
              return [
                [1 - w, w, 0, 0],
                [F.b + 2, F.b + 3, 0, 0],
              ];
            },
            hr(),
            0.13,
            () => 0,
            V.nrm([Math.sin(a), -back, 0.35]),
          );
        }
      });
    return { out, ix, nf: 0, hair: 1 };
  }
  /* face normals summed at each vertex, to see how a reshaping turned the surface */
  function turned(P, ix) {
    const n = new Float32Array(P.length);
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3,
        b = ix[i + 1] * 3,
        c = ix[i + 2] * 3,
        ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        vx = P[c] - P[a],
        vy = P[c + 1] - P[a + 1],
        vz = P[c + 2] - P[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const k of [a, b, c]) {
        n[k] += x;
        n[k + 1] += y;
        n[k + 2] += z;
      }
    }
    return n;
  }
  /* the stock horse reshaped to one breed; weights, colours and faces are shared by all */
  function dress(m, S) {
    const o = m.out,
      nv = o.length / 20;
    if (!m.sb) {
      const ab = new ArrayBuffer(nv * 32),
        f = new Float32Array(ab),
        u = new Uint8Array(ab);
      m.P = new Float32Array(nv * 3);
      m.w = new Float32Array(nv * 3);
      for (let i = 0; i < nv; i++) {
        const e = i * 20,
          b = i * 32;
        let l = 0,
          hw = 0,
          lw = 0,
          tw = 0;
        for (let k = 0; k < 4; k++) {
          const w = o[e + 6 + k],
            bn = o[e + 10 + k];
          u[b + k] = Math.round(w * 255);
          l += u[b + k];
          u[b + 4 + k] = bn;
          u[b + 8 + k] = o[e + 14 + k];
          if (bn == 4) hw += w;
          else if ((bn > 7 && bn < 24) || bn > 27) lw += w; /* 24 to 27 are stirrups and rein ends: they ride on the trunk */
          else if (bn > 4) tw += w;
        }
        u[b] += 255 - l;
        f[b / 4 + 3] = o[e + 18];
        f[b / 4 + 4] = o[e + 19];
        for (let k = 0; k < 3; k++) f[b / 4 + 5 + k] = m.P[i * 3 + k] = o[e + k];
        m.w[i * 3] = clamp(hw, 0, 1);
        m.w[i * 3 + 1] = clamp(lw, 0, 1);
        m.w[i * 3 + 2] = clamp(tw, 0, 1);
      }
      gl.bindVertexArray(null);
      m.sb = buf(ab);
      m.ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.ix), gl.STATIC_DRAW);
      if (!m.hair) m.g = turned(m.P, m.ix);
    }
    const Q = new Float32Array(nv * 3),
      P = m.P,
      w = m.w;
    for (let i = 0; i < nv * 3; i += 3) {
      const q = S.at(P[i], -P[i + 2], P[i + 1], w[i], w[i + 1], w[i + 2]);
      Q[i] = q[0];
      Q[i + 1] = q[2];
      Q[i + 2] = -q[1];
    }
    const G = m.hair ? null : turned(Q, m.ix),
      ab = new ArrayBuffer(nv * 16),
      f = new Float32Array(ab),
      b = new Int8Array(ab);
    for (let i = 0; i < nv; i++) {
      const e = i * 20 + 3,
        k = i * 3;
      let n = [o[e], o[e + 1], o[e + 2]];
      if (G) {
        const a = V.nrm([m.g[k], m.g[k + 1], m.g[k + 2]]),
          c = V.nrm([G[k], G[k + 1], G[k + 2]]),
          d = V.dot(a, c);
        if (d > -0.5 && d <= 1.001) {
          const x = V.cross(a, c),
            y = V.cross(x, n),
            z = V.cross(x, y);
          n = V.nrm(V.add(n, V.add(y, V.mul(z, 1 / (1 + d)))));
        }
      }
      f[i * 4] = Q[k];
      f[i * 4 + 1] = Q[k + 1];
      f[i * 4 + 2] = Q[k + 2];
      for (let q = 0; q < 3; q++) b[i * 16 + 12 + q] = Math.round(clamp(n[q], -1, 1) * 127);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buf(ab);
    attr(0, 3, gl.FLOAT, false, 16, 0);
    attr(1, 3, gl.BYTE, true, 16, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.sb);
    attr(2, 4, gl.UNSIGNED_BYTE, true, 32, 0);
    attr(3, 4, gl.UNSIGNED_BYTE, false, 32, 4);
    attr(4, 4, gl.UNSIGNED_BYTE, true, 32, 8);
    attr(5, 2, gl.FLOAT, false, 32, 12);
    attr(6, 3, gl.FLOAT, false, 32, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.bindVertexArray(null);
    return { vao, nf: m.nf, n: m.ix.length, nv };
  }

  /* ───────── tack ─────────
   Fitted once to the stock horse by marching out from inside it until the skin ends,
   then reshaped along with each breed. mat 6 leather, 7 metal, 8 blanket, 9 strap, 10 bag */
  /* where the stirrup tread and the rein ends hang on the stock horse: sideways, forward, up */
  /* the back of this horse is lower than the one the saddle and rider were first cut for */
  const SIT = 0.036;
  const HUNG = { x: 0.22, tread: [-0.024, 0.48], rein: [0.03, 0.115, 1.135] };
  function tackSet() {
    const mk = () => {
      const T = { out: [], ix: [], nf: 0, hair: 1, n: 0 };
      T.v = (p, g, w, mat, u = 0, v = 0, sh = 1) => {
        const s = w.slice(0, 4),
          t = s.reduce((a, q) => a + q[1], 0);
        while (s.length < 4) s.push([0, 0]);
        T.out.push(
          p[0],
          p[2],
          -p[1],
          g[0],
          g[2],
          -g[1],
          ...s.map((q) => q[1] / t),
          ...s.map((q) => q[0]),
          u * 255,
          v * 255,
          sh * 255,
          255,
          0,
          mat,
        );
        return T.n++;
      };
      return T;
    };
    const trunkW = (f) =>
      f < -0.12
        ? [
            [0, sst(-0.02, -0.26, f)],
            [1, 1 - sst(-0.02, -0.26, f)],
          ]
        : [
            [1, 1 - sst(-0.04, 0.22, f)],
            [2, sst(-0.04, 0.22, f)],
          ];
    const out = (F, c, d, off) => {
      let a = 0,
        b = 0.45;
      for (let i = 0; i < 20; i++) {
        const m = (a + b) / 2;
        F(c[0] + d[0] * m, c[1] + d[1] * m, c[2] + d[2] * m) < off ? (a = m) : (b = m);
      }
      return a;
    };
    const patch = (T, f0, f1, a0, a1, nf, na, off, mat, sh = 1) => {
      const b = T.n;
      for (let j = 0; j <= nf; j++)
        for (let i = 0; i <= na; i++) {
          const v = j / nf,
            u = i / na,
            a = lerp(a0, a1, u),
            f = lerp(f0, f1, v),
            d = [Math.sin(a), 0, Math.cos(a)],
            r = out(body, [0, f, 0.77], d, off);
          T.v([d[0] * r, f, 0.77 + d[2] * r], [d[0], 0, d[2]], trunkW(f), mat, u, v, sh);
        }
      const W = na + 1;
      for (let j = 0; j < nf; j++)
        for (let i = 0; i < na; i++) {
          const p = b + j * W + i;
          T.ix.push(p, p + 1, p + W + 1, p, p + W + 1, p + W);
        }
    };
    const tube = (T, P, r, seg, mat, sh = 1, wide = [0, 1, 0], rw = r) => {
      const b = T.n;
      P.forEach((q, k) => {
        const d = V.nrm(V.sub(P[Math.min(k + 1, P.length - 1)].p, P[Math.max(k - 1, 0)].p));
        let u = V.nrm(V.cross(d, wide));
        const w = V.cross(u, d);
        for (let i = 0; i < seg; i++) {
          const t = (i / seg) * TAU,
            c = Math.cos(t),
            s = Math.sin(t);
          T.v(V.add(q.p, V.add(V.mul(w, c * rw), V.mul(u, s * r))), V.nrm(V.add(V.mul(w, c), V.mul(u, s))), q.w, mat, 0, 0, sh);
        }
      });
      for (let k = 0; k < P.length - 1; k++)
        for (let i = 0; i < seg; i++) {
          const a = b + k * seg + i,
            c = b + k * seg + ((i + 1) % seg);
          T.ix.push(a, c, c + seg, a, c + seg, a + seg);
        }
    };
    const blanket = mk();
    patch(blanket, -0.3, 0.15, -1.5, 1.5, 14, 30, 0.012, 8);
    const saddle = mk(),
      S = saddle;
    {
      const U = 1 / 1.55,
        q = (a, b, r0, r1, o = {}) => ({
          a: [a[0] * U, a[1] * U + 0.004 - SIT, a[2] * U - 0.052],
          b: [b[0] * U, b[1] * U + 0.004 - SIT, b[2] * U - 0.052],
          r0: r0 * U,
          r1: r1 * U,
          k: 0.034,
          ...o,
        });
      const seat = [
        q([0, 1.61, -0.16], [0, 1.6, 0.11], 0.078, 0.07, { sx: 1.75, k: 0.05 }),
        q([0, 1.675, -0.215], [0.135, 1.625, -0.165], 0.036, 0.034, { mir: 1 }),
        q([0, 1.7, 0.165], [0, 1.62, 0.125], 0.036, 0.06, { sx: 1.2 }),
        q([0.02, 1.64, 0.13], [0.12, 1.57, 0.1], 0.04, 0.036, { mir: 1 }),
      ];
      const N = surfaceNets(sdfOf(seat), [-0.17, 0.93 - SIT, -0.235], [0.17, 1.13 - SIT, 0.1], 0.0155),
        b = S.n;
      N.P.forEach((p, i) => S.v([-p[0], p[2], p[1]], [-N.N[i][0], N.N[i][2], N.N[i][1]], trunkW(p[2]), 6));
      for (const i of N.I) S.ix.push(b + i);
    }
    patch(S, -0.185, 0.06, -1.06, 1.06, 7, 18, 0.024, 6);
    for (const m of [1, -1]) {
      patch(S, -0.105, 0.03, m > 0 ? 0.9 : -1.8, m > 0 ? 1.8 : -0.9, 4, 8, 0.03, 6, 0.84);
      const x = (HUNG.x = out(body, [0, -0.03, 0.72], [1, 0, 0], 0.036)),
        IR = [[m > 0 ? 24 : 25, 1]],
        at = (y, f, w = IR) => ({ p: [x * m, f, y], w });
      tube(S, [at(0.76, -0.035, [[1, 1]]), at(0.585, -0.022)], 0.0045, 5, 9, 1, [0, 1, 0], 0.013);
      const P = [
        [0.585, -0.022],
        [0.545, -0.068],
        [0.478, -0.07],
        [0.476, 0.022],
        [0.545, 0.022],
        [0.585, -0.022],
      ];
      for (let i = 0; i < 5; i++) tube(S, [at(...P[i]), at(...P[i + 1])], 0.0065, 5, 7, 1, [1, 0, 0], 0.012);
    }
    {
      const f = 0.115,
        b = S.n,
        n = 26;
      for (let i = 0; i <= n; i++)
        for (const h of [-0.016, 0.016]) {
          const a = (i / n) * TAU,
            d = [Math.sin(a), 0, Math.cos(a)],
            r = out(body, [0, f + h, 0.77], d, 0.008);
          S.v([d[0] * r, f + h, 0.77 + d[2] * r], [d[0], 0, d[2]], trunkW(f), 9);
        }
      for (let i = 0; i < n; i++) {
        const p = b + i * 2;
        S.ix.push(p, p + 1, p + 3, p, p + 3, p + 2);
      }
    }
    /* bridle, laid on the sculpted head in its own frame */
    const HW = [[4, 1]],
      hp = (x, u, v) => wear(toW(x, u, v)),
      side = (u, v, off) => {
        let a = 0,
          b = 0.14;
        for (let i = 0; i < 18; i++) {
          const m = (a + b) / 2;
          skull(m, u, v) < off ? (a = m) : (b = m);
        }
        return a;
      };
    const band = (u0, w, off, a0 = 0, a1 = TAU, tilt = 0, vc = -0.075) => {
      const b = S.n,
        n = 28;
      for (let i = 0; i <= n; i++)
        for (const h of [-w, w]) {
          const a = lerp(a0, a1, i / n),
            c = Math.cos(a),
            s = Math.sin(a);
          let lo = 0,
            hi = 0.2;
          for (let k = 0; k < 18; k++) {
            const m = (lo + hi) / 2;
            skull(Math.abs(s * m), u0 + h + tilt * c * m, vc + c * m) < off ? (lo = m) : (hi = m);
          }
          S.v(hp(s * lo, u0 + h + tilt * c * lo, vc + c * lo), V.nrm(V.sub(hp(s, u0, vc + c), hp(0, u0, vc))), HW, 9);
        }
      for (let i = 0; i < n; i++) {
        const p = b + i * 2;
        S.ix.push(p, p + 1, p + 3, p, p + 3, p + 2);
      }
    };
    band(0.262, 0.0085, 0.0045);
    band(0.092, 0.0065, 0.005, -1.75, 1.75);
    for (const m of [1, -1]) {
      const C = [
        [0.05, -0.052],
        [0.092, -0.078],
        [0.15, -0.112],
        [0.21, -0.104],
        [0.262, -0.088],
        [0.325, -0.078],
      ].map(([u, v]) => ({ p: hp(side(u, v, 0.0045) * m, u, v), w: HW }));
      tube(S, C, 0.0032, 5, 9, 1, V.nrm(V.sub(toW(0, 0, 1), toW(0, 0, 0))), 0.0075);
      const bx = side(0.335, -0.076, 0.008),
        bit = hp(bx * m, 0.335, -0.076),
        bb = S.n,
        seg = 10;
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * TAU;
        for (const [r, z] of [
          [0.011, 0],
          [0.017, 0.003],
          [0.017, -0.003],
        ])
          S.v(V.add(bit, [z * m, Math.cos(a) * r, Math.sin(a) * r]), [m, 0, 0], HW, 7);
      }
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        for (const [p, q] of [
          [0, 1],
          [1, 2],
          [2, 0],
        ])
          S.ix.push(bb + i * 3 + p, bb + j * 3 + p, bb + j * 3 + q, bb + i * 3 + p, bb + j * 3 + q, bb + i * 3 + q);
      }
      tube(
        S,
        [
          { p: bit, w: HW },
          {
            p: [0.098 * m, 0.74, 1.02],
            w: [
              [4, 0.6],
              [3, 0.4],
            ],
          },
          { p: [0.112 * m, 0.56, 1.02], w: [[3, 1]] },
          {
            p: [0.106 * m, 0.4, 1.03],
            w: [
              [3, 0.7],
              [m > 0 ? 26 : 27, 0.3],
            ],
          },
          {
            p: [0.078 * m, 0.25, 1.055],
            w: [
              [3, 0.3],
              [m > 0 ? 26 : 27, 0.7],
            ],
          },
          { p: [HUNG.rein[0] * m, HUNG.rein[1], HUNG.rein[2]], w: [[m > 0 ? 26 : 27, 1]] },
        ],
        0.0052,
        5,
        9,
      );
    }
    const bags = mk();
    for (const m of [1, -1]) {
      const c = [0, -0.235, 0.755],
        x = out(body, [0, c[1], c[2]], [1, 0, 0], 0.04),
        S_ = icoSphere(2),
        b = bags.n;
      for (const p of S_.p) {
        const k = 1 / Math.pow(Math.abs(p[0]) ** 4 + Math.abs(p[1]) ** 4 + Math.abs(p[2]) ** 4, 0.25);
        bags.v([m * x + p[0] * k * 0.042, c[1] + p[2] * k * 0.085, c[2] + p[1] * k * 0.09], p, trunkW(c[1]), 10, 0, p[1] * 0.5 + 0.5);
      }
      for (const t of S_.f) bags.ix.push(b + t[0], b + t[1], b + t[2]);
      tube(
        bags,
        [
          { p: [m * 0.08, -0.235, 0.985], w: trunkW(-0.235) },
          { p: [m * 0.19, -0.235, 0.905], w: trunkW(-0.235) },
          { p: [m * (x + 0.04), -0.235, 0.8], w: trunkW(-0.235) },
          { p: [m * (x + 0.046), -0.235, 0.72], w: trunkW(-0.235) },
        ],
        0.004,
        5,
        9,
        1,
        [0, 1, 0],
        0.014,
      );
    }
    /* harness: a padded collar on the shoulders, a back pad, and traces down both sides */
    const harness = mk(),
      RC = [0, 0.335, 0.85],
      RN = [0, 0.794, 0.608],
      WV = [0, -0.608, 0.794],
      LC = [0, 0.4, 0.945],
      LV = [0, -0.754, 0.657];
    MS.ring = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        d = V.add([Math.cos(a), 0, 0], V.mul(LV, Math.sin(a)));
      MS.ring.push(V.add(LC, V.mul(d, out(body, LC, d, 0.012))));
    }
    {
      const n = 28,
        b = harness.n;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU,
          d = V.add([Math.cos(a), 0, 0], V.mul(WV, Math.sin(a))),
          r = out(body, RC, d, 0.016),
          c = V.add(RC, V.mul(d, r));
        for (let k = 0; k < 8; k++) {
          const t = (k / 8) * TAU,
            g = V.add(V.mul(d, Math.cos(t)), V.mul(RN, Math.sin(t)));
          harness.v(
            V.add(c, V.add(V.mul(d, Math.cos(t) * 0.024), V.mul(RN, Math.sin(t) * 0.04))),
            g,
            [
              [3, 0.3],
              [2, 0.7],
            ],
            k === 1 || k === 2 ? 7 : 6,
          );
        }
      }
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 8; k++) {
          const p = b + i * 8 + k,
            q = b + i * 8 + ((k + 1) % 8);
          harness.ix.push(p, p + 8, q, q, p + 8, q + 8);
        }
    }
    patch(harness, -0.075, -0.015, -1.45, 1.45, 2, 18, 0.02, 6);
    {
      const f = -0.045,
        b = harness.n,
        n = 22;
      for (let i = 0; i <= n; i++)
        for (const h of [-0.018, 0.018]) {
          const a = (i / n) * TAU,
            d = [Math.sin(a), 0, Math.cos(a)],
            r = out(body, [0, f + h, 0.77], d, 0.01);
          harness.v([d[0] * r, f + h, 0.77 + d[2] * r], [d[0], 0, d[2]], trunkW(f), 9);
        }
      for (let i = 0; i < n; i++) {
        const p = b + i * 2;
        harness.ix.push(p, p + 1, p + 3, p, p + 3, p + 2);
      }
    }
    for (const m of [1, -1]) {
      const at = (f, y, w) => ({ p: [m * out(body, [0, f, y], [1, 0, 0], 0.018), f, y], w });
      tube(
        harness,
        [
          at(0.3, 0.8, [
            [3, 0.3],
            [2, 0.7],
          ]),
          at(0.16, 0.755, trunkW(0.16)),
          at(-0.04, 0.735, trunkW(-0.04)),
          at(-0.24, 0.725, trunkW(-0.24)),
          at(-0.4, 0.72, trunkW(-0.4)),
          at(-0.5, 0.715, trunkW(-0.5)),
        ],
        0.0065,
        5,
        9,
        1,
        [0, 0, 1],
        0.013,
      );
    }
    {
      const a = side(0.335, -0.076, 0.008);
      MS.bit = hp(a, 0.335, -0.076);
    }
    return { blanket, saddle, bags, harness };
  }

  /* ───────── movement ─────────
   Every leg is five pieces: shoulder or thigh, forearm or gaskin, cannon, pastern, hoof.
   On the ground the hoof is fixed and the leg above it is solved. The knee is locked straight, the fetlock sinks under the load,
   and at the end the heel lifts and the hoof rolls over its toe. In the air each joint follows its own curve for that gait.
   How far and when the joints fold comes from published measurements of horses: the knee folds first (about a third of the way
   through the swing), then the fetlock, then the elbow, and the knee is straight again before the hoof lands.
   It folds about 60 degrees at the walk, 80 at the trot and over 100 at the gallop. Stifle and hock fold together.
   Gallop footfall: trailing hind, leading hind, trailing fore, leading fore, then a moment with all four off the ground.
   A jump runs: gather, both hinds push, fores tuck, back rounds, hinds fold out behind, trailing fore lands, leading fore, hinds.
   Angles are absolute, in radians: -1.57 hangs straight down, more is forward, less is back. */
  const I2 = [1, 0, 0, 0],
    mt = (A, B) => [
      A[0] * B[0] - A[1] * B[1],
      A[1] * B[0] + A[0] * B[1],
      A[0] * B[2] - A[1] * B[3] + A[2],
      A[1] * B[2] + A[0] * B[3] + A[3],
    ];
  const rot = (P, f, y, a) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      return mt(P, [c, s, f - c * f + s * y, y - s * f - c * y]);
    },
    ap = (P, f, y) => [P[0] * f - P[1] * y + P[2], P[1] * f + P[0] * y + P[3]];
  const seg = (a, b, A, B) => {
    const t = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]),
      c = Math.cos(t),
      s = Math.sin(t);
    return [c, s, A[0] - c * a[0] + s * a[1], A[1] - s * a[0] - c * a[1]];
  };
  /* smooth curve through keys; the first and last value can be replaced, so a swing starts and ends exactly where the ground phase does */
  function crv(X, Y, x, y0, y1) {
    const n = X.length - 1,
      v = (i) => (i == 0 && y0 !== undefined ? y0 : i == n && y1 !== undefined ? y1 : Y[i]);
    if (x <= X[0]) return v(0);
    if (x >= X[n]) return v(n);
    let i = 0;
    while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i],
      t = (x - X[i]) / h,
      sl = (k) => (v(k + 1) - v(k)) / (X[k + 1] - X[k]),
      d = sl(i),
      m0 = i ? (sl(i - 1) * h + d * (X[i] - X[i - 1])) / (X[i + 1] - X[i - 1]) : d,
      m1 = i < n - 1 ? (d * (X[i + 2] - X[i + 1]) + sl(i + 1) * h) / (X[i + 2] - X[i]) : d,
      q = t * t,
      c = q * t;
    return (2 * c - 3 * q + 1) * v(i) + (c - 2 * q + t) * h * m0 + (3 * q - 2 * c) * v(i + 1) + (c - q) * h * m1;
  }
  const DUTY = 0.235,
    WS = 1.55,
    LAND = 0.31,
    FEET = [
      { o: 0, h: 1, b: 8, x: 1, d: 0.018 },
      { o: 0.12, h: 1, b: 12, x: -1, d: -0.018 },
      { o: LAND, h: 0, b: 16, x: 1, k: 0 },
      { o: 0.45, h: 0, b: 20, x: -1, k: 1 },
    ];
  /* The tables are in degrees from hanging straight down, forward positive, one row each for walk, trot, canter and gallop.
   Ends marked 0 are filled in from the ground phase, so nothing jumps when a foot lands or leaves. */
  const DEG = Math.PI / 180,
    SU = [0, 0.18, 0.48, 0.78, 1],
    HU_ = [0, 0.56, 0.72, 0.84, 0.93, 1],
    SWU = [0, 0.12, 0.25, 0.37, 0.5, 0.64, 0.78, 0.9, 1];
  const STF = {
      P: [
        [28, 38, 43, 30, -21],
        [30, 46, 53, 35, -29],
        [30, 49, 57, 36, -33],
        [32, 54, 63, 38, -38],
      ],
      B: [
        [0, -1, -1, 1, 14],
        [0, -1, -2, 2, 20],
        [0, -1, -2, 2, 22],
        [0, -1, -2, 3, 24],
      ],
      T: [
        [0, 0, 0, -9, -30, -54],
        [0, 0, 0, -10, -33, -60],
        [0, 0, 0, -10, -34, -62],
        [0, 0, 0, -11, -36, -64],
      ],
    },
    STH = {
      P: [
        [27, 36, 40, 27, -23],
        [29, 44, 50, 30, -31],
        [30, 47, 54, 31, -34],
        [30, 50, 58, 32, -39],
      ],
      B: [
        [2, 6, 3, -5, -9],
        [5, 11, 6, -7, -13],
        [7, 14, 8, -7, -14],
        [8, 16, 10, -7, -15],
      ],
      T: [
        [0, 0, 0, -9, -31, -56],
        [0, 0, 0, -10, -34, -62],
        [0, 0, 0, -10, -35, -64],
        [0, 0, 0, -11, -37, -66],
      ],
    };
  /* swinging foreleg: shoulder, forearm, fold of the knee, pastern against the cannon, hoof against the pastern */
  const SWF = [
    [
      [0, -2, -3, -2, 0, 1, 1, -2, 0],
      [0, -3, -3, -1, 3, 5, 5, 1, 0],
      [0, -5, -4, 1, 6, 8, 8, 3, 0],
      [0, -8, -4, 3, 8, 11, 10, 4, 0],
    ],
    [
      [0, -8, 3, 13, 22, 28, 29, 27, 0],
      [0, -7, 8, 23, 34, 40, 39, 33, 0],
      [0, -9, 12, 30, 43, 47, 45, 37, 0],
      [0, -9, 15, 37, 52, 57, 52, 42, 0],
    ],
    [
      [0, 31, 45, 49, 42, 26, 10, 2, 0],
      [0, 44, 66, 73, 64, 42, 16, 3, 0],
      [0, 48, 78, 89, 82, 57, 25, 5, 0],
      [0, 52, 90, 108, 104, 78, 36, 7, 0],
    ],
    [
      [0, 3, -8, -12, -9, 0, 12, 20, 0],
      [0, -4, -24, -30, -25, -10, 6, 18, 0],
      [0, -10, -34, -42, -37, -19, 2, 17, 0],
      [0, -18, -46, -58, -53, -32, -4, 16, 0],
    ],
    [
      [0, -13, -13, -11, -9, -5, -2, 0, 0],
      [0, -15, -16, -14, -10, -5, -2, 0, 0],
      [0, -16, -18, -16, -12, -7, -2, 0, 0],
      [0, -18, -22, -20, -16, -9, -2, 0, 0],
    ],
  ];
  /* swinging hind leg: thigh, gaskin, cannon, pastern against the cannon, hoof against the pastern */
  const SWH = [
    [
      [0, 4, 9, 15, 21, 25, 27, 26, 0],
      [0, 4, 13, 23, 32, 38, 40, 38, 0],
      [0, 6, 18, 31, 42, 48, 48, 43, 0],
      [0, 9, 24, 40, 53, 60, 58, 50, 0],
    ],
    [
      [0, -49, -52, -50, -44, -35, -26, -19, 0],
      [0, -54, -60, -59, -51, -38, -23, -13, 0],
      [0, -60, -70, -69, -58, -40, -22, -10, 0],
      [0, -64, -78, -78, -65, -43, -20, -7, 0],
    ],
    [
      [0, -26, -17, -5, 6, 13, 18, 21, 0],
      [0, -34, -23, -8, 5, 15, 23, 27, 0],
      [0, -34, -18, 2, 18, 28, 33, 33, 0],
      [0, -32, -14, 9, 27, 38, 41, 39, 0],
    ],
    [
      [0, 2, -10, -15, -12, -3, 9, 19, 0],
      [0, -10, -28, -34, -29, -14, 3, 17, 0],
      [0, -16, -39, -46, -40, -22, -1, 16, 0],
      [0, -22, -50, -60, -54, -32, -5, 14, 0],
    ],
    SWF[4],
  ];
  /* the four rows mixed for the present gait, in radians. Kept in one scratch set because a pose is worked out in one go */
  const GT = {
    F: SWF.map(() => new Float64Array(9)),
    H: SWH.map(() => new Float64Array(9)),
    SF: { P: new Float64Array(5), B: new Float64Array(5), T: new Float64Array(6) },
    SH: { P: new Float64Array(5), B: new Float64Array(5), T: new Float64Array(6) },
  };
  const V0 = [1, 1, 0, 0, 0],
    V1 = [1, 1, 1, 0, 0];
  function mixGait(g) {
    const i = Math.min(2, g | 0),
      t = sst(0.25, 0.75, g - i),
      mx = (o, R, v) => {
        const a = R[i],
          b = R[i + 1];
        for (let k = 0; k < o.length; k++) o[k] = (a[k] + (b[k] - a[k]) * t) * DEG - (v ? Math.PI / 2 : 0);
      };
    SWF.forEach((R, k) => mx(GT.F[k], R, V0[k]));
    SWH.forEach((R, k) => mx(GT.H[k], R, V1[k]));
    for (const k of 'PBT') {
      mx(GT.SF[k], STF[k], k === 'P');
      mx(GT.SH[k], STH[k], k === 'P');
    }
  }
  /* over a jump, by share of the flight: hinds, trailing fore, leading fore */
  const JH = {
      u: [0, 0.08, 0.16, 0.28, 0.44, 0.6, 0.74, 0.88, 1],
      k: [
        [-0.8, -1.35, -1.75, -1.8, -1.62, -1.42, -1.25, -1.0, -0.79],
        [-2.3, -2.4, -2.52, -2.74, -3.0, -3.12, -3.06, -2.88, -2.72],
        [-1.15, -1.75, -2.1, -2.24, -2.2, -2.05, -1.8, -1.45, -1.24],
        [-0.9, -2.0, -2.9, -3.4, -3.5, -3.4, -3.2, -2.95, -2.7],
      ],
    },
    JF = [
      {
        u: [0, 0.07, 0.17, 0.3, 0.48, 0.64, 0.78, 0.9, 1],
        k: [
          [-1.8, -1.55, -1.25, -1.13, -1.16, -1.26, -1.4, -1.52, -1.56],
          [-1.95, -1.15, -0.42, -0.12, -0.14, -0.38, -0.8, -1.1, -1.22],
          [-2.3, -2.62, -2.68, -2.52, -2.5, -2.28, -1.55, -1.16, -1.24],
          [-2.6, -3.4, -3.72, -3.62, -3.52, -3.12, -2.1, -1.1, -0.9],
        ],
      },
      {
        u: [0, 0.07, 0.17, 0.3, 0.48, 0.64, 0.78, 0.9, 1],
        k: [
          [-1.7, -1.48, -1.22, -1.1, -1.12, -1.18, -1.28, -1.35, -1.36],
          [-1.6, -0.9, -0.34, -0.06, -0.07, -0.22, -0.46, -0.62, -0.6],
          [-1.9, -2.5, -2.58, -2.42, -2.4, -2.34, -2.02, -1.45, -1.02],
          [-2.3, -3.2, -3.66, -3.54, -3.46, -3.3, -2.75, -1.8, -1.2],
        ],
      },
    ],
    JN = [
      [0, 0.15, 0.4, 0.65, 0.85, 1],
      [0.12, 0.02, -0.3, -0.24, 0.04, 0.16],
    ];
  /* reach the fetlock P from the joint S: one bone, then two bones with a known bend between them.
   bend folds a knee back or a hock forward. The leg eases into full stretch so a joint never snaps straight */
  function reach(L, hind, S, P, bend, sf = 0.01) {
    const l0 = L.l[0],
      d = L.r[2] - L.r[1] + (hind ? bend : -bend),
      X = L.l[1] + L.l[2] * Math.cos(d),
      Y = L.l[2] * Math.sin(d),
      m = Math.sqrt(X * X + Y * Y),
      ps = Math.atan2(Y, X),
      dx = P[0] - S[0],
      dy = P[1] - S[1],
      mx = l0 + m - 0.0006,
      r = Math.max(Math.hypot(dx, dy), Math.abs(l0 - m) + 0.02),
      q = r > mx - sf ? mx - sf * Math.exp(-(r - mx + sf) / sf) : r,
      a = Math.atan2(dy, dx),
      t0 = a + (hind ? 1 : -1) * Math.acos(clamp((l0 * l0 + q * q - m * m) / (2 * l0 * q), -1, 1));
    let t = Math.atan2(S[1] + Math.sin(a) * q - S[1] - l0 * Math.sin(t0), S[0] + Math.cos(a) * q - S[0] - l0 * Math.cos(t0));
    if (t > 0.6) t -= TAU;
    t -= ps;
    return [t0, t, t + d];
  }
  /* a leg with its hoof on the ground: ef is where the hoof stands, eg the ground there, t4 the pastern, tilt the heel lift (0 flat, less is heel up).
   roll: how much it may do this: when the leg is too far behind to reach, the heel comes up and the hoof tips over its toe, rather than leaving the ground */
  function planted(L, hind, S, ef, eg, t4, bend = 0, tilt = 0, sf = 0.01, roll = 0) {
    let E, P;
    const set = (k) => {
      const T = tilt - k,
        t = t4 - k * 0.8,
        c = Math.cos(T),
        s = Math.sin(T);
      E = [ef + L.toe - c * L.toe - s * L.eh, eg - s * L.toe + c * L.eh];
      P = [E[0] - L.l[3] * Math.cos(t), E[1] - L.l[3] * Math.sin(t)];
      return Math.hypot(P[0] - S[0], P[1] - S[1]);
    };
    let up = 0;
    if (roll) {
      const d = L.r[2] - L.r[1] + (hind ? bend : -bend),
        far = L.l[0] + Math.sqrt(L.l[1] * L.l[1] + L.l[2] * L.l[2] + 2 * L.l[1] * L.l[2] * Math.cos(d)) - 0.0025;
      up = clamp((set(0) - far) / 0.075, 0, clamp(1.12 + tilt, 0, roll));
    }
    set(up);
    const r = reach(L, hind, S, P, bend, sf);
    r.push(t4 - up * 0.8, tilt - up);
    return r;
  }

  /* ───────── the gaits ─────────
   Footfalls are given in the order right hind, left hind, right fore, left fore, as shares of one stride.
   Walk: four even beats, hind then fore on the same side. Trot: diagonal pairs with a moment of air between.
   Canter: one hind, then a diagonal pair, then the leading fore. Gallop: as in the notes above.
   duty: share of the stride a foot is down. S: metres per stride */
  const GAITS = [
    { o: [0, 0.5, 0.25, 0.75], duty: 0.62, S: 1.72, bob: 0.006, pit: 0, two: 1, neck: -0.13, nod: 0.055, load: 1 },
    { o: [0, 0.5, 0.5, 1], duty: 0.4, S: 2.72, bob: 0.02, pit: 0, two: 1, neck: 0.02, nod: 0.012, load: 1 },
    { o: [0, 0.3, 0.33, 0.62], duty: 0.32, S: 3.75, bob: 0.024, pit: 0.05, two: 0, neck: -0.1, nod: 0.11, load: 1 },
    { o: [0, 0.12, 0.31, 0.45], duty: 0.215, S: 5.7, bob: 0.03, pit: 0.07, two: 0, neck: -0.25, nod: 0.17, load: 1 },
  ];
  /* 0 walk, 1 trot, 2 canter, 3 gallop. A horse carries its own value, which follows its speed a little late, so it steps from one gait into the next */
  const gaitOf = (v) => (v < 2.3 ? 0 : v < 4.6 ? (v - 2.3) / 2.3 : v < 8 ? 1 + (v - 4.6) / 3.4 : Math.min(3, 2 + (v - 8) / 4));
  function gaitAt(v, g = gaitOf(v)) {
    const i = Math.min(2, g | 0),
      t = sst(0.3, 0.7, g - i),
      a = GAITS[i],
      b = GAITS[i + 1],
      G = { g, o: a.o.map((x, k) => lerp(x, b.o[k], t)) };
    for (const k of ['duty', 'S', 'bob', 'pit', 'two', 'neck', 'nod', 'load']) G[k] = lerp(a[k], b[k], t);
    if (v > 12) G.S += (v - 12) * 0.3;
    else if (v < 1.6) G.S *= lerp(0.55, 1, sst(0.3, 1.6, v));
    return G;
  }
  const turn = (z, f, a) => {
    if (!a) return;
    const c = Math.cos(a),
      s = Math.sin(a);
    z[14] += f;
    for (let k = 0; k < 16; k += 4) {
      const X = z[k],
        Z = z[k + 2];
      z[k] = c * X - s * Z;
      z[k + 2] = s * X + c * Z;
    }
    z[14] -= f;
  };
  function pose(w, B) {
    const K0 = KIND[w.kind] || KIND.meadow,
      Z = WS * w.sc,
      A = w.an,
      pia = A.pia || 0,
      lie = A.lie || 0,
      bow = A.bow || 0,
      nuz = A.nuz || 0,
      shk = A.shake || 0,
      v = Math.max(Math.abs(w.v), pia * 3.5),
      G = gaitAt(v, pia > 0.01 ? undefined : w.gg),
      g = sst(0.04, 0.62, v),
      a = w.fly * w.big,
      k = g * (1 - a),
      p = ((w.ph % 1) + 1) % 1,
      t = w.t,
      J = w.jp,
      sq = w.sq,
      cr = w.cr,
      up = A.pitch;
    const run = sst(1.3, 2.2, G.g),
      fl = Math.cos(TAU * (p - 0.9)) * k * run,
      br = Math.sin(t * 1.7 + w.sd) * (1 - g),
      two = Math.cos(TAU * 2 * (p - 0.12)),
      rear = sst(0.03, 0.3, up),
      buck = sst(0.03, 0.3, -up),
      gz = A.graze * (1 - g);
    const low = w.hgt * 0.85 * (1 - sst(0, 1, w.kf)),
      gy0 = -(w.hgt - low) / Z;
    let R = rot(I2, 0, 0.8, k * G.pit * Math.cos(TAU * (p - 0.05)) + w.bp + cr * 0.1 - gz * 0.035);
    R[3] +=
      k * (lerp(Math.cos(TAU * (p - 0.86)), two, G.two) * G.bob - lerp(0.016, 0.036, run)) +
      br * 0.003 -
      0.06 * sq -
      0.045 * cr -
      gz * 0.03 -
      rear * 0.035 -
      buck * 0.02;
    /* rearing turns about the hips, bucking about the shoulders */
    if (up > 0.001) R = mt(rot(I2, -0.33, 0.8, up * 0.92), R);
    else if (up < -0.001) R = mt(rot(I2, 0.325, 0.84, up * 0.8), R);
    /* bowing sinks the forehand about the hips; lying down lowers everything onto the folded legs */
    if (bow > 0.001) {
      R = mt(rot(I2, -0.33, 0.8, -0.3 * bow), R);
      R[3] -= 0.035 * bow;
    }
    if (lie > 0.001) R[3] -= 0.5 * lie;
    const round = w.ja * (0.2 * Math.sin(Math.PI * Math.pow(J, 0.8)) - 0.1 * sst(0.55, 0.75, J) * (1 - sst(0.85, 1, J)));
    const T = new Array(32),
      sway = Math.sin(TAU * p) * 0.02 * k * G.two,
      pel = (T[0] = rot(R, -0.12, 0.8, 0.19 * fl + round + 0.22 * cr + buck * 0.1));
    T[1] = rot(R, 0, 0.8, 0.03 * fl);
    const che = (T[2] = rot(R, 0.08, 0.8, -0.07 * fl - round * 0.55 - 0.06 * cr + br * 0.004 - gz * 0.06));
    const gn = (G.neck - G.nod * Math.cos(TAU * (G.two > 0.5 ? 2 : 1) * (p - 0.48))) * (1 - 0.45 * K0.up) + 0.1 * K0.up * (1 - run),
      na =
        lerp(lerp(0.04 + 0.05 * Math.sin(t * 0.45 + w.sd * 2), gn, g), crv(JN[0], JN[1], J), w.ja) +
        w.nod * 0.6 +
        sq * 0.12 -
        cr * 0.1 +
        A.up * 0.17 -
        gz * 1.72 -
        rear * 0.1 +
        buck * 0.28 -
        bow * 0.72 -
        nuz * (0.4 - 0.07 * Math.sin(t * 6.5)) +
        pia * 0.16 -
        lie * (A.nap || 0) * 0.75;
    const nk = (T[3] = rot(che, ...K0.nk, na));
    T[4] = rot(
      nk,
      ...K0.hd,
      -na * lerp(0.58, 0.36, gz) +
        (1 - g) * (-0.06 + 0.05 * Math.sin(t * 0.8 + w.sd)) +
        w.nod * 0.4 +
        A.nod -
        bow * 0.62 +
        nuz * 0.3 -
        pia * 0.22 +
        lie * (A.nap || 0) * 0.35 +
        g * (0.08 + K0.flex * 0.6) * lerp(0.5, 1, run) -
        a * 0.06 -
        w.bp * 0.62 -
        up * 0.5 +
        gz * 0.06 +
        A.up * 0.05 +
        gz * 0.07 * Math.sin(t * 5 + w.sd) * Math.max(0, Math.sin(t * 0.8 + w.sd)),
    );
    const swish = Math.max(0, Math.sin(t * 0.37 + w.sd * 2) - 0.75) * Math.sin(t * 6) * 1.6 * (1 - g),
      tw = Math.sin(TAU * p - 1) * 0.12 * k + Math.sin(t * 1.6 + w.sd) * 0.05 * (1 - g) + w.bp * 0.2 + swish * 0.1,
      fg = K0.flag,
      gg = g * (0.1 + 0.26 * sst(0.3, 1, G.g) + 0.64 * run);
    T[5] = rot(pel, ...K0.tl[0], -0.48 * gg - fg * (0.42 - 0.1 * gg) * lerp(0.4, 1, g) + tw - buck * 0.5);
    T[6] = rot(T[5], ...K0.tl[1], -0.3 * gg + fg * 0.22 * (1 - gg) + tw * 0.9);
    T[7] = rot(T[6], ...K0.tl[2], -0.26 * gg + fg * 0.12 * (1 - gg) + tw * 1.2);
    w.hit = 0;
    const rk = lerp(0.55, 1, sst(0.3, 1.6, v)) * (1 - pia * 0.86),
      over = Math.abs(Math.sin((A.rol || 0) * 0.5)),
      RC = (G.S * G.duty) / (2 * WS);
    if (g > 0.001) mixGait(G.g);
    /* standing about: feet are never quite square, one hind leg is often rested on its toe, and a grazing horse steps one foreleg ahead */
    const idle = (1 - g) * (1 - a) * (1 - sst(0, 0.2, lie + bow + rear + buck + (A.hfA || 0) + pia + cr)),
      rc = t * 0.13 + w.sd * 4.1,
      rest1 = sst(0.45, 0.8, Math.sin(rc)) * idle * (1 - gz),
      restI = Math.floor(rc / TAU) & 1;
    FEET.forEach((F, i) => {
      const h = F.h,
        ty = h ? 'h' : 'f',
        L = K0.leg[ty],
        gy = gy0 + (w.foot[i] || 0) * (1 - a),
        q = (((p - G.o[i]) % 1) + 1) % 1,
        D = G.duty,
        X = 1 + F.o - LAND,
        rec = h && w.ldp < X,
        off = h ? buck : rear,
        st = q < D && !rec,
        P = ap(h ? pel : che, L.a[0], L.a[1]);
      let c;
      if (st !== w.st[i]) {
        w.st[i] = st;
        if (st && v > 0.4 && off < 0.3) w.hit |= 1 << i;
      }
      const us = q / D,
        u = rec ? lerp(0.5, 1, w.ldp / X) : (q - D) / (1 - D),
        pro = st ? 1 - 2 * us : lerp(-1, 1, sst(0.08, 0.86, u)),
        S = h
          ? P
          : [
              P[0] + lerp((pro > 0 ? 0.066 + 0.02 * run : 0.078) * pro, 0.07 - 0.05 * sst(0.7, 1, J), a) * g * rk,
              P[1] - 0.02 * pro * pro * g * rk * (1 - a),
            ];
      const R0 = L.r[3],
        KS = h ? GT.SH : GT.SF,
        KW = h ? GT.H : GT.F;
      const RCp = RC * (1 - pia * 0.86),
        ground0 = (x) =>
          planted(
            L,
            h,
            S,
            L.mid + RCp * (1 - 2 * x),
            gy,
            lerp(R0, crv(SU, KS.P, x), lerp(0.45, 1, rk)) + 0.16 * sq * Math.sin(Math.PI * x),
            crv(SU, KS.B, x) * rk,
            crv(HU_, KS.T, x) * rk,
            lerp(0.01, 0.022, run),
            0.62 * sst(0.42, 0.92, x),
          ),
        ground = (x) => {
          const r = ground0(x);
          if (h || x < 0.7) return r;
          /* as the weight comes off, the elbow travels forward again and the knee starts to give before the toe leaves */
          const t0 = lerp(r[0], -Math.PI / 2 - 0.13 * run, sst(0.7, 1, x) * rk),
            pt = (k, a) => [L.l[k] * Math.cos(a), L.l[k] * Math.sin(a)],
            A0 = pt(0, r[0]),
            A1 = pt(1, r[1]),
            A2 = pt(2, r[2]),
            N0 = pt(0, t0),
            X = A0[0] + A1[0] + A2[0] - N0[0],
            Y = A0[1] + A1[1] + A2[1] - N0[1],
            l1 = L.l[1],
            l2 = L.l[2],
            D = Math.min(Math.hypot(X, Y), l1 + l2 - 0.0002),
            t1 = Math.atan2(Y, X) + Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)),
            K = pt(1, t1);
          return [t0, t1, Math.atan2(Y - K[1], X - K[0]), r[3], r[4]];
        };
      /* the same leg written as joints, which is how the swing curves are written */
      const joints = (r) =>
        h ? [r[0], r[1], r[2], r[3] - r[2], r[4] - r[3] + R0] : [r[0], r[1], r[1] - r[2] + L.r[2] - L.r[1], r[3] - r[2], r[4] - r[3] + R0];
      if (g < 0.001) c = [0, 0, 0, 0, 0];
      else if (st) c = ground(us);
      else {
        const j0 = joints(ground(1)),
          j1 = joints(ground(0)),
          k = [0, 1, 2, 3, 4].map((n) => crv(SWU, KW[n], u, j0[n], j1[n]));
        {
          const hu = Math.sin(Math.PI * u) ** 2 * K0.up * (1 - run);
          if (h) {
            k[0] += 0.1 * hu;
            k[1] -= 0.07 * hu;
            k[3] -= 0.12 * hu;
          } else {
            k[1] += 0.16 * hu;
            k[2] += 0.3 * hu;
            k[3] -= 0.2 * hu;
          }
        }
        if (rk < 1) {
          const e = u * u * (3 - 2 * u);
          for (let n = 0; n < 5; n++) k[n] = lerp(lerp(j0[n], j1[n], e), k[n], lerp(0.35, 1, rk));
        }
        const c2 = h ? k[2] : k[1] - k[2] + L.r[2] - L.r[1],
          c3 = c2 + k[3];
        c = [k[0], k[1], c2, c3, c3 - R0 + k[4]];
      }
      if (g < 0.999) {
        const sg = Math.sin(w.sd * 5.3 + 1) > 0 ? 1 : -1,
          so =
            idle * (h ? 0.04 * Math.sin(w.sd * 5.3 + i * 2.6 + 0.5) : 0.012 * Math.sin(w.sd * 3.7 + i * 1.9)) +
            (h ? 0 : gz * 0.095 * sg * (F.x > 0 ? 1 : -0.8)),
          rz = h && i === restI ? rest1 : 0;
        const r = planted(L, h, S, L.e[0] + so + rz * 0.05, gy, R0 - rz * 0.62, rz * 0.16, -rz * 0.62);
        if (w.paw && i === 2) {
          const z = Math.max(0, Math.sin(t * 4.5));
          r[0] += z * 0.3;
          r[1] += z * 0.62;
          r[2] -= z * 0.55;
          r[3] -= z * 0.95;
          r[4] -= z * 1.1;
        }
        c = c.map((x, j) => lerp(r[j], x, g));
      }
      const with5 = (r) => {
          if (r.length < 5) r.push(clamp(r[3] - R0, -2.6, 0.5));
          return r;
        },
        to = (r, k) => {
          with5(r);
          c = c.map((x, j) => lerp(x, r[j], k));
        };
      if (off > 0.001) {
        /* feet that leave the ground when it rears or bucks */ const wv = Math.sin(t * 8 + i * 2.3) * 0.22 * off,
          r = h
            ? JH.k.map((x) => crv(JH.u, x, clamp(0.12 + buck * 0.16, 0, 1)))
            : [-1.2, -0.62 - F.k * 0.3, -2.02 - F.k * 0.22, -2.45 - F.k * 0.15];
        r[0] += wv * 0.5;
        r[1] += wv;
        r[2] += wv * 0.6;
        to(
          r.map((x) => x + up * (h ? 0.55 : 0.3)),
          off,
        );
      }
      if (cr > 0.01)
        to(h ? planted(L, h, S, -0.05 + F.d, gy, R0 + 0.25, 0.35) : JF[F.k].k.map((x) => crv(JF[F.k].u, x, 0.01)), cr * (1 - a));
      if (a > 0.001) {
        const K = h ? JH : JF[F.k],
          x = clamp(J + (h ? F.d : 0), 0, 1);
        let r = with5(K.k.map((y) => crv(K.u, y, x)));
        if (h && w.kf < 1) {
          const e = w.kf,
            z = planted(L, h, S, lerp(-0.05, -0.8, e) + F.d, gy, lerp(R0 + 0.25, -1.9, e * e), lerp(0.35, -0.24, e), -1.0 * e * e);
          r = r.map((y, j) => lerp(z[j], y, sst(0.6, 1, e)));
        }
        to(r, a);
      }
      if (bow > 0.001) {
        const r = i === 2 ? planted(L, h, S, L.mid + 0.4, gy, R0 + 0.3) : i === 3 ? [-1.78, -1.46, -3.02, -2.85] : null;
        if (r) to(r, bow);
      }
      if (lie > 0.001) {
        const wv = Math.sin(t * 5.5 + i * 1.9) * 0.3 * over,
          f0 = h ? [-0.55, -2.95, -0.3, -0.25] : [-2.15, -0.22, -3.0, -2.9],
          f1 = h ? [-1.05, -2.0, -1.35, -1.6] : [-1.6, -1.15, -2.3, -2.5];
        to(
          f0.map((x, j) => lerp(x, f1[j] + wv, over)),
          lie,
        );
      }
      if (A.hfA > 0.001 && A.hf === i) to(h ? [-0.72, -2.3, -2.35, -3.0] : [-1.42, -1.12, -2.95, -3.35], A.hfA);
      const Q = [S, 0, 0, 0, 0],
        walk = (n, r) => {
          for (let j = n; j < 4; j++) Q[j + 1] = [Q[j][0] + L.l[j] * Math.cos(r[j]), Q[j][1] + L.l[j] * Math.sin(r[j])];
        };
      walk(0, c);
      /* a swinging hoof never dips through the ground: measure its toe and heel and lift the fetlock if either is too low */
      if (lie < 0.3 && (a < 0.3 || (!h && J > 0.8))) {
        const cs = Math.cos(c[4]),
          sn = Math.sin(c[4]),
          low1 = Q[4][1] - cs * L.eh + Math.min(sn * L.toe, -sn * L.heel),
          need = gy + (st || off > 0.2 ? 0 : 0.016 * Math.sin(Math.PI * clamp(u, 0, 1)) * g) - low1;
        if (need > 0) {
          const bend = Math.max(h ? c[2] - c[1] - L.r[2] + L.r[1] : c[1] - c[2] + L.r[2] - L.r[1], 0),
            r0 = reach(L, h, S, Q[3], bend, 0.03),
            r1 = reach(L, h, S, [Q[3][0], Q[3][1] + need], bend + need * (h ? 1.5 : 2.5), 0.03);
          for (let j = 0; j < 3; j++) c[j] += r1[j] - r0[j];
          walk(0, c);
        }
      }
      T[F.b] = seg(L.a, L.b, Q[0], Q[1]);
      T[F.b + 1] = seg(L.b, L.c, Q[1], Q[2]);
      T[F.b + 2] = seg(L.c, L.p, Q[2], Q[3]);
      T[F.b + 3] = seg(L.p, L.e, Q[3], Q[4]);
      {
        const cs = Math.cos(c[4]),
          sn = Math.sin(c[4]);
        T[28 + i] = [cs, sn, Q[4][0] - cs * L.e[0] + sn * L.e[1], Q[4][1] - sn * L.e[0] - cs * L.e[1]];
      }
      w.hoof[i] = [F.x * L.x, Q[4][0]];
      w.ab[i] =
        (F.x > 0 ? 1 : -1) *
        g *
        lerp(st ? -0.05 : -0.05 + 0.1 * Math.sin(Math.PI * clamp(u, 0, 1)), h ? 0.07 * Math.sin(Math.PI * J) : 0.035, a) *
        lerp(0.5, 1, run);
      w.sy[i] = S[1];
    });
    /* place it in the world; this game's heading runs the other way round. Rolling turns about the middle of the barrel */
    const piv = (0.77 - 0.5 * lie) * Z * lie,
      tilt = M4.chain(M4.t(0, piv, 0), M4.rz(-(w.lean + (A.rol || 0) + Math.sin(t * 38) * 0.06 * shk)), M4.t(0, -piv, 0));
    const yaw = Math.PI - w.yaw,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      M = mul4(new Float32Array([cy, 0, sy, 0, 0, 1, 0, 0, -sy, 0, cy, 0, w.x, w.y - 0.01 - low, w.z, 1]), mul4(M4.rx(w.slope), tilt)),
      z = new Float32Array(16);
    const bd = w.bend + Math.sin(t * 33) * 0.1 * shk,
      nf = ap(che, ...K0.nk)[0],
      tf = ap(pel, ...K0.tl[0])[0];
    for (let i = 0; i < 32; i++) {
      if (i > 23 && i < 28) continue;
      const q = T[i];
      z.set([1, 0, 0, 0, 0, q[0], q[1], 0, 0, -q[1], q[0], 0, 0, q[3], -q[2], 1]);
      /* planar joints first, then sideways turns: head on neck, neck on chest, chest and pelvis about the spine */
      if (i === 4) turn(z, ap(T[3], ...K0.hd)[0], bd * 0.5 - A.look * 0.46);
      if (i === 3 || i === 4) turn(z, nf, bd * 0.5 - A.look * 0.46);
      if (i >= 5 && i < 8) turn(z, tf, swish * 0.5 - bd * 0.8);
      turn(z, 0, i === 1 ? 0 : i === 0 || (i >= 5 && i < 16) || i === 28 || i === 29 ? sway - bd : bd);
      if (i >= 8) {
        const n = i > 27 ? i - 28 : (i - 8) >> 2,
          e = Math.cos(w.ab[n]),
          u = Math.sin(w.ab[n]),
          x0 = FEET[n].x * K0.leg[n < 2 ? 'h' : 'f'].x,
          y0 = w.sy[n];
        for (let k = 0; k < 16; k += 4) {
          const X = z[k],
            Y = z[k + 1];
          z[k] = e * X - u * Y;
          z[k + 1] = u * X + e * Y;
        }
        z[12] += x0 - e * x0 + u * y0;
        z[13] += y0 - u * x0 - e * y0;
      }
      mul4(M, z, B, i * 16);
      for (let k = 0; k < 12; k++) B[i * 16 + k] *= Z;
      for (let r = 0; r < 3; r++) B[i * 16 + 12 + r] = M[12 + r] + (B[i * 16 + 12 + r] - M[12 + r]) * Z;
    }
    /* loose stirrups swing with the stride; loose reins lie on the withers. A rider overrides both */
    for (const n of [24, 25]) {
      const m = n < 25 ? 1 : -1,
        tp = K0.at(HUNG.x * m, -0.035, 0.76),
        sw = Math.sin(TAU * p + n) * 0.1 * g + a * 0.25;
      B.set(M4.mul(B.subarray(16, 32), M4.joint(tp[0], tp[2], -tp[1], M4.rx(sw))), n * 16);
    }
    for (const n of [26, 27]) B.set(M4.mul(B.subarray(32, 48), M4.t(0, -0.105, 0)), n * 16);
    return B;
  }
  /* everything the pose needs, at rest */
  const still = () => ({
    hf: -1,
    ph: 0.1,
    v: 0,
    fly: 0,
    big: 0,
    jp: 0,
    ja: 0,
    kf: 1,
    hgt: 0,
    ldp: 9,
    sq: 0,
    cr: 0,
    gt: 0,
    nod: 0,
    bp: 0,
    bend: 0,
    lean: 0,
    slope: 0,
    at: 0,
    st: [0, 0, 0, 0],
    hoof: [],
    ab: [0, 0, 0, 0],
    sy: [0, 0, 0, 0],
    foot: [0, 0, 0, 0],
    hit: 0,
  });
  /* where a rider sits: a frame facing forward, in metres, with its origin under the seat */
  const seatOf = (w) => {
    const K = KIND[w.kind],
      s = 1 / (WS * w.sc),
      y = K.at(0, -0.055, 0.975)[2] - SIT;
    return M4.chain(w.bones.subarray(16, 32), M4.t(0, y, 0.055), M4.s(s, s, s), M4.ry(Math.PI));
  };

  /* hang a stirrup under a boot, or a rein end from a hand. F: the rider's frame (forward +z, metres), side: +1 the rider's left */
  const hang = (w, F, what, side, at, R) => {
    const K = KIND[w.kind],
      Z = WS * w.sc,
      q = what ? K.at(-HUNG.rein[0] * side, HUNG.rein[1], HUNG.rein[2]) : K.at(-HUNG.x * side, HUNG.tread[0], HUNG.tread[1]);
    w.bones.set(
      M4.chain(F, M4.t(...at), R || M4.id(), M4.s(Z, Z, Z), M4.ry(Math.PI), M4.t(-q[0], -q[2], q[1])),
      (what ? 26 : 24) * 16 + (side > 0 ? 16 : 0),
    );
  };
  /* world position of a point given on the stock horse (sideways, forward, up), carried by two bones */
  const spot = (w, p, b0, b1 = b0, k = 0) => {
    const q = KIND[w.kind].at(p[0], p[1], p[2], b0 === 4 ? 1 : 0, (b0 > 7 && b0 < 24) || b0 > 27 ? 1 : 0, 0),
      a = M4.pt(w.bones.subarray(b0 * 16, b0 * 16 + 16), q[0], q[2], -q[1]);
    if (!k) return a;
    const b = M4.pt(w.bones.subarray(b1 * 16, b1 * 16 + 16), q[0], q[2], -q[1]);
    return [0, 1, 2].map((i) => lerp(a[i], b[i], k));
  };
  const collar = (w, i) => spot(w, MS.ring[((i % 12) + 12) % 12], 3, 2, 0.45),
    bitOf = (w, m) =>
      spot(
        w,
        MS.bit.map((x, i) => (i ? x : -x * m)),
        4,
      );
  /* the middle of each sole in the world */
  const soles = (w) => {
    const K = KIND[w.kind],
      S = K.sole || (K.sole = FEET.map((F) => K.at(F.x * LEG0[F.h ? 'h' : 'f'].x, F.h ? -0.502 : 0.385, 0.004, 0, 1, 0)));
    return S.map((q, i) => M4.pt(w.bones.subarray((28 + i) * 16, (29 + i) * 16), q[0], q[2], -q[1]));
  };
  /* half the width of the horse at the rider's calf, in metres */
  const girthOf = (w) => KIND[w.kind].at(HUNG.x, -0.03, 0.62)[0] * WS * w.sc;

  /* ───────── meshes, made as they are needed ───────── */
  function* build() {
    MS.base.lo = stockHorse(0.023, 0.0128, 0.0148);
    yield 0.3;
    MS.base.far = stockHorse(0.04, 0.026, 0.0235);
    yield 0.45;
    MS.base.hi = stockHorse(0.0165, 0.0072, 0.0098);
    yield 0.8;
    MS.tack = tackSet();
    yield 0.9;
    for (const k in KIND) {
      get(k, 'lo');
      get(k, 'far');
      get(k, 'hair');
      yield 0.95;
    }
  }
  function get(k, part) {
    const M_ = MS.kind[k] || (MS.kind[k] = {});
    if (!M_[part])
      M_[part] = part.startsWith('hair')
        ? dress(hairFor(KIND[k].B, ...part.split('|').slice(1)), KIND[k])
        : dress((MS.tack && MS.tack[part]) || MS.base[part], KIND[k]);
    return M_[part];
  }
  return {
    KIND,
    SHAPES,
    breed,
    WS,
    LAND,
    FEET,
    pose,
    gaitAt,
    gaitOf,
    still,
    seatOf,
    hang,
    girthOf,
    spot,
    soles,
    collar,
    bitOf,
    BONES: 32,
    build,
    get,
    MS,
    EYE,
    NOS,
    sst,
  };
})();
const gaitAt = HORSE.gaitAt;
