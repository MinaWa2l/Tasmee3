/* melody.js — مقارنة لحن ونطق تسجيل الشماس بالتسجيل المرجعي
   كله بيشتغل جوه المتصفح (من غير أي خدمة خارجية) */
(function (global) {
  'use strict';

  // ===== إعدادات التقييم (عدّلها بعد التجربة) =====
  const CFG = {
    SR: 8000,            // معدل العينات للتحليل
    HOP: 400,            // 50 ملي ثانية بين كل لقطة
    PITCH_WIN: 320,
    FMIN: 70,
    FMAX: 800,
    YIN_THRESH: 0.2,     // أعلى = بيعتبر صوت أكتر (ممكن يدخل شوشرة)
    MIN_VOICED: 20,      // أقل مدة غناء مقبولة (20 لقطة = ثانية)
    CAP: 6,              // أقصى فرق بيتحسب (نغمات)
    BAND: 0.25,          // مرونة كافية للهزات وفرق السرعة الطبيعي
    PEN_MEL: 0.35,
    WORDS_BEST: 0.35,    // مسافة النطق اللي تدي 100%
    WORDS_WORST: 0.90,   // مسافة النطق اللي تدي 0%
    PEN_WRD: 0.08,    // مسافة النطق اللي تدي 0%
    W_MELODY: 0.75,
    W_WORDS: 0.25,
    WEAK_DEV: 2.0,       // الفرق (نغمات) اللي يتعتبر خطأ
    WEAK_MIN: 8,         // أقل طول لموضع الخطأ (8 لقطات = 0.4 ثانية)
    N_MFCC: 12,
    N_MEL: 24
  };

  const tick = () => new Promise(r => setTimeout(r, 0));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function median(arr) {
    if (!arr.length) return 0;
    const a = Array.from(arr).sort((x, y) => x - y);
    const m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  // فك التشفير + تحويل لمونو 8kHz
  async function decodeMono(arrayBuffer) {
    const AC = global.AudioContext || global.webkitAudioContext;
    const ctx = new AC();
    let buf;
    try {
      buf = await new Promise((res, rej) => {
        const p = ctx.decodeAudioData(arrayBuffer, res, rej);
        if (p && p.catch) p.catch(rej);
      });
    } finally {
      try { ctx.close(); } catch (e) {}
    }
    const ratio = buf.sampleRate / CFG.SR;
    const nOut = Math.floor(buf.length / ratio);
    const chs = [];
    for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
    const out = new Float32Array(nOut);
    for (let k = 0; k < nOut; k++) {
      const a = Math.floor(k * ratio);
      const b = Math.min(buf.length, Math.max(a + 1, Math.floor((k + 1) * ratio)));
      let s = 0;
      for (let c = 0; c < chs.length; c++) {
        const ch = chs[c];
        for (let t = a; t < b; t++) s += ch[t];
      }
      out[k] = s / ((b - a) * chs.length);
      if (k % 200000 === 199999) await tick();
    }
    return out;
  }

  function frameRms(x, n) {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = i * CFG.HOP, b = Math.min(x.length, a + CFG.HOP);
      let s = 0;
      for (let t = a; t < b; t++) s += x[t] * x[t];
      out[i] = Math.sqrt(s / Math.max(1, b - a));
    }
    return out;
  }

  // ---- تتبع النغمة (YIN) ----
  async function pitchTrack(x, n, rms, gate) {
    const W = CFG.PITCH_WIN;
    const tauMin = Math.max(2, Math.floor(CFG.SR / CFG.FMAX));
    const tauMax = Math.ceil(CFG.SR / CFG.FMIN);
    const cm = new Float32Array(tauMax + 2);
    const out = new Float32Array(n).fill(NaN);
    for (let i = 0; i < n; i++) {
      if (i % 100 === 99) await tick();
      if (rms[i] < gate) continue;
      const s = i * CFG.HOP;
      if (s + W + tauMax + 1 > x.length) continue;
      let run = 0;
      cm[0] = 1;
      for (let tau = 1; tau <= tauMax; tau++) {
        let sum = 0;
        for (let j = 0; j < W; j++) {
          const df = x[s + j] - x[s + j + tau];
          sum += df * df;
        }
        run += sum;
        cm[tau] = run > 0 ? sum * tau / run : 1;
      }
      let t = -1;
      for (let tau = tauMin; tau < tauMax; tau++) {
        if (cm[tau] < CFG.YIN_THRESH) {
          while (tau + 1 < tauMax && cm[tau + 1] < cm[tau]) tau++;
          t = tau;
          break;
        }
      }
      if (t < 0) continue;
      let tf = t;
      if (t > 1 && t < tauMax) {
        const a = cm[t - 1], b = cm[t], c = cm[t + 1];
        const den = a - 2 * b + c;
        if (den > 1e-9) tf = t + (a - c) / (2 * den);
      }
      out[i] = 12 * Math.log2((CFG.SR / tf) / 55);   // نغمات فوق A1
    }
    return out;
  }

  function cleanPitch(p) {
    const n = p.length;
    let prev = NaN, prevI = -10;
    const valid = [];
    for (let i = 0; i < n; i++) if (!isNaN(p[i])) valid.push(p[i]);
    const med = median(valid);

    // أي نغمة بعيدة أكتر من 7.5 نغمات عن المتوسط بتبقى خطأ أوكتاف -> نرجعها مكانها
    for (let i = 0; i < n; i++) {
      if (isNaN(p[i])) continue;
      let v = p[i];
      while (v - med > 7.5) v -= 12;
      while (med - v > 7.5) v += 12;
      p[i] = v;
    }
    const q = Float32Array.from(p);
    for (let i = 0; i < n; i++) {
      if (isNaN(q[i])) continue;
      const w = [];
      for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) if (!isNaN(q[k])) w.push(q[k]);
      if (w.length >= 3) p[i] = median(w);
    }
    let r = 0;
    while (r < n) {
      if (isNaN(p[r])) { r++; continue; }
      let e = r;
      while (e + 1 < n && !isNaN(p[e + 1])) e++;
      if (e - r + 1 < 3) for (let k = r; k <= e; k++) p[k] = NaN;
      r = e + 1;
    }
  }

  // ---- MFCC (بصمة صوت الكلام) ----
  function makeFFT(N) {
    const rev = new Uint16Array(N), cs = new Float32Array(N / 2), sn = new Float32Array(N / 2);
    const bits = Math.round(Math.log2(N));
    for (let i = 0; i < N; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
      rev[i] = r;
    }
    for (let i = 0; i < N / 2; i++) {
      cs[i] = Math.cos(2 * Math.PI * i / N);
      sn[i] = -Math.sin(2 * Math.PI * i / N);
    }
    return function (re, im) {
      for (let i = 0; i < N; i++) {
        const j = rev[i];
        if (j > i) {
          let t = re[i]; re[i] = re[j]; re[j] = t;
          t = im[i]; im[i] = im[j]; im[j] = t;
        }
      }
      for (let size = 2; size <= N; size <<= 1) {
        const half = size >> 1, step = N / size;
        for (let i = 0; i < N; i += size) {
          for (let j = 0, k = 0; j < half; j++, k += step) {
            const a = i + j, b = a + half;
            const tr = re[b] * cs[k] - im[b] * sn[k];
            const ti = re[b] * sn[k] + im[b] * cs[k];
            re[b] = re[a] - tr; im[b] = im[a] - ti;
            re[a] += tr; im[a] += ti;
          }
        }
      }
    };
  }

  let _bank = null;
  function melBank() {
    if (_bank) return _bank;
    const N = 512, nMel = CFG.N_MEL, fmin = 100, fmax = 3800;
    const mel = f => 2595 * Math.log10(1 + f / 700);
    const inv = m => 700 * (Math.pow(10, m / 2595) - 1);
    const pts = [];
    for (let i = 0; i < nMel + 2; i++) pts.push(inv(mel(fmin) + (mel(fmax) - mel(fmin)) * i / (nMel + 1)));
    const bin = pts.map(f => Math.floor((N + 1) * f / CFG.SR));
    const filt = [];
    for (let m = 1; m <= nMel; m++) {
      const f = new Float32Array(N / 2 + 1);
      for (let k = bin[m - 1]; k < bin[m]; k++) f[k] = (k - bin[m - 1]) / Math.max(1, bin[m] - bin[m - 1]);
      for (let k = bin[m]; k < bin[m + 1]; k++) f[k] = (bin[m + 1] - k) / Math.max(1, bin[m + 1] - bin[m]);
      filt.push(f);
    }
    const dct = [];
    for (let c = 1; c <= CFG.N_MFCC; c++) {
      const row = new Float32Array(nMel);
      for (let m = 0; m < nMel; m++) row[m] = Math.cos(Math.PI * c * (m + 0.5) / nMel);
      dct.push(row);
    }
    const win = new Float32Array(CFG.HOP);
    for (let i = 0; i < CFG.HOP; i++) win[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (CFG.HOP - 1));
    _bank = { N, filt, dct, win, fft: makeFFT(N) };
    return _bank;
  }

 async function mfccTrack(x, n, rms, gate) {
    const B = melBank(), N = B.N, nMel = CFG.N_MEL;
    const logMel = new Float32Array(n * nMel), active = new Uint8Array(n);
    const re = new Float32Array(N), im = new Float32Array(N);
    let cnt = 0;
    for (let i = 0; i < n; i++) {
      if (i % 80 === 79) await tick();
      if (rms[i] < gate) continue;
      active[i] = 1;
      cnt++;
      const s = i * CFG.HOP;
      re.fill(0); im.fill(0);
      for (let t = 0; t < CFG.HOP; t++) {
        const cur = x[s + t] || 0;
        const prev = (s + t > 0) ? (x[s + t - 1] || 0) : 0;
        re[t] = (cur - 0.97 * prev) * B.win[t];
      }
      B.fft(re, im);
      for (let m = 0; m < nMel; m++) {
        const f = B.filt[m];
        let sum = 0;
        for (let k = 0; k <= N / 2; k++) if (f[k]) sum += f[k] * (re[k] * re[k] + im[k] * im[k]);
        logMel[i * nMel + m] = Math.log(sum + 1e-8);
      }
    }
    return { logMel, active, activeCount: cnt };
  }

  async function analyze(arrayBuffer) {
    const x = await decodeMono(arrayBuffer);
    const n = Math.floor(x.length / CFG.HOP);
    if (n < 10) throw new Error('short');
    const rms = frameRms(x, n);
    const sorted = Array.from(rms).sort((a, b) => a - b);
    const p90 = sorted[Math.floor(sorted.length * 0.9)] || 0;
    const gate = Math.max(0.002, p90 * 0.12);
    const pitch = await pitchTrack(x, n, rms, gate);
    cleanPitch(pitch);
    const m = await mfccTrack(x, n, rms, gate);
    let voiced = 0;
    for (let i = 0; i < n; i++) if (!isNaN(pitch[i])) voiced++;
    return { n, dur: x.length / CFG.SR, pitch, logMel: m.logMel, active: m.active, voicedCount: voiced, activeCount: m.activeCount };
  }

  // ---- DTW بمرونة في السرعة ----
  async function dtw(n, m, cost, bandFrac, pen) {
    const w = Math.ceil(bandFrac * Math.max(n, m)) + 2;
    const slope = n > 1 ? (m - 1) / (n - 1) : 0;
    const lo = new Int32Array(n), hi = new Int32Array(n);
    const D = new Array(n), P = new Array(n);
    for (let i = 0; i < n; i++) {
      const c = i * slope;
      lo[i] = Math.max(0, Math.floor(c - w));
      hi[i] = Math.min(m - 1, Math.ceil(c + w));
      const len = hi[i] - lo[i] + 1;
      D[i] = new Float32Array(len);
      P[i] = new Uint8Array(len);
    }
    for (let i = 0; i < n; i++) {
      if (i % 40 === 39) await tick();
      const Di = D[i], Pi = P[i], l = lo[i];
      for (let j = l; j <= hi[i]; j++) {
        const c = cost(i, j);
        let best = Infinity, dir = 0;
        if (i === 0 && j === 0) {
          best = 0;
        } else {
          if (i > 0 && j - 1 >= lo[i - 1] && j - 1 <= hi[i - 1]) { best = D[i - 1][j - 1 - lo[i - 1]]; dir = 1; }
          if (i > 0 && j >= lo[i - 1] && j <= hi[i - 1]) {
            const v = D[i - 1][j - lo[i - 1]] + pen;
            if (v < best) { best = v; dir = 2; }
          }
          if (j > l) {
            const v = Di[j - 1 - l] + pen;
            if (v < best) { best = v; dir = 3; }
          }
        }
        Di[j - l] = best + c;
        Pi[j - l] = dir;
      }
    }
    let i = n - 1, j = m - 1;
    const pi = [], pj = [];
    for (;;) {
      pi.push(i); pj.push(j);
      if (i === 0 && j === 0) break;
      const dir = P[i][j - lo[i]];
      if (dir === 1) { i--; j--; }
      else if (dir === 2) { i--; }
      else if (dir === 3) { j--; }
      else break;
    }
    pi.reverse(); pj.reverse();
    let sum = 0;
    for (let k = 0; k < pi.length; k++) sum += cost(pi[k], pj[k]);
    return { pi, pj, mean: sum / pi.length };
  }

  // ---- المقارنة ----
  async function compare(kid, ref) {
    const kv = [], kt = [], rv = [], rt = [];
    for (let i = 0; i < kid.n; i++) if (!isNaN(kid.pitch[i])) { kv.push(kid.pitch[i]); kt.push(i); }
    for (let j = 0; j < ref.n; j++) if (!isNaN(ref.pitch[j])) { rv.push(ref.pitch[j]); rt.push(j); }
    if (kv.length < CFG.MIN_VOICED) {
      return { ok: false, msg: 'ما سمعتش لحن واضح في التسجيل. قرّب من الميكروفون وسجّل في مكان هادي.' };
    }
    if (rv.length < CFG.MIN_VOICED) {
      return { ok: false, msg: 'التسجيل المرجعي مش واضح كفاية للمقارنة.' };
    }

    const kMed = median(kv), rMed = median(rv);
    const ka = kv.map(v => v - kMed), ra = rv.map(v => v - rMed);

    // اللحن
    const mel = await dtw(ka.length, ra.length,
      (i, j) => Math.min(CFG.CAP, Math.abs(ka[i] - ra[j])), CFG.BAND, CFG.PEN_MEL);
    let sumK = 0, sumR = 0;
    for (let s = 0; s < mel.pi.length; s++) {
      sumK += ka[mel.pi[s]];
      sumR += ra[mel.pj[s]];
    }
    const meanK = sumK / mel.pi.length, meanR = sumR / mel.pi.length;
    let num = 0, denK = 0, denR = 0;
    for (let s = 0; s < mel.pi.length; s++) {
      const dk = ka[mel.pi[s]] - meanK;
      const dr = ra[mel.pj[s]] - meanR;
      num += dk * dr;
      denK += dk * dk;
      denR += dr * dr;
    }
    const corr = (denK > 1e-6 && denR > 1e-6) ? num / Math.sqrt(denK * denR) : 0;

    let rawSpread = 0;
    for (let j = 0; j < ra.length; j++) rawSpread += Math.abs(ra[j]);
    rawSpread /= ra.length;
    const refSpread = Math.max(1.2, rawSpread);

    const maxErr = Math.max(2.4, refSpread * 1.35);
    const errScore = clamp(1 - Math.max(0, mel.mean - 0.35) / (maxErr - 0.35), 0, 1);
    // لو اللحن مستقيم (زي المردات) ما نعتمدش على corr بس عشان ما يظلمش
    const corrGate = rawSpread < 0.9 ? 1 : clamp((corr - 0.15) / 0.45, 0, 1);
    const melody = Math.round(100 * errScore * corrGate);

    const kDev = new Float32Array(ka.length), kCnt = new Uint16Array(ka.length);
    const rK = new Float32Array(ra.length), rC = new Uint16Array(ra.length);
    for (let s = 0; s < mel.pi.length; s++) {
      const i = mel.pi[s], j = mel.pj[s];
      kDev[i] += Math.abs(ka[i] - ra[j]); kCnt[i]++;
      rK[j] += ka[i]; rC[j]++;
    }

    // مواضع الاختلاف
    const dev = new Float32Array(ka.length);
    for (let i = 0; i < ka.length; i++) dev[i] = kCnt[i] ? kDev[i] / kCnt[i] : 0;
    const sm = new Float32Array(ka.length);
    for (let i = 0; i < ka.length; i++) {
      let s = 0, c = 0;
      for (let k = Math.max(0, i - 2); k <= Math.min(ka.length - 1, i + 2); k++) { s += dev[k]; c++; }
      sm[i] = s / c;
    }
    const weak = [];
    let start = -1;
    const close = end => {
      if (start >= 0 && end - start + 1 >= CFG.WEAK_MIN) {
        let sum = 0;
        for (let q = start; q <= end; q++) sum += sm[q];
        weak.push({ from: kt[start] * CFG.HOP / CFG.SR, to: (kt[end] + 1) * CFG.HOP / CFG.SR, sev: sum });
      }
      start = -1;
    };
    for (let i = 0; i < sm.length; i++) {
      if (start >= 0 && kt[i] - kt[i - 1] > 4) close(i - 1);
      if (sm[i] > CFG.WEAK_DEV) { if (start < 0) start = i; }
      else if (start >= 0) close(i - 1);
    }
    if (start >= 0) close(sm.length - 1);
    weak.sort((a, b) => b.sev - a.sev);
    weak.length = Math.min(weak.length, 3);
    weak.sort((a, b) => a.from - b.from);

   // النطق (تشابه حركة الحروف — مقاوم لاختلاف النبرات)
    // النطق مع VTLN (تعويض فرق حجم الصوت بين الطفل والكبير)
    let words = null;
    const kA = [], rA = [];
    for (let i = 0; i < kid.n; i++) if (kid.active[i]) kA.push(i);
    for (let j = 0; j < ref.n; j++) if (ref.active[j]) rA.push(j);

    if (kA.length >= 20 && rA.length >= 20) {
      const B = melBank(), nMel = CFG.N_MEL, useK = 6;

      const buildFeat = (logMel, idx, scale) => {
        const L = idx.length;
        const raw = new Float32Array(L * useK);
        const warped = new Float32Array(nMel);

        for (let i = 0; i < L; i++) {
          const base = idx[i] * nMel;
          for (let m = 0; m < nMel; m++) {
            const src = m * scale;
            const m0 = Math.min(nMel - 1, Math.floor(src));
            const m1 = Math.min(nMel - 1, m0 + 1);
            const frac = src - m0;
            warped[m] = logMel[base + m0] * (1 - frac) + logMel[base + m1] * frac;
          }
          for (let c = 0; c < useK; c++) {
            const row = B.dct[c];
            let v = 0;
            for (let m = 0; m < nMel; m++) v += row[m] * warped[m];
            raw[i * useK + c] = v;
          }
        }

        for (let c = 0; c < useK; c++) {
          let mean = 0;
          for (let i = 0; i < L; i++) mean += raw[i * useK + c];
          mean /= L;
          let vSum = 0;
          for (let i = 0; i < L; i++) { const d = raw[i * useK + c] - mean; vSum += d * d; }
          const sd = Math.sqrt(vSum / L) || 1;
          for (let i = 0; i < L; i++) raw[i * useK + c] = (raw[i * useK + c] - mean) / sd;
        }

        const s = new Float32Array(L * useK);
        for (let i = 0; i < L; i++) {
          const prev = Math.max(0, i - 1) * useK;
          const cur  = i * useK;
          const next = Math.min(L - 1, i + 1) * useK;
          let ns = 0;
          for (let c = 0; c < useK; c++) {
            const vs = 0.25 * raw[prev + c] + 0.5 * raw[cur + c] + 0.25 * raw[next + c];
            s[cur + c] = vs;
            ns += vs * vs;
          }
          ns = Math.sqrt(ns) || 1;
          for (let c = 0; c < useK; c++) s[cur + c] /= ns;
        }
        return s;
      };

      const rS = buildFeat(ref.logMel, rA, 1.0);
      const scales = kMed > rMed + 1 ? [1.0, 1.10, 1.18] : [0.92, 1.0, 1.10];
      let bestMean = Infinity;

      for (const sc of scales) {
        const kS = buildFeat(kid.logMel, kA, sc);
        const wc = (i, j) => {
          const o1 = i * useK, o2 = j * useK;
          let cs = 0;
          for (let c = 0; c < useK; c++) cs += kS[o1 + c] * rS[o2 + c];
          return 1 - cs;
        };
        const w = await dtw(kA.length, rA.length, wc, CFG.BAND, CFG.PEN_WRD);
        if (w.mean < bestMean) bestMean = w.mean;
      }

      console.log('VTLN bestMean:', bestMean.toFixed(3));
      words = Math.round(100 * clamp((CFG.WORDS_WORST - bestMean) / (CFG.WORDS_WORST - CFG.WORDS_BEST), 0, 1));
    }

    const lengthRatio = kv.length / rv.length;
    let lenPenalty = 1;
    if (lengthRatio < 0.75) lenPenalty = lengthRatio / 0.75;
    else if (lengthRatio > 1.35) lenPenalty = 1.35 / lengthRatio;

    const finalMelody = Math.round(melody * lenPenalty);
    const finalWords = words === null ? null : Math.round(words * lenPenalty);
    const overall = finalWords === null
      ? finalMelody
      : Math.round(CFG.W_MELODY * finalMelody + CFG.W_WORDS * finalWords);

    const plot = { rt, ref: Array.from(ra), kid: [], total: ref.n };
    for (let j = 0; j < ra.length; j++) plot.kid.push(rC[j] ? rK[j] / rC[j] : null);

    return { ok: true, melody: finalMelody, words: finalWords, overall, weak, lengthRatio, plot };
  }
  function feedback(res, forAdmin) {
    if (!res || !res.ok) {
      if (forAdmin && res && res.msg && res.msg.includes('قرّب')) {
        return 'لا يوجد صوت أو لحن واضح كفاية في التسجيل للمقارنة.';
      }
      return (res && res.msg) || '';
    }
    const o = res.overall;
    let t;
    if (forAdmin) {
      if (o >= 85) t = 'التسجيل مطابق جداً للمرجع';
      else if (o >= 70) t = 'أداء جيد جداً مع اختلافات بسيطة';
      else if (o >= 50) t = 'أداء متوسط، يوجد اختلافات في اللحن';
      else t = 'اللحن مختلف عن المرجع';
      if (res.lengthRatio < 0.6) t += ' — التسجيل أقصر بكتير من المرجع (محتمل نقص جزء)';
      else if (res.lengthRatio > 1.7) t += ' — التسجيل أطول بكتير من المرجع';
      return t;
    }
    if (o >= 85) t = 'ممتاز! لحنك قريب جداً من المرجع';
    else if (o >= 70) t = 'كويس جداً، فيه اختلافات بسيطة';
    else if (o >= 50) t = 'كويس، بس راجع اللحن مع المرجع الأول';
    else t = 'اللحن مختلف عن المرجع، اسمع المرجع كويس وحاول تاني';
    if (res.lengthRatio < 0.6) t += ' (تسجيلك أقصر بكتير من المرجع، يمكن سبت جزء)';
    else if (res.lengthRatio > 1.7) t += ' (تسجيلك أطول بكتير من المرجع)';
    return t;
  }

  // ---- الرسم ----
  function draw(canvas, res) {
    if (!canvas || !res || !res.ok) return;
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const W = canvas.clientWidth || 320, H = canvas.clientHeight || 130;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const P = res.plot;
    if (!P || !P.rt.length) return;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < P.rt.length; i++) {
      lo = Math.min(lo, P.ref[i]); hi = Math.max(hi, P.ref[i]);
      if (P.kid[i] !== null) { lo = Math.min(lo, P.kid[i]); hi = Math.max(hi, P.kid[i]); }
    }
    lo -= 1; hi += 1;
    if (hi - lo < 6) { const c = (hi + lo) / 2; lo = c - 3; hi = c + 3; }
    const pad = 8;
    const X = f => pad + (f / Math.max(1, P.total)) * (W - 2 * pad);
    const Y = v => H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad);

    g.strokeStyle = 'rgba(148,163,184,0.25)';
    g.lineWidth = 1;
    for (let k = 0; k <= 3; k++) {
      const y = pad + k * (H - 2 * pad) / 3;
      g.beginPath(); g.moveTo(pad, y); g.lineTo(W - pad, y); g.stroke();
    }

    g.lineCap = 'round';
    g.lineWidth = 2.4;
    g.strokeStyle = '#60a5fa';
    for (let i = 1; i < P.rt.length; i++) {
      if (P.rt[i] - P.rt[i - 1] > 10) continue;
      g.beginPath();
      g.moveTo(X(P.rt[i - 1]), Y(P.ref[i - 1]));
      g.lineTo(X(P.rt[i]), Y(P.ref[i]));
      g.stroke();
    }
    g.lineWidth = 2;
    for (let i = 1; i < P.rt.length; i++) {
      if (P.rt[i] - P.rt[i - 1] > 4 || P.kid[i] === null || P.kid[i - 1] === null) continue;
      const d = Math.abs(P.kid[i] - P.ref[i]);
      g.strokeStyle = (res.melody < 50 || d > CFG.WEAK_DEV) ? '#ef4444' : '#f59e0b';
      g.beginPath();
      g.moveTo(X(P.rt[i - 1]), Y(P.kid[i - 1]));
      g.lineTo(X(P.rt[i]), Y(P.kid[i]));
      g.stroke();
    }
  }

  global.Melody = { CFG, analyze, compare, draw, feedback, b64ToArrayBuffer };
})(window);
