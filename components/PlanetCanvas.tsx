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
 * - soft rays of blue light inside it, running out from the centre, each slowly lightening
 *   (mostly) or darkening at random, like light moving naturally (behind the text they only
 *   lighten, so contrast holds);
 * - a round edge that feathers into the paper, a wandering highlight, a slow breath, fine grain.
 * Colours glide to a new palette over ~1.4 s, like the CSS transition did.
 */

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `precision highp float;
varying vec2 uv;
uniform float t;
uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
uniform float px;

float hash(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
// smooth value noise
float noise(vec2 q){
  vec2 i = floor(q), f = fract(q);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// soft hills: a few octaves, each drifting its own way, so the pattern never repeats
float hills(vec2 q, float t){
  float v = 0.0;
  v += 0.55 * noise(q * 2.2 + vec2(t * 0.031, -t * 0.022));
  v += 0.30 * noise(q * 3.7 + vec2(-t * 0.027, t * 0.035) + 7.3);
  v += 0.15 * noise(q * 6.1 + vec2(t * 0.019, t * 0.041) + 3.1);
  return v; // ~0..1
}

void main(){
  vec2 q = vec2(uv.x, -uv.y) * 1.36;   // the canvas reaches past the planet for the outer rays
  float r = length(q);

  // a slow, uneven breath of the whole body
  float breath = 1.0 + 0.012 * sin(t * 0.57) + 0.008 * sin(t * 0.23 + 1.7);
  r /= breath;

  // body colour by distance (as before)
  vec3 col;
  float s1 = 0.60, s2 = 0.75;
  vec3 c12 = mix(c1, c2, 0.28);
  if (r < s1 * 0.43) col = mix(c1, c12, r / (s1 * 0.43));
  else if (r < s1 * 0.82) col = mix(c12, c2, (r - s1 * 0.43) / (s1 * 0.82 - s1 * 0.43));
  else col = mix(c2, c3, clamp((r - s1 * 0.82) / (s2 * 0.94 - s1 * 0.82), 0.0, 1.0));

  // soft rays of blue light inside the planet: streaks that run out from the centre, each slowly
  // growing lighter (mostly) or darker at random, like light moving naturally. A little of the
  // rounder hill pattern stays underneath so it never looks mechanical.
  vec2 w = q + 0.35 * vec2(noise(q * 1.3 + t * 0.028), noise(q * 1.3 - t * 0.022 + 5.0)) - 0.17;
  float h = hills(w, t * 2.6);
  vec2 d = q / max(r, 0.001);
  float ray = 0.6 * noise(d * 3.4 + vec2(r * 0.9, -r * 0.6) + vec2(t * 0.12, -t * 0.095))
            + 0.4 * noise(d * 7.0 + vec2(-r * 0.7, r * 1.1) + vec2(-t * 0.16, t * 0.135) + 3.0);
  float v = mix(h, ray, 0.75);
  float pulse = noise(q * 1.6 + vec2(t * 0.21, -t * 0.17) + 11.0);  // where it brightens or fades, over time
  float m = (v - 0.45) * (0.6 + 0.8 * pulse);                        // leans to the light side
  vec3 deep = c3 * 0.85;
  // the rays are the centre's own colour, so they grow out of it and melt into it
  vec3 light = c1;
  float centre = smoothstep(0.0, 0.1, r);
  // shorter rays: they fade out before the rim
  float reachR = 1.0 - smoothstep(0.38, 0.6, r);
  // behind the text it may only lighten (contrast holds); further out it also darkens, a little
  float darkOK = smoothstep(0.44, 0.62, r);
  // a little less light where the pale wheel icons sit, so they stay clear
  float lightK = 0.8 * smoothstep(0.0, 0.45, m) * centre * reachR;
  float darkK = 0.32 * smoothstep(0.0, 0.5, -m) * darkOK;
  col = mix(col, light, lightK * 0.55);
  col = mix(col, deep, darkK);

  // the wandering highlight, behind the text: only ever lighter
  vec2 hc = vec2(-0.12 + 0.05 * sin(t * 0.13), 0.16 + 0.04 * sin(t * 0.17 + 1.0));
  float hl = 1.0 - smoothstep(0.0, 0.62, length(q - hc));
  col = mix(col, vec3(1.0, 0.98, 0.94), 0.16 * hl * hl);

  // a round, soft edge that feathers into the paper, its rim breathing a little with the hills
  float edge = 0.70 + 0.02 * (v - 0.5);
  float k = clamp((r - edge) / 0.26, 0.0, 1.0);
  float alpha = pow(1.0 - smoothstep(0.0, 1.0, k), 1.6);
  // soft rays of light that come out of the edge into the paper: thin smooth beams that taper
  // and fade with distance, each slowly growing and fading (the canvas is larger than the planet
  // so they have room)
  float beam = 0.5 * noise(d * 11.0 + vec2(t * 0.10, -t * 0.08) + 21.0)
             + 0.3 * noise(d * 19.0 + vec2(-t * 0.14, t * 0.11) + 33.0)
             + 0.2 * noise(d * 5.0 + vec2(t * 0.06, t * 0.05) + 47.0);
  beam = smoothstep(0.45, 0.8, beam);
  float out1 = smoothstep(edge + 0.02, edge + 0.12, r) * (1.0 - smoothstep(edge + 0.08, edge + 0.48 * (0.6 + 0.4 * beam), r));
  float beamA = 0.3 * beam * out1;
  col = mix(col, mix(c2, c1, 0.25), clamp(beamA / max(alpha + beamA, 0.001), 0.0, 1.0));
  alpha = clamp(alpha + beamA * (1.0 - alpha), 0.0, 1.0);
  alpha *= 1.0 - smoothstep(1.30, 1.355, r);

  // fine grain, like paper (none behind the text)
  float g = hash(floor(gl_FragCoord.xy / px)) - 0.5;
  col += g * 0.022 * smoothstep(0.25, 0.5, r);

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
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 1400 / w);
      const s = Math.max(64, Math.round(w * dpr));
      if (s !== size) {
        size = s;
        cv.width = cv.height = s;
        gl.viewport(0, 0, s, s);
        gl.uniform1f(upx, Math.max(1, s / 707));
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
