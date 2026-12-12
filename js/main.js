import { BAG_CHALLENGES, TRIVIA_QUESTIONS, QUICK_CHALLENGES } from './data.js';
import { initRoulette } from './roulette.js';

const USED_STORAGE_KEY = 'ajover_darnel_dinamicas_used_2026';
const TRIVIA_STORAGE_KEY = 'ajover_darnel_trivia_state_2026';

document.addEventListener('DOMContentLoaded', () => {
  const sound = initSoundEffects();
  const confetti = createConfetti();
  initAmbientSnow();
  initFullscreen();

  const getActiveTab = initTabs();
  initBolsita(sound, confetti);

  const rouletteApi = initRoulette({
    playTick: sound.tick,
    playWin: sound.chime,
    onSpinStart: () => {
      const catEl = document.getElementById('roulette-category');
      const txtEl = document.getElementById('roulette-result-text');
      const iconEl = document.getElementById('roulette-icon');
      const card = document.getElementById('roulette-result-card');
      if (catEl) catEl.textContent = 'En movimiento';
      if (txtEl) txtEl.textContent = 'Girando la ruleta navideña…';
      if (iconEl) iconEl.textContent = '◌';
      if (card) card.classList.remove('is-golden');
    },
    onResult: (segment) => {
      const catEl = document.getElementById('roulette-category');
      const txtEl = document.getElementById('roulette-result-text');
      const iconEl = document.getElementById('roulette-icon');
      const card = document.getElementById('roulette-result-card');
      const isSpecial = segment.label === 'Premio' || segment.label === 'Comodín';

      if (catEl) catEl.textContent = segment.category;
      if (txtEl) txtEl.textContent = segment.text;
      if (iconEl) iconEl.textContent = isSpecial ? '★' : '✦';
      if (card) {
        card.classList.toggle('is-golden', isSpecial);
        card.classList.add('is-popping');
        setTimeout(() => card.classList.remove('is-popping'), 190);
      }
      if (isSpecial) {
        sound.golden();
        confetti.burst();
      }
    }
  });

  const triviaApi = initTrivia(sound);
  const timerApi = initQuickTimer(sound);

  // Atajo de teclado con Barra Espaciadora para operar cómodamente en proyector
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;

    const tab = getActiveTab();
    if (tab === 'ruleta' && rouletteApi) {
      e.preventDefault();
      rouletteApi.spin();
    } else if (tab === 'crono' && timerApi) {
      e.preventDefault();
      timerApi.toggle();
    } else if (tab === 'trivia' && triviaApi) {
      e.preventDefault();
      triviaApi.revealOrNext();
    }
  });
});

/* ==========================================================================
   MODO PROYECTOR (PANTALLA COMPLETA)
   ========================================================================== */
function initFullscreen() {
  const btn = document.getElementById('fullscreen-toggle');
  const label = document.getElementById('fullscreen-label');
  if (!btn || !label) return;

  if (!document.documentElement.requestFullscreen) {
    btn.hidden = true;
    return;
  }

  const sync = () => {
    const active = Boolean(document.fullscreenElement);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    label.textContent = active ? 'Salir TV' : 'Proyector';
  };

  btn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', sync);
}

/* ==========================================================================
   DESTELLOS / NIEVE SUTIL DE FONDO
   ========================================================================== */
function initAmbientSnow() {
  const canvas = document.getElementById('ambient-canvas');
  const toggleBtn = document.getElementById('snow-toggle');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = !prefersReduced;
  let rafId = null;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const flakes = Array.from({ length: 34 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.2 + Math.random() * 2.2,
    vy: 0.25 + Math.random() * 0.45,
    vx: (Math.random() - 0.5) * 0.25,
    gold: Math.random() > 0.65,
    alpha: 0.22 + Math.random() * 0.35
  }));

  const loop = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!active) return;

    flakes.forEach((f) => {
      f.y += f.vy;
      f.x += f.vx;
      if (f.y > canvas.height + 6) {
        f.y = -6;
        f.x = Math.random() * canvas.width;
      }
      if (f.x < -6) f.x = canvas.width + 6;
      if (f.x > canvas.width + 6) f.x = -6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = f.gold
        ? `rgba(184, 154, 98, ${f.alpha})`
        : `rgba(255, 253, 248, ${f.alpha + 0.15})`;
      ctx.fill();
    });

    rafId = requestAnimationFrame(loop);
  };

  const syncBtn = () => {
    if (!toggleBtn) return;
    toggleBtn.classList.toggle('is-off', !active);
    toggleBtn.setAttribute('aria-pressed', String(active));
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      active = !active;
      syncBtn();
      if (active) {
        loop();
      } else {
        if (rafId) cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });
  }

  syncBtn();
  if (active) loop();
}

