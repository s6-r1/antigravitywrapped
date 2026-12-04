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
const vec3 OBS=vec3(.031,.039,.059), NAVY=vec3(.051,.141,.440), AZUR=vec3(.169,.498,1.000);
const vec3 CYAN=vec3(.498,.725,1.000), TEAL=vec3(.235,.710,.635), GRN=vec3(.204,.698,.384);
const vec3 AMB=vec3(.984,.737,.055), COR=vec3(.918,.282,.224), ROSE=vec3(.722,.404,.604);
const vec3 VIO=vec3(.565,.388,.969), ICE=vec3(.957,.969,.988);
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  float asp = R.x / R.y;
  vec2 q = (uv - .5) * vec2(asp, 1.) / sqrt(asp) * 1.45;
  vec2 w = flow(q*vec2(1.25, 1.) + vec2(.95, .75), T*.32, .50, 1.7);
  float f = sin(w.x*1.7 + w.y*1.15), g = sin(w.y*2.4 - w.x*.8 + f*1.6);
  vec2 p = uv + .10 * vec2(sin(w.x*1.5 + w.y), cos(w.y*1.4 - w.x));

  // Blue ~58% majority base with liquid fold modulation
  vec3 c = mix(NAVY*.92, AZUR, .48 + .52*g);
  c = mix(c, VIO*.85, smoothstep(.74, .98, p.x) * smoothstep(.18, .62, p.y) * .48);

  // Upper-left crest: Teal -> Emerald Green
  float grnZone = exp(-dot((p - vec2(.44, .22)) * vec2(3.6, 3.8), (p - vec2(.44, .22)) * vec2(3.6, 3.8)));
  c = mix(c, mix(TEAL, GRN, .58 + .25*f), clamp(grnZone * .92, 0., .88));

  // Top crown: Amber Gold -> Coral Red along upper-right ridge
  float ambZone = exp(-dot((p - vec2(.62, .12)) * vec2(4.0, 4.4), (p - vec2(.62, .12)) * vec2(4.0, 4.4)));
  float corZone = exp(-dot((p - vec2(.80, .24)) * vec2(3.8, 3.8), (p - vec2(.80, .24)) * vec2(3.8, 3.8)));
  c = mix(c, AMB, clamp(ambZone * .95, 0., .90));
  c = mix(c, COR, clamp(corZone * .92, 0., .88));

  // Moving silk fold ridges & specular caustics across every color
  vec3 crest = mix(c, CYAN, smoothstep(.42, 1., f) * .38);
  c = mix(c, crest, smoothstep(.0, .62, f) * .65);
  c += mix(mix(GRN, AMB, smoothstep(.35, .62, p.x)), mix(AMB, COR, smoothstep(.60, .86, p.x)), smoothstep(.48, .72, p.x)) * pow(max(0., 1. - abs(f + .22)*3.2), 3.0) * .28;
  c += ICE * pow(.5 + .5*sin(w.x*4.2 + w.y*3.1 + g*2.2), 16.) * .26;

  float sh = smoothstep(.96, .34, uv.y*.88 + (1. - uv.x)*.68);
  o = vec4(mix(OBS, c, sh), 1.); }`;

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
    if (!dirty && (STILL || now - last < 15)) return;
    last = now;
    dirty = false;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.R, cv.width, cv.height);
    gl.uniform1f(U.T, STILL ? 40 : 40 + now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })(0);
})();
