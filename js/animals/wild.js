'use strict';
/* wild.js — small animals, butterflies and leaping fish. They are made of the same smooth clay as the horses, live in the regions that suit them, and keep their distance unless you come quietly. */

/* ---------- bodies ---------- (metres, facing +z, before scaling). bone: which joint carries the part; a pair of numbers is left, right */
const EYE = [0.06, 0.045, 0.045];
const CRIT = {
  rabbit: {
    rig: [
      [-1, [0, 0.06, -0.09]],
      [0, [0, 0.1, 0]],
      [1, [0, 0.115, 0.075]],
      [2, [0.016, 0.185, 0.115]],
      [2, [-0.016, 0.185, 0.115]],
      [0, [0, 0.085, -0.075]],
      [1, [0, 0.085, 0.07]],
      [0, [0, 0.12, -0.16]],
    ],
    make(s, c) {
      const back = (p) => {
        const low = sstep(0.075, 0.045, p[1]) * sstep(0.05, 0.02, Math.abs(p[0])),
          chin = p[2] > 0.11 && p[1] < 0.145 ? 1 : 0;
        return mix3(mix3(c.a, c.b, clamp(low + chin, 0, 1) * 0.85), c.d, sstep(0.15, 0.19, p[1]) * 0.15);
      };
      s.sdf(
        [
          { a: [0, 0.108, -0.09], b: [0, 0.103, -0.03], r0: 0.08, r1: 0.076, bone: 0, k: 0.05 },
          { a: [0, 0.102, -0.005], b: [0, 0.108, 0.065], r0: 0.068, r1: 0.052, bone: 1, k: 0.05 },
          { a: [0, 0.118, 0.072], b: [0, 0.148, 0.105], r0: 0.044, r1: 0.04, bone: 2, k: 0.04 },
          { a: [0, 0.166, 0.118], b: [0, 0.155, 0.162], r0: 0.043, r1: 0.027, bone: 2, k: 0.03 },
          { mir: 1, a: [0.054, 0.078, -0.072], b: [0.06, 0.06, -0.036], r0: 0.05, r1: 0.038, bone: 5, k: 0.025 },
          { mir: 1, a: [0.06, 0.018, -0.08], b: [0.062, 0.016, 0.008], r0: 0.018, r1: 0.015, bone: 5, k: 0.02 },
          { mir: 1, a: [0.03, 0.075, 0.07], b: [0.031, 0.016, 0.086], r0: 0.021, r1: 0.015, bone: 6, k: 0.02 },
        ],
        [-0.13, -0.01, -0.19],
        [0.13, 0.22, 0.21],
        0.0155,
        0,
        back,
      );
      s.sdf(
        [
          {
            mir: 1,
            a: [0.017, 0.185, 0.112],
            b: [0.03, 0.25 * (c.ear || 1) + 0.19 * (1 - (c.ear || 1)), 0.098],
            r0: 0.015,
            r1: 0.019,
            sx: 0.75,
            bone: [3, 4],
            k: 0.01,
          },
          {
            mir: 1,
            a: [0.03, 0.25 * (c.ear || 1) + 0.19 * (1 - (c.ear || 1)), 0.098],
            b: [0.036, 0.318 * (c.ear || 1) + 0.19 * (1 - (c.ear || 1)), 0.078],
            r0: 0.019,
            r1: 0.009,
            sx: 0.75,
            bone: [3, 4],
            k: 0.01,
          },
        ],
        [-0.09, 0.16, 0.03],
        [0.09, 0.22 + 0.22 * (c.ear || 1), 0.15],
        0.0115,
        0,
        (p) => (p[1] > 0.295 * (c.ear || 1) && c.tip ? c.tip : p[2] > 0.098 - (p[1] - 0.19) * 0.16 + 0.006 ? c.pink : c.a),
      );
      s.ball([0, 0.125, -0.178], [0.032, 0.034, 0.03], [[7, 1]], 0, c.tail || c.b, 1);
      for (const m of [1, -1]) s.ball([0.036 * m, 0.176, 0.134], [0.0085, 0.0125, 0.011], [[2, 1]], 3, EYE, 2);
      s.ball([0, 0.164, 0.187], [0.008, 0.006, 0.005], [[2, 1]], 0, c.nose || [0.85, 0.55, 0.52], 1);
    },
  },
  fox: {
    rig: [
      [-1, [0, 0.3, -0.12]],
      [0, [0, 0.31, 0.02]],
      [1, [0, 0.35, 0.17]],
      [1, [0.045, 0.28, 0.13]],
      [1, [-0.045, 0.28, 0.13]],
      [3, [0.045, 0.155, 0.125]],
      [4, [-0.045, 0.155, 0.125]],
      [0, [0.048, 0.29, -0.15]],
      [0, [-0.048, 0.29, -0.15]],
      [7, [0.05, 0.175, -0.14]],
      [8, [-0.05, 0.175, -0.14]],
      [2, [0.04, 0.49, 0.245]],
      [2, [-0.04, 0.49, 0.245]],
      [0, [0, 0.32, -0.2]],
      [13, [0, 0.27, -0.36]],
    ],
    make(s, c) {
      const e = c.ear || 1,
        B = c.fluff || 1,
        coat = (p) => {
          const leg = p[1] < 0.17 && p[2] > -0.24 ? sstep(0.19, 0.13, p[1]) : 0,
            white = Math.max(
              p[2] > 0.13 && p[1] < 0.4 ? sstep(0.4, 0.34, p[1]) * sstep(0.075, 0.045, Math.abs(p[0])) : 0,
              p[2] > 0.29 && p[1] < 0.425 ? 1 : 0,
              p[2] > 0.2 && p[1] > 0.39 && p[1] < 0.435 && Math.abs(p[0]) > 0.045 ? 0.8 : 0,
            );
          return mix3(mix3(c.a, c.b, white), c.leg || c.a, leg * (1 - white * 0.4));
        };
      s.sdf(
        [
          { a: [0, 0.3, -0.17], b: [0, 0.31, -0.03], r0: 0.073 * B, r1: 0.07 * B, bone: 0, k: 0.05 },
          { a: [0, 0.305, 0.0], b: [0, 0.31, 0.125], r0: 0.074 * B, r1: 0.078 * B, bone: 1, k: 0.05 },
          { a: [0, 0.275, 0.15], b: [0, 0.345, 0.19], r0: 0.06 * B, r1: 0.062 * B, bone: 1, k: 0.05 },
          { a: [0, 0.35, 0.18], b: [0, 0.425, 0.235], r0: 0.056 * B, r1: 0.05 * B, bone: 2, k: 0.05 },
          { a: [0, 0.447, 0.25], b: [0, 0.437, 0.295], r0: 0.06, r1: 0.046, bone: 2, k: 0.04 },
          { mir: 1, a: [0.03, 0.428, 0.255], b: [0.042, 0.418, 0.245], r0: 0.036, r1: 0.028, bone: 2, k: 0.04 },
          { a: [0, 0.424, 0.31], b: [0, 0.41, 0.388 - (B - 1) * 0.12], r0: 0.029, r1: 0.0145, bone: 2, k: 0.035 },
          { mir: 1, a: [0.045, 0.285, 0.13], b: [0.045, 0.155, 0.125], r0: 0.036, r1: 0.0215, bone: [3, 4], k: 0.03 },
          { mir: 1, a: [0.045, 0.155, 0.125], b: [0.045, 0.03, 0.128], r0: 0.02, r1: 0.0155, bone: [5, 6], k: 0.02 },
          { mir: 1, a: [0.045, 0.02, 0.13], b: [0.045, 0.017, 0.155], r0: 0.0195, r1: 0.0165, bone: [5, 6], k: 0.015 },
          { mir: 1, a: [0.048, 0.29, -0.165], b: [0.05, 0.18, -0.138], r0: 0.052, r1: 0.028, bone: [7, 8], k: 0.035 },
          { mir: 1, a: [0.05, 0.18, -0.138], b: [0.05, 0.098, -0.198], r0: 0.024, r1: 0.017, bone: [9, 10], k: 0.02 },
          { mir: 1, a: [0.05, 0.098, -0.198], b: [0.05, 0.026, -0.182], r0: 0.0165, r1: 0.0155, bone: [9, 10], k: 0.015 },
          { mir: 1, a: [0.05, 0.019, -0.178], b: [0.05, 0.017, -0.152], r0: 0.019, r1: 0.0165, bone: [9, 10], k: 0.015 },
        ],
        [-0.13, -0.01, -0.27],
        [0.13, 0.53, 0.42],
        0.0182,
        0,
        coat,
      );
      s.sdf(
        [
          {
            mir: 1,
            a: [0.04, 0.487, 0.245],
            b: [0.04 + 0.016 * e, 0.487 + 0.078 * e, 0.238],
            r0: 0.0275 * (e > 1 ? 1.5 : 1),
            r1: e < 1 ? 0.013 : e > 1 ? 0.01 : 0.0055,
            sx: 0.85,
            bone: [11, 12],
            k: 0.01,
          },
        ],
        [-0.15, 0.44, 0.19],
        [0.15, 0.52 + 0.12 * e, 0.29],
        0.0125,
        0,
        (p) => (p[2] > 0.251 ? c.b : p[1] > 0.487 + 0.035 * e ? c.tip || c.leg || c.a : c.a),
      );
      s.sdf(
        [
          { a: [0, 0.318, -0.225], b: [0, 0.268, -0.36], r0: 0.03, r1: 0.056 * B, bone: 13, k: 0.05 },
          { a: [0, 0.268, -0.36], b: [0, 0.238, -0.5], r0: 0.058 * B, r1: 0.05 * B, bone: 14, k: 0.05 },
          { a: [0, 0.238, -0.5], b: [0, 0.24, -0.6], r0: 0.046, r1: 0.01, bone: 14, k: 0.04 },
        ],
        [-0.09, 0.15, -0.64],
        [0.09, 0.37, -0.18],
        0.018,
        0,
        (p) => mix3(c.a, c.b, sstep(-0.5, -0.53, p[2])),
      );
      for (const m of [1, -1]) s.ball([0.0415 * m, 0.455, 0.303], [0.0105, 0.0135, 0.012], [[2, 1]], 3, c.eye || EYE, 2);
      s.ball([0, 0.414, 0.402 - (B - 1) * 0.12], [0.0115, 0.0095, 0.0095], [[2, 1]], 0, [0.1, 0.08, 0.09], 1);
    },
  },
  squirrel: {
    rig: [
      [-1, [0, 0.05, -0.05]],
      [0, [0, 0.075, 0.015]],
      [1, [0, 0.105, 0.055]],
      [0, [0, 0.055, -0.045]],
      [1, [0, 0.07, 0.05]],
      [0, [0, 0.075, -0.085]],
      [5, [0, 0.155, -0.14]],
    ],
    make(s, c) {
      const coat = (p) =>
        mix3(
          c.a,
          c.b,
          Math.max(
            sstep(0.055, 0.035, p[1]) * sstep(0.035, 0.018, Math.abs(p[0])),
            p[2] > 0.045 && p[1] < 0.1 && Math.abs(p[0]) < 0.022 ? 1 : 0,
          ),
        );
      s.sdf(
        [
          { a: [0, 0.072, -0.05], b: [0, 0.078, 0], r0: 0.049, r1: 0.044, bone: 0, k: 0.03 },
          { a: [0, 0.08, 0.015], b: [0, 0.092, 0.05], r0: 0.041, r1: 0.034, bone: 1, k: 0.03 },
          { a: [0, 0.125, 0.07], b: [0, 0.119, 0.1], r0: 0.032, r1: 0.0175, bone: 2, k: 0.025 },
          { mir: 1, a: [0.016, 0.15, 0.064], b: [0.022, 0.18, 0.058], r0: 0.0095, r1: 0.004, bone: 2, k: 0.008 },
          { mir: 1, a: [0.034, 0.054, -0.045], b: [0.038, 0.04, -0.018], r0: 0.031, r1: 0.022, bone: 3, k: 0.015 },
          { mir: 1, a: [0.038, 0.011, -0.045], b: [0.038, 0.01, 0.005], r0: 0.011, r1: 0.0095, bone: 3, k: 0.012 },
          { mir: 1, a: [0.021, 0.07, 0.052], b: [0.022, 0.011, 0.064], r0: 0.0135, r1: 0.0095, bone: 4, k: 0.012 },
        ],
        [-0.08, -0.01, -0.11],
        [0.08, 0.2, 0.13],
        0.0105,
        0,
        coat,
      );
      s.sdf(
        [
          { a: [0, 0.07, -0.09], b: [0, 0.145, -0.145], r0: 0.024, r1: 0.042, bone: 5, k: 0.04 },
          { a: [0, 0.15, -0.146], b: [0, 0.235, -0.128], r0: 0.044, r1: 0.043, bone: 6, k: 0.04 },
          { a: [0, 0.235, -0.128], b: [0, 0.258, -0.088], r0: 0.04, r1: 0.018, bone: 6, k: 0.03 },
        ],
        [-0.06, 0.03, -0.21],
        [0.06, 0.3, -0.05],
        0.014,
        0,
        (p) => mix3(c.a, c.c || c.b, sstep(0.022, 0.046, Math.hypot(p[0], (p[2] + 0.135) * 0.9)) * 0.55),
      );
      for (const m of [1, -1]) s.ball([0.0235 * m, 0.132, 0.088], [0.0062, 0.008, 0.0075], [[2, 1]], 3, EYE, 2);
      s.ball([0, 0.119, 0.119], 0.0045, [[2, 1]], 0, [0.25, 0.15, 0.14], 1);
    },
  },
  marmot: {
    rig: [
      [-1, [0, 0.06, -0.12]],
      [0, [0, 0.13, 0.02]],
      [1, [0, 0.165, 0.105]],
      [0, [0, 0.08, -0.1]],
      [1, [0, 0.1, 0.085]],
      [0, [0, 0.11, -0.18]],
    ],
    make(s, c) {
      s.sdf(
        [
          { a: [0, 0.13, -0.105], b: [0, 0.132, 0.005], r0: 0.102, r1: 0.09, bone: 0, k: 0.06 },
          { a: [0, 0.13, 0.03], b: [0, 0.145, 0.09], r0: 0.08, r1: 0.064, bone: 1, k: 0.05 },
          { a: [0, 0.195, 0.13], b: [0, 0.18, 0.18], r0: 0.056, r1: 0.036, bone: 2, k: 0.04 },
          { mir: 1, a: [0.04, 0.238, 0.115], b: [0.046, 0.246, 0.112], r0: 0.014, r1: 0.01, bone: 2, k: 0.01 },
          { mir: 1, a: [0.06, 0.08, -0.1], b: [0.066, 0.024, -0.085], r0: 0.048, r1: 0.026, bone: 3, k: 0.03 },
          { mir: 1, a: [0.066, 0.018, -0.095], b: [0.066, 0.016, -0.04], r0: 0.02, r1: 0.017, bone: 3, k: 0.02 },
          { mir: 1, a: [0.044, 0.1, 0.085], b: [0.046, 0.024, 0.1], r0: 0.031, r1: 0.02, bone: 4, k: 0.02 },
          { mir: 1, a: [0.046, 0.018, 0.102], b: [0.046, 0.016, 0.122], r0: 0.018, r1: 0.015, bone: 4, k: 0.015 },
          { a: [0, 0.105, -0.2], b: [0, 0.08, -0.3], r0: 0.034, r1: 0.024, bone: 5, k: 0.03 },
        ],
        [-0.14, -0.01, -0.35],
        [0.14, 0.29, 0.25],
        0.018,
        0,
        (p) => {
          const f = p[2] > 0.165 ? (p[1] < 0.19 ? c.b : c.d) : p[2] < -0.23 ? c.d : c.a;
          return mix3(f, c.b, p[1] < 0.09 && Math.abs(p[0]) < 0.05 ? 0.6 : 0);
        },
      );
      for (const m of [1, -1]) s.ball([0.04 * m, 0.205, 0.165], [0.008, 0.01, 0.0095], [[2, 1]], 3, EYE, 2);
      s.ball([0, 0.186, 0.214], [0.01, 0.008, 0.007], [[2, 1]], 0, [0.12, 0.09, 0.09], 1);
    },
  },
  hedgehog: {
    rig: [
      [-1, [0, 0.05, -0.02]],
      [0, [0, 0.055, 0.055]],
      [0, [0, 0.03, 0]],
    ],
    make(s, c) {
      s.sdf(
        [
          { a: [0, 0.066, -0.05], b: [0, 0.07, 0.02], r0: 0.064, r1: 0.058, bone: 0, k: 0.04 },
          { a: [0, 0.052, 0.06], b: [0, 0.045, 0.09], r0: 0.036, r1: 0.024, bone: 1, k: 0.03 },
          { a: [0, 0.043, 0.1], b: [0, 0.044, 0.126], r0: 0.015, r1: 0.009, bone: 1, k: 0.02 },
          { mir: 1, a: [0.03, 0.076, 0.066], b: [0.034, 0.082, 0.062], r0: 0.012, r1: 0.009, bone: 1, k: 0.008 },
          { mir: 1, a: [0.036, 0.026, 0.035], b: [0.038, 0.01, 0.04], r0: 0.014, r1: 0.01, bone: 2, k: 0.01 },
          { mir: 1, a: [0.04, 0.026, -0.055], b: [0.042, 0.01, -0.05], r0: 0.015, r1: 0.011, bone: 2, k: 0.01 },
        ],
        [-0.09, -0.01, -0.13],
        [0.09, 0.15, 0.15],
        0.0095,
        0,
        (p) => (p[2] > 0.055 ? c.b : p[1] < 0.035 ? c.b : c.a),
      );
      const r = rng(77);
      for (let i = 0; i < 170; i++) {
        const y = 1 - ((i + 0.5) / 170) * 1.25,
          a = i * 2.39996,
          h = Math.sqrt(Math.max(0, 1 - y * y)),
          d = [Math.cos(a) * h, y, Math.sin(a) * h],
          q = [d[0] * 0.058, 0.068 + d[1] * 0.058, -0.016 + d[2] * 0.092];
        if (q[2] > 0.055 && y < 0.62) continue;
        const L = 0.03 + r() * 0.012,
          n = V3.norm([d[0] + (r() - 0.5) * 0.35, d[1] + 0.15, d[2] - 0.45]),
          u = V3.norm(V3.cross(n, [0.3, 1, 0.2])),
          w = V3.cross(n, u),
          I = s.v.length;
        for (let k = 0; k < 3; k++) {
          const t = (k / 3) * TAU,
            e = V3.add(V3.mul(u, Math.cos(t)), V3.mul(w, Math.sin(t)));
          s.vert(V3.add(q, V3.mul(e, 0.0062)), V3.norm(V3.add(d, V3.mul(e, 0.5))), [[0, 1]], 0, c.d);
        }
        s.vert(V3.add(q, V3.mul(n, L)), d, [[0, 1]], 0, c.t);
        for (let k = 0; k < 3; k++) s.i.push(I + k, I + ((k + 1) % 3), I + 3);
      }
      for (const m of [1, -1]) s.ball([0.0195 * m, 0.056, 0.096], 0.0058, [[1, 1]], 3, EYE, 2);
      s.ball([0, 0.046, 0.136], 0.0068, [[1, 1]], 0, [0.1, 0.08, 0.08], 1);
    },
  },
  duck: {
    rig: [
      [-1, [0, 0.06, 0]],
      [0, [0, 0.105, 0.095]],
      [0, [0.066, 0.115, 0.06]],
      [0, [-0.066, 0.115, 0.06]],
      [0, [0, 0.1, -0.15]],
    ],
    make(s, c) {
      s.sdf(
        [
          { a: [0, 0.068, -0.1], b: [0, 0.078, 0.05], r0: 0.07, r1: 0.072, sx: 1.12, bone: 0, k: 0.05 },
          { a: [0, 0.08, 0.085], b: [0, 0.095, 0.1], r0: 0.06, r1: 0.05, bone: 0, k: 0.04 },
          { a: [0, 0.1, -0.165], b: [0, 0.138, -0.225], r0: 0.036, r1: 0.01, sx: 1.4, bone: 4, k: 0.04 },
        ],
        [-0.13, -0.02, -0.25],
        [0.13, 0.17, 0.18],
        0.0155,
        0,
        (p) => (p[2] > 0.055 ? c.br : p[2] < -0.155 ? c.tl : p[1] < 0.06 ? c.b : c.a),
      );
      s.sdf(
        [
          { a: [0, 0.11, 0.105], b: [0, 0.195, 0.122], r0: 0.036, r1: 0.029, bone: 1, k: 0.03 },
          { a: [0, 0.218, 0.13], b: [0, 0.222, 0.145], r0: 0.038, r1: 0.034, bone: 1, k: 0.03 },
        ],
        [-0.06, 0.07, 0.05],
        [0.06, 0.28, 0.2],
        0.0125,
        0,
        (p) => (c.ring && p[1] < 0.15 && p[1] > 0.128 ? c.ring : p[1] <= 0.128 ? c.br : c.h),
      );
      s.sdf(
        [{ a: [0, 0.214, 0.172], b: [0, 0.207, 0.218], r0: 0.015, r1: 0.0105, sx: 1.7, bone: 1, k: 0.01 }],
        [-0.04, 0.18, 0.15],
        [0.04, 0.24, 0.24],
        0.008,
        0,
        c.bill,
      );
      for (const m of [1, -1]) {
        s.sdf(
          [{ a: [0.07 * m, 0.1, 0.05], b: [0.062 * m, 0.112, -0.13], r0: 0.034, r1: 0.01, sx: 0.55, bone: m > 0 ? 2 : 3, k: 0.02 }],
          [m > 0 ? 0.03 : -0.11, 0.04, -0.17],
          [m > 0 ? 0.11 : -0.03, 0.16, 0.11],
          0.011,
          0,
          (p) => (p[2] < -0.045 && p[2] > -0.085 && p[1] < 0.108 ? c.sp : c.w),
        );
        s.ball([0.0315 * m, 0.228, 0.152], [0.0055, 0.0068, 0.0065], [[1, 1]], 3, EYE, 2);
      }
    },
  },
  frog: {
    rig: [
      [-1, [0, 0.02, -0.03]],
      [0, [0, 0.03, -0.03]],
      [0, [0, 0.035, 0.03]],
    ],
    make(s, c) {
      s.sdf(
        [
          { a: [0, 0.036, -0.034], b: [0, 0.044, 0.022], r0: 0.032, r1: 0.031, sx: 1.12, bone: 0, k: 0.03 },
          { a: [0, 0.046, 0.04], b: [0, 0.043, 0.052], r0: 0.028, r1: 0.021, sx: 1.25, bone: 0, k: 0.02 },
          { mir: 1, a: [0.018, 0.068, 0.04], b: [0.019, 0.071, 0.042], r0: 0.0115, r1: 0.0105, bone: 0, k: 0.008 },
          { mir: 1, a: [0.03, 0.03, -0.04], b: [0.052, 0.024, -0.01], r0: 0.018, r1: 0.012, bone: 1, k: 0.012 },
          { mir: 1, a: [0.052, 0.022, -0.01], b: [0.044, 0.01, -0.048], r0: 0.01, r1: 0.007, bone: 1, k: 0.01 },
          { mir: 1, a: [0.044, 0.008, -0.048], b: [0.06, 0.006, -0.02], r0: 0.0075, r1: 0.0085, bone: 1, k: 0.01 },
          { mir: 1, a: [0.026, 0.034, 0.032], b: [0.036, 0.01, 0.044], r0: 0.0095, r1: 0.0075, bone: 2, k: 0.01 },
        ],
        [-0.09, -0.005, -0.08],
        [0.09, 0.09, 0.085],
        0.0088,
        0,
        (p) => (p[1] < 0.032 ? c.b : Math.abs(p[0]) < 0.006 || noise2(p[0] * 60, p[2] * 60) > 0.28 ? c.d : c.a),
      );
      for (const m of [1, -1]) s.ball([0.0235 * m, 0.0725, 0.0475], [0.0062, 0.007, 0.0068], [[0, 1]], 3, [0.1, 0.08, 0.03], 2);
    },
  },
  finch: {
    rig: [
      [-1, [0, 0.045, 0]],
      [0, [0, 0.085, 0.035]],
      [0, [0, 0.065, -0.045]],
      [0, [0, 0.03, 0]],
    ],
    make(s, c) {
      s.sdf(
        [
          { a: [0, 0.06, -0.022], b: [0, 0.07, 0.022], r0: 0.032, r1: 0.03, bone: 0, k: 0.02 },
          { a: [0, 0.104, 0.04], b: [0, 0.103, 0.046], r0: 0.0265, r1: 0.0245, bone: 1, k: 0.02 },
          { mir: 1, a: [0.028, 0.072, 0.012], b: [0.022, 0.062, -0.056], r0: 0.0125, r1: 0.005, bone: 0, k: 0.006 },
          { a: [0, 0.062, -0.048], b: [0, 0.068, -0.112], r0: 0.011, r1: 0.0085, sx: 1.7, bone: 2, k: 0.012 },
        ],
        [-0.06, 0.015, -0.13],
        [0.06, 0.14, 0.085],
        0.0082,
        0,
        (p) =>
          p[2] < -0.05
            ? c.w
            : Math.abs(p[0]) > 0.0225 && p[2] < 0.025 && p[1] < 0.086
              ? p[2] < -0.012 && c.bar && p[1] > 0.066
                ? c.bar
                : c.w
              : p[1] > 0.092
                ? p[1] > 0.104 || !c.face
                  ? c.h
                  : c.face
                : p[2] > 0.006 && p[1] < 0.086
                  ? c.br
                  : c.a,
      );
      s.tube(
        [
          { c: [0, 0.101, 0.066], r: [0.0065, 0.006], w: [[1, 1]] },
          { c: [0, 0.099, 0.086], r: [0.0012, 0.0012], w: [[1, 1]] },
        ],
        6,
        0,
        c.bill || [0.95, 0.68, 0.25],
      );
      for (const m of [1, -1]) {
        s.ball([0.0195 * m, 0.108, 0.056], 0.0045, [[1, 1]], 3, EYE, 1);
        s.tube(
          [
            { c: [0.012 * m, 0.034, 0.004], r: [0.0028, 0.0028], w: [[3, 1]] },
            { c: [0.013 * m, 0.002, 0.008], r: [0.0024, 0.0024], w: [[3, 1]] },
          ],
          4,
          0,
          [0.55, 0.36, 0.22],
        );
      }
    },
  },
};
/* coats. Each is one animal you can meet */
const COAT = {
  rabbit: ['rabbit', { a: [0.62, 0.47, 0.33], b: [0.95, 0.91, 0.84], d: [0.45, 0.34, 0.25], pink: [0.86, 0.62, 0.56] }],
  greyrabbit: ['rabbit', { a: [0.52, 0.5, 0.48], b: [0.93, 0.92, 0.9], d: [0.36, 0.35, 0.34], pink: [0.84, 0.64, 0.62] }],
  snowhare: [
    'rabbit',
    { a: [0.95, 0.96, 0.98], b: [1, 1, 1], d: [0.88, 0.9, 0.94], pink: [0.93, 0.8, 0.8], tip: [0.2, 0.18, 0.19], ear: 1.08 },
  ],
  jack: [
    'rabbit',
    { a: [0.8, 0.65, 0.46], b: [0.97, 0.92, 0.82], d: [0.6, 0.47, 0.32], pink: [0.93, 0.68, 0.56], tip: [0.24, 0.19, 0.16], ear: 1.42 },
  ],
  fox: ['fox', { a: [0.86, 0.42, 0.16], b: [0.97, 0.94, 0.88], leg: [0.17, 0.12, 0.11] }],
  arcticfox: [
    'fox',
    {
      a: [0.92, 0.94, 0.97],
      b: [1, 1, 1],
      leg: [0.86, 0.89, 0.94],
      tip: [0.82, 0.85, 0.91],
      eye: [0.2, 0.13, 0.06],
      ear: 0.72,
      fluff: 1.17,
    },
  ],
  fennec: ['fox', { a: [0.92, 0.76, 0.53], b: [1, 0.96, 0.88], leg: [0.9, 0.74, 0.54], tip: [0.8, 0.62, 0.42], ear: 1.75 }],
  squirrel: ['squirrel', { a: [0.74, 0.35, 0.16], b: [0.97, 0.92, 0.82], c: [0.9, 0.56, 0.3] }],
  greysquirrel: ['squirrel', { a: [0.52, 0.5, 0.49], b: [0.94, 0.93, 0.91], c: [0.78, 0.77, 0.76] }],
  marmot: ['marmot', { a: [0.66, 0.5, 0.33], b: [0.93, 0.86, 0.72], d: [0.38, 0.28, 0.2] }],
  hedgehog: ['hedgehog', { a: [0.42, 0.32, 0.24], b: [0.82, 0.68, 0.52], d: [0.36, 0.27, 0.2], t: [0.92, 0.84, 0.68] }],
  drake: [
    'duck',
    {
      a: [0.74, 0.74, 0.72],
      b: [0.92, 0.91, 0.88],
      br: [0.46, 0.27, 0.19],
      h: [0.1, 0.4, 0.27],
      ring: [0.97, 0.97, 0.95],
      bill: [0.95, 0.78, 0.25],
      w: [0.6, 0.55, 0.5],
      sp: [0.25, 0.38, 0.8],
      tl: [0.16, 0.15, 0.17],
    },
  ],
  hen: [
    'duck',
    {
      a: [0.66, 0.5, 0.35],
      b: [0.84, 0.72, 0.55],
      br: [0.6, 0.44, 0.3],
      h: [0.62, 0.47, 0.33],
      bill: [0.86, 0.56, 0.28],
      w: [0.52, 0.39, 0.28],
      sp: [0.25, 0.38, 0.8],
      tl: [0.7, 0.56, 0.41],
    },
  ],
  duckling: [
    'duck',
    {
      a: [0.95, 0.82, 0.34],
      b: [0.98, 0.9, 0.55],
      br: [0.97, 0.86, 0.4],
      h: [0.95, 0.82, 0.34],
      bill: [0.9, 0.55, 0.25],
      w: [0.7, 0.55, 0.26],
      sp: [0.7, 0.55, 0.26],
      tl: [0.62, 0.48, 0.24],
    },
  ],
  frog: ['frog', { a: [0.38, 0.66, 0.24], b: [0.9, 0.92, 0.66], d: [0.24, 0.46, 0.18] }],
  robin: ['finch', { a: [0.52, 0.42, 0.33], w: [0.45, 0.36, 0.28], br: [0.92, 0.42, 0.18], h: [0.5, 0.4, 0.32], face: [0.92, 0.42, 0.18] }],
  bluebird: ['finch', { a: [0.26, 0.46, 0.86], w: [0.18, 0.34, 0.72], br: [0.93, 0.56, 0.32], h: [0.28, 0.5, 0.9] }],
  goldfinch: [
    'finch',
    {
      a: [0.96, 0.8, 0.2],
      w: [0.14, 0.13, 0.14],
      bar: [0.97, 0.95, 0.88],
      br: [0.98, 0.84, 0.28],
      h: [0.16, 0.14, 0.15],
      face: [0.96, 0.8, 0.2],
    },
  ],
  sparrow: [
    'finch',
    { a: [0.6, 0.45, 0.31], w: [0.44, 0.32, 0.23], bar: [0.9, 0.84, 0.72], br: [0.88, 0.82, 0.72], h: [0.55, 0.36, 0.24] },
  ],
  bunting: [
    'finch',
    { a: [0.96, 0.97, 0.99], w: [0.18, 0.17, 0.19], bar: [1, 1, 1], br: [0.99, 0.99, 1], h: [0.97, 0.97, 0.99], bill: [0.92, 0.62, 0.28] },
  ],
  cardinal: [
    'finch',
    {
      a: [0.84, 0.16, 0.13],
      w: [0.6, 0.12, 0.11],
      br: [0.9, 0.22, 0.16],
      h: [0.86, 0.17, 0.13],
      face: [0.15, 0.1, 0.1],
      bill: [0.97, 0.6, 0.25],
    },
  ],
};
let FAU = {};
/* each has a finer body for close by and a plainer one (.far) for the distance */
function critterMesh(n) {
  if (!FAU[n]) {
    const [k, c] = COAT[n],
      mk = (q) => {
        const s = new Skin(),
          f = s.sdf;
        s.sdf = (P, a, b, cell, m, col) => f.call(s, P, a, b, cell * q, m, col);
        CRIT[k].make(s, c);
        return s.build();
      };
    FAU[n] = mk(1);
    FAU[n].far = mk(1.75);
  }
  return FAU[n];
}
/* built one by one while the title is up, so nothing stutters later */
let wildN = 0;
const wildTick = () => {
  if (++wildN % 4) return;
  const n = Object.keys(COAT).find((k) => !FAU[k]);
  if (n) critterMesh(n);
};

