"use client";

import { useEffect, useRef, useState } from "react";
import type { Look } from "@/lib/looks.ts";

export type Mood = "idle" | "listening" | "thinking" | "speaking" | "rest";

// Six looks, no 3D library. "dots" is a cloud of points; the others are drawn pixel by pixel.
const HEAD = `
precision highp float;
uniform vec2 uSize;
uniform float uTime, uFlow, uLevel, uWobble, uScale, uDark;
uniform vec3 uA, uB, uC; // bottom, middle, top
// Simplex noise, Ashima Arts / Stefan Gustavson, MIT.
vec3 mod289(vec3 x) { return x - floor(x / 289.0) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x / 289.0) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy)), x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz), l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - 0.5;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = vec3(0.285714285714, -0.928571428571, 0.142857142857);
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z), x_ = floor(j * ns.z), y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy, y = y_ * ns.x + ns.yyyy, h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0, s1 = floor(b1) * 2.0 + 1.0, sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 n = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
  p0 *= n.x; p1 *= n.y; p2 *= n.z; p3 *= n.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
vec3 ramp(float t) { return t < 0.5 ? mix(uA, uB, smoothstep(0.0, 0.5, t)) : mix(uB, uC, smoothstep(0.5, 1.0, t)); }
`;

const QUAD = `attribute vec3 p; void main() { gl_Position = vec4(p.xy, 0.0, 1.0); }`;
const BODY = `
uniform sampler2D uGlyphs;
float outline(vec2 dir) { // slow large lobes, plus ripples that only the voice brings in
  return uScale * (0.70 + uWobble * snoise(vec3(dir * 0.72, uTime * 0.35))
    + uLevel * 0.06 * snoise(vec3(dir * 1.35, uTime * 1.2)) + uLevel * 0.07);
}
`;
const START = `
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / uSize.y;
  float r = length(uv);
  float edge = outline(uv / max(r, 0.0001));
  float px = 2.5 / uSize.y;
  float body = 1.0 - smoothstep(edge - px, edge + px, r);
  float q = clamp(r / edge, 0.0, 1.0);
  float z = sqrt(1.0 - q * q * 0.96);
  float glow = exp(-max(r - edge, 0.0) * (8.5 - uLevel * 3.5)) * (0.20 + uLevel * 0.25) * smoothstep(1.0, 0.82, r);
`;

