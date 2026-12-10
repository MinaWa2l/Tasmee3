/* Pull to refresh: الشماس بيرتّل (True 3D WebGL Mesh) */
function initPullRefresh({ image = 'deacon.webp', depth = 'deacon-depth.png', target = 'main', canPull = () => true, onRefresh }) {
  const TRIGGER = 110, HOLD = 250, MIN_MS = 2200;
  const css = document.createElement('style');
  css.textContent = `
  html,body{overscroll-behavior-y:contain}
  #pr{position:fixed;top:0;left:0;right:0;height:0;overflow:hidden;z-index:5;pointer-events:none;
    display:flex;flex-direction:column;justify-content:flex-end;align-items:center}
  #pr .stage{position:relative;height:205px;aspect-ratio:1156/1040;flex-shrink:0;perspective:700px;transform-origin:50% 100%}
  #pr .stage::before{content:"";position:absolute;inset:0 -12% 5%;border-radius:50%;
    background:radial-gradient(closest-side,rgba(245,190,60,.38),transparent)}
  #pr canvas,#pr .stage>img{position:absolute;inset:0;width:100%;height:100%;
    -webkit-mask-image:linear-gradient(#000 82%,transparent);mask-image:linear-gradient(#000 82%,transparent)}
  #pr .n{position:absolute;left:50%;top:48%;width:30px;height:36px;opacity:0;
    filter:drop-shadow(1px 1px 0 #7a5a12) drop-shadow(1px 1px 0 #5c4309) drop-shadow(0 7px 5px rgba(0,0,0,.28))}
  #pr p{margin:2px 0 8px;font:800 13px Cairo,system-ui,sans-serif;color:var(--accent,#0f2d59);direction:rtl}
  #pr.sing .n{animation:pr-fly 2.2s var(--d) ease-out infinite}
  #pr.done .stage{animation:pr-hop .5s ease}
  @keyframes pr-fly{0%{opacity:0;transform:translate3d(0,0,0) scale(.3)}15%{opacity:1}75%{opacity:1}
    100%{opacity:0;transform:translate3d(var(--x),var(--y),170px) rotateY(55deg) rotateZ(-16deg)}}
  @keyframes pr-hop{40%{transform:translateY(-18px) scale(1.05)}}
  @media (prefers-reduced-motion:reduce){#pr.sing .n{animation-duration:3.5s}}`;
  document.head.appendChild(css);

  const notes = [[-110, -45, 0], [-135, 15, .45], [-80, -90, .9], [-150, -20, 1.35], [-100, 50, 1.8]];
  const shapes = [
    '<ellipse cx="9" cy="29" rx="8" ry="6"/><path d="M14 29V3q14 5 11 19q-2-8-8-9v16z"/>',
    '<ellipse cx="7" cy="30" rx="7" ry="5"/><ellipse cx="23" cy="26" rx="7" ry="5"/><path d="M11 30V7l19-5v24h-3V10l-13 3v17z"/>'
  ];
  const box = document.createElement('div');
  box.id = 'pr';
  box.setAttribute('aria-live', 'polite');
  box.innerHTML = `<div class="stage"><canvas width="578" height="520" aria-hidden="true"></canvas>
    ${notes.map(([x, y, d], i) => `<svg class="n" style="--x:${x}px;--y:${y}px;--d:${d}s" viewBox="0 0 32 36"
      fill="${['#f2b92c', '#ffd766', '#e0952a'][i % 3]}" aria-hidden="true">${shapes[i % 2]}</svg>`).join('')}</div><p></p>`;
  document.body.prepend(box);

  const canvas = box.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  const ASPECT = 1156 / 1040;
  let aim = 0, turn = -1, raf = 0, ready = false, indexCount = 0;

  const VERT = `
  attribute vec3 a_pos;
  attribute vec3 a_norm;
  attribute vec2 a_uv;
  uniform vec2 u_rot;
  uniform float u_aspect;
  varying vec2 v_uv;
  varying vec3 v_norm;
  void main() {
    float cy = cos(u_rot.y), sy = sin(u_rot.y);
    float cx = cos(u_rot.x), sx = sin(u_rot.x);

    // Yaw (Y) then Pitch (X)
    vec3 p1 = vec3(a_pos.x * cy + a_pos.z * sy, a_pos.y, -a_pos.x * sy + a_pos.z * cy);
    vec3 p2 = vec3(p1.x, p1.y * cx - p1.z * sx, p1.y * sx + p1.z * cx);

    vec3 n1 = vec3(a_norm.x * cy + a_norm.z * sy, a_norm.y, -a_norm.x * sy + a_norm.z * cy);
    v_norm = normalize(vec3(n1.x, n1.y * cx - n1.z * sx, n1.y * sx + n1.z * cx));
    v_uv = a_uv;

    // Perspective projection
    float camDist = 3.2;
    float fovScale = 2.82;
    float w = camDist - p2.z;
    gl_Position = vec4(p2.x * fovScale / u_aspect, p2.y * fovScale, -p2.z, w);
  }`;

  const FRAG = `precision mediump float;
  varying vec2 v_uv;
  varying vec3 v_norm;
  uniform sampler2D u_art;
  uniform float u_open;
  void main() {
    vec2 s = v_uv;
    // Mouth animation along the lip line (original image pixels)
    vec2 size = vec2(1156., 1040.), p = s * size - 40.;
    float u = clamp((p.x - 562.) / 68., 0., 1.);
    float top = 461. + min(p.x - 562., 18.) * .22;
    float h = u_open * 15. * sin(u * 3.14159), r = p.y - top;
    if (r > h) s.y -= h * (1. - smoothstep(h, h + 42., r)) / size.y;

    vec4 c = texture2D(u_art, s);
    if (c.a < 0.08) discard;

    if (h > .6 && r > 0. && r <= h) {
      vec3 in_ = mix(vec3(.28, .05, .05), vec3(.68, .27, .26), smoothstep(.55, 1., r / h));
      if (r < min(3.5, h * .3)) in_ = vec3(.93, .89, .84);
      c = vec4(in_, 1.);
    }

    // 3D directional + golden Fresnel rim lighting
    vec3 n = normalize(v_norm);
    vec3 lightDir = normalize(vec3(-0.35, 0.45, 0.85));
    float diff = dot(n, lightDir) * 0.5 + 0.5;
    c.rgb *= mix(0.84, 1.12, diff);

    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.4);
    c.rgb += vec3(0.45, 0.31, 0.07) * rim;

    gl_FragColor = vec4(c.rgb * c.a, c.a);
  }`;

  const flat = () => {
    canvas.replaceWith(Object.assign(new Image(), { src: image, alt: '' }));
  };

  function blur2D(src, w, h, radius) {
    const tmp = new Float32Array(w * h);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0, cnt = 0;
        for (let k = -radius; k <= radius; k++) {
          const xx = Math.max(0, Math.min(w - 1, x + k));
          sum += src[y * w + xx]; cnt++;
        }
        tmp[y * w + x] = sum / cnt;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0, cnt = 0;
        for (let k = -radius; k <= radius; k++) {
          const yy = Math.max(0, Math.min(h - 1, y + k));
          sum += tmp[yy * w + x]; cnt++;
        }
        out[y * w + x] = sum / cnt;
      }
    }
    return out;
  }

  function buildMeshData(artImg, depImg) {
    const COLS = 80, ROWS = 80;
    const W = COLS + 1, H = ROWS + 1;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });

    const depRaw = new Float32Array(W * H);
    const alphaRaw = new Float32Array(W * H);
    try {
      ctx.drawImage(depImg, 0, 0, W, H);
      const d = ctx.getImageData(0, 0, W, H).data;
      for (let i = 0; i < W * H; i++) depRaw[i] = d[i * 4] / 255;

      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(artImg, 0, 0, W, H);
      const a = ctx.getImageData(0, 0, W, H).data;
      for (let i = 0; i < W * H; i++) alphaRaw[i] = a[i * 4 + 3] / 255;
    } catch (_) {
      depRaw.fill(0.42);
      alphaRaw.fill(1);
    }

    // Smooth depth + generate rounded "pillow" relief from alpha
    const depSmooth = blur2D(depRaw, W, H, 2);
    const pillow = blur2D(blur2D(alphaRaw, W, H, 4), W, H, 3);
    const zGrid = new Float32Array(W * H);

    for (let i = 0; i < W * H; i++) {
      const mask = Math.min(1, pillow[i] * 2.2);
      const layerZ = (depSmooth[i] - 0.42) * 0.52;
      const volumeZ = Math.sqrt(Math.max(0, pillow[i])) * 0.16;
      zGrid[i] = (layerZ + volumeZ - 0.06) * mask;
    }

    // Interleaved vertex buffer: pos(3) + norm(3) + uv(2) = 8 floats
    const verts = new Float32Array(W * H * 8);
    const dx = (2 * ASPECT) / COLS, dy = 2 / ROWS;

    for (let r = 0; r < H; r++) {
      for (let col = 0; col < W; col++) {
        const idx = r * W + col;
        const u = col / COLS, v = r / ROWS;
        const x = (u * 2 - 1) * ASPECT;
        const y = 1 - v * 2;
        const z = zGrid[idx];

        const zL = zGrid[r * W + Math.max(0, col - 1)];
        const zR = zGrid[r * W + Math.min(COLS, col + 1)];
        const zU = zGrid[Math.max(0, r - 1) * W + col];
        const zD = zGrid[Math.min(ROWS, r + 1) * W + col];

        const dzdx = (zR - zL) / (2 * dx);
        const dzdy = (zU - zD) / (2 * dy);
        const nx = -dzdx, ny = -dzdy, nz = 1;
        const len = Math.hypot(nx, ny, nz) || 1;

        const o = idx * 8;
        verts[o] = x; verts[o + 1] = y; verts[o + 2] = z;
        verts[o + 3] = nx / len; verts[o + 4] = ny / len; verts[o + 5] = nz / len;
        verts[o + 6] = u; verts[o + 7] = v;
      }
    }

    const indices = new Uint16Array(COLS * ROWS * 6);
    let k = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let col = 0; col < COLS; col++) {
        const a = r * W + col, b = a + 1, d = a + W, e = d + 1;
        indices[k++] = a; indices[k++] = d; indices[k++] = b;
        indices[k++] = b; indices[k++] = d; indices[k++] = e;
      }
    }
    return { verts, indices };
  }

  let uRot, uOpen;
  if (gl) {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, code]) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      flat();
    } else {
      gl.useProgram(prog);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      uRot = gl.getUniformLocation(prog, 'u_rot');
      uOpen = gl.getUniformLocation(prog, 'u_open');
      gl.uniform1f(gl.getUniformLocation(prog, 'u_aspect'), ASPECT);
      gl.uniform1i(gl.getUniformLocation(prog, 'u_art'), 0);

      const loadImg = url => new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = rej;
        img.src = url;
      });

      Promise.all([loadImg(image), loadImg(depth)]).then(([artImg, depImg]) => {
        const { verts, indices } = buildMeshData(artImg, depImg);
        indexCount = indices.length;

        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

        const ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

        const stride = 8 * 4;
        const bindAttr = (name, size, offset) => {
          const loc = gl.getAttribLocation(prog, name);
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset * 4);
        };
        bindAttr('a_pos', 3, 0);
        bindAttr('a_norm', 3, 3);
        bindAttr('a_uv', 2, 6);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artImg);

        ready = true;
      }).catch(flat);
    }
  } else flat();

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function draw(ms) {
    const t = ms / 1000, singing = box.className === 'sing';
    if (singing) aim = calm.matches ? 0 : Math.sin(t * 1.7);
    turn += (aim - turn) * .1;

    if (ready) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const rx = calm.matches ? 0 : Math.cos(t * 1.2) * 0.08;
      const ry = calm.matches ? 0 : turn * 0.34;
      gl.uniform2f(uRot, rx, ry);
      gl.uniform1f(uOpen, singing ? Math.max(0, Math.min(1, .5 + .35 * Math.sin(t * 8) + .25 * Math.sin(t * 12.7))) : 0);
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    }
    raf = box.clientHeight || busy || startY !== null ? requestAnimationFrame(draw) : 0;
  }
  const animate = () => { if (!raf) raf = requestAnimationFrame(draw); };

  const page = document.querySelector(target);
  const stage = box.querySelector('.stage'), text = box.querySelector('p');
  let startY = null, startX = 0, dist = 0, busy = false;

  function move(h, smooth) {
    const t = smooth ? '.35s cubic-bezier(.22,1,.36,1)' : '0s';
    box.style.transition = `height ${t}`;
    page.style.transition = `transform ${t}`;
    box.style.height = h + 'px';
    page.style.transform = h ? `translateY(${h}px)` : '';
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function refresh() {
    if (busy) return;
    busy = true;
    animate();
    box.className = 'sing';
    stage.style.transform = '';
    text.textContent = 'لحظة…';
    move(HOLD, true);
    try {
      await Promise.all([
        Promise.race([Promise.resolve(onRefresh && onRefresh()), wait(15000).then(() => { throw new Error('timeout'); })]),
        wait(MIN_MS)
      ]);
      box.className = 'done';
      text.textContent = 'تم ✓';
    } catch (e) {
      box.className = '';
      text.textContent = 'حاول تاني';
    }
    await wait(900);
    move(0, true);
    await wait(380);
    box.className = '';
    busy = false;
  }

  function start(x, y, el) {
    if (busy || window.scrollY > 0 || !canPull()) return;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollTop > 0 || n.matches('.c-select-menu,#names,.game-part,#catch-area')) return;
    }
    startX = x; startY = y; dist = 0;
  }
  function drag(x, y, e) {
    if (startY === null) return;
    const dy = y - startY;
    if (!dist && (dy < 8 || Math.abs(x - startX) > dy)) {
      if (dy < -8) startY = null;
      return;
    }
    if (e.cancelable) e.preventDefault();
    dist = Math.max(1, Math.min(HOLD, dy * 0.5));
    const p = Math.min(1, dist / TRIGGER);
    move(dist, false);
    aim = p * 2 - 1;
    animate();
    stage.style.transform = `scale(${0.6 + 0.4 * p})`;
    text.textContent = p < 1 ? 'اسحب لتحت' : 'سيب';
  }
  function end() {
    if (startY === null) return;
    startY = null;
    if (dist >= TRIGGER) refresh();
    else if (dist) move(0, true);
    dist = 0;
  }

  addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  addEventListener('touchmove', e => drag(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  addEventListener('touchend', end);
  addEventListener('touchcancel', end);

  return { refresh };
}