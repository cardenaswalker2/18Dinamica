import { ROULETTE_SEGMENTS } from './data.js';

/**
 * Ruleta Navideña de la Alegría en Canvas HTML5 HD con pines dorados,
 * física suave de desaceleración y rebote del puntero.
 */
export function initRoulette({ playTick, playWin, onSpinStart, onResult }) {
  const canvas = document.getElementById('roulette-canvas');
  const spinBtn = document.getElementById('btn-spin-wheel');
  const spinAgainBtn = document.getElementById('btn-spin-again');
  const pointerEl = document.getElementById('roulette-pointer');
  const noRepeatCheckbox = document.getElementById('roulette-no-repeat');

  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const baseSize = 460;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = baseSize * dpr;
  canvas.height = baseSize * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#263E33', '#873D42', '#B89A62', '#49634E', '#6D2F33'];
  const count = ROULETTE_SEGMENTS.length;
  const arc = (Math.PI * 2) / count;

  let currentAngle = 0;
  let isSpinning = false;
  let lastTickIndex = -1;
  let lastWinnerIdx = -1;
  let pointerTimeout = null;

  const triggerPointerBounce = () => {
    if (!pointerEl) return;
    pointerEl.classList.add('is-ticking');
    if (pointerTimeout) clearTimeout(pointerTimeout);
    pointerTimeout = setTimeout(() => {
      pointerEl.classList.remove('is-ticking');
    }, 75);
  };

  const drawWheel = () => {
    const size = baseSize;
    const center = size / 2;
    const radius = center - 18;

    ctx.clearRect(0, 0, size, size);

    // Aro exterior metálico champagne/oro
    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#E8D5B2');
    rimGrad.addColorStop(0.5, '#B89A62');
    rimGrad.addColorStop(1, '#DFC79C');

    ctx.beginPath();
    ctx.arc(center, center, radius + 12, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(center, center, radius + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#182921';
    ctx.fill();

    // Segmentos
    for (let i = 0; i < count; i += 1) {
      const startAngle = currentAngle + i * arc;
      const endAngle = startAngle + arc;
      const bg = colors[i % colors.length];

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.35)';
      ctx.stroke();

      // Texto del segmento
      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(startAngle + arc / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = bg === '#B89A62' ? '#182921' : '#FFFDF8';
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(ROULETTE_SEGMENTS[i].label, radius - 26, 0);
      ctx.restore();
    }

    // Sombra interior sutil para profundidad 3D
    const innerShadow = ctx.createRadialGradient(center, center, radius * 0.45, center, center, radius);
    innerShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
    innerShadow.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = innerShadow;
    ctx.fill();

    // Pines dorados en cada división
    for (let i = 0; i < count; i += 1) {
      const pegAngle = currentAngle + i * arc;
      const px = center + Math.cos(pegAngle) * (radius + 6);
      const py = center + Math.sin(pegAngle) * (radius + 6);
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#665647';
      ctx.stroke();
    }
  };

  const getWinnerIndexAt = (angle) => {
    const pointerAngle = -Math.PI / 2;
    const normalized = (((pointerAngle - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / arc) % count;
  };

  const spin = () => {
    if (isSpinning) return;
    isSpinning = true;
    if (spinBtn) spinBtn.disabled = true;
    if (spinAgainBtn) spinAgainBtn.disabled = true;
    if (onSpinStart) onSpinStart();

    const avoidRepeat = Boolean(noRepeatCheckbox && noRepeatCheckbox.checked && lastWinnerIdx !== -1);
    let targetAngle = currentAngle + (5 + Math.random() * 3) * Math.PI * 2 + Math.random() * Math.PI * 2;

    if (avoidRepeat && count > 1) {
      let attempts = 0;
      while (getWinnerIndexAt(targetAngle) === lastWinnerIdx && attempts < 12) {
        targetAngle += arc * 0.85;
        attempts += 1;
      }
    }

    const startAngle = currentAngle;
    const duration = 4400;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Desaceleración cuártica suave
      const easeOut = 1 - Math.pow(1 - t, 4);
      currentAngle = startAngle + (targetAngle - startAngle) * easeOut;

      drawWheel();

      const currentTick = getWinnerIndexAt(currentAngle);
      if (currentTick !== lastTickIndex) {
        lastTickIndex = currentTick;
        playTick();
        triggerPointerBounce();
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        isSpinning = false;
        if (spinBtn) spinBtn.disabled = false;
        if (spinAgainBtn) spinAgainBtn.disabled = false;
        const winIdx = getWinnerIndexAt(currentAngle);
        lastWinnerIdx = winIdx;
        playWin();
        onResult(ROULETTE_SEGMENTS[winIdx]);
      }
    };

    requestAnimationFrame(animate);
  };

  drawWheel();
  if (spinBtn) spinBtn.addEventListener('click', spin);
  if (spinAgainBtn) spinAgainBtn.addEventListener('click', spin);

  return { spin };
}
