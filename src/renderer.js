import { TAU, wrapAngle, createSeededRandom } from './engine.js';
import { cometForLevel } from './comets.js';

const GOLDEN_ANGLE = 2.399963229728653;
const PETAL_COLORS = ['#ff6ead', '#ffd166', '#6fe7d2', '#a78bff', '#ff9676', '#7edcff'];
const ORBIT_TILT = 0.56;
const DEPTH_SCALE = 0.11;

function rgbTriplet(hex) {
  const value = hex.replace('#', '');
  const normalized = value.length === 3 ? value.split('').map((part) => part + part).join('') : value;
  return [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16)).join(',');
}

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const easeOutBack = (value) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
};

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.view = { w: 390, h: 844, dpr: 1, cx: 195, cy: 401, R: 138, orbR: 38 };
    this.stars = [];
    this.particles = [];
    this.ripples = [];
    this.floaters = [];
    this.trail = [];
    this.bloomProgress = 0;
    this.idleTheta = -Math.PI / 2;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '255,111,143';
    this.cometCelebrate = 0;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  resize(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    const R = Math.min(width * 0.38, height * 0.295);
    this.view = {
      w: width,
      h: height,
      dpr,
      cx: width / 2,
      cy: height * 0.475,
      R,
      orbR: Math.max(31, Math.min(50, R * 0.27))
    };
    this._makeStars();
  }

  _makeStars() {
    const random = createSeededRandom('bloom-loop-stars-v1');
    const count = Math.round(clamp((this.view.w * this.view.h) / 6100, 46, 98));
    this.stars = Array.from({ length: count }, () => ({
      x: random() * this.view.w,
      y: random() * this.view.h,
      size: 0.35 + random() * 1.45,
      alpha: 0.22 + random() * 0.58,
      speed: 0.45 + random() * 1.9,
      phase: random() * TAU,
      warm: random() > 0.78
    }));
  }

  prepareMenu() {
    this.bloomProgress = 12;
    this.particles.length = 0;
    this.ripples.length = 0;
    this.floaters.length = 0;
    this.trail.length = 0;
    this.shake = 0;
    this.flash = 0;
    this.cometCelebrate = 0;
  }

  prepareRun() {
    this.bloomProgress = 0;
    this.particles.length = 0;
    this.ripples.length = 0;
    this.floaters.length = 0;
    this.trail.length = 0;
    this.shake = 0;
    this.flash = 0;
    this.cometCelebrate = 0;
  }

  _cometPoint(angle) {
    return this._project(angle, this.view.R);
  }

  _project(angle, radius = this.view.R) {
    const { cx, cy, R } = this.view;
    const depth = Math.sin(angle) * (radius / R);
    const scale = 1 + depth * DEPTH_SCALE;
    return {
      x: cx + Math.cos(angle) * radius * scale,
      y: cy + Math.sin(angle) * radius * ORBIT_TILT * scale,
      scale,
      depth
    };
  }

  _traceArc(ctx, startAngle, endAngle, radius = this.view.R) {
    const steps = Math.max(8, Math.ceil(Math.abs(endAngle - startAngle) * 24));
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const point = this._project(startAngle + (endAngle - startAngle) * (i / steps), radius);
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
  }

  _spawnParticles(x, y, colors, count, speedMin, speedMax, lifeMin, lifeMax, gravity = 22) {
    const actualCount = this.reducedMotion ? Math.ceil(count * 0.35) : count;
    for (let i = 0; i < actualCount; i += 1) {
      const angle = Math.random() * TAU;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 12,
        gravity,
        drag: 1.3 + Math.random() * 1.7,
        size: 1.4 + Math.random() * 3.3,
        color: colors[Math.floor(Math.random() * colors.length)],
        life,
        maxLife: life,
        rotation: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 8,
        petal: Math.random() < 0.42
      });
    }
    if (this.particles.length > 280) this.particles.splice(0, this.particles.length - 280);
  }

  emitHit(engine, event) {
    const { cx, cy, R, orbR } = this.view;
    const perfect = event.quality === 'perfect';
    const point = this._cometPoint(event.atAngle);
    const lucky = event.luckyHit;
    const cometStyle = cometForLevel(event.cometLevel);
    const colors = lucky
      ? [cometStyle.core, cometStyle.highlight, cometStyle.mid, cometStyle.edge, '#7ef5d5', '#7edcff']
      : perfect
        ? [cometStyle.core, cometStyle.highlight, cometStyle.mid, cometStyle.edge, '#ffffff']
        : [cometStyle.highlight, cometStyle.mid, cometStyle.edge, '#ffffff'];
    this._spawnParticles(point.x, point.y, colors, lucky ? 38 : perfect ? 29 : 17, 48, lucky ? 188 : perfect ? 158 : 122, 0.48, lucky ? 1.12 : perfect ? 0.95 : 0.76, 25);
    this.ripples.push({ x: point.x, y: point.y, age: 0, duration: lucky ? 0.78 : perfect ? 0.64 : 0.48, from: lucky ? 9 : perfect ? 8 : 7, to: lucky ? 92 : perfect ? 73 : 49, color: lucky ? '#8cffe0' : perfect ? cometStyle.glow : cometStyle.mid, width: lucky ? 5 : perfect ? 4 : 3 });
    this.ripples.push({ x: cx, y: cy, age: 0, duration: 0.72, from: orbR * 0.8, to: orbR * 2.35, color: PETAL_COLORS[(event.hits - 1) % PETAL_COLORS.length], width: 2.4 });
    if (!event.cometChanged) this.floaters.push({
      x: clamp(point.x, 78, this.view.w - 78),
      y: point.y - 7,
      text: lucky ? 'LUCKY ×3' : perfect ? 'PERFECT' : 'NICE',
      sub: `${event.lifeRestored ? '+1 bloom · ' : ''}+${event.points}`,
      age: 0,
      duration: lucky ? 1.02 : perfect ? 0.82 : 0.68,
      color: lucky ? '#96ffe2' : perfect ? '#ffe088' : '#a5f8ed',
      size: lucky ? 20 : perfect ? 17 : 15
    });
    this.shake = Math.max(this.shake, lucky ? 5.2 : perfect ? 2.8 : 1.4);
    if (lucky) {
      this.ripples.push({ x: cx, y: cy, age: 0, duration: 0.96, from: orbR, to: R + 38, color: '#ffd166', width: 4.5 });
      this._spawnParticles(cx, cy, ['#ffd166', '#8cffe0', '#ff86b6', '#fff'], 30, 65, 190, 0.62, 1.16, 0);
    }
    if (event.overdriveStart) {
      this.ripples.push({ x: cx, y: cy, age: 0, duration: 1.05, from: orbR, to: R + 54, color: '#ffd166', width: 6 });
      this._spawnParticles(cx, cy, ['#ffd166', '#ff86b6', '#6fe7d2', '#fff'], 34, 70, 210, 0.65, 1.2, 0);
      this.shake = this.reducedMotion ? 0 : 5.5;
    }
  }

  emitMiss(engine, event) {
    const point = this._cometPoint(engine.theta);
    this._spawnParticles(point.x, point.y, ['#ff627d', '#ff9a85', '#ffd7d7'], 13, 28, 90, 0.3, 0.6, 42);
    this.ripples.push({ x: point.x, y: point.y, age: 0, duration: 0.42, from: 6, to: 47, color: '#ff627d', width: 3.2 });
    this.floaters.push({
      x: clamp(point.x, 82, this.view.w - 82),
      y: point.y - 8,
      text: 'ALMOST!',
      sub: 'shake it off',
      age: 0,
      duration: 0.76,
      color: '#ff8794',
      size: 15
    });
    this.shake = this.reducedMotion ? 0 : 10.5;
    this.flash = this.reducedMotion ? 0 : 0.95;
    this.flashColor = '255,91,119';
  }

  emitCometExplosion(engine, event) {
    const { cx, cy, R } = this.view;
    const style = cometForLevel(event.cometLevel);
    const point = this._cometPoint(event.atAngle);
    const colors = [...style.trail, style.glow, style.mid, '#ffffff'];
    this._spawnParticles(point.x, point.y, colors, 82, 75, 290, 0.7, 1.55, 12);
    this._spawnParticles(cx, cy, colors, 42, 55, 220, 0.65, 1.35, 0);
    this.ripples.push({ x: point.x, y: point.y, age: 0, duration: 1.05, from: 8, to: 146, color: style.glow, width: 7 });
    this.ripples.push({ x: point.x, y: point.y, age: 0, duration: 0.78, from: 4, to: 92, color: '#ffffff', width: 3 });
    this.ripples.push({ x: cx, y: cy, age: 0, duration: 1.18, from: this.view.orbR * 0.8, to: R + 68, color: style.glow, width: 5.5 });
    this.floaters.push({ x: cx, y: cy - R * 0.55, text: `${event.cometLevel * 10_000}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','), sub: `${style.name.toUpperCase()} COMET AWAKENS`, age: 0, duration: 1.42, color: style.glow, size: 21 });
    this.trail.length = 0;
    this.cometCelebrate = 1;
    this.shake = this.reducedMotion ? 0 : 9.5;
    this.flash = this.reducedMotion ? 0 : 1.25;
    this.flashColor = rgbTriplet(style.glow);
  }

  update(dt, engine, running) {
    if (!running) return;
    if (engine.state === 'idle') {
      this.idleTheta = wrapAngle(this.idleTheta + dt * 0.82);
    }
    if (engine.state === 'playing') {
      this.trail.push({ theta: engine.theta, life: 1 });
      if (this.trail.length > 26) this.trail.shift();
      this.bloomProgress = Math.min(engine.hits, this.bloomProgress + dt * 8.6);
    } else if (engine.state === 'over') {
      this.bloomProgress = Math.min(engine.hits, this.bloomProgress + dt * 8.6);
    }
    for (const item of this.trail) item.life -= dt * 3.35;
    while (this.trail.length && this.trail[0].life <= 0) this.trail.shift();

    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
      particle.vx *= Math.exp(-particle.drag * dt);
      particle.vy *= Math.exp(-particle.drag * dt);
      particle.rotation += particle.spin * dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const ripple of this.ripples) ripple.age += dt;
    this.ripples = this.ripples.filter((ripple) => ripple.age < ripple.duration);
    for (const floater of this.floaters) {
      floater.age += dt;
      floater.y -= dt * 37;
    }
    this.floaters = this.floaters.filter((floater) => floater.age < floater.duration);
    this.shake = Math.max(0, this.shake - dt * 31);
    this.flash = Math.max(0, this.flash - dt * 3.6);
    this.cometCelebrate = Math.max(0, this.cometCelebrate - dt * 1.55);
  }

  render(engine, time) {
    const ctx = this.ctx;
    const { w, h, dpr, cx, cy, R, orbR } = this.view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.save();
    if (this.shake > 0.1) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    this._drawBackground(time, engine);
    this._drawStars(time);
    const idle = engine.state === 'idle';
    const displayTheta = idle ? this.idleTheta : engine.theta;
    const activeBloom = idle ? 12 : engine.hits;
    this._drawGarden(activeBloom, idle ? 12 : this.bloomProgress, time, engine);
    this._drawOrbit(time, engine);
    if (!idle) this._drawTarget(time, engine);
    this._drawTrail(time, engine, displayTheta);
    this._drawComet(time, engine, displayTheta);
    this._drawRipples();
    this._drawParticles();
    this._drawFloaters();
    ctx.restore();
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(${this.flashColor},${this.flash * 0.18})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _drawBackground(time, engine) {
    const ctx = this.ctx;
    const { w, h, cx, cy, R } = this.view;
    ctx.fillStyle = '#060817';
    ctx.fillRect(-10, -10, w + 20, h + 20);
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#080a21');
    base.addColorStop(0.48, '#101233');
    base.addColorStop(1, '#070818');
    ctx.fillStyle = base;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    const violet = ctx.createRadialGradient(cx - R * 0.48, cy - R * 0.24, 0, cx - R * 0.48, cy - R * 0.24, R * 2.25);
    violet.addColorStop(0, engine.overdrive > 0 ? 'rgba(255,175,89,.19)' : 'rgba(107,82,238,.24)');
    violet.addColorStop(0.48, 'rgba(87,60,188,.08)');
    violet.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = violet;
    ctx.fillRect(0, 0, w, h);

    const aqua = ctx.createRadialGradient(cx + R * 0.66, cy + R * 0.76, 0, cx + R * 0.66, cy + R * 0.76, R * 1.85);
    aqua.addColorStop(0, engine.overdrive > 0 ? 'rgba(255,102,174,.16)' : 'rgba(34,179,186,.15)');
    aqua.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aqua;
    ctx.fillRect(0, 0, w, h);

    const bloomLight = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
    bloomLight.addColorStop(0, engine.overdrive > 0 ? `rgba(255,205,107,${0.12 + Math.sin(time * 6) * 0.025})` : 'rgba(139,105,255,.105)');
    bloomLight.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloomLight;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.5, 0, TAU);
    ctx.fill();
  }

  _drawStars(time) {
    const ctx = this.ctx;
    for (const star of this.stars) {
      const pulse = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      const alpha = star.alpha * (0.55 + pulse * 0.45);
      ctx.fillStyle = star.warm ? `rgba(255,224,176,${alpha})` : `rgba(198,216,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, TAU);
      ctx.fill();
      if (star.size > 1.48 && pulse > 0.74) {
        ctx.strokeStyle = `rgba(224,230,255,${alpha * 0.58})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(star.x - star.size * 2.8, star.y);
        ctx.lineTo(star.x + star.size * 2.8, star.y);
        ctx.moveTo(star.x, star.y - star.size * 2.8);
        ctx.lineTo(star.x, star.y + star.size * 2.8);
        ctx.stroke();
      }
    }
  }

  _drawGarden(hitCount, progress, time, engine) {
    const ctx = this.ctx;
    const { cx, cy, R, orbR } = this.view;
    const count = Math.min(40, hitCount);
    ctx.save();
    ctx.fillStyle = 'rgba(15,9,55,.38)';
    ctx.shadowColor = '#7b5cff';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.ellipse(cx, cy + orbR * 0.72, orbR * 1.55, orbR * 0.48, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const growth = clamp(progress - i);
      if (growth <= 0) continue;
      const eased = easeOutBack(growth);
      const color = PETAL_COLORS[i % PETAL_COLORS.length];
      const angle = i * GOLDEN_ANGLE + time * (engine.overdrive > 0 ? 0.72 : 0.055) + Math.sin(time * 1.6 + i * 2.1) * 0.035;
      const distance = orbR * (0.5 + eased * (0.67 + 0.07 * Math.sin(i * 1.83)));
      const x = cx + Math.cos(angle) * distance;
      const y = cy + Math.sin(angle) * distance;
      const width = orbR * (0.2 + 0.055 * Math.sin(i * 2.4)) * eased;
      const height = orbR * (0.42 + 0.07 * Math.cos(i * 1.37)) * eased;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle - Math.PI / 2);
      ctx.globalAlpha = 0.74 + 0.16 * Math.sin(i * 0.8);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = engine.overdrive > 0 ? 12 : 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, width, height, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha *= 0.42;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(-width * 0.25, -height * 0.28, width * 0.32, height * 0.43, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    const pulse = 1 + Math.sin(time * 2.75) * 0.024;
    const radius = orbR * pulse;
    ctx.save();
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius * 1.85);
    halo.addColorStop(0, engine.overdrive > 0 ? 'rgba(255,209,102,.35)' : 'rgba(158,126,255,.3)');
    halo.addColorStop(1, 'rgba(120,90,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.85, 0, TAU);
    ctx.fill();

    const orb = ctx.createRadialGradient(cx - radius * 0.33, cy - radius * 0.38, radius * 0.04, cx, cy, radius);
    if (engine.overdrive > 0) {
      orb.addColorStop(0, '#fffef1');
      orb.addColorStop(0.28, '#ffe27d');
      orb.addColorStop(0.64, '#ff83a9');
      orb.addColorStop(1, '#875af2');
    } else {
      orb.addColorStop(0, '#fffdf1');
      orb.addColorStop(0.3, '#ff9fc7');
      orb.addColorStop(0.68, '#8e73ff');
      orb.addColorStop(1, '#3c2b96');
    }
    ctx.fillStyle = orb;
    ctx.shadowColor = engine.overdrive > 0 ? '#ffd166' : '#9b7dff';
    ctx.shadowBlur = engine.overdrive > 0 ? 38 : 27;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.globalAlpha = 0.56;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.73, -2.72, -1.58);
    ctx.stroke();
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.55, 0.2, 1.25);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.78)';
    ctx.beginPath();
    ctx.ellipse(cx - radius * 0.32, cy - radius * 0.37, radius * 0.13, radius * 0.07, -0.55, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  _drawOrbit(time, engine) {
    const ctx = this.ctx;
    const { cx, cy, R } = this.view;
    const idle = engine.state === 'idle';
    ctx.save();
    ctx.strokeStyle = idle ? 'rgba(168,177,255,.23)' : 'rgba(168,185,255,.2)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(133,150,255,.11)';
    ctx.lineWidth = 1.3;
    this._traceArc(ctx, Math.PI, TAU, R);
    ctx.stroke();
    ctx.strokeStyle = idle ? 'rgba(182,191,255,.32)' : 'rgba(179,196,255,.28)';
    ctx.lineWidth = 1.7;
    this._traceArc(ctx, 0, Math.PI, R);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(168,185,255,.09)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2.5, 10]);
    ctx.lineDashOffset = -time * 3;
    this._traceArc(ctx, 0, TAU, R + 12);
    ctx.stroke();
    ctx.restore();
  }

  _drawTarget(time, engine) {
    const ctx = this.ctx;
    const { cx, cy, R } = this.view;
    const target = engine.targetAngle;
    const zone = engine.activeZoneHalf;
    const perfect = engine.activePerfectHalf;
    const depthScale = this._project(target).scale;
    const pulse = 0.86 + 0.14 * Math.sin(time * 5.2);
    const overdrive = engine.overdrive > 0;
    const lucky = engine.lucky;
    const color = overdrive ? `hsl(${(time * 150 + 42) % 360} 96% 72%)` : lucky ? '#7cf5c6' : '#ffd166';
    const gradient = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    if (overdrive) {
      gradient.addColorStop(0, '#ffd166'); gradient.addColorStop(0.35, '#ff6ead'); gradient.addColorStop(0.7, '#8f7bff'); gradient.addColorStop(1, '#5de4d0');
    } else if (lucky) {
      gradient.addColorStop(0, '#fff4a8'); gradient.addColorStop(0.33, '#ffd166'); gradient.addColorStop(0.68, '#7cf5c6'); gradient.addColorStop(1, '#72dcff');
    } else {
      gradient.addColorStop(0, '#ffd166'); gradient.addColorStop(0.55, '#ff8f70'); gradient.addColorStop(1, '#ff6ead');
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = overdrive || lucky ? 31 : 23;
    ctx.globalAlpha = 0.18 * pulse;
    ctx.strokeStyle = color;
    ctx.lineWidth = (lucky ? 32 : 27) * depthScale;
    this._traceArc(ctx, target - zone, target + zone);
    ctx.stroke();

    ctx.globalAlpha = pulse;
    ctx.shadowBlur = overdrive || lucky ? 26 : 19;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 15 * depthScale;
    this._traceArc(ctx, target - zone, target + zone);
    ctx.stroke();

    ctx.shadowColor = '#fff4c9';
    ctx.shadowBlur = 13;
    ctx.strokeStyle = 'rgba(255,251,226,.94)';
    ctx.lineWidth = Math.max(2.6, perfect * 28 * depthScale);
    this._traceArc(ctx, target - perfect, target + perfect);
    ctx.stroke();

    const targetPoint = this._project(target);
    const x = targetPoint.x;
    const y = targetPoint.y;
    ctx.fillStyle = '#fffbea';
    ctx.globalAlpha = 0.72 + 0.22 * Math.sin(time * 6);
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(x, y, 2.3, 0, TAU);
    ctx.fill();

    if (lucky) {
      const labelPoint = this._project(target, R - 38);
      const lx = labelPoint.x;
      const ly = labelPoint.y;
      ctx.fillStyle = '#fff7c9';
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 12;
      ctx.font = '600 11px Fredoka, "Arial Rounded MT Bold", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦ LUCKY ×3 ✦', lx, ly);
      for (let i = 0; i < 4; i += 1) {
        const angle = target + Math.sin(time * 3.2 + i * 1.9) * zone * 0.82 + (i - 1.5) * 0.045;
        const sparkle = this._project(angle, R + Math.sin(time * 4.4 + i) * 8);
        const px = sparkle.x;
        const py = sparkle.y;
        ctx.fillStyle = i % 2 ? '#fff' : '#a8ffe6';
        ctx.beginPath();
        ctx.arc(px, py, 2.1 + Math.sin(time * 6 + i) * 0.6, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawTrail(time, engine, theta) {
    const ctx = this.ctx;
    const cometStyle = cometForLevel(engine.cometLevel);
    for (let i = 0; i < this.trail.length; i += 1) {
      const item = this.trail[i];
      if (item.life <= 0) continue;
      const point = this._cometPoint(item.theta);
      const fade = clamp(item.life);
      const radius = (2.1 + 5.2 * fade) * (0.52 + i / Math.max(1, this.trail.length)) * point.scale;
      ctx.save();
      ctx.globalAlpha = fade * 0.46;
      ctx.fillStyle = engine.overdrive > 0 ? `hsl(${(time * 190 + i * 19) % 360} 95% 72%)` : cometStyle.trail[i % cometStyle.trail.length];
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawComet(time, engine, theta) {
    const ctx = this.ctx;
    const point = this._cometPoint(theta);
    const pulse = 1 + Math.sin(time * 8) * 0.08;
    const overdrive = engine.overdrive > 0;
    const style = cometForLevel(engine.cometLevel);
    const glowRgb = rgbTriplet(style.glow);
    const radius = (overdrive ? 9.4 : 8.2) * pulse * point.scale * (1 + this.cometCelebrate * 0.34);
    ctx.save();
    const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius * (3.6 + this.cometCelebrate * 1.15));
    glow.addColorStop(0, `rgba(${glowRgb},${overdrive ? 0.86 : 0.78})`);
    glow.addColorStop(0.38, `rgba(${rgbTriplet(style.edge)},${overdrive ? 0.32 : 0.25})`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius * (3.6 + this.cometCelebrate * 1.15), 0, TAU);
    ctx.fill();

    ctx.shadowColor = style.glow;
    ctx.shadowBlur = 26 + this.cometCelebrate * 18;
    const core = ctx.createRadialGradient(point.x - radius * 0.28, point.y - radius * 0.32, 0, point.x, point.y, radius);
    core.addColorStop(0, style.core);
    core.addColorStop(0.42, style.highlight);
    core.addColorStop(0.8, style.mid);
    core.addColorStop(1, style.edge);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (this.cometCelebrate > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.cometCelebrate * 0.8;
      ctx.strokeStyle = style.glow;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = style.glow;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius * (1 + (1 - this.cometCelebrate) * 3.8), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (overdrive) {
      for (let i = 0; i < 3; i += 1) {
        const a = time * 4.5 + i * TAU / 3;
        ctx.fillStyle = `hsl(${(time * 170 + i * 105) % 360} 100% 78%)`;
        ctx.beginPath();
        ctx.arc(point.x + Math.cos(a) * 17, point.y + Math.sin(a) * 17, 1.8, 0, TAU);
        ctx.fill();
      }
    }
  }

  _drawRipples() {
    const ctx = this.ctx;
    for (const ripple of this.ripples) {
      const t = clamp(ripple.age / ripple.duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const radius = ripple.from + (ripple.to - ripple.from) * eased;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.78;
      ctx.strokeStyle = ripple.color;
      ctx.lineWidth = Math.max(0.6, ripple.width * (1 - t * 0.58));
      ctx.shadowColor = ripple.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, radius, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawParticles() {
    const ctx = this.ctx;
    for (const particle of this.particles) {
      const alpha = clamp(particle.life / particle.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.pow(alpha, 0.72);
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.fillStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 6;
      if (particle.petal) {
        ctx.beginPath();
        ctx.ellipse(0, 0, particle.size * 0.58, particle.size * 1.36, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, particle.size * 0.58 * alpha, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawFloaters() {
    const ctx = this.ctx;
    for (const floater of this.floaters) {
      const t = floater.age / floater.duration;
      const alpha = t < 0.18 ? t / 0.18 : 1 - Math.max(0, (t - 0.55) / 0.45);
      const scale = t < 0.18 ? 0.8 + (t / 0.18) * 0.24 : 1.04 - Math.min(0.08, (t - 0.18) * 0.24);
      ctx.save();
      ctx.translate(floater.x, floater.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = clamp(alpha);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = floater.color;
      ctx.shadowColor = floater.color;
      ctx.shadowBlur = 13;
      ctx.font = `600 ${floater.size}px Fredoka, "Arial Rounded MT Bold", sans-serif`;
      ctx.fillText(floater.text, 0, 0);
      ctx.globalAlpha *= 0.88;
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 5;
      ctx.font = `600 ${Math.max(10.5, floater.size - 5)}px Fredoka, sans-serif`;
      ctx.fillText(floater.sub, 0, floater.size + 4);
      ctx.restore();
    }
  }
}