/* ==========================================================================
   CONFETI PARA NÚMEROS DORADOS Y PREMIOS
   ========================================================================== */
function createConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return { burst: () => {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { burst: () => {} };

  const palette = ['#D8C19A', '#B89A62', '#873D42', '#263E33', '#FFFDF8'];
  let particles = [];
  let rafId = null;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.life > 0 && p.y < canvas.height + 20);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.vx *= 0.99;
      p.rot += p.vRot;
      p.life -= 1;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life / 35);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });

    if (particles.length > 0) {
      rafId = requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
    }
  };

  const burst = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const originX = canvas.width / 2;
    const originY = canvas.height * 0.36;

    for (let i = 0; i < 65; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 4 + Math.random() * 7;
      particles.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: palette[i % palette.length],
        life: 85 + Math.random() * 35
      });
    }

    if (!rafId) animate();
  };

  return { burst };
}

/* ==========================================================================
   SISTEMA DE SONIDOS SUAVES (WEB AUDIO API)
   ========================================================================== */
function initSoundEffects() {
  const toggleBtn = document.getElementById('sound-toggle');
  const labelEl = document.getElementById('sound-label');
  let enabled = true;
  let ctx = null;

  const ensureCtx = () => {
    if (!enabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!ctx) ctx = new AudioContextClass();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };

  const playTone = (freq, duration = 0.14, gainVal = 0.08, type = 'sine') => {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Silencio seguro si el navegador bloquea AudioContext
    }
  };

  if (toggleBtn && labelEl) {
    toggleBtn.addEventListener('click', () => {
      enabled = !enabled;
      toggleBtn.classList.toggle('is-muted', !enabled);
      toggleBtn.setAttribute('aria-pressed', String(enabled));
      labelEl.textContent = enabled ? 'Sonido activo' : 'Silenciado';
    });
  }

  return {
    tick: () => playTone(680, 0.04, 0.035, 'triangle'),
    chime: () => {
      playTone(523.25, 0.25, 0.07);
      setTimeout(() => playTone(659.25, 0.3, 0.07), 90);
      setTimeout(() => playTone(783.99, 0.45, 0.07), 180);
    },
    golden: () => {
      playTone(523.25, 0.25, 0.08);
      setTimeout(() => playTone(659.25, 0.25, 0.08), 80);
      setTimeout(() => playTone(783.99, 0.3, 0.08), 160);
      setTimeout(() => playTone(1046.5, 0.55, 0.085), 250);
    },
    bell: () => {
      playTone(880, 0.35, 0.09);
      setTimeout(() => playTone(880, 0.55, 0.08), 200);
    }
  };
}

/* ==========================================================================
   NAVEGACIÓN POR PESTAÑAS
   ========================================================================== */
function initTabs() {
  const tabs = Array.from(document.querySelectorAll('.mode-tab'));
  const panels = Array.from(document.querySelectorAll('.tab-panel'));
  let activeTab = 'bolsita';

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      activeTab = target;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== `panel-${target}`;
      });
    });
  });

  return () => activeTab;
}

/* ==========================================================================
   01. LA BOLSITA DE LOS NÚMEROS (1 AL 60)
   ========================================================================== */
