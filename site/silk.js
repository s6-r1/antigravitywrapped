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
// Soft atmospheric Google / Antigravity mesh-aura gradient (smooth drifting clouds over deep obsidian, zero harsh ripples)
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  float asp = R.x / R.y;
  float t = T * .42;
  vec2 d = (uv - .5) * vec2(asp, 1.);

  // Slow organic coordinate breathing (large scale, smooth, zero sharp creases)
  vec2 drift = vec2(
    .060 * sin(t*.85 + uv.y*2.4) + .035 * cos(t*.55 - uv.x*1.8),
    .055 * cos(t*.72 + uv.x*2.1) + .035 * sin(t*.48 + uv.y*1.9)
  );
  vec2 p = uv + drift;

  // Moving aura centers (Blue majority anchoring bottom/mid + Green upper-left + Amber crown + Coral upper-right + Violet flank)
  vec2 cBlue = vec2(.66 + .09*sin(t*.62), .48 + .08*cos(t*.48));
  vec2 cGrn  = vec2(.44 + .08*cos(t*.54), .24 + .07*sin(t*.68));
  vec2 cAmb  = vec2(.62 + .08*sin(t*.71 + 1.2), .14 + .07*cos(t*.51));
  vec2 cCor  = vec2(.84 + .07*cos(t*.63 + 2.1), .22 + .08*sin(t*.47));
  vec2 cVio  = vec2(.88 + .07*sin(t*.52 + 3.0), .58 + .08*cos(t*.59));

  float wBlue = exp(-dot((p - cBlue) * vec2(asp*1.65, 2.0), (p - cBlue) * vec2(asp*1.65, 2.0)));
  float wGrn  = exp(-dot((p - cGrn)  * vec2(asp*2.35, 3.0), (p - cGrn)  * vec2(asp*2.35, 3.0)));
  float wAmb  = exp(-dot((p - cAmb)  * vec2(asp*2.55, 3.3), (p - cAmb)  * vec2(asp*2.55, 3.3)));
  float wCor  = exp(-dot((p - cCor)  * vec2(asp*2.25, 2.8), (p - cCor)  * vec2(asp*2.25, 2.8)));
  float wVio  = exp(-dot((p - cVio)  * vec2(asp*2.40, 2.6), (p - cVio)  * vec2(asp*2.40, 2.6)));

  vec3 c = mix(OBS, NAVY*.95, smoothstep(.98, .28, uv.y*.85 + (1. - uv.x)*.65));
  c = mix(c, AZUR, clamp(wBlue * 1.05, 0., .92));
  c = mix(c, mix(TEAL, GRN, .64), clamp(wGrn * .92, 0., .88));
  c = mix(c, AMB, clamp(wAmb * .94, 0., .90));
  c = mix(c, COR, clamp(wCor * .92, 0., .88));
  c = mix(c, VIO*.90, clamp(wVio * .56, 0., .52));
  c += CYAN * .09 * exp(-length(d - vec2(.24, -.12)) * 2.4);

  // Clean obsidian fade behind left headline & lower fold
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
