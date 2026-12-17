/* Pull to refresh: الشماس بيرتّل */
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
  #pr p{margin:2px 0 10px;padding:5px 14px;border-radius:999px;
    display:inline-flex;align-items:center;gap:7px;
    font:800 12.5px Cairo,system-ui,sans-serif;direction:rtl;
    color:var(--accent,#0f2d59);
    background:rgba(128,128,128,.14);
    background:color-mix(in srgb,var(--accent,#0f2d59) 12%,transparent);
    border:1px solid rgba(128,128,128,.3);
    border-color:color-mix(in srgb,var(--accent,#0f2d59) 35%,transparent);
    backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  #pr .ico{width:14px;height:14px;flex-shrink:0;transition:transform .2s ease}
  #pr.ready .ico{transform:rotate(180deg)}
  #pr.sing .ico{animation:pr-spin .85s linear infinite}
  #pr.sing .n{animation:pr-fly 2.2s var(--d) ease-out infinite}
  #pr.done .stage{animation:pr-hop .5s ease}
  @keyframes pr-spin{to{transform:rotate(360deg)}}
  @keyframes pr-fly{0%{opacity:0;transform:translate3d(0,0,0) scale(.3)}15%{opacity:1}75%{opacity:1}
    100%{opacity:0;transform:translate3d(var(--x),var(--y),170px) rotateY(55deg) rotateZ(-16deg)}}
  @keyframes pr-hop{40%{transform:translateY(-18px) scale(1.05)}}
  @media (prefers-reduced-motion:reduce){#pr.sing .n{animation-duration:3.5s}}`;
  document.head.appendChild(css);

  // [x, y, delay]
  const notes = [[-110,-45,0],[-135,15,.45],[-80,-90,.9],[-150,-20,1.35],[-100,50,1.8]];
  const shapes = ['<ellipse cx="9" cy="29" rx="8" ry="6"/><path d="M14 29V3q14 5 11 19q-2-8-8-9v16z"/>',
    '<ellipse cx="7" cy="30" rx="7" ry="5"/><ellipse cx="23" cy="26" rx="7" ry="5"/><path d="M11 30V7l19-5v24h-3V10l-13 3v17z"/>'];
  const box = document.createElement('div');
  box.id = 'pr';
  box.setAttribute('aria-live', 'polite');
  box.innerHTML = `<div class="stage"><canvas width="578" height="520" aria-hidden="true"></canvas>
    ${notes.map(([x, y, d], i) => `<svg class="n" style="--x:${x}px;--y:${y}px;--d:${d}s" viewBox="0 0 32 36"
      fill="${['#f2b92c', '#ffd766', '#e0952a'][i % 3]}" aria-hidden="true">${shapes[i % 2]}</svg>`).join('')}</div><p></p>`;
  document.body.prepend(box);

  const canvas = box.querySelector('canvas');
  const gl = canvas.getContext('webgl');
  let aim = 0, turn = 0, raf = 0, ready = 0;

  const FRAG = `precision mediump float;
  varying vec2 uv; uniform sampler2D art, dep; uniform vec2 a; uniform float open;
  void main(){
    vec2 s = uv;
    for (int i = 0; i < 5; i++) s = uv - a * (texture2D(dep, s).r - .42);
    // mouth: open downwards along the lip line (original image pixels)
    vec2 size = vec2(1156., 1040.), p = s * size - 40.;
    float u = clamp((p.x - 562.) / 68., 0., 1.);
    float top = 461. + min(p.x - 562., 18.) * .22;
    float h = open * 15. * sin(u * 3.14159), r = p.y - top;
    if (r > h) s.y -= h * (1. - smoothstep(h, h + 42., r)) / size.y;
    vec4 c = texture2D(art, s);
    if (h > .6 && r > 0. && r <= h) {
      vec3 in_ = mix(vec3(.28,.05,.05), vec3(.68,.27,.26), smoothstep(.55, 1., r / h));
      if (r < min(3.5, h * .3)) in_ = vec3(.93,.89,.84);
      c = vec4(in_, 1.);
    }
    // moving light from the depth slope, plus a gold rim
    float slope = texture2D(dep, s + vec2(.012, 0.)).r - texture2D(dep, s - vec2(.012, 0.)).r;
    c.rgb *= 1. + clamp(slope * (a.x * 22. - .35), -.2, .25);
    float rim = c.a * (1. - texture2D(art, s + vec2(.009, -.004)).a);
    c.rgb += vec3(.55,.38,.08) * rim;
    if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) c = vec4(0.);
    gl_FragColor = c;
  }`;

  let uA, uOpen, fallbackImg = null;
  const flat = () => {
    if (fallbackImg) return;
    fallbackImg = new Image();
    fallbackImg.alt = '';
    fallbackImg.style.opacity = '0';
    fallbackImg.style.transition = 'opacity .2s';
    fallbackImg.onload = () => { fallbackImg.style.opacity = '1'; };
    fallbackImg.onerror = () => { fallbackImg.style.display = 'none'; };
    fallbackImg.src = image;
    if (canvas.parentNode) canvas.replaceWith(fallbackImg);
  };

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    ready = 0;
    flat();
  });

  if (gl) {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 q; varying vec2 uv; void main(){uv=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0.,1.);}'],
     [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, code]) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    uA = gl.getUniformLocation(prog, 'a'); uOpen = gl.getUniformLocation(prog, 'open');
    gl.uniform1i(gl.getUniformLocation(prog, 'dep'), 1);

    const loadTex = (url, unit, retries = 2) => {
      const img = new Image();
      img.onload = () => {
        if (gl.isContextLost()) return;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
         [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        ready++;
      };
      img.onerror = () => {
        if (retries > 0) setTimeout(() => loadTex(url, unit, retries - 1), 600);
        else flat();
      };
      img.src = url;
    };

    [image, depth].forEach((url, unit) => loadTex(url, unit));
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) flat();
  } else flat();

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function draw(ms) {
    const t = ms / 1000, singing = box.className === 'sing';
    if (singing) aim = calm.matches ? 0 : Math.sin(t * 1.2);
    turn += (aim - turn) * .1;
    (fallbackImg || canvas).style.transform = `rotateY(${turn * 5}deg) rotateX(${Math.cos(t * 1.2) * 1}deg)`;
    if (ready === 2) {
      gl.uniform2f(uA, turn * .018, calm.matches ? 0 : Math.cos(t * 1.2) * .005);
      gl.uniform1f(uOpen, singing ? Math.max(0, Math.min(1, .5 + .35 * Math.sin(t * 8) + .25 * Math.sin(t * 12.7))) : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    raf = box.clientHeight || busy || startY !== null ? requestAnimationFrame(draw) : 0;
  }
  const animate = () => { if (!raf) raf = requestAnimationFrame(draw); };

  const page = document.querySelector(target);
  const stage = box.querySelector('.stage'), text = box.querySelector('p');
  const ICO = {
    pull: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    spin: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    done: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg>'
  };
  const setStatus = (icon, label) => { text.innerHTML = `${ICO[icon]}<span>${label}</span>`; };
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
    setStatus('spin', 'جاري التحديث…');
    move(HOLD, true);
    try {
      await Promise.all([
        Promise.race([Promise.resolve(onRefresh && onRefresh()), wait(15000).then(() => { throw new Error('timeout'); })]),
        wait(MIN_MS)
      ]);
      box.className = 'done';
      setStatus('done', 'تم التحديث');
    } catch (e) {
      box.className = '';
      setStatus('spin', 'حاول تاني');
    }
    await wait(900);
    move(0, true);
    await wait(380);
    box.className = '';
    busy = false;
  }

    // نفس الأنيميشن، بس طول ما في حاجة بتحمّل
  async function playWhile(task, delay = 400) {
    let settled = false;
    const job = Promise.race([
      Promise.resolve(task),
      wait(15000).then(() => { throw new Error('timeout'); })
    ]);
    job.then(() => { settled = true; }, () => { settled = true; });

    await wait(delay); // لو خلص بسرعة متظهرش حاجة
    if (settled || busy) return;

    busy = true;
    startY = null; dist = 0;
    box.className = 'sing';
    stage.style.transform = '';
    setStatus('spin', 'جاري التحميل…');
    move(HOLD, true);
    animate();

    try {
      await Promise.all([job, wait(1200)]); // عشان متظهرش وتختفي في لحظة
      box.className = 'done';
      setStatus('done', 'جاهز');
    } catch (e) {
      box.className = '';
      setStatus('spin', 'النت بطيء، اسحب وحاول تاني');
    }
    await wait(600);
    move(0, true);
    await wait(380);
    box.className = '';
    busy = false;
  }

  function start(x, y, el) {
    if (busy || window.scrollY > 0 || !canPull()) return;
    // سيب القوايم اللي ليها سكرول لوحدها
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
    box.className = p < 1 ? '' : 'ready';
    setStatus('pull', p < 1 ? 'اسحب للتحديث' : 'سيب للتحديث');
  }
  function end() {
    if (startY === null) return;
    startY = null;
    if (dist >= TRIGGER) refresh();
    else if (dist) { box.className = ''; move(0, true); }
    dist = 0;
  }

  addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  addEventListener('touchmove', e => drag(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  addEventListener('touchend', end);
  addEventListener('touchcancel', end);

    return { refresh, playWhile };
}
