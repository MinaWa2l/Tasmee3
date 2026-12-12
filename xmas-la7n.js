(function () {
  const normAr = s => String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();

  const TARGET_PIECE = normAr('مرد انجيل عيد الميلاد');

  const SLIDES = [
    {
      coptic: false,
      html: '<span class="xl-hl">نَجْمٌ أَشْرَقَ</span> فِي الْمَشَارِقْ • وَالْمَجُوسُ تَبِعُوهُ<br>حَتَّى أَدْخَلَهُمْ <span class="xl-hl">بَيْتَ لَحْمٍ</span> • وَسَجَدُوا لِمَلِكِ الدُّهُورِ',
      svg: `<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs><radialGradient id="xlStar1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#ffd166" stop-opacity="0.7"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0"/></radialGradient></defs>
        <circle cx="110" cy="60" r="2.5" fill="#fff8d6" class="xl-twinkle"/>
        <circle cx="310" cy="40" r="2" fill="#90e0ef" class="xl-twinkle" style="animation-delay:0.6s"/>
        <circle cx="520" cy="55" r="3" fill="#fff8d6" class="xl-twinkle" style="animation-delay:1.2s"/>
        <circle cx="710" cy="70" r="2.5" fill="#ffd166" class="xl-twinkle" style="animation-delay:0.3s"/>
        <g class="xl-star"><circle cx="170" cy="90" r="85" fill="url(#xlStar1)"/><polygon points="170,18 184,74 242,90 184,106 170,162 156,106 98,90 156,74" fill="#ffe89e"/><line x1="170" y1="165" x2="170" y2="255" stroke="#ffd166" stroke-width="4" stroke-dasharray="6 6" opacity="0.55"/></g>
        <g transform="translate(65,225)"><rect x="0" y="35" width="60" height="55" fill="#274060" rx="4"/><ellipse cx="30" cy="35" rx="28" ry="18" fill="#33537d"/><rect x="70" y="20" width="75" height="70" fill="#1e3554" rx="4"/><ellipse cx="107" cy="20" rx="34" ry="20" fill="#2c4970"/><rect x="96" y="55" width="22" height="35" rx="10" fill="#ffd166" opacity="0.8"/></g>
        <path d="M0,305 Q220,255 460,295 T800,275 L800,360 L0,360 Z" fill="#1a3258"/>
        <path d="M0,322 Q240,282 480,315 T800,300 L800,360 L0,360 Z" fill="#e8f4ff" opacity="0.25"/>
        <g transform="translate(380,215)"><g class="xl-caravan">
          <g class="xl-camel"><ellipse cx="35" cy="45" rx="24" ry="14" fill="#c68b59"/><circle cx="28" cy="33" r="10" fill="#c68b59"/><path d="M52,42 Q66,30 62,16" stroke="#c68b59" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="63" cy="14" r="7" fill="#c68b59"/><line x1="20" y1="55" x2="18" y2="82" stroke="#8d5524" stroke-width="5" stroke-linecap="round"/><line x1="46" y1="55" x2="48" y2="82" stroke="#8d5524" stroke-width="5" stroke-linecap="round"/><rect x="20" y="10" width="16" height="24" rx="5" fill="#e63946"/><circle cx="28" cy="4" r="7" fill="#f1c27d"/><polygon points="22,-2 28,-9 34,-2" fill="#ffd166"/></g>
          <g transform="translate(95,6)"><g class="xl-camel" style="animation-delay:0.35s"><ellipse cx="35" cy="45" rx="24" ry="14" fill="#b07d4f"/><circle cx="28" cy="33" r="10" fill="#b07d4f"/><path d="M52,42 Q66,30 62,16" stroke="#b07d4f" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="63" cy="14" r="7" fill="#b07d4f"/><line x1="20" y1="55" x2="18" y2="82" stroke="#7a4920" stroke-width="5" stroke-linecap="round"/><line x1="46" y1="55" x2="48" y2="82" stroke="#7a4920" stroke-width="5" stroke-linecap="round"/><rect x="20" y="10" width="16" height="24" rx="5" fill="#2a9d8f"/><circle cx="28" cy="4" r="7" fill="#f1c27d"/><polygon points="22,-2 28,-9 34,-2" fill="#ffd166"/></g></g>
          <g transform="translate(190,2)"><g class="xl-camel" style="animation-delay:0.7s"><ellipse cx="35" cy="45" rx="24" ry="14" fill="#d49a6a"/><circle cx="28" cy="33" r="10" fill="#d49a6a"/><path d="M52,42 Q66,30 62,16" stroke="#d49a6a" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="63" cy="14" r="7" fill="#d49a6a"/><line x1="20" y1="55" x2="18" y2="82" stroke="#8d5524" stroke-width="5" stroke-linecap="round"/><line x1="46" y1="55" x2="48" y2="82" stroke="#8d5524" stroke-width="5" stroke-linecap="round"/><rect x="20" y="10" width="16" height="24" rx="5" fill="#7209b7"/><circle cx="28" cy="4" r="7" fill="#8d5524"/><polygon points="22,-2 28,-9 34,-2" fill="#ffd166"/></g></g>
        </g></g>
      </svg>`
    },
    {
      coptic: false,
      html: '<span class="xl-hl">رَبُّ الْمَجْدِ</span> دُعِيَ وَلَدًا • كَقَوْلِ يُوحَنَّا قَبْلَ أَنْ يَرَاهُ<br><span class="xl-hl">الْكَلِمَةُ الأَزَلِيُّ</span> صَارَ جَسَدًا • وَحَلَّ فِينَا وَرَأَيْنَاهُ',
      svg: `<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="xlBeam2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffe89e" stop-opacity="0.7"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0.05"/></linearGradient></defs>
        <polygon points="360,0 440,0 530,300 270,300" fill="url(#xlBeam2)"/>
        <g transform="translate(155,70)"><g class="xl-float"><path d="M30,35 Q0,10 6,46 Q18,58 30,48 Z" fill="#ffffff" class="xl-wing"/><path d="M52,35 Q82,10 76,46 Q64,58 52,48 Z" fill="#ffffff" class="xl-wing"/><path d="M28,40 L54,40 L62,82 L20,82 Z" fill="#ffd166"/><circle cx="41" cy="26" r="13" fill="#ffe0bd"/><ellipse cx="41" cy="10" rx="12" ry="4" fill="none" stroke="#fff8d6" stroke-width="2.5"/></g></g>
        <g transform="translate(560,70)"><g class="xl-float" style="animation-delay:0.8s"><path d="M30,35 Q0,10 6,46 Q18,58 30,48 Z" fill="#ffffff" class="xl-wing"/><path d="M52,35 Q82,10 76,46 Q64,58 52,48 Z" fill="#ffffff" class="xl-wing"/><path d="M28,40 L54,40 L62,82 L20,82 Z" fill="#90e0ef"/><circle cx="41" cy="26" r="13" fill="#ffe0bd"/><ellipse cx="41" cy="10" rx="12" ry="4" fill="none" stroke="#fff8d6" stroke-width="2.5"/></g></g>
        <path d="M0,290 Q400,255 800,290 L800,360 L0,360 Z" fill="#17335e"/>
        <path d="M0,315 Q400,288 800,315 L800,360 L0,360 Z" fill="#ffffff" opacity="0.2"/>
        <g transform="translate(310,175)"><polygon points="90,-15 185,55 -5,55" fill="#7f4f24" stroke="#ffd166" stroke-width="3"/><rect x="10" y="55" width="160" height="82" fill="#582f0e" rx="6"/><rect x="24" y="72" width="24" height="58" rx="8" fill="#457b9d"/><circle cx="36" cy="60" r="11" fill="#ffe0bd"/><rect x="132" y="74" width="24" height="56" rx="8" fill="#219ebc"/><circle cx="144" cy="62" r="11" fill="#ffe0bd"/><rect x="64" y="102" width="52" height="26" rx="6" fill="#9c6644"/><ellipse cx="90" cy="100" rx="22" ry="10" fill="#f4d06f"/><circle cx="90" cy="92" r="10" fill="#ffe0bd"/><circle cx="90" cy="92" r="16" fill="none" stroke="#ffd166" stroke-width="3" class="xl-halo"/></g>
        <g transform="translate(115,238)"><rect x="12" y="25" width="20" height="45" rx="6" fill="#e76f51"/><circle cx="22" cy="14" r="10" fill="#ffe0bd"/><line x1="38" y1="12" x2="38" y2="72" stroke="#d4a373" stroke-width="4" stroke-linecap="round"/><path d="M38,12 Q46,4 50,14" stroke="#d4a373" stroke-width="4" fill="none"/></g>
        <g transform="translate(615,260)"><g class="xl-sheep"><ellipse cx="26" cy="20" rx="18" ry="12" fill="#ffffff"/><circle cx="42" cy="16" r="8" fill="#3d2c2e"/><line x1="18" y1="30" x2="18" y2="40" stroke="#3d2c2e" stroke-width="3.5"/><line x1="34" y1="30" x2="34" y2="40" stroke="#3d2c2e" stroke-width="3.5"/></g></g>
      </svg>`
    },
    {
      coptic: false,
      html: '<span class="xl-hl">هَلِّيلُويَا هَلِّيلُويَا هَلِّيلُويَا هَلِّيلُويَا</span><br>يَسُوعُ الْمَسِيحُ ابْنُ اللهِ • <span class="xl-hl">وُلِدَ فِي بَيْتِ لَحْمٍ</span>',
      svg: `<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <circle cx="95" cy="55" r="3" fill="#ffd166" class="xl-twinkle"/>
        <circle cx="260" cy="40" r="3" fill="#90e0ef" class="xl-twinkle" style="animation-delay:0.4s"/>
        <circle cx="540" cy="40" r="3" fill="#ffd166" class="xl-twinkle" style="animation-delay:0.9s"/>
        <circle cx="705" cy="60" r="3" fill="#ffffff" class="xl-twinkle" style="animation-delay:1.3s"/>
        <g transform="translate(170,55)"><g class="xl-float"><path d="M28,32 Q0,10 6,42 Q18,54 28,44 Z" fill="#ffffff" class="xl-wing"/><path d="M50,32 Q78,10 72,42 Q60,54 50,44 Z" fill="#ffffff" class="xl-wing"/><path d="M26,38 L52,38 L60,78 L18,78 Z" fill="#ffafcc"/><circle cx="39" cy="24" r="12" fill="#ffe0bd"/><ellipse cx="39" cy="9" rx="11" ry="3.5" fill="none" stroke="#ffd166" stroke-width="2.5"/></g></g>
        <g transform="translate(360,35)"><g class="xl-float" style="animation-delay:0.5s"><path d="M32,36 Q0,10 6,48 Q20,60 32,50 Z" fill="#ffffff" class="xl-wing"/><path d="M56,36 Q88,10 82,48 Q68,60 56,50 Z" fill="#ffffff" class="xl-wing"/><path d="M30,42 L58,42 L68,86 L20,86 Z" fill="#ffd166"/><circle cx="44" cy="26" r="14" fill="#ffe0bd"/><ellipse cx="44" cy="9" rx="13" ry="4" fill="none" stroke="#fff8d6" stroke-width="3"/></g></g>
        <g transform="translate(555,55)"><g class="xl-float" style="animation-delay:1s"><path d="M28,32 Q0,10 6,42 Q18,54 28,44 Z" fill="#ffffff" class="xl-wing"/><path d="M50,32 Q78,10 72,42 Q60,54 50,44 Z" fill="#ffffff" class="xl-wing"/><path d="M26,38 L52,38 L60,78 L18,78 Z" fill="#90e0ef"/><circle cx="39" cy="24" r="12" fill="#ffe0bd"/><ellipse cx="39" cy="9" rx="11" ry="3.5" fill="none" stroke="#ffd166" stroke-width="2.5"/></g></g>
        <text x="275" y="95" font-size="28" fill="#ffd166" class="xl-note">♪</text>
        <text x="485" y="85" font-size="30" fill="#90e0ef" class="xl-note" style="animation-delay:0.7s">♫</text>
        <text x="395" y="135" font-size="24" fill="#ffe89e" class="xl-note" style="animation-delay:1.4s">✦</text>
        <path d="M0,275 Q250,235 500,275 T800,260 L800,360 L0,360 Z" fill="#1a3763"/>
        <path d="M0,305 Q300,275 600,305 T800,295 L800,360 L0,360 Z" fill="#ffffff" opacity="0.24"/>
        <g transform="translate(210,205)"><rect x="14" y="28" width="22" height="52" rx="7" fill="#e76f51"/><circle cx="25" cy="16" r="11" fill="#ffe0bd"/><line x1="12" y1="36" x2="-2" y2="18" stroke="#ffe0bd" stroke-width="5" stroke-linecap="round"/><line x1="38" y1="36" x2="52" y2="18" stroke="#ffe0bd" stroke-width="5" stroke-linecap="round"/></g>
        <g transform="translate(530,205)"><rect x="14" y="28" width="22" height="52" rx="7" fill="#2a9d8f"/><circle cx="25" cy="16" r="11" fill="#ffe0bd"/><line x1="12" y1="36" x2="-2" y2="18" stroke="#ffe0bd" stroke-width="5" stroke-linecap="round"/><line x1="38" y1="36" x2="52" y2="18" stroke="#ffe0bd" stroke-width="5" stroke-linecap="round"/></g>
        <g transform="translate(360,248)"><g class="xl-sheep"><ellipse cx="32" cy="24" rx="22" ry="15" fill="#ffffff"/><circle cx="16" cy="20" r="10" fill="#ffffff"/><circle cx="48" cy="20" r="10" fill="#ffffff"/><circle cx="55" cy="18" r="9" fill="#3d2c2e"/><line x1="22" y1="36" x2="22" y2="48" stroke="#3d2c2e" stroke-width="4"/><line x1="42" y1="36" x2="42" y2="48" stroke="#3d2c2e" stroke-width="4"/></g></g>
      </svg>`
    },
    {
      coptic: true,
      html: 'Ⲫⲁⲓ ⲉ̀ⲣⲉ ⲡⲓⲱ̀ⲟⲩ ⲉ̀ⲣⲡ̀ⲣⲉⲡⲓ ⲛⲁϥ ⲛⲉⲙ ⲡⲉϥⲓⲱⲧ ⲛ̀ⲁ̀ⲅⲁⲑⲟⲥ<br>ⲛⲉⲙ ⲡⲓⲡ̀ⲛⲉⲩⲙⲁ ⲉ̅ⲑ̅ⲩ̅ ⲓⲥϫⲉⲛ ϯⲛⲟⲩ ⲛⲉⲙ ϣⲁ ⲉ̀ⲛⲉϩ.',
      svg: `<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs><radialGradient id="xlCross4" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff8d6" stop-opacity="0.95"/><stop offset="50%" stop-color="#ffd166" stop-opacity="0.35"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0"/></radialGradient></defs>
        <circle cx="400" cy="145" r="130" fill="url(#xlCross4)" class="xl-halo"/>
        <g transform="translate(360,55)"><rect x="31" y="0" width="18" height="175" rx="6" fill="#ffd166" stroke="#fff8d6" stroke-width="2"/><rect x="0" y="48" width="80" height="18" rx="6" fill="#ffd166" stroke="#fff8d6" stroke-width="2"/></g>
        <g transform="translate(170,110)"><g class="xl-float"><path d="M30,36 Q0,10 6,46 Q18,58 30,48 Z" fill="#ffffff" class="xl-wing"/><path d="M52,36 Q82,10 76,46 Q64,58 52,48 Z" fill="#ffffff" class="xl-wing"/><path d="M28,42 L54,42 L62,84 L20,84 Z" fill="#90e0ef"/><circle cx="41" cy="26" r="13" fill="#ffe0bd"/><ellipse cx="41" cy="10" rx="12" ry="4" fill="none" stroke="#ffd166" stroke-width="2.5"/></g></g>
        <g transform="translate(550,110)"><g class="xl-float" style="animation-delay:0.7s"><path d="M30,36 Q0,10 6,46 Q18,58 30,48 Z" fill="#ffffff" class="xl-wing"/><path d="M52,36 Q82,10 76,46 Q64,58 52,48 Z" fill="#ffffff" class="xl-wing"/><path d="M28,42 L54,42 L62,84 L20,84 Z" fill="#90e0ef"/><circle cx="41" cy="26" r="13" fill="#ffe0bd"/><ellipse cx="41" cy="10" rx="12" ry="4" fill="none" stroke="#ffd166" stroke-width="2.5"/></g></g>
        <path d="M0,295 Q400,260 800,295 L800,360 L0,360 Z" fill="#17335e"/>
        <path d="M0,318 Q400,290 800,318 L800,360 L0,360 Z" fill="#ffffff" opacity="0.22"/>
      </svg>`
    },
    {
      coptic: true,
      html: 'Ϫⲉ ϥ̀ⲥ̀ⲙⲁⲣⲱⲟⲩⲧ ⲛ̀ϫⲉ ⲫ̀ⲓⲱⲧ ⲛⲉⲙ ⲡ̀ϣⲏⲣⲓ ⲛⲉⲙ ⲡⲓⲡ̀ⲛⲉⲩⲙⲁ ⲉ̅ⲑ̅ⲩ̅<br>ϯⲧ̀ⲣⲓⲁⲥ ⲉⲧϫⲏⲕ ⲉ̀ⲃⲟⲗ ⲧⲉⲛⲟⲩⲱϣⲧ ⲙ̀ⲙⲟⲥ ⲧⲉⲛϯⲱ̀ⲟⲩ ⲛⲁⲥ.',
      svg: `<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs><radialGradient id="xlTrin5" cx="50%" cy="40%" r="55%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="45%" stop-color="#ffd166" stop-opacity="0.45"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0"/></radialGradient></defs>
        <circle cx="400" cy="115" r="145" fill="url(#xlTrin5)" class="xl-halo"/>
        <g transform="translate(352,42)"><g class="xl-float"><path d="M48,38 Q12,6 10,38 Q26,48 48,44 Z" fill="#ffffff" class="xl-wing"/><path d="M48,38 Q84,6 86,38 Q70,48 48,44 Z" fill="#ffffff" class="xl-wing"/><ellipse cx="48" cy="42" rx="16" ry="10" fill="#ffffff"/><circle cx="62" cy="36" r="7" fill="#ffffff"/><polygon points="69,35 76,37 69,39" fill="#ffd166"/></g></g>
        <path d="M0,285 Q400,250 800,285 L800,360 L0,360 Z" fill="#17335e"/>
        <path d="M0,312 Q400,282 800,312 L800,360 L0,360 Z" fill="#ffffff" opacity="0.25"/>
        <g transform="translate(335,200)"><polygon points="65,-10 135,45 -5,45" fill="#7f4f24" stroke="#ffd166" stroke-width="2.5"/><rect x="10" y="45" width="110" height="62" rx="6" fill="#582f0e"/><ellipse cx="65" cy="84" rx="26" ry="12" fill="#f4d06f"/><circle cx="65" cy="76" r="10" fill="#ffe0bd"/><circle cx="65" cy="76" r="15" fill="none" stroke="#ffd166" stroke-width="2.5" class="xl-halo"/></g>
        <g transform="translate(155,222)"><rect x="12" y="24" width="20" height="48" rx="6" fill="#e63946"/><circle cx="22" cy="13" r="10" fill="#f1c27d"/><polygon points="16,4 22,-3 28,4" fill="#ffd166"/></g>
        <g transform="translate(605,222)"><rect x="12" y="24" width="20" height="48" rx="6" fill="#2a9d8f"/><circle cx="22" cy="13" r="10" fill="#ffe0bd"/><line x1="36" y1="10" x2="36" y2="70" stroke="#d4a373" stroke-width="4" stroke-linecap="round"/></g>
        <g transform="translate(225,260)"><g class="xl-sheep"><ellipse cx="24" cy="18" rx="17" ry="11" fill="#ffffff"/><circle cx="39" cy="14" r="7" fill="#3d2c2e"/><line x1="17" y1="28" x2="17" y2="38" stroke="#3d2c2e" stroke-width="3"/><line x1="31" y1="28" x2="31" y2="38" stroke="#3d2c2e" stroke-width="3"/></g></g>
      </svg>`
    }
  ];

  if (!document.getElementById('xl-fonts')) {
    const link = document.createElement('link');
    link.id = 'xl-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Noto+Sans+Coptic&display=swap';
    document.head.appendChild(link);
  }

 if (!document.getElementById('xl-style')) {
    const style = document.createElement('style');
    style.id = 'xl-style';
    style.textContent = `
      #xmas-la7n-box {
        position: relative;
        overflow: hidden;
        margin: 10px 0 4px;
        padding: 10px 10px 8px;
        border-radius: 18px;
        background: radial-gradient(circle at 50% 0%, #1b3b73 0%, #0f2347 55%, #071226 100%);
        border: 1.5px solid rgba(255, 209, 102, 0.45);
        box-shadow: 0 12px 28px rgba(7, 18, 38, 0.4);
        color: #fffdf5;
        text-align: center;
      }
      #xmas-la7n-box[hidden] { display: none !important; }
      .xl-bg {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        opacity: 0.9;
      }
      .xl-bg svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      .xl-fg {
        position: relative;
        z-index: 2;
      }
      .xl-text-wrap {
        min-height: 92px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px 8px;
        border-radius: 14px;
        background: rgba(7, 16, 36, 0.54);
        backdrop-filter: blur(2px);
        -webkit-backdrop-filter: blur(2px);
        border: 1px solid rgba(255, 209, 102, 0.25);
      }
      .xl-text {
        display: block;
        width: 100%;
        font-family: 'Amiri', 'Cairo', serif;
        font-size: clamp(1.05rem, 4.1vw, 1.45rem);
        font-weight: 700;
        line-height: 1.6;
        text-wrap: balance;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9), 0 0 16px rgba(255, 209, 102, 0.35);
      }
      .xl-text.is-coptic {
        font-family: 'Athanasius', 'CS New Athanasius', 'New Athanasius', 'Noto Sans Coptic', serif;
        direction: ltr;
        unicode-bidi: isolate;
        font-size: clamp(1rem, 3.8vw, 1.35rem);
        line-height: 1.6;
        color: #ffe89e;
        overflow-wrap: anywhere;
      }
      .xl-hl { color: #ffd166; }
      .xl-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 8px;
      }
      .xl-btn {
        width: auto !important;
        min-width: 88px;
        padding: 6px 14px !important;
        border-radius: 10px !important;
        border: 1px solid rgba(255, 209, 102, 0.5) !important;
        background: rgba(7, 18, 38, 0.72) !important;
        color: #ffe89e !important;
        font-family: 'Cairo', sans-serif;
        font-size: 13.5px !important;
        font-weight: 800;
        cursor: pointer;
      }
      .xl-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      .xl-count {
        font-size: 13px;
        font-weight: 800;
        color: #ffe89e;
        background: rgba(7, 18, 38, 0.65);
        padding: 4px 10px;
        border-radius: 99px;
        direction: ltr;
      }

      @keyframes xlStarPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.14)} }
      @keyframes xlFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
      @keyframes xlWing { 0%,100%{transform:scaleY(1) rotate(0deg)} 50%{transform:scaleY(0.84) rotate(-6deg)} }
      @keyframes xlCaravan { 0%{transform:translateX(65px)} 50%{transform:translateX(0) translateY(-4px)} 100%{transform:translateX(-65px)} }
      @keyframes xlCamel { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-4px) rotate(1.5deg)} }
      @keyframes xlSheep { 0%,100%{transform:translateY(0)} 40%{transform:translateY(-9px)} 60%{transform:translateY(-3px)} }
      @keyframes xlNote { 0%{transform:translateY(10px) scale(0.8);opacity:0} 30%{opacity:1} 100%{transform:translateY(-28px) scale(1.15);opacity:0} }
      @keyframes xlTwinkle { 0%,100%{opacity:0.35;transform:scale(0.85)} 50%{opacity:1;transform:scale(1.25)} }
      @keyframes xlHalo { 0%,100%{opacity:0.55;transform:scale(1)} 50%{opacity:0.95;transform:scale(1.08)} }

      .xl-star { transform-box: fill-box; transform-origin: center; animation: xlStarPulse 2.6s ease-in-out infinite; }
      .xl-float { transform-box: fill-box; transform-origin: center; animation: xlFloat 3.4s ease-in-out infinite; }
      .xl-wing { transform-box: fill-box; transform-origin: center; animation: xlWing 0.9s ease-in-out infinite; }
      .xl-caravan { animation: xlCaravan 9s ease-in-out infinite alternate; }
      .xl-camel { transform-box: fill-box; transform-origin: center; animation: xlCamel 1.1s ease-in-out infinite; }
      .xl-sheep { transform-box: fill-box; transform-origin: center; animation: xlSheep 2.2s ease-in-out infinite; }
      .xl-note { transform-box: fill-box; transform-origin: center; animation: xlNote 2.8s ease-out infinite; }
      .xl-twinkle { transform-box: fill-box; transform-origin: center; animation: xlTwinkle 2.4s ease-in-out infinite; }
      .xl-halo { transform-box: fill-box; transform-origin: center; animation: xlHalo 3s ease-in-out infinite; }
    `;
    document.head.appendChild(style);
  }

  const pieceSel = document.getElementById('piece');
  const catSel = document.getElementById('category');
  const regInputs = document.getElementById('regular-inputs');
  if (!pieceSel || !regInputs) return;

  const box = document.createElement('div');
  box.id = 'xmas-la7n-box';
  box.hidden = true;
  box.innerHTML = `
    <div class="xl-bg" id="xl-bg"></div>
    <div class="xl-fg">
      <div class="xl-text-wrap">
        <div class="xl-text" id="xl-text"></div>
      </div>
      <div class="xl-nav">
        <button type="button" class="xl-btn" id="xl-prev">السابق</button>
        <span class="xl-count" id="xl-count">1 / ${SLIDES.length}</span>
        <button type="button" class="xl-btn" id="xl-next">التالي</button>
      </div>
    </div>
  `;
  regInputs.insertAdjacentElement('afterend', box);

  const bgEl = document.getElementById('xl-bg');
  const textEl = document.getElementById('xl-text');
  const countEl = document.getElementById('xl-count');
  const prevBtn = document.getElementById('xl-prev');
  const nextBtn = document.getElementById('xl-next');

  let idx = 0;
  let wasVisible = false;

  function render() {
    const s = SLIDES[idx];
    bgEl.innerHTML = s.svg;
    textEl.classList.toggle('is-coptic', s.coptic);
    textEl.innerHTML = s.html;
    countEl.textContent = `${idx + 1} / ${SLIDES.length}`;
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === SLIDES.length - 1;
  }

  prevBtn.addEventListener('click', () => {
    if (idx > 0) { idx--; render(); }
  });
  nextBtn.addEventListener('click', () => {
    if (idx < SLIDES.length - 1) { idx++; render(); }
  });

  let touchX = 0;
  box.addEventListener('touchstart', e => { touchX = e.changedTouches[0].screenX; }, { passive: true });
  box.addEventListener('touchend', e => {
    const diff = e.changedTouches[0].screenX - touchX;
    if (Math.abs(diff) > 45) {
      if (diff > 0 && idx < SLIDES.length - 1) { idx++; render(); }
      else if (diff < 0 && idx > 0) { idx--; render(); }
    }
  }, { passive: true });

  function syncVisibility() {
    const show = !regInputs.hidden && normAr(pieceSel.value) === TARGET_PIECE;
    if (show && !wasVisible) {
      idx = 0;
      render();
    }
    wasVisible = show;
    box.hidden = !show;
  }

  pieceSel.addEventListener('change', syncVisibility);
  if (catSel) catSel.addEventListener('change', syncVisibility);
  new MutationObserver(syncVisibility).observe(pieceSel, { childList: true, subtree: true, attributes: true });
  new MutationObserver(syncVisibility).observe(regInputs, { attributes: true, attributeFilter: ['hidden'] });

  render();
  syncVisibility();
})();
