'use strict';
/* engine.js — maths, WebGL2 helpers, mesh building. No game rules here. */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const hyp = Math.hypot;
const hex = (s) => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length) % arr.length];

/* ---------- gradient noise ---------- */
const PERM = new Uint8Array(512),
  GX = new Float32Array(256),
  GY = new Float32Array(256);
{
  const r = rng(90210),
    p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) {
    const a = r() * TAU;
    GX[i] = Math.cos(a);
    GY[i] = Math.sin(a);
  }
}
function noise2(x, y) {
  const fx = Math.floor(x),
    fy = Math.floor(y),
    X = fx & 255,
    Y = fy & 255;
  x -= fx;
  y -= fy;
  const u = x * x * x * (x * (x * 6 - 15) + 10),
    v = y * y * y * (y * (y * 6 - 15) + 10);
  const a = PERM[PERM[X] + Y],
    b = PERM[PERM[X + 1] + Y],
    c = PERM[PERM[X] + Y + 1],
    d = PERM[PERM[X + 1] + Y + 1];
  const n0 = GX[a] * x + GY[a] * y,
    n1 = GX[b] * (x - 1) + GY[b] * y,
    n2 = GX[c] * x + GY[c] * (y - 1),
    n3 = GX[d] * (x - 1) + GY[d] * (y - 1);
  const q = n0 + (n1 - n0) * u;
  return (q + (n2 + (n3 - n2) * u - q) * v) * 1.5;
}
function fbm(x, y, o) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += noise2(x, y) * a;
    n += a;
    x = x * 2.03 + 17.1;
    y = y * 2.03 - 9.7;
    a *= 0.5;
  }
  return s / n;
}

/* ---------- mat4, column-major ---------- */
const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) {
      const x = b[c * 4],
        y = b[c * 4 + 1],
        z = b[c * 4 + 2],
        w = b[c * 4 + 3];
      const r0 = a[0] * x + a[4] * y + a[8] * z + a[12] * w,
        r1 = a[1] * x + a[5] * y + a[9] * z + a[13] * w,
        r2 = a[2] * x + a[6] * y + a[10] * z + a[14] * w,
        r3 = a[3] * x + a[7] * y + a[11] * z + a[15] * w;
      o[c * 4] = r0;
      o[c * 4 + 1] = r1;
      o[c * 4 + 2] = r2;
      o[c * 4 + 3] = r3;
    }
    return o;
  },
  t: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  s: (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  rx(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  },
  ry(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  },
  rz(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  },
  chain(...m) {
    let r = m[0];
    for (let i = 1; i < m.length; i++) r = M4.mul(r, m[i]);
    return r;
  },
  /* rotate about a pivot, then put that pivot at a new place */
  joint(px, py, pz, R, tx = px, ty = py, tz = pz) {
    const m = new Float32Array(R);
    m[12] = tx - (R[0] * px + R[4] * py + R[8] * pz);
    m[13] = ty - (R[1] * px + R[5] * py + R[9] * pz);
    m[14] = tz - (R[2] * px + R[6] * py + R[10] * pz);
    return m;
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
  },
  ortho(w, h, n, f) {
    return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  },
  look(e, c, u = [0, 1, 0]) {
    let z = V3.norm(V3.sub(e, c)),
      x = V3.norm(V3.cross(u, z)),
      y = V3.cross(z, x);
    return new Float32Array([
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -V3.dot(x, e),
      -V3.dot(y, e),
      -V3.dot(z, e),
      1,
    ]);
  },
  inv(m) {
    const o = new Float32Array(16),
      [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m;
    const A = a * f - b * e,
      B = a * g - c * e,
      C = a * h - d * e,
      D = b * g - c * f,
      E = b * h - d * f,
      F = c * h - d * g,
      G = i * p - j * n,
      H = i * q - k * n,
      I = i * r - l * n,
      J = j * q - k * p,
      K = j * r - l * p,
      L = k * r - l * q;
    let t = A * L - B * K + C * J + D * I - E * H + F * G;
    if (!t) return M4.id();
    t = 1 / t;
    o[0] = (f * L - g * K + h * J) * t;
    o[1] = (c * K - b * L - d * J) * t;
    o[2] = (p * F - q * E + r * D) * t;
    o[3] = (k * E - j * F - l * D) * t;
    o[4] = (g * I - e * L - h * H) * t;
    o[5] = (a * L - c * I + d * H) * t;
    o[6] = (q * C - n * F - r * B) * t;
    o[7] = (i * F - k * C + l * B) * t;
    o[8] = (e * K - f * I + h * G) * t;
    o[9] = (b * I - a * K - d * G) * t;
    o[10] = (n * E - p * C + r * A) * t;
    o[11] = (j * C - i * E - l * A) * t;
    o[12] = (f * H - e * J - g * G) * t;
    o[13] = (a * J - b * H + c * G) * t;
    o[14] = (p * B - n * D - q * A) * t;
    o[15] = (i * D - j * B + k * A) * t;
    return o;
  },
  pt: (m, x, y, z) => [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ],
};
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
};

