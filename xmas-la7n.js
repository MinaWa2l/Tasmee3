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
      html: '<span class="xl-hl">نَجْمٌ أَشْرَقَ</span> فِي الْمَشَارِقْ • وَالْمَجُوسُ تَبِعُوهُ<br>حَتَّى أَدْخَلَهُمْ <span class="xl-hl">بَيْتَ لَحْمٍ</span> • وَسَجَدُوا لِمَلِكِ الدُّهُورِ'
    },
    {
      coptic: false,
      html: '<span class="xl-hl">رَبُّ الْمَجْدِ</span> دُعِيَ وَلَدًا • كَقَوْلِ يُوحَنَّا قَبْلَ أَنْ يَرَاهُ<br><span class="xl-hl">الْكَلِمَةُ الأَزَلِيُّ</span> صَارَ جَسَدًا • وَحَلَّ فِينَا وَرَأَيْنَاهُ'
    },
    {
      coptic: false,
      html: '<span class="xl-hl">هَلِّيلُويَا هَلِّيلُويَا هَلِّيلُويَا هَلِّيلُويَا</span><br>يَسُوعُ الْمَسِيحُ ابْنُ اللهِ • <span class="xl-hl">وُلِدَ فِي بَيْتِ لَحْمٍ</span>'
    },
    {
      coptic: true,
      html: 'Ⲫⲁⲓ ⲉ̀ⲣⲉ ⲡⲓⲱ̀ⲟⲩ ⲉ̀ⲣⲡ̀ⲣⲉⲡⲓ ⲛⲁϥ ⲛⲉⲙ ⲡⲉϥⲓⲱⲧ ⲛ̀ⲁ̀ⲅⲁⲑⲟⲥ<br>ⲛⲉⲙ ⲡⲓⲡ̀ⲛⲉⲩⲙⲁ ⲉ̅ⲑ̅ⲩ̅ ⲓⲥϫⲉⲛ ϯⲛⲟⲩ ⲛⲉⲙ ϣⲁ ⲉ̀ⲛⲉϩ.'
    },
    {
      coptic: true,
      html: 'Ϫⲉ ϥ̀ⲥ̀ⲙⲁⲣⲱⲟⲩⲧ ⲛ̀ϫⲉ ⲫ̀ⲓⲱⲧ ⲛⲉⲙ ⲡ̀ϣⲏⲣⲓ ⲛⲉⲙ ⲡⲓⲡ̀ⲛⲉⲩⲙⲁ ⲉ̅ⲑ̅ⲩ̅<br>ϯⲧ̀ⲣⲓⲁⲥ ⲉⲧϫⲏⲕ ⲉ̀ⲃⲟⲗ ⲧⲉⲛⲟⲩⲱϣⲧ ⲙ̀ⲙⲟⲥ ⲧⲉⲛϯⲱ̀ⲟⲩ ⲛⲁⲥ.'
    }
  ];

  // Load Arabic (Amiri) + Coptic fonts
  if (!document.getElementById('xl-fonts')) {
    const link = document.createElement('link');
    link.id = 'xl-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Noto+Sans+Coptic&display=swap';
    document.head.appendChild(link);
  }

  // Scoped styles
  if (!document.getElementById('xl-style')) {
    const style = document.createElement('style');
    style.id = 'xl-style';
    style.textContent = `
      #xmas-la7n-box {
        margin: 14px 0 4px;
        padding: 16px 14px 12px;
        border-radius: 20px;
        background: radial-gradient(circle at 50% 0%, #1b3b73 0%, #0f2347 55%, #071226 100%);
        border: 1.5px solid rgba(255, 209, 102, 0.42);
        box-shadow: 0 12px 28px rgba(7, 18, 38, 0.35);
        color: #fffdf5;
        text-align: center;
      }
      #xmas-la7n-box[hidden] { display: none !important; }
      .xl-text {
        min-height: 112px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px 10px;
        border-radius: 14px;
        background: rgba(7, 16, 36, 0.65);
        border: 1px solid rgba(255, 209, 102, 0.22);
        font-family: 'Amiri', 'Cairo', serif;
        font-size: clamp(1.35rem, 5.2vw, 1.85rem);
        font-weight: 700;
        line-height: 1.65;
        text-shadow: 0 2px 12px rgba(255, 209, 102, 0.25);
      }
      .xl-text.is-coptic {
        font-family: 'Athanasius', 'CS New Athanasius', 'New Athanasius', 'Noto Sans Coptic', serif;
        direction: ltr;
        unicode-bidi: isolate;
        font-size: clamp(1.15rem, 4.4vw, 1.55rem);
        line-height: 1.65;
        color: #ffe89e;
        overflow-wrap: anywhere;
      }
      .xl-hl { color: #ffd166; }
      .xl-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 12px;
      }
      .xl-btn {
        width: auto !important;
        min-width: 96px;
        padding: 8px 16px !important;
        border-radius: 12px !important;
        border: 1px solid rgba(255, 209, 102, 0.45) !important;
        background: rgba(255, 209, 102, 0.16) !important;
        color: #ffe89e !important;
        font-family: 'Cairo', sans-serif;
        font-size: 14px !important;
        font-weight: 800;
        cursor: pointer;
      }
      .xl-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .xl-count {
        font-size: 13px;
        font-weight: 800;
        color: rgba(255, 232, 158, 0.85);
        direction: ltr;
      }
    `;
    document.head.appendChild(style);
  }

  const pieceSel = document.getElementById('piece');
  const catSel = document.getElementById('category');
  const regInputs = document.getElementById('regular-inputs');
  if (!pieceSel || !regInputs) return;

  // Build widget right below the piece selector (above the mic button)
  const box = document.createElement('div');
  box.id = 'xmas-la7n-box';
  box.hidden = true;
  box.innerHTML = `
    <div class="xl-text" id="xl-text"></div>
    <div class="xl-nav">
      <button type="button" class="xl-btn" id="xl-prev">السابق</button>
      <span class="xl-count" id="xl-count">1 / ${SLIDES.length}</span>
      <button type="button" class="xl-btn" id="xl-next">التالي</button>
    </div>
  `;
  regInputs.insertAdjacentElement('afterend', box);

  const textEl = document.getElementById('xl-text');
  const countEl = document.getElementById('xl-count');
  const prevBtn = document.getElementById('xl-prev');
  const nextBtn = document.getElementById('xl-next');

  let idx = 0;
  let wasVisible = false;

  function render() {
    const s = SLIDES[idx];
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

  // Swipe support on mobile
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
```[cite: 1]

---

### 2. Edit `index.html` (1 line added)

Go to the very bottom of `index.html`, find:
```html
<script src="app.js"></script>