function initBolsita(sound, confetti) {
  const form = document.getElementById('number-form');
  const input = document.getElementById('number-input');
  const feedbackEl = document.getElementById('number-feedback');
  const randomBtn = document.getElementById('btn-random-number');
  const resetBtn = document.getElementById('btn-reset-bag');
  const grid = document.getElementById('number-grid');
  const usedCountEl = document.getElementById('used-count');
  const recentStrip = document.getElementById('recent-strip');
  const recentList = document.getElementById('recent-list');
  const card = document.getElementById('challenge-card');
  const badgeEl = document.getElementById('challenge-badge');
  const numEl = document.getElementById('challenge-number');
  const textEl = document.getElementById('challenge-text');

  if (!grid || !form || !input) return;

  let usedNumbers = [];
  try {
    const saved = localStorage.getItem(USED_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) usedNumbers = parsed;
    }
  } catch {
    usedNumbers = [];
  }

  let currentNum = null;
  let resetArmed = false;
  let resetTimer = null;

  const saveUsed = () => {
    try {
      localStorage.setItem(USED_STORAGE_KEY, JSON.stringify(usedNumbers));
    } catch {
      // Ignorar si storage está restringido
    }
  };

  const renderRecent = () => {
    if (!recentStrip || !recentList) return;
    if (usedNumbers.length === 0) {
      recentStrip.hidden = true;
      recentList.innerHTML = '';
      return;
    }
    recentStrip.hidden = false;
    recentList.innerHTML = '';
    const lastFive = usedNumbers.slice(-5).reverse();
    lastFive.forEach((n) => {
      const item = BAG_CHALLENGES[n - 1];
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'recent-pill';
      if (item?.golden) pill.classList.add('is-golden');
      pill.textContent = `#${n}`;
      pill.addEventListener('click', () => revealNumber(n));
      recentList.appendChild(pill);
    });
  };

  const renderGrid = () => {
    grid.innerHTML = '';
    for (let n = 1; n <= BAG_CHALLENGES.length; n += 1) {
      const isUsed = usedNumbers.includes(n);
      const item = BAG_CHALLENGES[n - 1];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-chip';
      if (isUsed) {
        btn.classList.add('is-used');
        if (item?.golden) btn.classList.add('is-used-golden');
      }
      if (currentNum === n) btn.classList.add('is-current');
      btn.textContent = String(n);
      btn.setAttribute('aria-label', `Ver reto número ${n}`);
      btn.addEventListener('click', () => revealNumber(n));
      grid.appendChild(btn);
    }
    if (usedCountEl) usedCountEl.textContent = String(usedNumbers.length);
    renderRecent();
  };

  const revealNumber = (num) => {
    if (num < 1 || num > BAG_CHALLENGES.length) return;
    if (feedbackEl) feedbackEl.textContent = '';

    currentNum = num;
    if (!usedNumbers.includes(num)) {
      usedNumbers.push(num);
      saveUsed();
    }

    const item = BAG_CHALLENGES[num - 1];
    const isGolden = Boolean(item.golden);

    if (card) {
      card.classList.toggle('is-golden', isGolden);
      card.classList.add('is-popping');
      setTimeout(() => card.classList.remove('is-popping'), 190);
    }

    if (badgeEl) {
      badgeEl.textContent = isGolden ? `★ ${item.category}` : item.category;
      badgeEl.classList.toggle('challenge-badge--golden', isGolden);
    }
    if (numEl) numEl.textContent = `#${num}`;
    if (textEl) textEl.textContent = item.text;
    input.value = String(num);

    if (isGolden) {
      sound.golden();
      confetti.burst();
    } else {
      sound.chime();
    }
    renderGrid();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Number.parseInt(input.value, 10);
    if (Number.isNaN(val) || val < 1 || val > BAG_CHALLENGES.length) {
      if (feedbackEl) {
        feedbackEl.textContent = `Escribe un número válido del 1 al ${BAG_CHALLENGES.length}.`;
      }
      return;
    }
    revealNumber(val);
  });

  if (randomBtn) {
    randomBtn.addEventListener('click', () => {
      const available = [];
      for (let i = 1; i <= BAG_CHALLENGES.length; i += 1) {
        if (!usedNumbers.includes(i)) available.push(i);
      }
      const pool = available.length > 0 ? available : BAG_CHALLENGES.map((_, idx) => idx + 1);
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      revealNumber(chosen);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = '¿Confirmar reinicio?';
        resetTimer = setTimeout(() => {
          resetArmed = false;
          resetBtn.textContent = 'Reiniciar';
        }, 3500);
        return;
      }

      if (resetTimer) clearTimeout(resetTimer);
      resetArmed = false;
      resetBtn.textContent = 'Reiniciar';

      usedNumbers = [];
      currentNum = null;
      saveUsed();
      if (card) card.classList.remove('is-golden');
      if (badgeEl) {
        badgeEl.textContent = 'Bolsita Navideña';
        badgeEl.classList.remove('challenge-badge--golden');
      }
      if (numEl) numEl.textContent = '#—';
      if (textEl) {
        textEl.textContent = 'Ingresa o selecciona el número que sacaste de la bolsita para descubrir tu reto navideño.';
      }
      if (feedbackEl) feedbackEl.textContent = '';
      input.value = '';
      renderGrid();
    });
  }

  renderGrid();
}