/* ---------- moving them ---------- */
const JR = new Float32Array(16 * 3);
/* turn every joint by JR and hang the parts from one another */
function jointUp(rig, root, out) {
  rig.forEach(([p, at], i) => {
    const x = JR[i * 3],
      y = JR[i * 3 + 1],
      z = JR[i * 3 + 2];
    let R = M4.rx(x);
    if (y) R = M4.mul(M4.ry(y), R);
    if (z) R = M4.mul(R, M4.rz(z));
    const m = M4.mul(p < 0 ? root : out.subarray(p * 16, p * 16 + 16), M4.joint(at[0], at[1], at[2], R));
    out.set(m, i * 16);
  });
  return out;
}
const turnJ = (i, x, y = 0, z = 0) => {
  JR[i * 3] = x;
  JR[i * 3 + 1] = y;
  JR[i * 3 + 2] = z;
};
/* o.go: 0 still to 1 moving; o.ph: through a stride; o.up: sitting tall; o.dn: nose to the ground; o.lk: head turned */
const hopArc = (ph) => {
  const u = clamp((ph - 0.14) / 0.62, 0, 1);
  return [u, 4 * u * (1 - u)];
};
const POSES = {
  rabbit(o, big) {
    const g = o.go,
      [u, y] = hopArc(o.ph),
      air = u > 0 && u < 1 ? 1 : 0,
      w = Math.sin(o.t * 9) * o.dn,
      tw = Math.max(0, Math.sin(o.t * 1.7 + o.sd * 9) - 0.9) * 6,
      st = o.up;
    turnJ(0, -1.02 * st + g * (air ? lerp(-0.34, 0.4, u) : 0.06));
    turnJ(1, 0.22 * st + g * (air ? lerp(-0.2, 0.3, u) : 0.12) + 0.2 * o.dn);
    turnJ(2, 0.62 * st + 0.62 * o.dn + 0.05 * w - g * 0.1, o.lk * 0.8);
    const ea = 0.85 * g * o.run + 0.35 * o.dn - 0.1 * st;
    turnJ(3, -ea, 0, -0.12 * tw - 0.1 * st);
    turnJ(4, -ea, 0, 0.1 * st + 0.3 * Math.max(0, Math.sin(o.t * 1.1 + o.sd * 5) - 0.93) * 8);
    turnJ(5, 1.02 * st + g * (air ? lerp(1.15, -0.85, sstep(0, 0.85, u)) : -0.25));
    turnJ(6, (-0.55 + 0.18 * Math.sin(o.t * 11) * (o.wash || 0)) * st + g * (air ? lerp(0.75, -0.95, sstep(0.1, 0.8, u)) : 0.15));
    turnJ(7, -0.3 * g);
    return y * g * big;
  },
  squirrel(o, big) {
    const g = o.go,
      [u, y] = hopArc(o.ph),
      air = u > 0 && u < 1 ? 1 : 0,
      st = o.up,
      nib = Math.sin(o.t * 24) * (Math.sin(o.t * 2.1) > -0.2 ? 1 : 0) * st;
    turnJ(0, -0.92 * st + g * (air ? lerp(-0.34, 0.4, u) : 0.05));
    turnJ(1, 0.2 * st + g * (air ? lerp(-0.25, 0.35, u) : 0.1) + 0.3 * o.dn);
    turnJ(2, 0.55 * st + 0.55 * o.dn + nib * 0.05, o.lk);
    turnJ(3, 0.92 * st + g * (air ? lerp(1.2, -0.9, sstep(0, 0.85, u)) : -0.2));
    turnJ(4, -1.05 * st + nib * 0.1 + g * (air ? lerp(0.8, -1.0, sstep(0.1, 0.8, u)) : 0.1));
    turnJ(5, 0.7 * st - 0.75 * g * o.run + 0.06 * Math.sin(o.t * 3));
    turnJ(6, 0.1 * st - 0.55 * g * o.run + 0.1 * Math.sin(o.t * 3 - 0.8) + (o.flick || 0) * Math.sin(o.t * 26) * 0.4);
    return y * g * big;
  },
  marmot(o, big) {
    const g = o.go,
      s = Math.sin(o.ph * TAU),
      st = o.up;
    turnJ(0, -1.16 * st + g * s * 0.1);
    turnJ(1, 0.12 * st - g * s * 0.14 + 0.16 * o.dn);
    turnJ(2, 0.8 * st + 0.42 * o.dn + 0.05 * Math.sin(o.t * 8) * o.dn, o.lk);
    turnJ(3, 1.16 * st + g * s * 0.75);
    turnJ(4, -0.55 * st - g * s * 0.8);
    turnJ(5, -0.35 * st - 0.3 * g + 0.15 * Math.sin(o.t * 2));
    return Math.max(0, s) * g * big * 0.5;
  },
  hedgehog(o) {
    const g = o.go,
      s = Math.sin(o.ph * TAU),
      b = o.up;
    turnJ(0, 0.1 * b, 0, s * 0.05 * g);
    turnJ(1, 1.15 * b + 0.2 * o.dn + 0.06 * Math.sin(o.t * 7) * (1 - b), o.lk * 0.5 * (1 - b));
    turnJ(2, s * 0.5 * g);
    return -0.012 * b;
  },
  duck(o) {
    const g = o.go,
      s = Math.sin(o.ph * TAU),
      d = o.dn,
      a = o.up;
    turnJ(0, 1.35 * d - 0.16 * a, 0, s * 0.05 * g);
    turnJ(1, 0.35 * d - 0.1 * a + 0.1 * g * Math.sin(o.ph * TAU * 2), o.lk * (1 - d));
    const f = a > 0.05 ? Math.sin(o.t * 26) * 0.9 * a : 0;
    turnJ(2, 0, 0.9 * a, 0.25 * a + f);
    turnJ(3, 0, -0.9 * a, -0.25 * a - f);
    turnJ(4, 0, Math.sin(o.t * 9) * 0.3 * Math.max(0, Math.sin(o.t * 0.7 + o.sd * 7) - 0.8) * 5);
    return -0.02 * d;
  },
  frog(o, big) {
    const [u, y] = hopArc(o.ph),
      g = o.go,
      air = u > 0 && u < 1 ? 1 : 0;
    turnJ(0, g * (air ? lerp(-0.55, 0.45, u) : 0) - 0.1 - 0.03 * Math.sin(o.t * 6));
    turnJ(1, g * (air ? 1.35 * (1 - u * 0.8) : 0));
    turnJ(2, g * (air ? -0.8 : 0));
    return y * g * big;
  },
  finch(o, big) {
    const [u, y] = hopArc(o.ph),
      g = o.go,
      d = o.dn;
    turnJ(0, 0.85 * d - 0.12 * o.up);
    turnJ(1, 0.3 * d - 0.1 * o.up, o.lk);
    turnJ(2, -0.15 * d + 0.25 * Math.max(0, Math.sin(o.t * 5 + o.sd * 3) - 0.6));
    turnJ(3, -0.85 * d);
    return y * g * big;
  },
  fox(o, big) {
    const g = o.go,
      r = o.run,
      p = o.ph,
      S = (k, a) => Math.sin((p + k) * TAU) * a,
      st = o.up,
      d = o.dn,
      L = [
        [3, 5, lerp(0, 0, r), 1],
        [4, 6, lerp(0.5, 0.12, r), 1],
        [7, 9, lerp(0.5, 0.52, r), 0],
        [8, 10, lerp(0, 0.62, r), 0],
      ],
      bound = r * g;
    let y = 0;
    const j = o.leap || 0;
    turnJ(0, -0.6 * st + bound * S(0.3, 0.2) - 0.75 * j * Math.cos(o.lu * Math.PI));
    turnJ(1, 0.1 * st - bound * S(0.3, 0.26) + 0.06 * d);
    turnJ(
      2,
      0.46 * st + 1.05 * d + 0.1 * Math.sin(o.t * 5) * d - bound * 0.12 + g * (1 - r) * 0.16 + 0.55 * j * Math.cos(o.lu * Math.PI),
      o.lk * 0.9,
    );
    for (const [a, b, k, f] of L) {
      const amp = lerp(0.52, 0.95, r) * g,
        sw = S(k, amp),
        lift = Math.max(0, Math.cos((p + k) * TAU)) * g;
      if (f) {
        turnJ(a, -sw + 0.54 * st + (j ? lerp(0.5, -1.0, o.lu) * j : 0) - 0.12 * d);
        turnJ(b, lift * lerp(0.8, 1.3, r) + 0.02);
      } else {
        turnJ(a, -sw - 0.62 * st + (j ? lerp(0.9, -0.5, o.lu) * j : 0));
        turnJ(b, lift * lerp(0.7, 1.1, r) * 0.8 + 1.42 * st);
      }
    }
    turnJ(11, -0.5 * r * g, 0, 0.1 * Math.sin(o.t * 1.3 + o.sd));
    turnJ(12, -0.5 * r * g, 0, 0.45 * Math.max(0, Math.sin(o.t * 1.6 + o.sd * 3) - 0.9) * 8);
    turnJ(13, 0.42 * st - 0.28 * r * g + 0.06 * Math.sin(p * TAU * 2) * g, 0.16 * Math.sin(o.t * 1.4) * (1 - g) + 0.35 * st);
    turnJ(14, 0.1 * st - 0.2 * r * g + 0.1 * Math.sin(p * TAU * 2 - 1) * g, 0.22 * Math.sin(o.t * 1.4 - 0.7) * (1 - g) + 0.55 * st);
    y = bound * (0.5 + 0.5 * Math.sin((p + 0.05) * TAU)) * big + g * (1 - r) * Math.abs(Math.sin(p * TAU)) * 0.012;
    return y - 0.142 * st * o.sc;
  },
};
function poseCritter(o) {
  const F = FAUNA[o.k],
    K = COAT[o.n][0],
    big = F.hop || 0,
    y = POSES[K](o, big),
    s = o.sc * o.in,
    c = Math.cos(o.yaw) * s,
    n = Math.sin(o.yaw) * s;
  o.bones = o.bones || new Float32Array(24 * 16);
  const M = new Float32Array([c, 0, -n, 0, 0, s, 0, 0, n, 0, c, 0, o.x, o.y + y + (o.jy || 0), o.z, 1]);
  return jointUp(CRIT[K].rig, o.tilt ? M4.mul(M, M4.rx(o.tilt)) : M, o.bones);
}

