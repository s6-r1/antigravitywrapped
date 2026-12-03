// Antigravity Wrapped silk: WebGL2 liquid-silk fragment shader on canvas[data-silk] + static film grain on [data-grain].
// Adapted from claude-wrapped (MIT, Rald Helbiro / potakaaa) using Antigravity / Google OKLCH palette.
(function () {
  const html = document.documentElement;
  const cv = document.querySelector('canvas[data-silk]');
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]shot/.test(location.search);

  const grain = document.querySelector('[data-grain]');
  if (grain) {
    const n = 256, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const w = Math.random() < 0.45;
      d[i] = d[i + 1] = d[i + 2] = w ? 255 : 0;
      d[i + 3] = Math.pow(Math.random(), 1.4) * (w ? 8 : 15);
    }
    x.putImageData(im, 0, 0);
    grain.style.backgroundImage = `url(${c.toDataURL()})`;
  }

  const VS = `#version 300 es
layout(location=0) in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T;
out vec4 o;
const vec3 OBS=vec3(.071,.075,.090), NAVY=vec3(.082,.204,.545), AZUR=vec3(.200,.529,.996);
const vec3 CYAN=vec3(.369,.761,1.000), TEAL=vec3(.235,.710,.635), GRN=vec3(.545,.808,.353);
const vec3 AMB=vec3(.969,.678,.165), COR=vec3(.925,.345,.282), ROSE=vec3(.722,.404,.604);
const vec3 VIO=vec3(.475,.486,.804), ICE=vec3(.961,.973,.992);
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  float asp = R.x / R.y;
  vec2 q = (uv - .5) * vec2(asp, 1.) / sqrt(asp) * 1.35;
  vec2 w = flow(q + vec2(2., .5), T*.20, .22, 1.25);
  float f = sin(w.x*1.6 + w.y*1.15);
  float u = 1. - (uv.y*1.08 - .36*uv.x + .10 + .16*sin(w.x*1.9 + w.y*1.3));
  vec3 c = OBS;
  c = mix(c, NAVY*.95, smoothstep(.42, .58, u));
  c = mix(c, AZUR, smoothstep(.52, .78, u));
  c = mix(c, TEAL*.95, smoothstep(.66, .84, u) * smoothstep(.15, .58, 1. - uv.x) * .68);
  c = mix(c, GRN*.94, smoothstep(.74, .92, u) * smoothstep(.35, .75, 1. - uv.x) * .66);
  c = mix(c, COR*.96, smoothstep(.80, 1.00, u) * smoothstep(.25, .85, uv.x) * .78);
  c = mix(c, AMB*.98, smoothstep(.88, 1.08, u) * (1. - smoothstep(.45, .90, uv.x)*.45));
  c = mix(c, ROSE*.88, smoothstep(.78, .98, u) * smoothstep(.62, .96, uv.x) * .54);
  c += mix(AZUR, AMB, smoothstep(.4, .9, u)) * pow(.5 + .5*f, 4.) * .08;
  c += ICE * .16 * exp(-length(q - vec2(.52, -.12))*3.2);
  o = vec4(c, 1.); }`;

  let gl = null;
  const U = {};
  try {
    gl = cv && !/[?&]nogl/.test(location.search)
      ? cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' })
      : null;
    if (gl) {
      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      U.R = gl.getUniformLocation(pr, 'R');
      U.T = gl.getUniformLocation(pr, 'T');
      cv.addEventListener('webglcontextlost', () => { gl = null; html.classList.add('nogl'); });
    }
  } catch (e) {
    gl = null;
  }
  html.classList.toggle('nogl', !gl);
  if (!gl) return;

  let dirty = true;
  let last = 0;
  const size = () => {
    if (!cv.clientWidth) return;
    const k = Math.min(devicePixelRatio || 1, 1.5) * 0.75;
    const w = Math.min(1600, Math.round(cv.clientWidth * k));
    const h = Math.round(w * cv.clientHeight / cv.clientWidth);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    dirty = true;
  };
  addEventListener('resize', size);
  size();

  const wins = [...document.querySelectorAll('[data-window]')];
  let visible = !wins.length;
  if (wins.length) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { e.target._on = e.isIntersecting; });
      visible = wins.some((w) => w._on);
      dirty = true;
    });
    wins.forEach((w) => io.observe(w));
  }

  (function frame(now) {
    requestAnimationFrame(frame);
    if (!gl || document.hidden || !visible) return;
    if (!dirty && (STILL || now - last < 32)) return;
    last = now;
    dirty = false;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.R, cv.width, cv.height);
    gl.uniform1f(U.T, STILL ? 40 : 40 + now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })(0);
})();
