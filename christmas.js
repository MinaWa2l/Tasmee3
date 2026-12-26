(function () {
  const isXmas = () => document.documentElement.getAttribute('data-season') === 'christmas';

  // 1) Inject Star of Bethlehem & 29 Kiahk (Jan 7) Countdown into the header
  function mountChristmasHeader() {
    const header = document.querySelector('.top-header');
    if (header && !header.querySelector('.xmas-star-el')) {
      const star = document.createElement('div');
      star.className = 'xmas-star-el';
      star.setAttribute('aria-hidden', 'true');
      star.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l2.2 7.8L22 11l-7.8 2.2L12 21l-2.2-7.8L2 11l7.8-2.2z"/></svg>';
      header.appendChild(star);
    }

    const headerText = document.querySelector('.header-text');
    if (headerText && !headerText.querySelector('.xmas-countdown-pill')) {
      const pill = document.createElement('div');
      pill.className = 'xmas-countdown-pill';
      pill.id = 'xmas-countdown-pill';
      headerText.appendChild(pill);
    }
    updateCountdown();
  }

  function updateCountdown() {
    const pill = document.getElementById('xmas-countdown-pill');
    if (!pill) return;

    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth(); // 0 = Jan
    const d = now.getDate();

    if (m === 0 && d === 7) {
      pill.textContent = 'عيد ميلاد مجيد • 29 كيهك';
      return;
    }
    if (m === 0 && d > 7 && d <= 10) {
      pill.textContent = 'كل سنة وأنتم طيبون • عيد الميلاد المجيد';
      return;
    }

    const targetYear = (m === 0 && d < 7) ? y : y + 1;
    const todayUtc = Date.UTC(y, m, d);
    const targetUtc = Date.UTC(targetYear, 0, 7);
    const days = Math.round((targetUtc - todayUtc) / 86400000);

    if (days === 1) pill.textContent = 'غداً عيد الميلاد المجيد (29 كيهك)';
    else if (days === 2) pill.textContent = 'باقي يومان على عيد الميلاد المجيد';
    else pill.textContent = `باقي ${days} يوم على عيد الميلاد المجيد`;
  }

  // 2) Warm Coptic Nativity Chimes for all wins/celebrations during Christmas mode
  const origPlayWin = window.playWinSound;
  window.playWinSound = function () {
    if (!isXmas()) {
      if (typeof origPlayWin === 'function') origPlayWin();
      return;
    }
    try {
      if (typeof initAudio === 'function') initAudio();
      if (!window.audioCtx) return;
      const ctx = window.audioCtx;
      const now = ctx.currentTime;
      // Gentle bell-like Nativity chime arpeggio
      const notes = [587.33, 739.99, 880.0, 987.77, 880.0, 1174.66];
      notes.forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.025, t);
        overGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t);
        overtone.start(t);
        osc.stop(t + 0.8);
        overtone.stop(t + 0.4);
      });
    } catch (e) {
      if (typeof origPlayWin === 'function') origPlayWin();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountChristmasHeader);
  } else {
    mountChristmasHeader();
  }
})();