/* ---------- who lives where ---------- */
/* n: coats to pick from; sc: size; v: ambling and running speed; st: length of a stride; hop: how high; wary, flee: metres at which it looks up, and runs; grp: how many together */
const FAUNA = {
  rabbit: {
    n: ['rabbit', 'rabbit', 'greyrabbit'],
    sc: 1.75,
    v: [1.5, 8.4],
    st: [0.75, 2.1],
    hop: 0.2,
    wary: 17,
    flee: 9,
    grp: [1, 3],
    turn: 9,
  },
  snowhare: { as: 'rabbit', n: ['snowhare'], sc: 1.9, v: [1.6, 9.2], st: [0.8, 2.4], hop: 0.24, wary: 18, flee: 10, grp: [1, 3], turn: 9 },
  jack: { as: 'rabbit', n: ['jack'], sc: 1.95, v: [1.6, 10], st: [0.8, 2.6], hop: 0.28, wary: 20, flee: 11, grp: [1, 2], turn: 9 },
  fox: { n: ['fox'], sc: 1.42, v: [1.7, 8.6], st: [0.95, 2.3], hop: 0.07, wary: 24, flee: 13, grp: [1, 1], turn: 5 },
  arcticfox: { as: 'fox', n: ['arcticfox'], sc: 1.36, v: [1.7, 8.4], st: [0.92, 2.2], hop: 0.08, wary: 22, flee: 11, grp: [1, 2], turn: 5 },
  fennec: { as: 'fox', n: ['fennec'], sc: 1.12, v: [1.5, 8], st: [0.75, 1.9], hop: 0.08, wary: 20, flee: 10, grp: [1, 2], turn: 6 },
  squirrel: { n: ['squirrel'], sc: 1.85, v: [1.8, 6.6], st: [0.6, 1.3], hop: 0.15, wary: 13, flee: 7.5, grp: [1, 2], turn: 11, tree: 1 },
  greysquirrel: {
    as: 'squirrel',
    n: ['greysquirrel'],
    sc: 1.9,
    v: [1.8, 6.6],
    st: [0.6, 1.3],
    hop: 0.15,
    wary: 13,
    flee: 7.5,
    grp: [1, 2],
    turn: 11,
    tree: 1,
  },
  marmot: { n: ['marmot'], sc: 1.75, v: [1.1, 5.2], st: [0.6, 1.1], hop: 0.06, wary: 26, flee: 12, grp: [2, 3], turn: 6 },
  hedgehog: { n: ['hedgehog'], sc: 1.75, v: [0.42, 0.6], st: [0.24, 0.28], wary: 0, flee: 4.6, grp: [1, 1], turn: 3 },
  duck: { n: ['drake', 'hen'], sc: 1.75, v: [0.55, 2.4], st: [0.5, 0.7], wary: 12, flee: 8, grp: [2, 6], turn: 2.6, wet: 1 },
  frog: { n: ['frog'], sc: 1.75, v: [1.2, 3.4], st: [0.8, 1.1], hop: 0.2, wary: 5, flee: 4.4, grp: [1, 3], turn: 8, bank: 1 },
  finch: { n: ['robin'], sc: 1.75, v: [0.9, 1.4], st: [0.24, 0.3], hop: 0.05, wary: 0, flee: 7.5, grp: [3, 6], turn: 9 },
};
/* [kind, how common, coat]. The coat is for birds, which differ from place to place */
const HOMES = {
  home: [
    ['rabbit', 3.2],
    ['squirrel', 1.8],
    ['fox', 0.35],
    ['hedgehog', 0.8],
    ['finch', 1.6, 'robin'],
    ['finch', 1.4, 'sparrow'],
    ['finch', 1, 'bluebird'],
  ],
  gold: [
    ['rabbit', 2.2],
    ['finch', 2, 'goldfinch'],
    ['finch', 1.2, 'sparrow'],
    ['fox', 0.35],
    ['hedgehog', 0.3],
  ],
  mesa: [
    ['jack', 2.6],
    ['fennec', 1.7],
    ['finch', 0.9, 'cardinal'],
    ['finch', 0.7, 'sparrow'],
  ],
  mist: [
    ['squirrel', 2.4],
    ['rabbit', 1.2],
    ['fox', 0.7],
    ['hedgehog', 0.8],
    ['finch', 1.2, 'robin'],
    ['finch', 0.9, 'cardinal'],
  ],
  frost: [
    ['snowhare', 3],
    ['arcticfox', 1.7],
    ['finch', 1.6, 'bunting'],
  ],
  high: [
    ['marmot', 3.2],
    ['rabbit', 1],
    ['finch', 0.9, 'bunting'],
    ['fox', 0.4],
  ],
  lake: [
    ['rabbit', 1.6],
    ['greysquirrel', 1.4],
    ['finch', 1.8, 'bluebird'],
    ['finch', 0.8, 'goldfinch'],
    ['hedgehog', 0.4],
  ],
  ember: [
    ['squirrel', 2.6],
    ['greysquirrel', 0.8],
    ['fox', 0.9],
    ['hedgehog', 0.8],
    ['finch', 1.2, 'robin'],
    ['finch', 1.2, 'cardinal'],
    ['rabbit', 0.8],
  ],
};
const FLYC = {
  home: [
    [0.96, 0.55, 0.14],
    [0.98, 0.97, 0.92],
    [0.38, 0.58, 0.96],
  ],
  gold: [
    [0.98, 0.86, 0.28],
    [0.96, 0.55, 0.14],
    [0.98, 0.97, 0.92],
  ],
  mesa: [
    [0.97, 0.62, 0.22],
    [0.98, 0.88, 0.42],
  ],
  mist: [
    [0.72, 0.9, 0.62],
    [0.98, 0.97, 0.92],
    [0.62, 0.52, 0.92],
  ],
  high: [
    [0.62, 0.5, 0.92],
    [0.98, 0.97, 0.92],
    [0.96, 0.74, 0.26],
  ],
  lake: [
    [0.36, 0.6, 0.98],
    [0.96, 0.62, 0.8],
    [0.42, 0.88, 0.84],
  ],
  ember: [
    [0.92, 0.3, 0.16],
    [0.98, 0.68, 0.2],
  ],
};
Object.assign(W, { fauna: [], flies: [], wildT: 0, flyT: 0, hol: [] });
const wrand = (L, f) => {
  let t = 0;
  const q = L.map((e) => {
    const w = Math.max(0, f(e));
    t += w;
    return w;
  });
  if (t <= 0) return null;
  let r = Math.random() * t;
  for (let i = 0; i < L.length; i++) {
    r -= q[i];
    if (r <= 0) return L[i];
  }
  return null;
};
const faunaMax = () => (R.lod < 0.8 ? 7 : 11),
  crowd = () => W.fauna.reduce((a, o) => a + (o.k === 'finch' ? 0.4 : o.lead ? 0.5 : 1), 0);