/* ---------- WebGL ---------- */
let gl;
/* which texture unit each picture always sits in */
const UNITS = { uShadow: 0, uNoise: 1, uHeight: 2, uGround: 3, uNorm: 4, uLeafT: 5, uYard: 6, uLamp: 7, uSnowM: 8 };
class Prog {
  constructor(vs, fs, name, attrs) {
    const mk = (t, s) => {
      const h = gl.createShader(t);
      gl.shaderSource(h, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n' + s);
      gl.compileShader(h);
      return h;
    };
    const v = mk(gl.VERTEX_SHADER, vs),
      f = mk(gl.FRAGMENT_SHADER, fs),
      p = (this.p = gl.createProgram());
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    (attrs || ['aPos', 'aNor', 'aCol', 'aI0', 'aI1', 'aBone', 'aWt', 'aMat']).forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(name + ': ' + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f) + gl.getProgramInfoLog(p));
    this.u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i),
        nm = a.name.replace('[0]', '');
      this.u[nm] = [gl.getUniformLocation(p, a.name), a.type, a.size];
    }
    gl.useProgram(p);
    for (const k in UNITS) if (this.u[k]) gl.uniform1i(this.u[k][0], UNITS[k]);
  }
  use(o) {
    gl.useProgram(this.p);
    if (o) this.set(o);
    return this;
  }
  set(o) {
    for (const k in o) {
      const u = this.u[k];
      if (!u) continue;
      const v = o[k],
        l = u[0];
      switch (u[1]) {
        case gl.FLOAT:
          u[2] > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v);
          break;
        case gl.FLOAT_VEC2:
          gl.uniform2fv(l, v);
          break;
        case gl.FLOAT_VEC3:
          gl.uniform3fv(l, v);
          break;
        case gl.FLOAT_VEC4:
          gl.uniform4fv(l, v);
          break;
        case gl.FLOAT_MAT4:
          gl.uniformMatrix4fv(l, false, v);
          break;
        default:
          gl.uniform1i(l, v);
      }
    }
  }
}
function tex2D(w, h, ifmt, fmt, type, data, filter, wrap, mips) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}

/* ---------- surface codes for static meshes (colour alpha) ---------- */
const MAT = { SOLID: 0, LEAF: 1, GLOW: 2, TINT: 3, CLOTH: 4 };

