'use client';
import { useEffect, useRef } from 'react';
import { Palette } from '@/lib/palette';

/**
 * The planet's body, drawn by one small WebGL shader on one canvas.
 *
 * It replaces a stack of large blurred CSS layers (halo, body, swells, rim lobes, shimmer, highlight,
 * grain). Those had to be repainted and composited every frame, and on big screens Chrome dropped
 * parts of them (the flicker). One canvas is one texture: nothing to drop.
 *
 * What it draws, from the centre out:
 * - the light centre behind the text, then the body behind the wheel icons, then the deep rim.
 *   Inside ~60% of the radius the colour depends only on the distance from the centre, so the
 *   text contrast is the same as before (≥ 4.5:1) at every moment;
 * - small soft hills that travel slowly around the edge;
 * - fine rays of light that stream out past the edge and drift;
 * - a highlight that wanders a little, a slow breath, and a fine grain.
 * Colours glide to a new palette over ~1.4 s, like the CSS transition did.
 */

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `precision highp float;
varying vec2 uv;
uniform float t;
uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
uniform float px;
const float PI = 3.14159265;

float hash(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 q = vec2(uv.x, -uv.y);
  float r = length(q);
  float a = atan(q.y, q.x);

  // a slow, uneven breath of the whole body
  float breath = 1.0 + 0.012 * sin(t * 0.57) + 0.008 * sin(t * 0.23 + 1.7);
  r /= breath;

  // small soft hills that travel round the edge, each at its own speed
  float hills = 0.008 * sin(9.0 * a - t * 0.21 + 0.6)
              + 0.007 * sin(13.0 * a + t * 0.16 + 2.1)
              + 0.005 * sin(17.0 * a - t * 0.27 + 4.0)
              + 0.006 * sin(4.0 * a + t * 0.09);

  // fine rays of light: thin streaks of different widths that drift and swell slowly
  float rays = 0.0;
  rays += 0.45 * pow(0.5 + 0.5 * sin(19.0 * a + t * 0.06 + 1.5 * sin(t * 0.04)), 2.0);
  rays += 0.35 * pow(0.5 + 0.5 * sin(31.0 * a - t * 0.08 + 1.3), 2.0);
  rays += 0.30 * pow(0.5 + 0.5 * sin(47.0 * a + t * 0.05 + 2.0 * sin(a * 2.0 + t * 0.03)), 3.0);
  rays += 0.20 * (0.5 + 0.5 * sin(7.0 * a - t * 0.12));
  rays = clamp(rays / 0.85, 0.0, 1.0);
  rays *= 0.7 + 0.3 * sin(3.0 * a + t * 0.27);        // groups of rays brighten and fade

  // body colour by distance only (keeps the text area steady)
  vec3 col;
  float s1 = 0.60, s2 = 0.75;
  vec3 c12 = mix(c1, c2, 0.28);
  if (r < s1 * 0.43) col = mix(c1, c12, r / (s1 * 0.43));
  else if (r < s1 * 0.82) col = mix(c12, c2, (r - s1 * 0.43) / (s1 * 0.82 - s1 * 0.43));
  else col = mix(c2, c3, clamp((r - s1 * 0.82) / (s2 * 0.94 - s1 * 0.82), 0.0, 1.0));

  // the wandering highlight, behind the text: only ever lighter
  vec2 hc = vec2(-0.12 + 0.05 * sin(t * 0.13), 0.16 + 0.04 * sin(t * 0.17 + 1.0));
  float hl = 1.0 - smoothstep(0.0, 0.62, length(q - hc));
  col = mix(col, vec3(1.0, 0.98, 0.94), 0.16 * hl * hl);

  // edge: the body feathers out from ~0.68 of the radius; hills move the edge;
  // rays stretch the feathering in thin streaks, more the further out
  float edge = 0.68 + hills;
  float k = clamp((r - edge) / 0.30, 0.0, 1.0);
  k = clamp(k - 0.32 * (rays - 0.35) * k, 0.0, 1.0);
  float alpha = pow(1.0 - smoothstep(0.0, 1.0, k), 1.6);
  // never reach the canvas edge
  alpha *= 1.0 - smoothstep(0.94, 0.998, r);

  // fine grain, like paper
  float g = hash(floor(gl_FragCoord.xy / px)) - 0.5;
  col += g * 0.022 * smoothstep(0.25, 0.5, r);   // none behind the text

  gl_FragColor = vec4(col * alpha, alpha);
}`;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export default function PlanetCanvas({ palette, onFail }: { palette: Palette; onFail: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef<number[][]>(palette.map(hex));
  target.current = palette.map(hex);

  useEffect(() => {
    const cv = ref.current!;
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }) as WebGLRenderingContext | null;
    if (!gl) return onFail();
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return onFail();
    const pr = gl.createProgram()!;
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return onFail();
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(pr, n);
    const ut = U('t'), u1 = U('c1'), u2 = U('c2'), u3 = U('c3'), upx = U('px');

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = target.current.map((c) => [...c]);
    let raf = 0, last = performance.now(), lastDraw = 0, size = 0;
    const t0 = Math.random() * 200; // each visit starts at a different moment, nothing visibly loops

    const resize = () => {
      const w = cv.clientWidth || 520;
      // soft colour needs few pixels: cap the buffer so big screens stay cheap
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 1100 / w);
      const s = Math.max(64, Math.round(w * dpr));
      if (s !== size) {
        size = s;
        cv.width = cv.height = s;
        gl.viewport(0, 0, s, s);
        gl.uniform1f(upx, Math.max(1, s / 520));
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      // ~40 frames a second is plenty for slow light
      if (now - lastDraw < 24) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      lastDraw = now;
      const k = 1 - Math.exp(-dt / 0.45); // ≈ 1.4 s to settle on a new palette
      cur = cur.map((c, i) => c.map((v, j) => v + (target.current[i][j] - v) * k));
      gl.uniform1f(ut, still ? 40 : t0 + now / 1000);
      gl.uniform3fv(u1, cur[0]);
      gl.uniform3fv(u2, cur[1]);
      gl.uniform3fv(u3, cur[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);
    const lost = (e: Event) => {
      e.preventDefault();
      onFail();
    };
    cv.addEventListener('webglcontextlost', lost);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener('webglcontextlost', lost);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className="planet-canvas" aria-hidden />;
}