function critter(k, n, x, z, o = {}) {
  const F = FAUNA[k],
    q = {
      k,
      n,
      x,
      z,
      y: Math.max(hAt(x, z), F.wet ? 0 : -9),
      yaw: Math.random() * TAU,
      v: 0,
      sc: F.sc * (0.9 + Math.random() * 0.2),
      sd: Math.random(),
      t: Math.random() * 40,
      ph: Math.random(),
      st: 'rest',
      T: 0.5 + Math.random() * 3,
      hx: x,
      hz: z,
      in: 0,
      go: 0,
      run: 0,
      up: 0,
      dn: 0,
      lk: 0,
      leap: 0,
      lu: 0,
      want: {},
      m: critterMesh(n),
      ...o,
    };
  W.fauna.push(q);
  return q;
}
/* somewhere fitting, out of the way and with short grass, so that an animal can be seen */
function denFor(k, near, far) {
  const F = FAUNA[k],
    p = G.p;
  let best = null,
    bs = -9;
  for (let i = 0; i < 26; i++) {
    let x, z;
    if (F.tree) {
      const L = [];
      if (!i) {
        nearProps(p.x, p.z, far, STEER, (t, j, X, Y, Z, s, d) => {
          if (PROPS[t].wood && d > near && Y > 1) L.push([X, Z]);
        });
        F._L = L;
      }
      if (!F._L.length) return null;
      const q = pick(F._L);
      x = q[0] + R1() * 5;
      z = q[1] + R1() * 5;
    } else if (W.mode === 'title') {
      /* behind the horse, where the picture is looking */ const a = 2.52 + R1() * 1.05,
        d = 2.8 + Math.random() * 9;
      x = p.x + Math.sin(a) * d;
      z = p.z + Math.cos(a) * d;
    } else {
      /* on the move, mostly up ahead */ const v = W.ride ? W.ride.v : p.v || 0,
        on = v > 1.2 && Math.random() < 0.72,
        a = on ? p.yaw + R1() * 1.7 : Math.random() * TAU,
        d = on ? lerp(Math.max(near, 40), far + 4, Math.random()) : near + Math.random() * (far - near);
      x = p.x + Math.sin(a) * d;
      z = p.z + Math.cos(a) * d;
    }
    if (near > 20 && Math.hypot(x - p.x, z - p.z) < 44 && Math.cos(angDiff(cam.yaw, Math.atan2(x - p.x, z - p.z))) > 0.3) continue;
    const h = hAt(x, z),
      R0 = Math.hypot(x, z);
    if (R0 > 1400 || bridgeAt(x, z) > -50) continue;
    if (F.wet ? h > -0.7 : F.bank ? h < 0.12 || h > 1.1 : h < 1 || steepAt(x, z) > 0.7) continue;
    if (!F.wet && (R0 < 64 || STATIONS.some((s) => Math.hypot(x - s.p[0], z - s.p[1]) < (s.town ? 52 : 20)))) continue;
    if (F.bank && Math.min(hAt(x + 5, z), hAt(x - 5, z), hAt(x, z + 5), hAt(x, z - 5)) > -0.15) continue;
    const s = (-GROUND[tAt(x, z) * 4 + 3] / 255) * 1.2 - (ROADD[tAt(x, z)] < 16 ? 1.5 : 0) + Math.random() * 0.5;
    if (s > bs) {
      bs = s;
      best = [x, z];
    }
  }
  return best;
}
/* one more family, if there is room for it */
function settleIn(near = 26, far = 62) {
  const rg = W.region ? W.region.id : 'home',
    X = W.wx,
    night = W.hour > 20.5 || W.hour < 5.2,
    snowy = X.cover > 0.5,
    foul = X.rain > 0.35 || X.snow > 0.5;
  let k = null,
    coat = null;
  const r = Math.random(),
    F0 = (q, m) => W.fauna.filter((o) => o.k === q).length < m;
  if (r < 0.34 && F0('duck', 6) && X.snow < 0.4 && denFor('duck', near * 0.55, far)) k = 'duck';
  else if (r < 0.5 && !snowy && rg !== 'frost' && rg !== 'mesa' && F0('frog', 3) && denFor('frog', near * 0.4, far * 0.6)) k = 'frog';
  else {
    const e = wrand(HOMES[rg] || HOMES.home, ([q, w]) => {
      const have = W.fauna.filter((o) => o.k === q).length;
      if (have > (q === 'finch' ? 5 : 2)) return 0;
      if (q === 'hedgehog') return snowy ? 0 : w * (night ? 3 : 0.5);
      if (q === 'marmot') return snowy || night ? 0 : w;
      if (q === 'finch') return night || foul ? 0 : w;
      if (FAUNA[q].as === 'fox' || q === 'fox') return w * (night ? 1.8 : 1);
      if (q.endsWith('squirrel')) return night ? w * 0.1 : w;
      return foul ? w * 0.5 : w;
    });
    if (!e) return;
    [k, , coat] = e;
  }
  if (snowy && k === 'rabbit') k = 'snowhare';
  if (snowy && k === 'fox' && Math.random() < 0.5) k = 'arcticfox';
  const at = denFor(k, near, far);
  if (!at) return;
  const F = FAUNA[k],
    n = F.grp[0] + Math.floor(Math.random() * (F.grp[1] - F.grp[0] + 1)),
    room = faunaMax() - crowd() + (k === 'finch' ? 4 : 1);
  let lead = null;
  for (let i = 0; i < Math.min(n, room); i++) {
    const a = i * 2.4 + Math.random(),
      d = i ? (F.wet ? 1.1 : 1.6) + i * (F.as || k === 'rabbit' || k === 'marmot' ? 0.9 : 0.35) : 0,
      x = at[0] + Math.cos(a) * d,
      z = at[1] + Math.sin(a) * d;
    if (F.wet ? hAt(x, z) > -0.5 : hAt(x, z) < 0.15) continue;
    if (k === 'duck') {
      const small = i > 1;
      if (small && W.wx.si > 1) break;
      const o = critter(k, i === 0 ? 'hen' : i === 1 ? 'drake' : 'duckling', x, z, small ? { sc: 0.85 + Math.random() * 0.1 } : {});
      if (!i) lead = o;
      else {
        o.lead = lead;
        o.row = i;
      }
    } else critter(k, coat || pick(F.n), x, z);
  }
}

