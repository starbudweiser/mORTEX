/**
 * Braise sur JOUER (effet « ember ») : au clic, le bouton s'allume et lâche une gerbe
 * d'étincelles de forge qui retombent et s'éteignent. Le canvas est créé au clic et
 * supprimé dès que la dernière étincelle meurt : aucun coût en dehors de cette seconde.
 */

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  r: number;
  seed: number;
  heat: number;
}

const COUNT = 46;

export function ignite(button: HTMLElement, light: boolean, still: boolean): void {
  button.classList.remove("mx-fx-ignite");
  void button.offsetWidth; // relance l'animation CSS si l'on reclique pendant qu'elle joue
  button.classList.add("mx-fx-ignite");
  window.setTimeout(() => button.classList.remove("mx-fx-ignite"), 750);
  if (!still) burst(button.getBoundingClientRect(), light);
}

function burst(box: DOMRect, light: boolean): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.className = "mx-fx-sparks";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const sparks: Spark[] = Array.from({ length: COUNT }, () => ({
    x: box.left + 4 + Math.random() * (box.width - 8),
    y: box.top + box.height * (0.3 + Math.random() * 0.5),
    vx: -(0.6 + Math.random() * 5.2) * (Math.random() < 0.82 ? 1 : -0.35),
    vy: -2.6 + Math.random() * 3.4,
    life: 650 + Math.random() * 850,
    r: 0.7 + Math.random() * 1.7,
    seed: Math.random() * 6.28,
    heat: 0.6 + Math.random() * 0.4,
  }));

  const start = performance.now();
  let last = start;
  const step = (now: number) => {
    const dt = Math.min(32, now - last) / 16.67;
    last = now;
    ctx.clearRect(0, 0, width, height);
    // sur le sable, la lumière ajoutée ne se verrait pas : braises plus sombres, peintes
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    let alive = 0;
    for (const s of sparks) {
      const age = (now - start) / s.life;
      if (age >= 1) continue;
      alive++;
      const px = s.x;
      const py = s.y;
      s.vx = s.vx * Math.pow(0.985, dt) + Math.sin(now * 0.008 + s.seed) * 0.03 * dt;
      s.vy = s.vy * Math.pow(0.985, dt) + 0.13 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const fade = Math.pow(1 - age, 1.4);
      const hot = s.heat * (1 - age * 0.8);
      const r = light ? 210 : 255;
      const g = Math.round(light ? 70 + 70 * hot : 110 + 140 * hot);
      const b = Math.round(light ? 10 : 20 + 170 * Math.max(0, hot - 0.6));
      const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5);
      glow.addColorStop(0, `rgba(${r},${g},${b},${(light ? 0.18 : 0.32) * fade})`);
      glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${r},${g},${b},${0.95 * fade})`;
      ctx.lineWidth = s.r * 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px - s.vx * 2.2, py - s.vy * 2.2);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    if (alive > 0 && canvas.isConnected) requestAnimationFrame(step);
    else canvas.remove();
  };
  requestAnimationFrame(step);
}