/* ==========================================================================
   03. TRIVIA DE NOVENAS
   ========================================================================== */
function initTrivia(sound) {
  const progressEl = document.getElementById('trivia-progress');
  const questionEl = document.getElementById('trivia-question');
  const answerWrap = document.getElementById('trivia-answer');
  const answerText = document.getElementById('trivia-answer-text');
  const prevBtn = document.getElementById('btn-prev-trivia');
  const showBtn = document.getElementById('btn-show-answer');
  const nextBtn = document.getElementById('btn-next-trivia');
  const resetScoresBtn = document.getElementById('btn-reset-scores');
  const teamAInput = document.getElementById('team-a-name');
  const teamBInput = document.getElementById('team-b-name');

  if (!questionEl || !showBtn || !nextBtn) return null;

  let state = {
    index: 0,
    scores: { a: 0, b: 0 },
    names: { a: 'Equipo A', b: 'Equipo B' }
  };

  try {
    const saved = localStorage.getItem(TRIVIA_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        state = {
          index: Number.isInteger(parsed.index) ? parsed.index % TRIVIA_QUESTIONS.length : 0,
          scores: {
            a: Math.max(0, Number(parsed.scores?.a) || 0),
            b: Math.max(0, Number(parsed.scores?.b) || 0)
          },
          names: {
            a: parsed.names?.a || 'Equipo A',
            b: parsed.names?.b || 'Equipo B'
          }
        };
      }
    }
  } catch {
    // Usar estado inicial
  }

  const saveState = () => {
    try {
      localStorage.setItem(TRIVIA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar si storage está restringido
    }
  };

  const renderScores = () => {
    const scoreA = document.getElementById('score-a');
    const scoreB = document.getElementById('score-b');
    if (scoreA) scoreA.textContent = String(state.scores.a);
    if (scoreB) scoreB.textContent = String(state.scores.b);
    if (teamAInput) teamAInput.value = state.names.a;
    if (teamBInput) teamBInput.value = state.names.b;
  };

  const renderQuestion = () => {
    const item = TRIVIA_QUESTIONS[state.index];
    if (progressEl) progressEl.textContent = `Pregunta ${state.index + 1} de ${TRIVIA_QUESTIONS.length}`;
    questionEl.textContent = item.q;
    if (answerText) answerText.textContent = item.a;
    if (answerWrap) answerWrap.hidden = true;
    showBtn.hidden = false;
    saveState();
  };

  const revealAnswer = () => {
    if (answerWrap) answerWrap.hidden = false;
    showBtn.hidden = true;
    sound.chime();
  };

  showBtn.addEventListener('click', revealAnswer);

  nextBtn.addEventListener('click', () => {
    state.index = (state.index + 1) % TRIVIA_QUESTIONS.length;
    renderQuestion();
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      state.index = (state.index - 1 + TRIVIA_QUESTIONS.length) % TRIVIA_QUESTIONS.length;
      renderQuestion();
    });
  }

  document.querySelectorAll('.score-actions button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const team = btn.dataset.team;
      const delta = Number.parseInt(btn.dataset.delta || '0', 10);
      state.scores[team] = Math.max(0, state.scores[team] + delta);
      renderScores();
      saveState();
    });
  });

  if (teamAInput) {
    teamAInput.addEventListener('input', () => {
      state.names.a = teamAInput.value.trim() || 'Equipo A';
      saveState();
    });
  }

  if (teamBInput) {
    teamBInput.addEventListener('input', () => {
      state.names.b = teamBInput.value.trim() || 'Equipo B';
      saveState();
    });
  }

  if (resetScoresBtn) {
    let armed = false;
    let t = null;
    resetScoresBtn.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        resetScoresBtn.textContent = '¿Seguro?';
        t = setTimeout(() => {
          armed = false;
          resetScoresBtn.textContent = 'Reiniciar puntos';
        }, 3000);
        return;
      }
      if (t) clearTimeout(t);
      armed = false;
      resetScoresBtn.textContent = 'Reiniciar puntos';
      state.scores = { a: 0, b: 0 };
      renderScores();
      saveState();
    });
  }

  renderScores();
  renderQuestion();

  return {
    revealOrNext: () => {
      if (!showBtn.hidden) {
        revealAnswer();
      } else {
        state.index = (state.index + 1) % TRIVIA_QUESTIONS.length;
        renderQuestion();
      }
    }
  };
}