/* A mesh being built: position, normal, colour + surface code. */
class Geo {
  constructor() {
    this.v = [];
    this.i = [];
    this.M = null;
    this.st = [];
  }
  push(m) {
    this.st.push(this.M);
    this.M = this.M ? M4.mul(this.M, m) : m;
    return this;
  }
  pop() {
    this.M = this.st.pop();
    return this;
  }
  vert(p, n, c, m = 0) {
    if (this.M) {
      const M = this.M;
      p = M4.pt(M, p[0], p[1], p[2]);
      n = V3.norm([
        M[0] * n[0] + M[4] * n[1] + M[8] * n[2],
        M[1] * n[0] + M[5] * n[1] + M[9] * n[2],
        M[2] * n[0] + M[6] * n[1] + M[10] * n[2],
      ]);
    }
    this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m);
    return this.v.length / 10 - 1;
  }
  tri(a, b, c, col, m) {
    const n = V3.norm(V3.cross(V3.sub(b, a), V3.sub(c, a)));
    const i = this.vert(a, n, col, m);
    this.vert(b, n, col, m);
    this.vert(c, n, col, m);
    this.i.push(i, i + 1, i + 2);
  }
  quad(a, b, c, d, col, m, col2) {
    const n = V3.norm(V3.cross(V3.sub(b, a), V3.sub(d, a)));
    const i = this.vert(a, n, col, m);
    this.vert(b, n, col, m);
    this.vert(c, n, col2 || col, m);
    this.vert(d, n, col2 || col, m);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  quad2(a, b, c, d, col, m) {
    this.quad(a, b, c, d, col, m);
    this.quad(d, c, b, a, col, m);
  }
  /* centre x,z; base y */
  box(x, y, z, w, h, d, col, m = 0, taper = 1) {
    const X = w / 2,
      Z = d / 2,
      a = X * taper,
      b = Z * taper,
      y1 = y + h,
      lo = col.map((c) => c * 0.86);
    const p = [
      [x - X, y, z - Z],
      [x + X, y, z - Z],
      [x + X, y, z + Z],
      [x - X, y, z + Z],
      [x - a, y1, z - b],
      [x + a, y1, z - b],
      [x + a, y1, z + b],
      [x - a, y1, z + b],
    ];
    this.quad(p[3], p[2], p[6], p[7], lo, m, col);
    this.quad(p[1], p[0], p[4], p[5], lo, m, col);
    this.quad(p[2], p[1], p[5], p[6], lo, m, col);
    this.quad(p[0], p[3], p[7], p[4], lo, m, col);
    this.quad(p[7], p[6], p[5], p[4], col, m);
    this.quad(p[0], p[1], p[2], p[3], lo, m);
  }
  cyl(a, b, r0, r1, seg, col, m = 0, cap = true, col2) {
    const ax = V3.norm(V3.sub(b, a)),
      u = V3.norm(V3.cross(Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], ax)),
      w = V3.cross(ax, u),
      s = this.v.length / 10,
      L = Math.hypot(...V3.sub(b, a)),
      k = (r0 - r1) / L;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * TAU,
        c = Math.cos(t),
        q = Math.sin(t),
        d = [u[0] * c + w[0] * q, u[1] * c + w[1] * q, u[2] * c + w[2] * q],
        n = V3.norm([d[0] + ax[0] * k, d[1] + ax[1] * k, d[2] + ax[2] * k]);
      this.vert([a[0] + d[0] * r0, a[1] + d[1] * r0, a[2] + d[2] * r0], n, col, m);
      this.vert([b[0] + d[0] * r1, b[1] + d[1] * r1, b[2] + d[2] * r1], n, col2 || col, m);
    }
    for (let i = 0; i < seg; i++) {
      const j = s + i * 2;
      this.i.push(j, j + 2, j + 3, j, j + 3, j + 1);
    }
    if (cap)
      for (const [c, r, n, f] of [
        [a, r0, V3.mul(ax, -1), 1],
        [b, r1, ax, 0],
      ])
        if (r > 0.001) {
          const o = this.vert(c, n, col, m);
          for (let i = 0; i <= seg; i++) {
            const t = (i / seg) * TAU,
              p = Math.cos(t),
              q = Math.sin(t);
            this.vert([c[0] + (u[0] * p + w[0] * q) * r, c[1] + (u[1] * p + w[1] * q) * r, c[2] + (u[2] * p + w[2] * q) * r], n, col, m);
          }
          for (let i = 0; i < seg; i++) f ? this.i.push(o, o + i + 2, o + i + 1) : this.i.push(o, o + i + 1, o + i + 2);
        }
  }
  /* sphere-ish blob. bump roughens it, flat gives facets, nc pulls normals towards a shared centre */
  blob(c, r, det, col, m = 0, o = {}) {
    const S = icoSphere(det),
      R = Array.isArray(r) ? r : [r, r, r],
      P = [],
      sd = o.seed || 0;
    for (const p of S.p) {
      const k = 1 + (o.bump || 0) * noise2(p[0] * 2.3 + sd * 7.1 + p[2], p[1] * 2.3 + sd * 3.3 - p[2] * 1.7);
      P.push([c[0] + p[0] * R[0] * k, c[1] + p[1] * R[1] * k, c[2] + p[2] * R[2] * k]);
    }
    const shade = (p) => {
      const t = clamp(((p[1] - c[1]) / R[1]) * 0.5 + 0.5, 0, 1),
        lo = o.lo || col;
      return mix3(lo, col, t);
    };
    if (o.flat) {
      for (const f of S.f) {
        const a = P[f[0]],
          b = P[f[1]],
          d = P[f[2]],
          mid = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, 0];
        this.tri(a, b, d, shade(mid), m);
      }
      return;
    }
    const s = this.v.length / 10;
    P.forEach((p, i) => {
      let n = V3.norm([S.p[i][0] / R[0], S.p[i][1] / R[1], S.p[i][2] / R[2]]);
      if (o.nc) n = V3.norm(V3.add(V3.mul(n, 0.55), V3.mul(V3.norm(V3.sub(p, o.nc)), 0.6)));
      this.vert(p, n, shade(p), m);
    });
    for (const f of S.f) this.i.push(s + f[0], s + f[1], s + f[2]);
  }
  /* gable roof, ridge along x */
  roof(x, y, z, w, h, d, over, col, gable, thick = 0.18) {
    const X = w / 2 + over,
      Z = d / 2 + over,
      y0 = y - (over * h) / (d / 2),
      dk = col.map((c) => c * 0.72);
    for (const s of [1, -1]) {
      const a = [x - X * s, y0, z + Z * s],
        b = [x + X * s, y0, z + Z * s],
        c = [x + X * s, y + h, z],
        e = [x - X * s, y + h, z],
        up = (p) => [p[0], p[1] + thick, p[2]];
      this.quad(up(a), up(b), up(c), up(e), dk, 0, col);
      this.quad(e, c, b, a, dk);
      this.quad(a, b, up(b), up(a), dk);
      this.quad(b, c, up(c), up(b), dk);
      this.quad(e, a, up(a), up(e), dk);
    }
    if (gable)
      for (const s of [1, -1]) {
        const g = x + (s * w) / 2;
        s > 0
          ? this.tri([g, y, z + d / 2], [g, y, z - d / 2], [g, y + h, z], gable)
          : this.tri([g, y, z - d / 2], [g, y, z + d / 2], [g, y + h, z], gable);
      }
  }
  beam(a, b, w, col, m) {
    this.cyl(a, b, w * 0.7, w * 0.7, 4, col, m);
  }
  build() {
    return meshOf([this.pack()]);
  }
  /* the finished shape as plain numbers, so that several can be joined into one mesh later */
  pack() {
    const n = this.v.length / 10,
      buf = new ArrayBuffer(n * 28),
      f = new Float32Array(buf),
      u = new Uint8Array(buf);
    for (let i = 0; i < n; i++) {
      const o = i * 10;
      for (let k = 0; k < 6; k++) f[i * 7 + k] = this.v[o + k];
      for (let k = 0; k < 3; k++) u[i * 28 + 24 + k] = clamp(this.v[o + 6 + k], 0, 1) * 255;
      u[i * 28 + 27] = this.v[o + 9] * 40;
    }
    return { b: u, i: Uint32Array.from(this.i), n };
  }
}
/* one mesh out of any number of shapes */
function meshOf(P) {
  let n = 0,
    m = 0;
  for (const p of P) {
    n += p.n;
    m += p.i.length;
  }
  const big = n > 65535,
    one = P.length === 1,
    buf = one ? P[0].b : new Uint8Array(n * 28),
    ix = big ? new Uint32Array(m) : new Uint16Array(m);
  let a = 0,
    e = 0;
  for (const p of P) {
    if (!one) buf.set(p.b, a * 28);
    const I = p.i;
    for (let k = 0; k < I.length; k++) ix[e + k] = I[k] + a;
    a += p.n;
    e += I.length;
  }
  const vb = gl.createBuffer(),
    ib = gl.createBuffer(),
    vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 24);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {
    vao,
    vb,
    ib,
    n: ix.length,
    t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
    tris: ix.length / 3,
    free() {
      gl.deleteBuffer(vb);
      gl.deleteBuffer(ib);
      gl.deleteVertexArray(vao);
    },
  };
}
const ICO = [];
function icoSphere(d) {
  if (ICO[d]) return ICO[d];
  if (d === 0) {
    const t = (1 + Math.sqrt(5)) / 2;
    const p = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ].map(V3.norm);
    const f = [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1],
    ];
    return (ICO[0] = { p, f });
  }
  const b = icoSphere(d - 1),
    p = b.p.slice(),
    f = [],
    key = {};
  const mid = (i, j) => {
    const k = i < j ? i + '_' + j : j + '_' + i;
    return key[k] ?? (key[k] = p.push(V3.norm(V3.add(p[i], p[j]))) - 1);
  };
  for (const [x, y, z] of b.f) {
    const u = mid(x, y),
      v = mid(y, z),
      w = mid(z, x);
    f.push([x, u, w], [y, v, u], [z, w, v], [u, v, w]);
  }
  return (ICO[d] = { p, f });
}

