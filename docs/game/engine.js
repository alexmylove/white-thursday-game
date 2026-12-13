// World coordinates are in pixels, time is in seconds. The caller owns the clock.
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const approach = (x, target, step) => x + clamp(target - x, -step, step);

// Degrees from the sight line. On even levels keep the middle pair close to the cursor.
const volleys = [
  [0],
  [-2.5, 2.5],
  [-7, 0, 7],
  [-12, -2.5, 2.5, 12],
  [-17, -8, 0, 8, 17],
  [-22, -12, -2.5, 2.5, 12, 22],
  [-27, -18, -9, 0, 9, 18, 27]
].map(row => row.map(deg => deg * Math.PI / 180));
export const maxFireLevel = volleys.length;
const bossEntrance = 1.1;

export function createGame(width, height, emit = () => {}, random = Math.random) {
  const floor = height - 92;
  const p = {
    x: width * .68, y: floor, angle: -Math.PI, run: 0,
    air: false, vy: 0, shot: 0, hurt: 0
  };
  const enemies = [], bullets = [], drops = [], hazards = [], rings = [];
  const thresholds = [1000, 5000, 15000];
  const g = {
    width, height, floor, time: 0, score: 0, value: 5, lives: 3, fireLevel: 1, over: false,
    get double() { return this.fireLevel > 1; },
    get clearing() {
      return !this.over && !this.boss && this.breakTime <= 0 &&
        this.rank < thresholds.length && this.score >= thresholds[this.rank];
    },
    rank: 0, boss: null, breakTime: 0, charge: 0, ult: 0, rings, hazards,
    player: p, enemies, bullets, drops, step
  };
  let jumpHeld = false, ultHeld = false, nextRing = 0, cooldown = 0, count = 0;
  let nextEnemy = .35, nextDouble = 15, nextHeart = 0;
  const between = (lo, hi) => lo + random() * (hi - lo);
  const speed = clamp(190 * Math.sqrt(width / 1280), 165, 250);
  const pageSpeed = clamp(width * .96, 1100, 1630);

  function movePlayer(dt, { move = 0, jump = false, aimX, aimY, fire }) {
    p.run = approach(p.run, clamp(move, -1, 1), dt * (move ? 8 : 12));
    p.x = clamp(p.x + p.run * 385 * dt, 43, width - 43);
    if (jump && !jumpHeld && !p.air) {
      p.vy = -690;
      p.air = true;
      emit({ type: 'jump', x: p.x, y: p.y });
    }
    jumpHeld = jump;
    if (p.air) {
      p.vy += 1520 * dt;
      p.y += p.vy * dt;
      if (p.y >= floor) {
        p.y = floor;
        p.vy = 0;
        p.air = false;
      }
    }
    p.hurt = Math.max(0, p.hurt - dt / 1.1);
    p.shot = Math.max(0, p.shot - dt / .16);
    const cy = p.y - 63;
    if (Number.isFinite(aimX) && Number.isFinite(aimY)) {
      p.angle = Math.atan2(aimY - cy, aimX - p.x);
    }
    cooldown = Math.max(0, cooldown - dt);
    if (!fire || cooldown > 0) return;
    p.shot = 1;
    cooldown = .14;
    const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
    const x = p.x + 62 * cos, y = cy + 62 * sin;
    const volley = volleys[g.fireLevel - 1];
    for (let i = 0; i < volley.length; i++) {
      const side = i * 2 - (g.fireLevel - 1);
      const a = p.angle + volley[i];
      bullets.push({
        x: x - side * 3 * sin, y: y + side * 3 * cos,
        vx: pageSpeed * Math.cos(a), vy: pageSpeed * Math.sin(a),
        fromX: p.x, fromY: cy
      });
    }
    emit({ type: 'shoot', x, y, angle: p.angle, double: g.double, level: g.fireLevel });
  }

  function spawnEnemy() {
    const id = ++count;
    const kind = id <= 3 ? 0 : id === 4 ? 1 : Math.floor(random() * 3);
    const heavy = id % 6 === 0;
    const hp = heavy ? 3 + Math.floor(random() * 3) : 1;
    const r = heavy ? 43 : [27, 22, 33][kind];
    // Introduce each direction separately, then mix them. A player standing
    // by an edge always gets enough warning before an enemy reaches them.
    const edge = id <= 3 ? 0 : id === 4 ? 1 : id === 5 ? 2 : Math.floor(random() * 3);
    const x = edge === 2 ? between(70, width - 70) : edge === 0 ? -r : width + r;
    const clearance = Math.max(290, 390 - g.time);
    const minDY = Math.sqrt(Math.max(0, clearance ** 2 - (p.x - x) ** 2));
    const maxY = Math.min(floor - 45, p.y - 63 - minDY);
    const y = edge === 2 ? -r : id === 1 ? Math.min(floor - 210, maxY) :
      between(Math.min(115, maxY), maxY);
    const angle = Math.atan2(p.y - 63 - y, p.x - x);
    const enemy = { id, x, y, kind, r, angle, heavy, hp, maxHp: hp, flash: 0,
      age: 0, phase: between(0, 6.28) };
    enemies.push(enemy);
    emit({ type: 'spawn', ...enemy });
    // Pair up some arrivals, compensating for the short gap after the pair.
    const waveFactor = g.score >= thresholds[0] ? .85 : 1;
    const rate = Math.min(2.65, .79 + g.time * .0086) * waveFactor;
    const burst = id >= 12 ? id % 6 : -1;
    nextEnemy += (burst === 0 ? .25 : burst === 1 ? 1.75 : between(.87, 1.13)) / rate;
  }

  function fly(e, dt) {
    e.age += dt;
    e.flash = Math.max(0, e.flash - dt * 8);
    const dx = p.x - e.x, dy = p.y - 63 - e.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const pace = speed * (e.heavy ? .55 : 1) * (1 + Math.min(g.time * .0065, 1.14));
    // One tracks directly, one weaves across its path, one surges in pulses.
    const forward = e.kind === 2 ? .84 + .57 * Math.sin(e.age * 4 + e.phase)
      : e.kind === 1 ? 1.1 : 1;
    const drift = e.kind === 1 ? .78 * Math.sin(e.age * 5 + e.phase) *
      Math.min(1, distance / 190, e.age * 3) : 0;
    const vx = (dx * forward - dy * drift) * pace / distance;
    const vy = (dy * forward + dx * drift) * pace / distance;
    e.angle = Math.atan2(vy, vx);
    e.x += vx * dt;
    e.y = Math.min(e.y + vy * dt, floor - e.r);
  }

  function firePages(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      // Sweep the entire segment, including the book on the first frame.
      // This also catches enemies that crowd right up against the player.
      const dx = b.x - b.fromX, dy = b.y - b.fromY;
      const length2 = dx * dx + dy * dy;
      const targets = g.boss ? [g.boss] : enemies;
      let victim = -1, nearest = Infinity;
      for (let j = 0; j < targets.length; j++) {
        const e = targets[j];
        const x = e.x - b.fromX, y = e.y - b.fromY;
        const t = clamp((x * dx + y * dy) / length2, 0, 1);
        if (t < nearest && (x - dx * t) ** 2 + (y - dy * t) ** 2 <= (e.r + 6) ** 2) {
          victim = j;
          nearest = t;
        }
      }
      b.fromX = b.x;
      b.fromY = b.y;
      if (victim >= 0) {
        if (g.boss) damageBoss(1);
        else {
          const enemy = enemies[victim];
          enemy.flash = 1;
          if (--enemy.hp <= 0) kill(victim);
        }
      }
      if (victim >= 0 || b.x < 0 || b.x > width || b.y < 0 || b.y > floor) {
        bullets.splice(i, 1);
      }
    }
  }

  // Rounded vertical collider: shoes, torso, head.
  function touchesPlayer(item) {
    const y = clamp(item.y, p.y - 96, p.y - 21);
    return (p.x - item.x) ** 2 + (y - item.y) ** 2 <= (item.r + 22) ** 2;
  }

  function drop(kind) {
    let drift = between(110, 340) * (random() < .5 ? 1 : -1);
    if (p.x + drift < 70 || p.x + drift > width - 70) drift *= -1;
    const center = clamp(p.x + drift, 70, width - 70);
    drops.push({ kind, x: center, center, y: -25, r: 21, age: 0, landed: false, ttl: 3.5 });
  }

  function parachutes(dt) {
    if (g.time + 1e-8 >= nextDouble) {
      if (g.fireLevel < maxFireLevel) drop('double');
      nextDouble = g.time + between(51, 60);
    }
    if (g.lives < 3 && g.time >= nextHeart && !drops.some(item => item.kind === 'heart')) {
      drop('heart');
      nextHeart = g.time + between(9, 13);
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += dt;
      if (d.landed) d.ttl -= dt;
      else {
        d.x = d.center + Math.sin(d.age * 2.4) * 24;
        d.y = Math.min(floor - d.r, d.y + 149 * dt);
        d.landed = d.y >= floor - d.r;
      }
      if (touchesPlayer(d)) {
        if (d.kind === 'double') g.fireLevel = Math.min(maxFireLevel, g.fireLevel + 1);
        else g.lives = Math.min(3, g.lives + 1);
        emit({ type: d.kind, x: d.x, y: d.y, kind: d.kind, level: g.fireLevel });
        drops.splice(i, 1);
      } else if (d.ttl <= 0) drops.splice(i, 1);
    }
  }

  function kill(index) {
    const [e] = enemies.splice(index, 1);
    const points = g.value * (e.heavy ? 2 : 1);
    g.score += points;
    if (g.ult === 0) g.charge = Math.min(40, g.charge + 1);
    emit({ type: 'kill', ...e, points });
  }

  function startBoss() {
    const stage = g.rank + 1;
    const hp = [100, 105, 180][g.rank];
    const r = 58 + stage * 8;
    const y = -2 * r;
    bullets.length = hazards.length = 0;
    g.boss = {
      x: width / 2, y, r, stage, hp, maxHp: hp, age: 0, entering: true,
      flash: 0, angle: Math.atan2(p.y - 63 - y, p.x - width / 2),
      nextAttack: bossEntrance + 1.35, attacks: 0
    };
    emit({ type: 'boss', stage, x: g.boss.x, y: g.boss.y });
  }

  function damageBoss(amount) {
    const b = g.boss;
    if (b.entering) return;
    b.hp = Math.max(0, b.hp - amount);
    b.flash = 1;
    if (b.hp > 0) return;
    g.rank = b.stage;
    g.boss = null;
    hazards.length = 0;
    g.breakTime = 4;
    nextEnemy = g.time + g.breakTime;
    emit({ type: 'victory', stage: b.stage, x: b.x, y: b.y });
  }

  function advanceBoss(dt) {
    const b = g.boss;
    b.age += dt;
    b.flash = Math.max(0, b.flash - dt * 9);
    if (b.age + 1e-8 < bossEntrance) {
      const t = b.age / bossEntrance;
      b.y = -2 * b.r + (244 + 2 * b.r) * t * t * (3 - 2 * t);
      b.angle = Math.atan2(p.y - 63 - b.y, p.x - b.x);
      return;
    }
    b.entering = false;
    const phase = (b.age - bossEntrance) * (.47 + b.stage * .085);
    b.x = width / 2 + Math.min(width * .32, 340) * Math.sin(phase);
    b.y = 208 + 36 * Math.cos(phase * 2.3);
    b.angle = Math.atan2(p.y - 63 - b.y, p.x - b.x);
    if (b.age < b.nextAttack) return;

    // Each burst locks its direction at launch so the player can sidestep it.
    function launch(angle, speed, kind) {
      const c = Math.cos(angle), s = Math.sin(angle);
      hazards.push({
        x: b.x + c * b.r, y: b.y + s * b.r, r: kind === 0 ? 9 : 12,
        vx: c * speed, vy: s * speed, kind
      });
    }
    const radial = b.attacks % 2 === 0;
    if (radial) {
      const n = 6 + b.stage * 3;
      for (let i = 0; i < n; i++) {
        launch(phase + Math.PI * 2 * i / n, 138 + b.stage * 22, 0);
      }
    } else {
      const spread = b.stage - 1;
      for (let i = -spread; i <= spread; i++) {
        launch(b.angle + i * .30, 238 + b.stage * 26, i ? 2 : 1);
      }
    }
    b.attacks++;
    b.nextAttack += 2.45 - b.stage * .35;
  }

  function advanceHazards(dt) {
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.y < -h.r || h.y > floor + h.r || h.x < -h.r || h.x > width + h.r) {
        hazards.splice(i, 1);
      }
    }
  }

  function ultimate(dt, pressed) {
    if (pressed && !ultHeld && g.charge === 40 && !g.ult) {
      g.charge = 0;
      g.ult = 10;
      nextRing = g.time;
      emit({ type: 'ult', x: p.x, y: p.y - 63 });
    } else if (g.ult > 0) {
      g.ult = Math.max(0, g.ult - dt);
      if (g.ult < 1e-8) {
        g.ult = 0;
        rings.length = 0;
      }
    }
    ultHeld = pressed;
    if (!g.ult) return;
    if (g.time + 1e-8 >= nextRing) {
      rings.push({ x: p.x, y: p.y - 63, r: 0, bossHit: false });
      nextRing += .8;
    }
    const reach = Math.hypot(width, height);
    for (let k = rings.length - 1; k >= 0; k--) {
      const wave = rings[k];
      const prev = wave.r;
      wave.r += dt * Math.max(890, width * .8);
      const swept = e => {
        const d = Math.hypot(e.x - wave.x, e.y - wave.y);
        return d + e.r >= prev - 10 && d - e.r <= wave.r + 10;
      };
      for (let i = enemies.length - 1; i >= 0; i--) {
        if (swept(enemies[i])) kill(i);
      }
      for (let i = hazards.length - 1; i >= 0; i--) {
        if (swept(hazards[i])) hazards.splice(i, 1);
      }
      if (g.boss && !wave.bossHit && swept(g.boss)) {
        wave.bossHit = true;
        damageBoss(2);
      }
      if (wave.r > reach) rings.splice(k, 1);
    }
  }

  function contacts(items) {
    for (let i = items.length - 1; i >= 0 && !g.over; i--) {
      if (!touchesPlayer(items[i])) continue;
      const [e] = items.splice(i, 1);
      if (p.hurt > 0) continue;
      g.lives--;
      g.fireLevel = Math.max(1, g.fireLevel - 2);
      p.hurt = 1;
      emit({ type: 'hit', ...e, level: g.fireLevel });
      if (!g.lives) {
        g.over = true;
        emit({ type: 'over', x: p.x, y: p.y });
      }
    }
  }

  function step(dt, input = {}) {
    if (g.over || !(dt > 0) || !Number.isFinite(dt)) return;
    g.time += dt;
    // Keep 30-second boundaries exact despite accumulated fractional frame times.
    g.value = Math.min(35, 5 + 2 * Math.floor((g.time + 1e-8) / 30));
    g.breakTime = Math.max(0, g.breakTime - dt);
    movePlayer(dt, input);
    if (g.boss) advanceBoss(dt);
    else if (!g.clearing && g.time + 1e-8 >= nextEnemy) spawnEnemy();
    for (const e of enemies) fly(e, dt);
    advanceHazards(dt);
    ultimate(dt, !!input.ult);
    firePages(dt);
    parachutes(dt);
    contacts(enemies);
    contacts(hazards);
    // Let the remaining attackers finish the wave before revealing the boss.
    if (g.clearing && enemies.length === 0) startBoss();
  }
  return g;
}