/* ==========================================================================
   04. RETO EN 30 SEGUNDOS
   ========================================================================== */
function initQuickTimer(sound) {
  const ringWrap = document.getElementById('timer-ring-wrap');
  const displayEl = document.getElementById('timer-display');
  const unitEl = document.getElementById('timer-unit');
  const circleEl = document.getElementById('timer-circle');
  const toggleBtn = document.getElementById('btn-timer-toggle');
  const nextBtn = document.getElementById('btn-next-crono');
  const randomBtn = document.getElementById('btn-random-crono');
  const cardEl = document.getElementById('crono-card');
  const indexEl = document.getElementById('crono-index');
  const textEl = document.getElementById('crono-text');

  if (!displayEl || !circleEl || !toggleBtn || !nextBtn || !textEl) return null;

  const totalSec = 30;
  const circumference = 490;
  let remaining = totalSec;
  let timerId = null;
  let challengeIdx = 0;

  const updateTimerUI = () => {
    displayEl.textContent = String(remaining);
    const offset = circumference * (1 - remaining / totalSec);
    circleEl.style.strokeDashoffset = String(offset);

    if (ringWrap) {
      ringWrap.classList.toggle('is-urgent', remaining > 0 && remaining <= 5 && Boolean(timerId));
      ringWrap.classList.toggle('is-done', remaining <= 0);
    }
    if (unitEl) {
      unitEl.textContent = remaining <= 0 ? '¡Tiempo!' : 'segundos';
    }
  };

  const renderChallenge = () => {
    if (indexEl) indexEl.textContent = `#${challengeIdx + 1}`;
    textEl.textContent = QUICK_CHALLENGES[challengeIdx];
    if (cardEl) {
      cardEl.classList.add('is-popping');
      setTimeout(() => cardEl.classList.remove('is-popping'), 170);
    }
  };

  const stopTimer = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    toggleBtn.textContent = 'INICIAR RELOJ';
    if (ringWrap) ringWrap.classList.remove('is-urgent');
  };

  const toggle = () => {
    if (timerId) {
      stopTimer();
      return;
    }
    if (remaining <= 0) {
      remaining = totalSec;
      updateTimerUI();
    }
    toggleBtn.textContent = 'PAUSAR';
    timerId = setInterval(() => {
      remaining -= 1;
      updateTimerUI();
      if (remaining > 0 && remaining <= 5) sound.tick();
      if (remaining <= 0) {
        stopTimer();
        toggleBtn.textContent = 'REINICIAR';
        sound.bell();
      }
    }, 1000);
  };

  toggleBtn.addEventListener('click', toggle);

  nextBtn.addEventListener('click', () => {
    stopTimer();
    remaining = totalSec;
    updateTimerUI();
    challengeIdx = (challengeIdx + 1) % QUICK_CHALLENGES.length;
    renderChallenge();
  });

  if (randomBtn) {
    randomBtn.addEventListener('click', () => {
      stopTimer();
      remaining = totalSec;
      updateTimerUI();
      let next = Math.floor(Math.random() * QUICK_CHALLENGES.length);
      if (QUICK_CHALLENGES.length > 1 && next === challengeIdx) {
        next = (challengeIdx + 1) % QUICK_CHALLENGES.length;
      }
      challengeIdx = next;
      renderChallenge();
    });
  }

  renderChallenge();
  updateTimerUI();

  return { toggle };
}