const FRAGMENTS: Record<Exclude<Look, "dots">, string> = {
  // Colour folding slowly under a smooth surface.
  soft: `${START}
  vec3 s = vec3(uv / edge * (0.75 + 0.35 * (1.0 - z)), uFlow * 0.22);
  vec2 warp = vec2(snoise(s * 0.7), snoise(s * 0.7 + 7.3));
  float f1 = snoise(vec3(s.xy * 0.7 + warp * 0.35, s.z + 3.0)) * 0.5 + 0.5;
  float f2 = snoise(vec3(s.xy * 0.85 - warp * 0.3, s.z + 11.0)) * 0.5 + 0.5;
  vec3 col = mix(uA, uB, smoothstep(0.18, 0.82, f1));
  col = mix(col, uC, smoothstep(0.45, 0.95, f2) * 0.9);
  float light = dot(normalize(vec3(uv / edge, z + 0.25)), normalize(vec3(-0.45, 0.65, 0.75)));
  col = col * (0.88 + 0.2 * light) + pow(max(light, 0.0), 9.0) * 0.28;
  gl_FragColor = vec4(mix(mix(uA, uB, 0.5) * glow, min(col, 1.0), body), max(body, glow));
}`,
  // Fine printed grain, dense on one side and thinning to nothing on the other.
  grain: `${START}
  vec2 cell = floor(gl_FragCoord.xy / max(1.0, uSize.y / 300.0));
  float hash = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  float drift = snoise(vec3(uv * 0.6, uFlow * 0.18)) * 0.45;
  float side = uv.x * 0.75 + uv.y * 0.35 + drift;
  float density = 1.0 - smoothstep(-0.25, 0.95, side) * (0.88 - uLevel * 0.4);
  vec3 col = mix(uC, uB, smoothstep(-0.5, 0.45, uv.y + drift * 0.7));
  col = mix(col, uA, smoothstep(0.25, 0.9, uv.y - uv.x * 0.6 + drift));
  float a = body * step(hash, density);
  gl_FragColor = vec4(col * a, a);
}`,
  // A dark drop with a bright, folded rim.
  glass: `${START}
  vec3 s = vec3(uv / edge, uFlow * 0.25);
  float turn = snoise(vec3(uv / max(r, 0.0001) * 0.6, uFlow * 0.2)) * 0.5 + 0.5;
  float fold = snoise(s * vec3(1.0, 1.7, 1.0) + vec3(0.0, 0.0, 4.0));
  float line = pow(1.0 - abs(fold), 14.0) * smoothstep(0.45, 0.95, q);
  float rim = pow(q, 7.0 - uLevel * 3.0);
  vec3 tint = mix(mix(uC, uB, smoothstep(0.35, 0.85, turn)), uA, smoothstep(0.75, 1.0, turn) * 0.7);
  vec3 col = vec3(0.015, 0.015, 0.06) + tint * rim * 1.15 + tint * line * 0.8;
  col += vec3(1.0) * pow(q, 22.0) * (0.25 + 0.5 * turn);
  col += tint * smoothstep(0.35, 0.0, abs(q - 0.72 - fold * 0.12)) * 0.16;
  gl_FragColor = vec4(mix(tint * glow, min(col, 1.0), body), max(body, glow));
}`,
  // A lit globe with patches of colour floating on it.
  bubble: `${START}
  vec3 s = vec3(uv / edge, z);
  float turn = uFlow * 0.12;
  s.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * s.xz;
  float cells = snoise(s * 1.15 + vec3(0.0, uFlow * 0.08, 0.0));
  float patches = smoothstep(-0.12, 0.10, cells);
  float bands = snoise(s * 0.9 + vec3(uFlow * 0.1, 3.0, 0.0)) * 0.5 + 0.5;
  vec3 shell = mix(uC, vec3(1.0), 0.22 + 0.45 * z);
  vec3 film = mix(mix(uC, uB, smoothstep(0.25, 0.6, bands)), uA, smoothstep(0.65, 0.95, bands));
  film = mix(film, vec3(1.0), 0.45 * (1.0 - smoothstep(0.0, 0.16, abs(cells - 0.02)))); // light catches the edge of each patch
  vec3 col = mix(shell, film, patches * 0.88);
  col = mix(col, mix(uC, vec3(1.0), 0.35), pow(q, 5.0) * 0.75);
  col += pow(max(dot(vec3(uv / edge, z), normalize(vec3(-0.4, 0.6, 0.7))), 0.0), 24.0) * 0.45;
  float halo = glow * 1.7;
  gl_FragColor = vec4(mix(uC * halo, min(col, 1.0), body), max(body, min(halo, 1.0)));
}`,
  // Text characters. Brighter parts get denser characters.
  ascii: `void main() {
  const float N = 32.0;
  vec2 grid = gl_FragCoord.xy / uSize * N;
  vec2 c = (floor(grid) + 0.5) / N * 2.0 - 1.0;
  float r = length(c);
  float edge = outline(c / max(r, 0.0001)) * 1.12;
  float q = r / edge;
  float z = sqrt(max(0.0, 1.0 - q * q));
  float wave = snoise(vec3(c * 1.5, uFlow * 0.45)) * 0.5 + 0.5;
  float light = max(0.0, dot(vec3(c / edge, z), normalize(vec3(-0.45, 0.6, 0.65))));
  float lum = 0.2 + wave * 0.5 + light * 0.34 + pow(min(q, 1.0), 6.0) * 0.25 + uLevel * 0.35;
  float index = floor(clamp(lum, 0.0, 0.99) * 8.0);
  float a = texture2D(uGlyphs, vec2((index + fract(grid.x)) / 8.0, fract(grid.y))).a * step(q, 1.0);
  a *= mix(0.75 + 0.25 * lum, 1.0, 1.0 - uDark);
  vec3 ink = ramp(c.y * 0.62 + 0.5 + (wave - 0.5) * 0.35);
  gl_FragColor = vec4(mix(ink, min(ink * 1.15 + 0.12, 1.0), uDark) * a, a);
}`,
};

