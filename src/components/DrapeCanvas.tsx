import { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';
import { prefersReducedMotion } from '../lib/pageTransition.ts';

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

/**
 * Folded theatre cloth under one lamp. The folds are gentle behind the text in
 * the middle and deeper towards the edges, where the instruments lie.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform vec2 lamp;
uniform float time;

float cloth(vec2 p) {
  float t = time * 0.16;
  p += 0.16 * vec2(sin(p.y * 2.3 + t), sin(p.x * 1.9 - t * 0.8));
  float across = p.x * 0.88 + p.y * 0.47;
  float along = p.y * 0.88 - p.x * 0.47;
  // Creases: narrow rounded ridges with wide, flat cloth between them
  float a = sin(across * 3.1 + 0.8 * sin(along * 1.2 + t * 0.7));
  float b = sin(across * 4.7 - along * 1.5 + 2.0 + 0.7 * sin(along * 1.7 - t));
  float ridges = exp(-7.0 * a * a) * 0.1 + exp(-11.0 * b * b) * 0.055;
  float small = sin(across * 15.0 - along * 3.0 + 1.6 * sin(along * 2.1 - t));
  return ridges + small * 0.005;
}

void main() {
  float unit = min(size.x, size.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * size) / unit;
  vec2 screen = gl_FragCoord.xy / size - 0.5;
  float depth = mix(0.3, 1.0, smoothstep(0.12, 0.5, length(screen * vec2(1.0, 0.9))));

  float e = 0.006;
  float h = cloth(p);
  vec2 slope = vec2(cloth(p + vec2(e, 0.0)) - h, cloth(p + vec2(0.0, e)) - h) / e;
  vec3 normal = normalize(vec3(-slope * depth, 1.0));

  vec3 toLamp = vec3(lamp - p, 0.85);
  float reach = 1.0 / (1.0 + 0.85 * dot(toLamp.xy, toLamp.xy));
  float light = max(dot(normal, normalize(toLamp)), 0.0) * reach;

  vec3 shade = vec3(0.012, 0.196, 0.380);
  vec3 lit = vec3(0.086, 0.450, 0.752);
  vec3 colour = mix(shade, lit, smoothstep(0.12, 1.0, light));
  // A little grain, so the soft gradients do not show bands
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(colour + (grain - 0.5) / 160.0, 1.0);
}`;

function compile(gl: WebGLRenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

interface DrapeCanvasProps {
  /** Pointer position over the hero, -1 to 1. The lamp leans towards it. */
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
}

/**
 * Background of the home hero. The plain blue of `.drape` stays underneath, and
 * is what people see without WebGL. It draws at half size, 30 times a second,
 * and only while it is on screen.
 */
export function DrapeCanvas({ pointer }: DrapeCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { x, y } = pointer;

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    const program = gl && compile(gl);
    if (!canvas || !gl || !program) return;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, 'size');
    const lamp = gl.getUniformLocation(program, 'lamp');
    const time = gl.getUniformLocation(program, 'time');

    const still = prefersReducedMotion();
    let seconds = 0;
    const draw = () => {
      const wide = canvas.width / Math.min(canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2f(
        lamp,
        x.get() * 0.42 * wide + Math.sin(seconds * 0.22) * 0.12,
        0.14 - y.get() * 0.32 + Math.cos(seconds * 0.17) * 0.05
      );
      gl.uniform1f(time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    let last = 0;
    let visible = true;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 31) return;
      seconds += Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (!still && visible) frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth / 2));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight / 2));
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
      canvas.style.opacity = '1';
    });
    resize.observe(canvas);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    watch.observe(canvas);
    const lost = () => {
      cancelAnimationFrame(frame);
      canvas.style.opacity = '0';
    };
    canvas.addEventListener('webglcontextlost', lost);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
    };
  }, [x, y]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
    />
  );
}