/* ---------- what they do all day ---------- */
function stepCritter(o, yaw, v, dt) {
  const F = FAUNA[o.k];
  o.yaw = dampAng(o.yaw, yaw, F.turn, dt);
  o.v = damp(o.v, v, v > o.v ? 7 : 5, dt);
  const fast = sstep(F.v[0] * 1.3, F.v[1] * 0.75, o.v),
    L = lerp(F.st[0], F.st[1], fast),
    moving = o.v > 0.06;
  o.go = damp(o.go, moving ? 1 : 0, 12, dt);
  o.run = damp(o.run, fast, 6, dt);
  if (moving || (o.ph > 0.1 && F.hop)) {
    const was = o.ph;
    o.ph += (Math.max(o.v, moving ? 0.1 : 0.6) / L) * dt;
    if (o.ph >= 1) {
      o.ph -= 1;
      if (!moving) o.ph = 0;
    }
    /* hoppers travel in the air and gather themselves on the ground */ const k =
        F.hop && F.hop > 0.1 ? (o.ph > 0.14 && o.ph < 0.76 ? 1.5 : 0.18) : 1,
      q = o.v * k * dt;
    let x = o.x + Math.sin(o.yaw) * q,
      z = o.z + Math.cos(o.yaw) * q;
    const h = hAt(x, z),
      wet = F.wet ? h > -0.45 : h < 0.22 && !F.bank;
    if (wet) {
      o.turned = (o.turned || 0) + 1;
      if (o.st === 'go') {
        o.T = 0;
        o.v = 0;
      } else o.yaw += (o.sd > 0.5 ? 1 : -1) * 3 * dt;
    } else {
      o.x = x;
      o.z = z;
    }
    if (o.run > 0.5 && was < 0.76 && o.ph >= 0.76 && o.d < 45 && snowHere(o.x, o.z) > 0.4) puff(o.x, o.y, o.z, 2, 0.18);
  }
  o.y = F.wet ? damp(o.y, -0.035 * o.sc + Math.sin(W.t * 1.7 + o.sd * 9) * 0.018, 8, dt) : damp(o.y, groundAt(o.x, o.z), 20, dt);
  if (!F.wet) o.tilt = damp(o.tilt || 0, -Math.atan(slopeAt(o.x, o.z, Math.sin(o.yaw), Math.cos(o.yaw), 0.6)), 8, dt);
}
const toward = (o, x, z) => Math.atan2(x - o.x, z - o.z);
/* keep a runner from going straight into trunks and rocks */
function dodge(o, yaw) {
  if ((o.dT = (o.dT || 0) - 1) < 0) {
    o.dT = 5;
    const L = 2.6,
      fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    o.dg = 0;
    nearProps(o.x + fx * L, o.z + fz * L, 6, SOLID, (t, k, x, y, z, s) => {
      const dx = x - o.x,
        dz = z - o.z,
        f = dx * fx + dz * fz,
        l = dx * fz - dz * fx,
        R = PROPS[t].r * s + 0.5;
      if (f > 0 && f < 4 + R && Math.abs(l) < R) o.dg -= l >= 0 ? 0.9 : -0.9;
    });
  }
  return yaw + clamp(o.dg || 0, -1.2, 1.2);
}
const ease1 = (o, k, v, r, dt) => {
  o[k] = damp(o[k], v, r, dt);
};
const IDLES = {
  rabbit: [
    ['graze', 5],
    ['sit', 2],
    ['wash', 1.6],
    ['go', 4],
  ],
  fox: [
    ['sniff', 3],
    ['sit', 2.4],
    ['go', 6],
    ['pounce', 2],
  ],
  squirrel: [
    ['nibble', 4],
    ['graze', 2],
    ['go', 6],
  ],
  marmot: [
    ['graze', 4],
    ['sit', 3.4],
    ['go', 3],
  ],
  hedgehog: [
    ['graze', 3],
    ['go', 5],
  ],
  duck: [
    ['float', 3],
    ['dabble', 3],
    ['go', 4],
    ['preen', 1],
  ],
  frog: [
    ['still', 6],
    ['go', 1.6],
  ],
  finch: [
    ['peck', 6],
    ['look', 2],
    ['go', 4],
  ],
};
function thinkCritter(o, dt) {
  const F = FAUNA[o.k],
    as = F.as || o.k,
    p = G.p,
    dx = o.x - p.x,
    dz = o.z - p.z,
    d = Math.hypot(dx, dz),
    away = Math.atan2(dx, dz);
  o.d = d;
  o.t += dt;
  o.T -= dt;
  o.in = damp(o.in, o.bye ? 0 : 1, 6, dt);
  if (o.bye && o.in < 0.04) {
    o.dead = 1;
    return;
  }
  const loud =
      W.mode === 'title'
        ? 0.15
        : W.ride
          ? 0.95 + Math.min(1, W.ride.v / 11) * 0.75
          : p.sneak
            ? 0.32
            : 0.58 + Math.min(1, (p.v || 0) / 6) * 0.4,
    near = F.flee * loud,
    wary = F.wary * loud,
    w = { up: 0, dn: 0, lk: 0, wash: 0 };
  let yaw = o.yaw,
    v = 0;
  /* startled? */
  if (o.st !== 'flee' && o.st !== 'climb' && o.st !== 'dive' && o.st !== 'ball' && d < near) {
    if (as === 'hedgehog') {
      o.st = 'ball';
      o.T = 2;
    } else {
      for (const q of W.fauna)
        if (q.k === o.k && q.st !== 'flee' && q.st !== 'climb' && q.st !== 'dive' && Math.hypot(q.x - o.x, q.z - o.z) < 9) {
          q.st = 'flee';
          q.T = 2.6 + Math.random() * 2.6;
          q.leap = 0;
          q.jy = 0;
          q.ba = away + R1() * 0.5;
        }
      if (as !== 'finch' && as !== 'duck' && d < 16)
        UI.tip('fauna', 'Small animals bolt from hooves. Go on foot, or sneak, and they let you come much closer.');
      if (as === 'marmot' && d < 60) snd('marmot', 1 - d / 60);
      if (as === 'duck' && d < 40) snd('quack', 1 - d / 45);
    }
  } else if (
    o.st !== 'flee' &&
    o.st !== 'climb' &&
    o.st !== 'dive' &&
    o.st !== 'ball' &&
    o.st !== 'watch' &&
    d < wary &&
    F.wary &&
    !(o.lead && o.lead.st !== 'watch')
  ) {
    if (Math.random() < dt * 2.2) {
      o.st = 'watch';
      o.T = 2 + Math.random() * 3;
      o.leap = 0;
      o.jy = 0;
    }
  }
  switch (o.st) {
    case 'flee': {
      if (as === 'finch') {
        const c = COAT[o.n][1];
        W.birds.push({
          x: o.x,
          y: o.y + 0.25,
          z: o.z,
          vx: Math.sin(o.ba + R1()) * (4.5 + Math.random() * 2),
          vy: 3 + Math.random() * 2,
          vz: Math.cos(o.ba + R1()) * (4.5 + Math.random() * 2),
          t: 0,
          ph: Math.random() * 6,
          c: c.a,
          s: 0.72,
        });
        if (d < 30 && !(W.flapT > W.t)) {
          W.flapT = W.t + 1.5;
          snd('flap', 0.5);
        }
        o.dead = 1;
        return;
      }
      if (as === 'frog') {
        /* into the water */ let b = o.yaw,
          m = 9;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU,
            h = hAt(o.x + Math.sin(a) * 2, o.z + Math.cos(a) * 2);
          if (h < m) {
            m = h;
            b = a;
          }
        }
        yaw = b;
        v = F.v[1];
        if (hAt(o.x, o.z) < -0.12 && o.ph > 0.74) {
          puff(o.x, 0, o.z, 5, 0.22);
          if (d < 26) snd('plop', 1 - d / 30);
          o.dead = 1;
          return;
        }
        if (o.T < -4) o.bye = 1;
        break;
      }
      if (as === 'duck') {
        yaw = away + Math.sin(o.t * 2 + o.sd * 6) * 0.3;
        v = F.v[1] * (o.n === 'duckling' ? 0.85 : 1);
        if (o.n !== 'duckling' && d < near * 0.55 && loud > 0.9) {
          snd('quack', 1 - d / 50);
          snd('flap', 0.6);
          puff(o.x, 0, o.z, 8, 0.3);
          W.birds.push({
            m: o.n,
            x: o.x,
            y: 0.3,
            z: o.z,
            vx: Math.sin(o.yaw) * 7,
            vy: 1.6,
            vz: Math.cos(o.yaw) * 7,
            t: 0,
            ph: 0,
            s: 1,
            slow: 0.62,
          });
          o.dead = 1;
          return;
        }
        if (o.T < 0 && d > near) {
          o.st = 'rest';
          o.T = 1;
        }
        w.up = 0.35 * Math.max(0, Math.sin(o.t * 3));
        break;
      }
      if (F.tree && !o.tr) {
        let b = 26;
        nearProps(o.x, o.z, 26, STEER, (t, k, x, y, z, s, e) => {
          if (PROPS[t].wood && s > 0.5 && Math.hypot(x - p.x, z - p.z) > 3.5 && e + Math.max(0, 9 - Math.hypot(x - p.x, z - p.z)) < b) {
            b = e;
            o.tr = [x, z, PROPS[t].r * s, s];
          }
        });
        if (!o.tr) o.tr = 0;
      }
      if (o.tr) {
        const e = Math.hypot(o.tr[0] - o.x, o.tr[1] - o.z);
        yaw = toward(o, o.tr[0], o.tr[1]);
        v = F.v[1];
        if (e < o.tr[2] + 0.3) {
          o.st = 'climb';
          o.T = 1.5;
          o.v = 0;
          o.cy = 0;
        }
        break;
      }
      if (as === 'marmot') {
        const e = Math.hypot(o.hx - o.x, o.hz - o.z);
        if (e > 0.5 && o.T > -5) {
          yaw = dodge(o, toward(o, o.hx, o.hz));
          v = F.v[1];
        } else {
          o.st = 'dive';
          o.T = 0.7;
          puff(o.x, o.y, o.z, 5, 0.28);
        }
        break;
      }
      o.ba = dampAng(o.ba ?? away, away, d < near ? 2.2 : 0.5, dt);
      yaw = dodge(o, o.ba + (as === 'rabbit' ? Math.sin(o.t * 3.1 + o.sd * 9) * 0.75 : Math.sin(o.t * 1.3) * 0.2));
      v = F.v[1] * (as === 'fox' ? 0.92 : 1);
      if (o.T < 0 && d > near * 1.25) {
        if (d > 46) o.bye = 1;
        o.st = 'watch';
        o.T = 1.6 + Math.random() * 2;
        o.hx = o.x;
        o.hz = o.z;
      }
      break;
    }
    case 'climb': {
      o.cy += dt * 3.0;
      const a = toward(o, o.tr[0], o.tr[1]);
      o.yaw = a;
      o.x = o.tr[0] - Math.sin(a) * (o.tr[2] + 0.05);
      o.z = o.tr[1] - Math.cos(a) * (o.tr[2] + 0.05);
      o.y = groundAt(o.tr[0], o.tr[1]) + o.cy;
      o.tilt = damp(o.tilt || 0, -1.52, 16, dt);
      o.go = 1;
      o.run = 0.7;
      o.ph = (o.ph + dt * 5) % 1;
      if (o.T < 0) o.bye = 1;
      o.up = damp(o.up, 0, 12, dt);
      return;
    }
    case 'dive': {
      o.jy = -(1 - o.T / 0.7) * 0.45 * o.sc * 0.5;
      o.tilt = damp(o.tilt || 0, 0.9, 9, dt);
      o.go = 1;
      o.ph = (o.ph + dt * 4) % 1;
      if (o.T < 0) o.dead = 1;
      return;
    }
    case 'ball': {
      w.up = 1;
      if (d > near + 3 && o.T < 0) {
        o.st = 'rest';
        o.T = 1;
      } else if (d < near + 3) o.T = 1.6;
      break;
    }
    case 'watch': {
      const to = away + Math.PI;
      w.lk = clamp(angDiff(o.yaw, to), -1, 1);
      if (Math.abs(angDiff(o.yaw, to)) > 1) yaw = to;
      w.up = as === 'rabbit' || as === 'marmot' || as === 'squirrel' ? 1 : 0;
      if (as === 'fox' && d > near * 1.5) w.up = o.sd > 0.5 ? 1 : 0;
      if (as === 'marmot' && !o.wh && d < 45) {
        o.wh = 1;
        snd('marmot', 0.8 * (1 - d / 50));
      }
      if (as === 'squirrel') o.flick = 1;
      if (o.T < 0) {
        o.flick = 0;
        if (d < wary) o.T = 1 + Math.random() * 2;
        else {
          o.st = 'rest';
          o.T = 0.4;
        }
      }
      break;
    }
    case 'go': {
      const q = o.lead;
      if (q && q.dead) o.lead = null;
      const e = Math.hypot(o.gx - o.x, o.gz - o.z);
      yaw = dodge(o, toward(o, o.gx, o.gz));
      v = F.v[0] * (as === 'fox' ? 1 : 0.8 + 0.4 * o.sd);
      /* small ones move in fits and starts */ if (as !== 'fox' && as !== 'hedgehog' && !F.wet && Math.sin(o.t * 1.9 + o.sd * 8) < -0.35)
        v = 0;
      if (as === 'fox') w.dn = Math.sin(o.t * 0.7) > 0.4 ? 0.55 : 0;
      if (e < 0.5 || o.T < 0) {
        o.st = 'rest';
        o.T = 0.3;
      }
      break;
    }
    default: {
      const a = o.act;
      if (a === 'graze' || a === 'sniff') w.dn = 1;
      if (a === 'sit' || a === 'nibble') w.up = 1;
      if (a === 'wash') {
        w.up = 1;
        w.wash = 1;
        w.lk = 0.3 * Math.sin(o.t * 2);
      }
      if (a === 'peck') w.dn = Math.max(0, Math.sin(o.t * 5.5 + o.sd * 9)) ** 2;
      if (a === 'dabble') w.dn = 1;
      if (a === 'preen') w.lk = 1.1;
      if (a === 'sit' || a === 'look' || a === 'still' || a === 'float') w.lk = 0.8 * Math.sin(o.t * 0.8 + o.sd * 7);
      if (a === 'pounce') {
        /* it hears something under the snow */ const T = 2.7 - o.T;
        if (T < 0.8) {
          w.lk = 0.3 * Math.sin(o.t * 6);
          w.up = 0;
        } else if (T < 1.5) {
          o.leap = 1;
          o.lu = (T - 0.8) / 0.7;
          o.jy = 4 * 0.85 * o.lu * (1 - o.lu);
          const q = 2.6 * dt;
          o.x += Math.sin(o.yaw) * q;
          o.z += Math.cos(o.yaw) * q;
        } else {
          if (o.leap) {
            puff(o.x + Math.sin(o.yaw) * 0.5, o.y, o.z + Math.cos(o.yaw) * 0.5, 8, 0.3);
          }
          o.leap = 0;
          o.jy = 0;
          w.dn = 1;
        }
      }
      if (o.lead && !o.lead.dead) {
        const q = o.lead,
          r = 0.55 + 0.42 * o.row,
          gx = q.x - Math.sin(q.yaw) * r + Math.cos(q.yaw) * 0.35 * (o.row % 2 ? 1 : -1),
          gz = q.z - Math.cos(q.yaw) * r - Math.sin(q.yaw) * 0.35 * (o.row % 2 ? 1 : -1),
          e = Math.hypot(gx - o.x, gz - o.z);
        if (e > 0.5) {
          yaw = toward(o, gx, gz);
          v = Math.min(F.v[1] * 0.8, 0.5 + e * 0.7);
          w.dn = 0;
        }
      }
      if (o.T < 0) {
        o.leap = 0;
        o.jy = 0;
        const A = wrand(IDLES[as], ([q, k]) => (q === 'pounce' && o.d > 60 ? 0 : k))[0];
        o.act = A;
        if (A === 'go') {
          o.st = 'go';
          o.T = 7;
          const b = Math.random() * TAU,
            r = (as === 'fox' ? 9 : as === 'finch' ? 1.6 : as === 'frog' ? 2 : 4) * (0.4 + Math.random());
          o.gx = (as === 'fox' ? o.x : o.hx) + Math.cos(b) * r;
          o.gz = (as === 'fox' ? o.z : o.hz) + Math.sin(b) * r;
        } else o.T = A === 'pounce' ? 2.7 : A === 'dabble' ? 2.4 : 2 + Math.random() * 4;
        if (as === 'frog' && d < 24 && (W.hour > 18.5) | (W.hour < 6) && Math.random() < 0.6) snd('croak', 1 - d / 26);
        if (as === 'duck' && d < 26 && o.n !== 'duckling' && Math.random() < 0.1) snd('quack', 0.6 * (1 - d / 30));
      }
    }
  }
  for (const k of ['up', 'dn', 'lk', 'wash']) ease1(o, k, w[k] || 0, k === 'lk' ? 5 : as === 'finch' ? 16 : 7, dt);
  if (as === 'fox' && o.st === 'watch' && d < near * 1.5) o.up = damp(o.up, 0, 9, dt);
  stepCritter(o, yaw, v, dt);
}