const POINTS = `
attribute vec3 p;
varying vec4 vColor;
void main() {
  float turn = uFlow * 0.10;
  vec3 d = p;
  d.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * d.xz;
  float swell = snoise(d * 0.9 + vec3(0.0, uTime * 0.30, 0.0));
  float spray = snoise(d * 2.6 + vec3(uTime * 0.5, 0.0, 4.0));
  float seed = fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float r = uScale * (0.72 + uWobble * 0.7 * swell + (0.025 + uLevel * 0.10) * spray + uLevel * 0.05
    + pow(seed, 14.0) * (0.09 + uLevel * 0.16));
  vec3 at = d * r;
  gl_Position = vec4(at.xy, 0.0, 1.0);
  float rim = pow(1.0 - abs(d.z), 2.0);
  float spark = step(0.994, fract(seed * 91.7));
  gl_PointSize = uSize.y / 320.0 * (1.55 + rim * 0.8 + spark * 1.1 + uLevel * 0.5);
  float a = (0.34 + 0.62 * rim + 0.55 * smoothstep(0.05, 0.7, spray)) * mix(1.25, 1.0, uDark);
  vec3 col = ramp(clamp(at.y * 0.66 + 0.5 + swell * 0.12, 0.0, 1.0));
  col = mix(col, vec3(1.0), spark * uDark * 0.8);
  vColor = vec4(col, clamp(a + spark * 0.5, 0.0, 1.0));
}`;
const POINT_FRAG = `precision highp float; varying vec4 vColor;
void main() {
  float a = vColor.a * (1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5)));
  gl_FragColor = vec4(vColor.rgb * a, a);
}`;

/** Points spread evenly over a sphere. */
function sphere(n: number) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    out.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
  }
  return out;
}

function glyphs() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.font = "800 74px ui-monospace, Menlo, Consolas, monospace";
  x.textAlign = "center";
  x.textBaseline = "middle";
  [..." .:+*%#@"].forEach((g, i) => x.fillText(g, i * 64 + 32, 34));
  return c;
}

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
// Warm while Talab listens, cool while it speaks. Bottom, middle, top.
const RAMP: [RGB, RGB, RGB][] = [
  [rgb("#ff7a2f"), rgb("#f2386f"), rgb("#4b7bff")],
  [rgb("#ffb25c"), rgb("#8f83f5"), rgb("#35a2ff")],
  [rgb("#2fd3a4"), rgb("#1cb5da"), rgb("#3c78ff")],
];
const HOT: [RGB, RGB, RGB] = [rgb("#ff9a2b"), rgb("#ff2f5f"), rgb("#8a63ff")];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const palette = (mood: Mood) => (mood === "listening" ? HOT : RAMP[{ idle: 0, thinking: 1, speaking: 2, rest: 0 }[mood]]);

const SHAPE: Record<Mood, { wobble: number; speed: number; scale: number }> = {
  idle: { wobble: 0.055, speed: 0.55, scale: 1 },
  listening: { wobble: 0.07, speed: 1, scale: 1.03 },
  thinking: { wobble: 0.11, speed: 2.2, scale: 0.9 },
  speaking: { wobble: 0.06, speed: 0.9, scale: 1 },
  rest: { wobble: 0.04, speed: 0.3, scale: 0.95 },
};

type Live = { current: { getLevel: () => number } };

/** CSS stand-in: still grows with both voices. */
function softBlob(el: HTMLElement, live: Live) {
  const id = setInterval(() => {
    el.style.setProperty("--grow", String(1 + Math.min(1, live.current.getLevel()) * 0.16));
  }, 80);
  return () => clearInterval(id);
}

