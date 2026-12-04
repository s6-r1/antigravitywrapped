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
// Living Antigravity mesh-aura gradient: Blue majority body with organic drifting Green, Amber, Coral & Violet crown
vec2 orgMove(float t, vec2 seed){
  return vec2(
    .09*sin(t*.71 + seed.x) + .05*cos(t*1.17 + seed.y*1.7) + .03*sin(t*1.83 + seed.x*2.3),
    .08*cos(t*.63 + seed.y) + .05*sin(t*1.09 - seed.x*1.5) + .03*cos(t*1.67 + seed.y*2.1)
  );
}
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  float asp = R.x / R.y, t = T * .68;
  vec2 d = (uv - .5) * vec2(asp, 1.);
  vec2 p = uv + .055*vec2(sin(t*.85 + uv.y*2.6) + .5*cos(t*1.25 - uv.x*2.0), cos(t*.74 + uv.x*2.4) + .5*sin(t*1.15 + uv.y*2.1));

  vec2 anchor = vec2(.66, .34);
  vec2 scale = vec2(.54 / max(.8, asp * .62), .48);
  vec2 sc = 1.0 / scale;

  vec2 cB1 = anchor + scale * vec2(.00, .18) + orgMove(t, vec2(1.1, 2.3)) * .65;
  vec2 cB2 = anchor + scale * vec2(-.30, .10) + orgMove(t, vec2(3.7, 0.9)) * .55;
  vec2 cB3 = anchor + scale * vec2(.28, .12) + orgMove(t, vec2(5.2, 4.1)) * .55;
  vec2 cG  = anchor + scale * vec2(-.20, -.20) + orgMove(t, vec2(2.4, 5.7)) * .70;
  vec2 cY  = anchor + scale * vec2(.02, -.26) + orgMove(t, vec2(4.6, 1.8)) * .70;
  vec2 cR  = anchor + scale * vec2(.22, -.16) + orgMove(t, vec2(6.1, 3.2)) * .70;
  vec2 cV  = anchor + scale * vec2(.32, .08) + orgMove(t, vec2(0.8, 4.9)) * .55;

  float wB = max(exp(-dot((p-cB1)*sc*1.1,(p-cB1)*sc*1.1)), max(exp(-dot((p-cB2)*sc*1.4,(p-cB2)*sc*1.4)), exp(-dot((p-cB3)*sc*1.4,(p-cB3)*sc*1.4))));
  float wG = exp(-dot((p-cG)*sc*2.5,(p-cG)*sc*2.5));
  float wY = exp(-dot((p-cY)*sc*2.8,(p-cY)*sc*2.8));
  float wR = exp(-dot((p-cR)*sc*2.5,(p-cR)*sc*2.5));
  float wV = exp(-dot((p-cV)*sc*2.4,(p-cV)*sc*2.4));

  vec3 c = mix(OBS, NAVY*.95, smoothstep(.98, .25, uv.y*.85 + (1. - uv.x)*.65));
  c = mix(c, AZUR, clamp(wB * 1.15, 0., .96));
  c = mix(c, VIO*.88, clamp(wV * .42, 0., .40));
  c = mix(c, mix(TEAL, GRN, .68), clamp(wG * .86, 0., .82));
  c = mix(c, AMB, clamp(wY * .90, 0., .86));
  c = mix(c, COR, clamp(wR * .86, 0., .82));
  c += CYAN * .09 * exp(-length(d - vec2(.24, -.10)) * 2.4);

  float mask = smoothstep(.98, .32, uv.y*.86 + (1. - uv.x)*.66);
  o = vec4(mix(OBS, c, mask), 1.); }`;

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