/* ---------- butterflies, dragonflies and fish ---------- */
const flyDay = () => {
  const X = W.wx;
  return clamp(
    sstep(6.6, 8, W.hour) *
      (1 - sstep(18, 19.4, W.hour)) *
      (1 - X.rain * 2.4) *
      (1 - X.snow * 2) *
      (1 - X.fog * 0.8) *
      (1 - sstep(0.25, 0.6, X.cover)),
    0,
    1,
  );
};
function hatch() {
  const p = G.p,
    rg = W.region ? W.region.id : 'home',
    C = FLYC[rg];
  if (!C) return;
  const n = Math.round((R.lod < 0.8 ? 9 : 18) * flyDay() * [1.25, 1, 0.55, 0.2][W.wx.si]);
  if (W.flies.length >= n) return;
  const L = [];
  nearProps(p.x, p.z, 19, [PT.FLOWER, PT.FLAX, PT.ROSE, PT.CHERRY], (t, k, x, y, z, s, d) => {
    if (d > 5) L.push([x, z, t === PT.CHERRY ? 2.6 : 0.5]);
  });
  for (const q of Y.L)
    if (PIECE[q.k].g === 'bed' && Math.hypot(q.x - p.x, q.z - p.z) < 26) for (let i = 0; i < 4; i++) L.push([q.x, q.z, 0.62]);
  let x,
    z,
    y = 0.6,
    dr = 0;
  if (Math.random() < 0.26)
    for (let i = 0; i < 14 && !dr; i++) {
      const a = Math.random() * TAU,
        d = 8 + Math.random() * 20;
      x = p.x + Math.sin(a) * d;
      z = p.z + Math.cos(a) * d;
      const h = hAt(x, z);
      if (h < 0.3 && h > -1.6) dr = 1;
    }
  if (!dr) {
    if (L.length && Math.random() < 0.8) [x, z, y] = pick(L);
    else {
      const a = cam.yaw + R1() * 2.2,
        d = 6 + Math.random() * 10;
      x = p.x + Math.sin(a) * d;
      z = p.z + Math.cos(a) * d;
      if (hAt(x, z) < 0.6 || GROUND[tAt(x, z) * 4 + 3] < 60) return;
    }
  }
  W.flies.push({
    x,
    z,
    y: Math.max(hAt(x, z), 0) + y,
    hx: x,
    hz: z,
    hy: y,
    yaw: Math.random() * TAU,
    sd: Math.random(),
    t: Math.random() * 9,
    rest: 0,
    dr,
    c: dr
      ? pick([
          [0.24, 0.62, 0.86],
          [0.86, 0.32, 0.26],
          [0.3, 0.74, 0.52],
        ])
      : pick(C),
    s: (dr ? 1.7 : 1.6) * (0.85 + Math.random() * 0.35),
    in: 0,
  });
}
function flutter(q, dt) {
  const p = G.p,
    dx = q.x - p.x,
    dz = q.z - p.z,
    d = Math.hypot(dx, dz),
    sp = W.ride ? W.ride.v : p.v || 0;
  q.t += dt;
  q.in = damp(q.in, d > 27 || q.bye ? 0 : 1, 3, dt);
  if (q.in < 0.02 && (d > 27 || q.bye)) return false;
  if (Math.random() < dt * 0.4 && flyDay() < 0.1) q.bye = 1;
  if (d < 2.8 && sp > 1.2) {
    q.up = 1.5;
    q.rest = 0;
    q.ba = Math.atan2(dx, dz) + R1();
  }
  q.up = Math.max(0, (q.up || 0) - dt);
  const g = Math.max(hAt(q.x, q.z), 0);
  if (q.rest > 0) {
    q.rest -= dt;
    q.v = 0;
    q.y = damp(q.y, g + q.hy, 5, dt);
    return true;
  }
  const home = Math.atan2(q.hx - q.x, q.hz - q.z),
    far = Math.hypot(q.hx - q.x, q.hz - q.z);
  let v;
  if (q.dr) {
    /* dart, hang, dart */ q.dT = (q.dT || 0) - dt;
    if (q.dT < 0) {
      q.dT = 0.5 + Math.random() * 1.5;
      q.fast = Math.random() < 0.6;
      q.ty = far > 6 ? home : Math.random() * TAU;
    }
    q.yaw = dampAng(q.yaw, q.ty, 7, dt);
    v = q.fast ? 4.2 : 0.12;
    q.y = damp(q.y, g + 0.55 + 0.35 * Math.sin(q.t * 0.9 + q.sd * 7) + q.up, 3, dt);
  } else {
    q.yaw += (Math.sin(q.t * 2.3 + q.sd * 20) * 2.1 + Math.sin(q.t * 5.1 + q.sd * 7) * 1.4) * dt;
    if (far > 4.5) q.yaw = dampAng(q.yaw, home, 1.4, dt);
    if (q.up > 0) q.yaw = dampAng(q.yaw, q.ba, 6, dt);
    v = q.up > 0 ? 3.4 : 1.05 + 0.4 * Math.sin(q.t * 1.7);
    q.y = damp(q.y, g + q.hy + 0.55 + 0.4 * Math.sin(q.t * 2.6 + q.sd * 11) + q.up * 1.5, q.up > 0 ? 3 : 2.2, dt);
    if (far < 0.5 && Math.random() < dt * 0.8 && d > 4) q.rest = 1.5 + Math.random() * 3;
  }
  q.v = v;
  q.x += Math.sin(q.yaw) * v * dt;
  q.z += Math.cos(q.yaw) * v * dt;
  return true;
}
/* now and then a fish jumps */
function leapStep(dt) {
  W.fishT = (W.fishT ?? 6) - dt;
  if (W.fishT < 0) {
    W.fishT = 5 + Math.random() * 11;
    const p = G.p;
    for (let i = 0; i < 12; i++) {
      const a = cam.yaw + R1() * 2.2,
        d = 9 + Math.random() * 26,
        x = p.x + Math.sin(a) * d,
        z = p.z + Math.cos(a) * d,
        y = Math.random() * TAU;
      if (hAt(x, z) > -1.4 || hAt(x + Math.sin(y) * 2, z + Math.cos(y) * 2) > -1 || bridgeAt(x, z) > -50) continue;
      const n = Math.random() < 0.5 ? 2 : 1;
      for (let k = 0; k < n; k++)
        W.hol.push({
          k: 'fish',
          n: Math.random() < 0.3 ? 'koi' : 'trout',
          x: x + k * 0.5,
          z: z - k * 0.4,
          x0: x + k * 0.5,
          z0: z - k * 0.4,
          y: -9,
          yaw: y + R1() * 0.3,
          t: -k * 0.28,
          T: 0.95 + Math.random() * 0.2,
          sc: 1.5 + Math.random() * 0.5,
          in: 1,
          sd: Math.random(),
        });
      break;
    }
  }
  for (const f of W.hol) {
    const was = f.t;
    f.t += dt;
    if (f.t < 0) continue;
    const u = f.t / f.T,
      v = 2.3;
    f.m = f.m || critterMesh(f.n);
    f.x = f.x0 + Math.sin(f.yaw) * v * f.t;
    f.z = f.z0 + Math.cos(f.yaw) * v * f.t;
    f.y = -0.25 + 4 * 1.25 * u * (1 - u);
    f.tilt = -1.05 + 2.1 * u;
    const d = Math.hypot(f.x - G.p.x, f.z - G.p.z);
    if (was <= 0) {
      puff(f.x, 0, f.z, 5, 0.24);
    }
    if (u > 1) {
      f.dead = 1;
      puff(f.x, 0, f.z, 8, 0.3);
      if (d < 34) snd('plop', 1.1 - d / 34);
    }
  }
  if (W.hol.length) W.hol = W.hol.filter((f) => !f.dead);
}
COAT.trout = ['fish', { a: [0.42, 0.52, 0.46], b: [0.93, 0.92, 0.84], s: [0.86, 0.5, 0.46], f: [0.52, 0.6, 0.52] }];
COAT.koi = ['fish', { a: [0.95, 0.46, 0.16], b: [0.99, 0.96, 0.92], s: [0.98, 0.94, 0.9], f: [0.97, 0.7, 0.42] }];
CRIT.fish = {
  rig: [
    [-1, [0, 0, 0]],
    [0, [0, 0, -0.05]],
  ],
  make(s, c) {
    s.sdf(
      [
        { a: [0, 0, 0.08], b: [0, 0.002, -0.02], r0: 0.026, r1: 0.04, sx: 0.62, bone: 0, k: 0.04 },
        { a: [0, 0.002, -0.02], b: [0, 0, -0.12], r0: 0.04, r1: 0.014, sx: 0.6, bone: 1, k: 0.04 },
      ],
      [-0.05, -0.06, -0.16],
      [0.05, 0.06, 0.13],
      0.0088,
      0,
      (p) => (p[1] < -0.012 ? c.b : Math.abs(p[1]) < 0.006 || (c === COAT.koi[1] && noise2(p[1] * 30, p[2] * 22) > 0.1) ? c.s : c.a),
    );
    const fin = (P, w) => {
      const I = s.v.length;
      for (const n of [1, -1]) for (const q of P) s.vert(q, [n, 0, 0], [[w, 1]], 0, c.f);
      s.i.push(I, I + 1, I + 2, I + 3, I + 5, I + 4);
    };
    fin(
      [
        [0, 0, -0.11],
        [0, 0.055, -0.175],
        [0, -0.01, -0.15],
      ],
      1,
    );
    fin(
      [
        [0, 0, -0.11],
        [0, 0.01, -0.15],
        [0, -0.055, -0.175],
      ],
      1,
    );
    fin(
      [
        [0, 0.036, 0.02],
        [0, 0.066, -0.03],
        [0, 0.034, -0.045],
      ],
      0,
    );
    for (const m of [1, -1]) s.ball([0.0165 * m, 0.006, 0.078], [0.004, 0.006, 0.006], [[0, 1]], 3, EYE, 1);
  },
};
POSES.fish = (o) => {
  turnJ(0, 0);
  turnJ(1, 0, 0.55 * Math.sin(o.t * 24));
  return 0;
};
FAUNA.fish = { n: ['trout'] };