/**
 * `getLevel` is read on every frame, so sound never re-renders React.
 */
export function Blob({ look, mood, getLevel }: { look: Look; mood: Mood; getLevel: () => number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ mood, getLevel });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    live.current = { mood, getLevel };
  });

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    if (!gl) return softBlob(el.parentElement!, live); // no usable WebGL: keep the CSS version
    const dots = look === "dots";
    const program = gl.createProgram()!;
    const vertex = dots ? HEAD + POINTS : QUAD;
    const fragment = dots ? POINT_FRAG : HEAD + BODY + FRAGMENTS[look];
    for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return softBlob(el.parentElement!, live);
    gl.useProgram(program);
    const points = dots ? sphere(12000) : new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let texture: WebGLTexture | null = null;
    if (look === "ascii") {
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphs());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    const u = (name: string) => gl.getUniformLocation(program, name);
    const loc = { size: u("uSize"), time: u("uTime"), flow: u("uFlow"), level: u("uLevel"), wobble: u("uWobble"), scale: u("uScale"), dark: u("uDark"), a: u("uA"), b: u("uB"), c: u("uC") };

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const dark = matchMedia("(prefers-color-scheme: dark)");
    let side = Math.round(320 * Math.min(2, devicePixelRatio || 1)); // fixed, so resizing is only a CSS transform
    el.width = el.height = side;
    gl.viewport(0, 0, side, side);

    const s = { time: 4, flow: 4, level: 0, wobble: 0.055, scale: 1, col: palette("idle").flat() };
    let last = performance.now();
    let frame = 0;
    let slow = 0;
    let drawn = "";
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (still.matches) {
        // Reduced motion: repaint only when the state itself changes.
        const key = `${live.current.mood} ${dark.matches}`;
        if (key === drawn) { last = now; return; }
        drawn = key;
      }
      // Several slow frames in a row: draw fewer pixels.
      slow = now - last > 28 && now - last < 500 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 24 && side > 200) {
        side = Math.round(side / 1.6);
        el.width = el.height = side;
        gl.viewport(0, 0, side, side);
        slow = 0;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { mood, getLevel } = live.current;
      const to = SHAPE[mood];
      const ease = still.matches ? 1 : 1 - Math.exp(-dt * 3.5);
      const target = still.matches ? 0 : Math.min(1, getLevel());
      s.level += (target - s.level) * (1 - Math.exp(-dt * (target > s.level ? 22 : 6))); // quick up, slow down
      s.wobble = mix(s.wobble, to.wobble, ease);
      if (!still.matches) {
        s.time += dt * to.speed;
        s.flow += dt * (to.speed + s.level * 2.5);
      }
      s.scale = mix(s.scale, to.scale, ease);
      const goal = palette(mood).flat();
      s.col = s.col.map((v, i) => mix(v, goal[i], still.matches ? 1 : 1 - Math.exp(-dt * 2.5)));
      gl.uniform2f(loc.size, side, side);
      gl.uniform1f(loc.time, s.time);
      gl.uniform1f(loc.flow, s.flow);
      gl.uniform1f(loc.level, s.level);
      gl.uniform1f(loc.wobble, s.wobble);
      gl.uniform1f(loc.scale, s.scale);
      gl.uniform3fv(loc.a, s.col.slice(0, 3));
      gl.uniform3fv(loc.b, s.col.slice(3, 6));
      gl.uniform3fv(loc.c, s.col.slice(6, 9));
      gl.uniform1f(loc.dark, dark.matches ? 1 : 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(dots ? gl.POINTS : gl.TRIANGLES, 0, points.length / 3);
    };
    frame = requestAnimationFrame(draw);
    setReady(true);
    const lost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      setReady(false);
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("webglcontextlost", lost);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
    };
  }, [look]);

  return (
    <span className={`blob ${mood}${ready ? " ready" : ""}`} aria-hidden="true">
      <canvas ref={canvas} />
    </span>
  );
}