/* ---------- implicit surfaces: smooth creatures from capsules ---------- */
/* prim: {a:[x,y,z], b:[x,y,z], r0, r1, k: blend radius, sx: sideways squash, bone, mir: use |x|} */
function primDist(p, x, y, z) {
  const ax = p.a[0],
    ay = p.a[1],
    az = p.a[2];
  if (p.mir && x < 0) x = -x;
  const isx = 1 / (p.sx || 1),
    px = (x - ax) * isx,
    py = y - ay,
    pz = z - az,
    bx = (p.b[0] - ax) * isx,
    by = p.b[1] - ay,
    bz = p.b[2] - az;
  const bb = bx * bx + by * by + bz * bz,
    t = bb ? clamp((px * bx + py * by + pz * bz) / bb, 0, 1) : 0;
  const dx = px - bx * t,
    dy = py - by * t,
    dz = pz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r0 + (p.r1 - p.r0) * t);
}
function sdfOf(prims) {
  return (x, y, z) => {
    let d = 9;
    for (const p of prims) {
      const e = primDist(p, x, y, z),
        k = p.k || 0.02,
        h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
    return d;
  };
}
function surfaceNets(sdf, lo, hi, cell) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1,
    ny = Math.ceil((hi[1] - lo[1]) / cell) + 1,
    nz = Math.ceil((hi[2] - lo[2]) / cell) + 1,
    F = new Float32Array(nx * ny * nz);
  for (let k = 0, o = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) F[o] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const ID = new Int32Array(nx * ny * nz).fill(-1),
    P = [],
    I = [],
    sx = 1,
    sy = nx,
    sz = nx * ny,
    C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const E = [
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
  ];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = i + j * sy + k * sz;
        let mask = 0;
        for (let c = 0; c < 8; c++) if (F[o + C[c]] < 0) mask |= 1 << c;
        if (!mask || mask === 255) continue;
        let X = 0,
          Y = 0,
          Z = 0,
          n = 0;
        for (const [a, b] of E) {
          const fa = F[o + C[a]],
            fb = F[o + C[b]];
          if (fa < 0 === fb < 0) continue;
          const t = fa / (fa - fb);
          X += lerp(a & 1, b & 1, t);
          Y += lerp((a >> 1) & 1, (b >> 1) & 1, t);
          Z += lerp(a >> 2, b >> 2, t);
          n++;
        }
        ID[o] = P.length;
        P.push([lo[0] + (i + X / n) * cell, lo[1] + (j + Y / n) * cell, lo[2] + (k + Z / n) * cell]);
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = i + j * sy + k * sz,
          s = F[o] < 0;
        for (const [d, u, v] of [
          [sx, sy, sz],
          [sy, sz, sx],
          [sz, sx, sy],
        ]) {
          if (s === F[o + d] < 0) continue;
          const a = ID[o],
            b = ID[o - u],
            c = ID[o - u - v],
            e = ID[o - v];
          if (a < 0 || b < 0 || c < 0 || e < 0) continue;
          s ? I.push(a, b, c, a, c, e) : I.push(a, c, b, a, e, c);
        }
      }
  const e = cell * 0.5,
    Nn = P.map((p) =>
      V3.norm([
        sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]),
        sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]),
        sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e),
      ]),
    );
  return { P, N: Nn, I };
}

