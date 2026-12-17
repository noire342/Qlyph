(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.querySelector('.header');
  const progressBar = document.querySelector('.header-progress');

  // ---- Theme Switcher (Dark / AMOLED / Solar Light) ----
  const themeButtons = document.querySelectorAll('[data-theme-pick]');
  const applyTheme = (mode) => {
    if (mode === 'light') {
      root.dataset.theme = 'light';
      delete root.dataset.amoled;
    } else if (mode === 'amoled') {
      root.dataset.theme = 'dark';
      root.dataset.amoled = '1';
    } else {
      root.dataset.theme = 'dark';
      delete root.dataset.amoled;
      mode = 'dark';
    }
    try { localStorage.setItem('qlyph-overview-theme', mode); } catch {}
    themeButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.themePick === mode ? 'true' : 'false'));
  };
  let savedTheme = 'dark';
  try { savedTheme = localStorage.getItem('qlyph-overview-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); } catch {}
  applyTheme(savedTheme);
  themeButtons.forEach((b) => b.addEventListener('click', () => applyTheme(b.dataset.themePick)));

  // ---- Scroll Progress + Header State + Scroll Reveals ----
  const onScroll = () => {
    const y = window.scrollY || 0;
    if (header) header.dataset.scrolled = y > 12 ? '1' : '0';
    if (progressBar) {
      const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / h))})`;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const revEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }
    }, { threshold: 0.1 });
    revEls.forEach((el) => io.observe(el));
  } else {
    revEls.forEach((el) => el.classList.add('is-in'));
  }

  // ---- Pointer Specular Spotlight ----
  document.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // ---- Highlights Carousel ----
  const track = document.getElementById('highlights-track');
  const dots = [...document.querySelectorAll('[data-hl-dot]')];
  const prevBtn = document.getElementById('hl-prev');
  const nextBtn = document.getElementById('hl-next');
  const autoBtn = document.getElementById('hl-autoplay');
  let hlIdx = 0, hlAuto = !matchMedia('(prefers-reduced-motion: reduce)').matches, hlTimer = null;

  const setHl = (idx, scroll = true) => {
    const slides = track ? [...track.querySelectorAll('.hl-slide')] : [];
    if (!slides.length) return;
    hlIdx = ((idx % slides.length) + slides.length) % slides.length;
    dots.forEach((d, i) => d.setAttribute('aria-selected', i === hlIdx ? 'true' : 'false'));
    if (scroll && slides[hlIdx]) {
      const left = slides[hlIdx].offsetLeft - (track.clientWidth - slides[hlIdx].clientWidth) * 0.5;
      track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
  };
  const armHl = () => {
    clearInterval(hlTimer);
    if (hlAuto) hlTimer = setInterval(() => setHl(hlIdx + 1), 5200);
  };
  dots.forEach((d) => d.addEventListener('click', () => { hlAuto = false; if (autoBtn) autoBtn.setAttribute('aria-pressed', 'false'); armHl(); setHl(+d.dataset.hlDot); }));
  if (prevBtn) prevBtn.addEventListener('click', () => { hlAuto = false; armHl(); setHl(hlIdx - 1); });
  if (nextBtn) nextBtn.addEventListener('click', () => { hlAuto = false; armHl(); setHl(hlIdx + 1); });
  if (autoBtn) {
    autoBtn.addEventListener('click', () => {
      hlAuto = !hlAuto;
      autoBtn.setAttribute('aria-pressed', String(hlAuto));
      autoBtn.textContent = hlAuto ? '❚❚' : '▶';
      armHl();
    });
  }
  armHl();

  // ---- Scroll Story Beats ----
  const beats = [...document.querySelectorAll('.story-beat')];
  const visuals = [...document.querySelectorAll('.story-visual')];
  const counter = document.getElementById('story-stage-counter');
  const setBeat = (n) => {
    beats.forEach((b) => b.setAttribute('data-active', +b.dataset.storyBeat === n ? '1' : '0'));
    visuals.forEach((v) => v.setAttribute('data-visible', +v.dataset.storyVisual === n ? '1' : '0'));
    if (counter) counter.textContent = `0${n + 1} / 04`;
  };
  beats.forEach((b) => b.addEventListener('click', () => setBeat(+b.dataset.storyBeat)));
  if ('IntersectionObserver' in window && beats.length) {
    const bio = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) setBeat(+e.target.dataset.storyBeat);
      }
    }, { rootMargin: '-32% 0px -45% 0px', threshold: 0.1 });
    beats.forEach((b) => bio.observe(b));
  }

  // ---- Hero Living Optical Stage ----
  const stageCanvas = document.getElementById('hero-canvas');
  const stageInput = document.getElementById('hero-input');
  const stageTelemetry = document.getElementById('hero-telemetry');
  const islandLabel = document.getElementById('hero-island-label');
  const subCtl = document.getElementById('hero-subctl');
  const blurSlider = document.getElementById('hero-blur-angle');
  const blurRead = document.getElementById('hero-blur-val');
  const captionLabel = document.getElementById('hero-finish-label');
  const tabBtns = [...document.querySelectorAll('[data-stage-tab]')];
  const presetBtns = [...document.querySelectorAll('[data-hero-preset]')];
  const finishBtns = [...document.querySelectorAll('[data-stage-finish]')];

  let activeTab = 'code';
  let activePref = 'auto';
  let activeShape = 'auto';
  let rafId = 0;
  let rotAngle = 0.55;

  const paintLiveCode = async () => {
    if (!stageCanvas || !window.QlyphPreview) return;
    const text = (stageInput?.value || 'https://github.com/noire342/Qlyph').trim() || 'https://github.com/noire342/Qlyph';
    try {
      const { packQuickText, layout, optical, COLOR_NAMES } = window.QlyphPreview;
      const pkg = await packQuickText(text);
      const l = optical(pkg, layout(pkg, null, activePref, 'auto', false, activeShape));
      const px = Math.min(480, Math.max(240, Math.round(320 / Math.max(l.w, l.h)) * l.w));
      stageCanvas.classList.add('is-code');
      stageCanvas.width = px;
      stageCanvas.height = Math.max(120, Math.round(px * l.h / l.w));
      l.paint(stageCanvas);
      const tier = l.strip ? `STRIP ${l.w}×${l.h}` : l.nano ? `NANO ${l.w}×${l.h}` : `MACRO ${l.w}×${l.h}`;
      const col = l.colorMode === 0 ? 'B&W 1 b/m' : l.colorMode === 1 ? 'CMYK C4 2 b/m' : 'C8 Cube 3 b/m';
      if (islandLabel) islandLabel.textContent = `${tier} · ${col}`;
      if (stageTelemetry) {
        stageTelemetry.innerHTML = `<span><strong>${tier}</strong> · ${col}</span><span>${pkg.quick ? (pkg.label + ' · ' + pkg.packedLength + ' B') : (pkg.packedLength + ' B Brotli/Zip')}</span>`;
      }
    } catch (err) {
      if (stageTelemetry) stageTelemetry.textContent = err.message || 'Payload oltre il limite anteprima.';
    }
  };

  const paintBlurRadar = () => {
    if (!stageCanvas) return;
    stageCanvas.classList.remove('is-code');
    const W = 380, H = 240;
    stageCanvas.width = W; stageCanvas.height = H;
    const ctx = stageCanvas.getContext('2d');
    const deg = +(blurSlider?.value || 35);
    if (blurRead) blurRead.textContent = `${deg}° · 8 px mosso`;
    if (islandLabel) islandLabel.textContent = `Spiral Radar · ${deg}°`;
    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.5, cy = H * 0.5, R = 92;

    // Concentric calibration rings
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    [0.33, 0.66, 1.0].forEach((f) => { ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, Math.PI * 2); ctx.stroke(); });

    // Golden spiral arc
    const phi = (1 + Math.sqrt(5)) / 2;
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const th = i * 0.036;
      const r = 3.2 * Math.pow(phi, th / (Math.PI * 0.5));
      if (r > R * 0.94) break;
      const x = cx + r * Math.cos(th), y = cy + r * Math.sin(th);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255,214,10,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 36-bin directional energy rose squeezed orthogonal to blur angle
    const rad = (deg * Math.PI) / 180;
    ctx.beginPath();
    for (let k = 0; k <= 72; k++) {
      const th = (k / 72) * Math.PI * 2;
      const align = Math.abs(Math.cos(th - rad));
      const energy = R * (0.28 + 0.66 * (1 - 0.72 * Math.pow(align, 1.6)));
      const x = cx + energy * Math.cos(th), y = cy + energy * Math.sin(th);
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,218,248,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#00daf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Blur eigenvector vector (gold)
    const vx = Math.cos(rad) * (R * 0.88), vy = Math.sin(rad) * (R * 0.88);
    ctx.beginPath(); ctx.moveTo(cx - vx, cy - vy); ctx.lineTo(cx + vx, cy + vy);
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2.4; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
    if (stageTelemetry) stageTelemetry.innerHTML = `<span><strong>360° Structure Tensor</strong> · Eigen-axis ${deg}°</span><span>0% extra finder cost</span>`;
  };

  const paintLattice3D = () => {
    if (!stageCanvas) return;
    stageCanvas.classList.remove('is-code');
    const W = 380, H = 240;
    stageCanvas.width = W; stageCanvas.height = H;
    const ctx = stageCanvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.5, cy = H * 0.52, scale = 58;
    const ca = Math.cos(rotAngle), sa = Math.sin(rotAngle);
    const cb = Math.cos(0.45), sb = Math.sin(0.45);
    const proj = ([x, y, z]) => {
      const rx = x * ca - z * sa, rz = x * sa + z * ca;
      const ry = y * cb - rz * sb, zz = y * sb + rz * cb;
      const k = 4.2 / (4.2 - zz);
      return [cx + rx * scale * k, cy - ry * scale * k, zz];
    };
    const cube = [[-1,-1,-1],[1,-1,-1],[-1,1,-1],[1,1,-1],[-1,-1,1],[1,-1,1],[-1,1,1],[1,1,1]];
    const pts = cube.map(proj);
    // Cube edges
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.2;
    [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b]) => {
      ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
    });
    // C4 Regular Tetrahedron edges [0 K, 5 M, 6 Y, 3 C]
    const tet = [0, 5, 6, 3];
    ctx.strokeStyle = '#00daf8'; ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = pts[tet[i]], b = pts[tet[j]];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    const cols = ['#1f2937','#1c48f8','#00d058','#00daf8','#f42030','#ea10cc','#ffd60a','#f8fafe'];
    const lbls = ['K','B','G','C','R','M','Y','W'];
    pts.forEach((p, i) => {
      const isC4 = tet.includes(i);
      ctx.beginPath(); ctx.arc(p[0], p[1], isC4 ? 9 : i === 7 ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = cols[i]; ctx.fill();
      ctx.strokeStyle = isC4 ? '#fff' : i === 7 ? '#ffd60a' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = isC4 ? 2 : 1; ctx.stroke();
      if (isC4 || i === 7) {
        ctx.fillStyle = '#fff'; ctx.font = '600 10px ui-monospace, monospace';
        ctx.fillText(i === 7 ? 'W (Spiral)' : lbls[i], p[0] + 11, p[1] + 4);
      }
    });
    if (islandLabel) islandLabel.textContent = 'CMYK Simplex · d²min = 8';
    if (stageTelemetry) stageTelemetry.innerHTML = `<span><strong>C4 Regular Tetrahedron</strong> [K, M, Y, C]</span><span>+3.01 dB · White reserved</span>`;
  };

  const paintRansComparison = () => {
    if (!stageCanvas) return;
    stageCanvas.classList.remove('is-code');
    const W = 380, H = 240;
    stageCanvas.width = W; stageCanvas.height = H;
    const ctx = stageCanvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    const rows = [
      { label: 'URL 60 ch', raw: 60, def: 62, rans: 28 },
      { label: 'JSON 80 B', raw: 80, def: 74, rans: 26 },
      { label: 'GS1 Link', raw: 58, def: 59, rans: 24 },
      { label: 'EAN-13', raw: 13, def: 21, rans: 7 }
    ];
    ctx.font = '600 11px ui-monospace, monospace';
    rows.forEach((r, idx) => {
      const y = 34 + idx * 50;
      ctx.fillStyle = '#e2e8f0'; ctx.fillText(r.label, 14, y + 10);
      const maxW = 190;
      const wDef = (r.def / 82) * maxW, wRans = (r.rans / 82) * maxW;
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(102, y - 6, wDef, 10);
      ctx.fillStyle = '#94a3b8'; ctx.fillText(`${r.def}B Deflate`, 108 + wDef, y + 3);
      ctx.fillStyle = idx === 3 ? '#ffd60a' : '#00daf8'; ctx.fillRect(102, y + 8, wRans, 10);
      ctx.fillStyle = '#ffffff'; ctx.fillText(`${r.rans}B Qlyph`, 108 + wRans, y + 17);
    });
    if (islandLabel) islandLabel.textContent = 'rANS 0x04 · 0B header';
    if (stageTelemetry) stageTelemetry.innerHTML = `<span><strong>10/10 shorter than Deflate</strong> on short suite</span><span>SHA-256 v1 pinned</span>`;
  };

  const renderStage = () => {
    cancelAnimationFrame(rafId);
    if (subCtl) subCtl.hidden = activeTab !== 'radar';
    if (activeTab === 'code') { paintLiveCode(); }
    else if (activeTab === 'radar') { paintBlurRadar(); }
    else if (activeTab === 'lattice') {
      const step = () => {
        paintLattice3D();
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches && activeTab === 'lattice') {
          rotAngle += 0.014;
          rafId = requestAnimationFrame(step);
        }
      };
      step();
    } else if (activeTab === 'rans') { paintRansComparison(); }
  };

  tabBtns.forEach((b) => b.addEventListener('click', () => {
    activeTab = b.dataset.stageTab;
    tabBtns.forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
    renderStage();
  }));

  presetBtns.forEach((b) => b.addEventListener('click', () => {
    presetBtns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    if (stageInput) stageInput.value = b.dataset.heroPreset;
    if (b.dataset.heroShape) activeShape = b.dataset.heroShape;
    activeTab = 'code';
    tabBtns.forEach((x) => x.setAttribute('aria-selected', x.dataset.stageTab === 'code' ? 'true' : 'false'));
    renderStage();
  }));

  finishBtns.forEach((b) => b.addEventListener('click', () => {
    finishBtns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    activePref = b.dataset.stageFinish;
    activeShape = b.dataset.stageShape || 'auto';
    if (captionLabel) captionLabel.textContent = b.dataset.finishName;
    if (activeTab === 'code') renderStage();
  }));

  if (stageInput) stageInput.addEventListener('input', () => { if (activeTab === 'code') paintLiveCode(); });
  if (blurSlider) blurSlider.addEventListener('input', () => { if (activeTab === 'radar') paintBlurRadar(); });

  window.addEventListener('load', renderStage);
  if (document.readyState === 'complete') renderStage();
})();