/* once a frame */
function wildStep(dt, paused) {
  const p = G.p,
    title = W.mode === 'title';
  if (!paused) {
    W.wildT -= dt;
    if (W.wildT < 0) {
      const n = crowd(),
        v = W.ride ? W.ride.v : p.v || 0;
      W.wildT = n < 4 || v > 4 ? 0.45 : 1.2;
      if (n < faunaMax() - 0.5) title ? settleIn(8, 20) : settleIn();
    }
    W.flyT -= dt;
    if (W.flyT < 0) {
      W.flyT = 0.35;
      hatch();
    }
  }
  for (const o of W.fauna) {
    thinkCritter(o, dt);
    const v = W.ride ? W.ride.v : p.v || 0;
    if (o.d > 90) o.dead = 1;
    else if (o.d > (v > 2 ? 34 : 68) && Math.cos(angDiff(cam.yaw, Math.atan2(o.x - p.x, o.z - p.z))) < 0.15) o.dead = 1;
  }
  if (W.fauna.some((o) => o.dead)) W.fauna = W.fauna.filter((o) => !o.dead);
  W.flies = W.flies.filter((q) => flutter(q, dt));
  if (!title) leapStep(dt);
}
/* wings: x across, z along; the last number is how close to the rim a corner is, for the pattern */
function flyMesh(slim) {
  const v = [],
    ix = [],
    fan = (s, P) => {
      const b = v.length / 4;
      for (const [x, z, e] of P) v.push(x * s, z, e, s);
      for (let k = 1; k < P.length - 1; k++) s > 0 ? ix.push(b, b + k, b + k + 1) : ix.push(b, b + k + 1, b + k);
    };
  for (const s of [1, -1])
    if (slim) {
      fan(s, [
        [0.004, 0.02, 0],
        [0.06, 0.034, 0.6],
        [0.11, 0.03, 1],
        [0.112, 0.018, 1],
        [0.05, 0.012, 0.5],
      ]);
      fan(s, [
        [0.004, 0.002, 0],
        [0.055, 0.006, 0.6],
        [0.1, -0.006, 1],
        [0.098, -0.02, 1],
        [0.045, -0.014, 0.5],
      ]);
    } else {
      fan(s, [
        [0.002, 0.01, 0],
        [0.034, 0.062, 0.9],
        [0.078, 0.092, 1],
        [0.106, 0.086, 1],
        [0.11, 0.06, 1],
        [0.088, 0.018, 0.95],
        [0.05, -0.002, 0.7],
      ]);
      fan(s, [
        [0.002, 0.006, 0],
        [0.05, 0.0, 0.7],
        [0.082, -0.014, 0.95],
        [0.08, -0.048, 1],
        [0.056, -0.078, 1],
        [0.026, -0.062, 0.95],
        [0.006, -0.034, 0.6],
      ]);
    }
  {
    const b = v.length / 4,
      L = slim
        ? [
            [0.03, 0.007],
            [0.01, 0.008],
            [-0.09, 0.004],
          ]
        : [
            [0.03, 0.005],
            [0.004, 0.007],
            [-0.038, 0.004],
          ];
    for (const [z, w] of L) v.push(-w, z, -1, 0, w, z, -1, 0);
    for (let k = 0; k < L.length - 1; k++) {
      const o = b + k * 2;
      ix.push(o, o + 1, o + 3, o, o + 3, o + 2);
    }
  }
  const vao = gl.createVertexArray(),
    vb = gl.createBuffer(),
    ib = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const m = { vao, n: ix.length, t: gl.UNSIGNED_SHORT, tris: ix.length / 3 };
  m.inst = propInst(m, 24);
  return m;
}
SH.fly = [
  `${GLC}in vec4 aPos,aI0,aI1;out vec3 vC,vQ;void main(){float id=float(gl_InstanceID),s=abs(aI1.x),slow=aI1.x<0.?1.:0.;bool dr=aI0.w>50.;float yw=dr?aI0.w-100.:aI0.w,f=sin(uT*(dr?46.:mix(15.+3.*sin(id*2.1),2.2,slow))+id*1.7),a=dr?.12+.22*f:mix(.42+.78*f,.95+.40*f,slow);vec3 p=vec3(aPos.x,0.,aPos.y);if(aPos.w!=0.){p.y=abs(aPos.x)*sin(a);p.x=aPos.x*cos(a);}else p.y=-.004;
    p*=s;p.y+=dr?0.:-f*.022*s*(1.-slow);float c=cos(yw),n=sin(yw);vec3 P=vec3(c*p.x+n*p.z,p.y,-n*p.x+c*p.z)+aI0.xyz;vec3 N=normalize(vec3(c*-aPos.w*sin(a),cos(a),-n*-aPos.w*sin(a)));vec4 q=mist(P);vec3 L=uAmb*.92+uSunC*(.35+.65*abs(dot(N,uSun)))*shadowAt(P);vC=mix(aI1.yzw*L,q.rgb,q.a);vQ=vec3(aPos.z,aPos.xy);gl_Position=uVP*vec4(P,1.);}`,
  `in vec3 vC,vQ;out vec4 o;void main(){vec3 c=vC;float e=vQ.x;if(e<0.)c=vec3(.10,.08,.09);else{float b=smoothstep(.80,.86,e);c=mix(c,c*.16,b);c=mix(c,vec3(.95)*dot(vC,vec3(.4))+.25,b*step(.90,e)*step(.72,sin(vQ.y*190.)*sin(vQ.z*170.)));c*=1.-.35*smoothstep(.30,.0,e);}o=vec4(c,1.);}`,
];
let FLYM = null;
function drawFlies(P) {
  FLYM = FLYM || [flyMesh(0), flyMesh(1)];
  FLYM.forEach((m, k) => {
    const q = m.inst;
    q.n = 0;
    for (const f of W.flies)
      if (!!f.dr === !!k && q.n < 24) {
        q.d.set([f.x, f.y, f.z, (f.yaw % TAU) + (k ? 100 : 0), (f.rest > 0 ? -1 : 1) * f.s * f.in, ...f.c], q.n * 8);
        q.n++;
      }
    if (!q.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, q.b);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.d, 0, q.n * 8);
    gl.bindVertexArray(m.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.t, 0, q.n);
  });
}