/* A skinned mesh being built. mat = surface id, aux = free per-vertex value (tip factor or pattern u,v) */
class Skin {
  constructor() {
    this.v = [];
    this.i = [];
  }
  vert(p, n, w, mat, col = [1, 1, 1], u = 0, v = 0) {
    const s = w
      .slice()
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    let t = 0;
    for (const e of s) t += e[1];
    while (s.length < 4) s.push([0, 0]);
    if (this.fix) p = this.fix(p);
    this.v.push([p, n, s.map((e) => e[0]), s.map((e) => e[1] / t), mat, col, u, v]);
    return this.v.length - 1;
  }
  sdf(prims, lo, hi, cell, mat, col) {
    const R = surfaceNets(sdfOf(prims), lo, hi, cell),
      b = this.v.length;
    R.P.forEach((p, i) => {
      const W = {};
      for (const q of prims) {
        const d = Math.max(primDist(q, p[0], p[1], p[2]), 0) + 0.012,
          bone = Array.isArray(q.bone) ? q.bone[p[0] > 0 ? 0 : 1] : q.bone,
          w = 1 / (d * d * d);
        W[bone] = Math.max(W[bone] || 0, w);
      }
      this.vert(
        p,
        R.N[i],
        Object.entries(W).map(([k, w]) => [+k, w]),
        mat,
        typeof col === 'function' ? col(p) : col,
      );
    });
    for (const k of R.I) this.i.push(b + k);
    return this;
  }
  /* tube through sections {c:[x,y,z], r:[side,up], w:[[bone,weight]]} */
  tube(S, seg, mat, col, sideAxis = [1, 0, 0]) {
    const b = this.v.length;
    S.forEach((s, k) => {
      const d = V3.norm(V3.sub(S[Math.min(k + 1, S.length - 1)].c, S[Math.max(k - 1, 0)].c));
      let u = V3.norm(V3.cross(d, sideAxis));
      const w = V3.cross(u, d);
      for (let i = 0; i < seg; i++) {
        const t = (i / seg) * TAU,
          c = Math.cos(t),
          q = Math.sin(t),
          n = V3.norm(V3.add(V3.mul(w, c / Math.max(s.r[0], 0.004)), V3.mul(u, q / Math.max(s.r[1], 0.004))));
        this.vert(
          [0, 1, 2].map((a) => s.c[a] + w[a] * c * s.r[0] + u[a] * q * s.r[1]),
          n,
          s.w,
          mat,
          col,
          k / (S.length - 1),
          i / seg,
        );
      }
    });
    const n = S.length;
    for (let k = 0; k < n - 1; k++)
      for (let i = 0; i < seg; i++) {
        const a = b + k * seg + i,
          c = b + k * seg + ((i + 1) % seg);
        this.i.push(a, c, c + seg, a, c + seg, a + seg);
      }
    for (const [k, f] of [
      [0, 0],
      [n - 1, 1],
    ])
      for (let i = 1; i < seg - 1; i++) {
        const o = b + k * seg;
        f ? this.i.push(o, o + i, o + i + 1) : this.i.push(o, o + i + 1, o + i);
      }
  }
  box(a, b, w, col, mat = 0) {
    for (let ax = 0; ax < 3; ax++)
      for (const sg of [0, 1]) {
        const u = (ax + 1) % 3,
          v = (ax + 2) % 3,
          n = [0, 0, 0],
          o = this.v.length;
        n[ax] = sg ? 1 : -1;
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const p = [0, 0, 0];
          p[ax] = sg ? b[ax] : a[ax];
          p[u] = i ? b[u] : a[u];
          p[v] = j ? b[v] : a[v];
          this.vert(p, n, w, mat, col);
        }
        sg ? this.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : this.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
      }
    return this;
  }
  ball(c, r, w, mat, col, det = 1) {
    const S = icoSphere(det),
      b = this.v.length,
      R = Array.isArray(r) ? r : [r, r, r];
    for (const p of S.p)
      this.vert(
        [c[0] + p[0] * R[0], c[1] + p[1] * R[1], c[2] + p[2] * R[2]],
        V3.norm([p[0] / R[0], p[1] / R[1], p[2] / R[2]]),
        w,
        mat,
        col,
      );
    for (const f of S.f) this.i.push(b + f[0], b + f[1], b + f[2]);
  }
  build() {
    const n = this.v.length,
      S = 44,
      buf = new ArrayBuffer(n * S),
      f = new Float32Array(buf),
      u = new Uint8Array(buf);
    this.v.forEach((v, i) => {
      const a = i * 11,
        b = i * S;
      for (let k = 0; k < 3; k++) {
        f[a + k] = v[0][k];
        f[a + 3 + k] = v[1][k];
      }
      for (let k = 0; k < 4; k++) {
        u[b + 24 + k] = v[2][k];
        u[b + 28 + k] = Math.round(v[3][k] * 255);
      }
      f[a + 8] = v[4] + clamp(v[6], 0, 0.99);
      f[a + 9] = v[7];
      for (let k = 0; k < 3; k++) u[b + 40 + k] = clamp(v[5][k], 0, 1) * 255;
    });
    const vb = gl.createBuffer(),
      ib = gl.createBuffer(),
      vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const at = (l, c, t, nm, o) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, c, t, nm, S, o);
    };
    at(0, 3, gl.FLOAT, false, 0);
    at(1, 3, gl.FLOAT, false, 12);
    at(5, 4, gl.UNSIGNED_BYTE, false, 24);
    at(6, 4, gl.UNSIGNED_BYTE, true, 28);
    at(7, 2, gl.FLOAT, false, 32);
    at(2, 3, gl.UNSIGNED_BYTE, true, 40);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const ix = n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: ix.length, t: n > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, tris: ix.length / 3 };
  }
}
