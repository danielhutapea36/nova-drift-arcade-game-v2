// NOVA DRIFT — the game world: state, rules, waves, scoring and collisions.
// One rule to learn: steer the drift-ship, shoot the ember-shards, do not let
// one touch you. Depth comes from the combo (chained kills multiply points),
// the graze bonus (a shard that nearly hits you pays +25), and power-ups.
import { FIELD, SHIP, BULLET, ENEMY, PICKUP, SCORING, WAVES, LIVES_START, INVULN_SECONDS, POWERUP_SECONDS } from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const EVENT_SHOOT = 1;
export const EVENT_KILL = 2;
export const EVENT_HIT = 4;
export const EVENT_PICKUP = 8;
export const EVENT_GRAZE = 16;
export const EVENT_WAVE_CLEAR = 32;
export const EVENT_OVER = 64;

export const KIND_SHARD = 'shard';
export const KIND_WEAVER = 'weaver';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';
export const KIND_CHASER = 'chaser';

const PICKUP_KINDS = ['spread', 'shield', 'rapid'];

/** Build the spawn list for a wave: kinds unlock as waves rise, then shuffled. */
export function waveRoster(wave, rng) {
  const kinds = Object.keys(WAVES.unlockWave).filter((kind) => wave >= WAVES.unlockWave[kind]);
  const count = WAVES.baseCount + (wave - 1) * WAVES.perWave;
  const roster = [];
  for (let i = 0; i < count; i += 1) {
    // Early waves are mostly shards; later waves weight the newer kinds in.
    const unlocked = kinds.slice(0, Math.min(kinds.length, 1 + Math.floor(wave / 2)));
    roster.push(rng.pick(unlocked));
  }
  // Shuffle so the wave never arrives in a predictable parade.
  for (let i = roster.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }
  return roster;
}

export class World {
  constructor(seed) {
    this.rng = makeRandom(seed);
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.state = {
      screen: SCREEN_TITLE,
      score: 0,
      best: 0,
      wave: 1,
      lives: LIVES_START,
      combo: 0,
      comboTimer: 0,
      time: 0,
      ship: {
        x: FIELD.width / 2 - SHIP.width / 2,
        y: SHIP.y,
        vx: 0,
        invuln: 0,
        shield: false,
        spreadUntil: 0,
        rapidUntil: 0,
        fireCooldown: 0,
      },
      bullets: [],
      enemies: [],
      particles: [],
      pickups: [],
      texts: [],
      stars: [],
      spawnQueue: [],
      spawnTimer: 0,
      spawnInterval: WAVES.baseInterval,
      waveBanner: 0,
      waveBannerText: '',
      shake: 0,
      flash: 0,
      shotsFired: 0,
      shotsHit: 0,
      kills: 0,
      grazed: 0,
      nextEnemyId: 1,
    };
    for (let i = 0; i < 90; i += 1) {
      this.state.stars.push({
        x: this.rng.next() * FIELD.width,
        y: this.rng.next() * FIELD.height,
        size: this.rng.next() * 1.8 + 0.6,
        speed: this.rng.next() * 24 + 8,
      });
    }
  }

  startGame() {
    this.reset();
    this.state.screen = SCREEN_PLAY;
    this.state.best = this.best || 0;
    this.beginWave(1);
  }

  beginWave(wave) {
    const s = this.state;
    s.wave = wave;
    s.spawnQueue = waveRoster(wave, this.rng);
    s.spawnInterval = Math.max(WAVES.minInterval, WAVES.baseInterval - (wave - 1) * WAVES.intervalStep);
    s.spawnTimer = 0.6;
    s.waveBanner = 2.0;
    s.waveBannerText = `WAVE ${wave}`;
  }

  spawnEnemy(kind) {
    const def = ENEMY[kind];
    const size = def.size;
    const x = this.rng.range(20, FIELD.width - 20 - size);
    const speed = this.rng.range(def.minSpeed, def.maxSpeed) * (1 + (this.state.wave - 1) * 0.06);
    this.state.enemies.push({
      id: this.state.nextEnemyId,
      kind,
      x,
      y: -size,
      width: size,
      height: size,
      speed,
      hp: def.hp,
      phase: this.rng.range(0, Math.PI * 2),
      grazed: false,
      vx: 0,
      vy: speed,
    });
    this.state.nextEnemyId += 1;
  }

  fireBullet() {
    const s = this.state;
    const ship = s.ship;
    const spread = s.time < ship.spreadUntil;
    const cx = ship.x + SHIP.width / 2;
    const top = ship.y - 6;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const angle of angles) {
      s.bullets.push({
        x: cx - BULLET.width / 2,
        y: top,
        vx: Math.sin(angle) * BULLET.speed,
        vy: -Math.cos(angle) * BULLET.speed,
      });
    }
    s.shotsFired += angles.length;
  }

  burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(speed * 0.3, speed);
      this.state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: this.rng.range(0.3, 0.7),
        maxLife: 0.7,
        colour,
        size: this.rng.range(2, 4.5),
      });
    }
  }

  addText(x, y, text, colour) {
    this.state.texts.push({ x, y, text, colour, life: 1.0 });
  }

  killEnemy(index, awardPoints) {
    const s = this.state;
    const enemy = s.enemies[index];
    const def = ENEMY[enemy.kind];
    const cx = enemy.x + enemy.width / 2;
    const cy = enemy.y + enemy.height / 2;
    this.burst(cx, cy, def.colour, enemy.kind === KIND_SPLITTER ? 26 : 14, 220);
    s.enemies.splice(index, 1);
    s.kills += 1;
    if (awardPoints) {
      s.combo += 1;
      s.comboTimer = SCORING.comboWindowSeconds;
      const multiplier = Math.min(s.combo, SCORING.comboMax);
      const points = def.score * multiplier;
      s.score += points;
      this.addText(cx, cy, `+${points}`, multiplier > 1 ? '#ffe066' : '#ffffff');
    }
    if (enemy.kind === KIND_SPLITTER) {
      for (const dx of [-14, 14]) {
        const mini = ENEMY.mini;
        s.enemies.push({
          id: s.nextEnemyId, kind: KIND_MINI,
          x: Math.max(8, Math.min(FIELD.width - mini.size - 8, cx + dx - mini.size / 2)),
          y: cy, width: mini.size, height: mini.size,
          speed: this.rng.range(mini.minSpeed, mini.maxSpeed),
          hp: 1, phase: this.rng.range(0, Math.PI * 2), grazed: false, vx: 0, vy: 200,
        });
        s.nextEnemyId += 1;
      }
    }
    if (this.rng.next() < SCORING.pickupDropChance) {
      s.pickups.push({
        kind: this.rng.pick(PICKUP_KINDS),
        x: cx - PICKUP.size / 2, y: cy,
        life: PICKUP.lifeSeconds,
      });
    }
  }

  damageShip(enemy) {
    const s = this.state;
    const ship = s.ship;
    if (ship.shield) {
      ship.shield = false;
      this.burst(ship.x + SHIP.width / 2, ship.y, '#35f0ff', 18, 260);
      this.addText(ship.x + SHIP.width / 2, ship.y - 18, 'SHIELD DOWN', '#35f0ff');
      return EVENT_HIT;
    }
    s.lives -= 1;
    s.combo = 0;
    s.comboTimer = 0;
    ship.invuln = INVULN_SECONDS;
    s.shake = 0.35;
    s.flash = 0.25;
    this.burst(ship.x + SHIP.width / 2, ship.y + SHIP.height / 2, '#ff5d5d', 30, 320);
    if (s.lives <= 0) {
      s.screen = SCREEN_OVER;
      if (s.score > s.best) s.best = s.score;
      this.best = s.best;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /** Advance the world one fixed step. Returns a bitmask of EVENT_* flags. */
  step(dt, steer, firing) {
    const s = this.state;
    let events = 0;
    s.time += dt;
    if (s.shake > 0) s.shake -= dt;
    if (s.flash > 0) s.flash -= dt;
    if (s.waveBanner > 0) s.waveBanner -= dt;
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }
    for (const star of s.stars) {
      star.y += star.speed * dt;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = this.rng.next() * FIELD.width;
      }
    }
    for (const p of s.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.life -= dt;
    }
    s.particles = s.particles.filter((p) => p.life > 0);
    for (const t of s.texts) {
      t.y -= 34 * dt;
      t.life -= dt;
    }
    s.texts = s.texts.filter((t) => t.life > 0);

    if (s.screen !== SCREEN_PLAY) {
      // Attract mode behind the title: shards drift down, nothing shoots.
      if (s.screen === SCREEN_TITLE) this.driftEnemies(dt);
      return events;
    }

    const ship = s.ship;
    if (ship.invuln > 0) ship.invuln -= dt;
    // Steering: accelerate toward the input, friction when released.
    ship.vx += steer * SHIP.accel * dt;
    if (steer === 0) ship.vx *= Math.pow(0.0001, dt);
    ship.vx = Math.max(-SHIP.speed, Math.min(SHIP.speed, ship.vx));
    ship.x += ship.vx * dt;
    ship.x = Math.max(0, Math.min(FIELD.width - SHIP.width, ship.x));

    ship.fireCooldown -= dt;
    if (firing && ship.fireCooldown <= 0) {
      this.fireBullet();
      ship.fireCooldown = s.time < ship.rapidUntil ? SHIP.rapidCooldown : SHIP.fireCooldown;
      events |= EVENT_SHOOT;
    }

    // Spawning.
    if (s.spawnQueue.length > 0) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        this.spawnEnemy(s.spawnQueue.shift());
        s.spawnTimer = s.spawnInterval * this.rng.range(0.8, 1.2);
      }
    }

    // Bullets.
    for (let i = s.bullets.length - 1; i >= 0; i -= 1) {
      const b = s.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -24 || b.x < -24 || b.x > FIELD.width + 24) {
        s.bullets.splice(i, 1);
        s.combo = 0;
        s.comboTimer = 0;
      }
    }

    // Enemies: movement by kind.
    for (const e of s.enemies) {
      const t = s.time + e.phase;
      if (e.kind === KIND_WEAVER) {
        e.x += Math.sin(t * 3.0) * 150 * dt;
        e.y += e.speed * dt;
      } else if (e.kind === KIND_CHASER) {
        const shipCx = ship.x + SHIP.width / 2;
        const dx = shipCx - (e.x + e.width / 2);
        e.vx += Math.max(-260, Math.min(260, dx * 2.2)) * dt;
        e.vx = Math.max(-140, Math.min(140, e.vx));
        e.x += e.vx * dt;
        e.y += e.speed * dt;
      } else if (e.kind === KIND_MINI) {
        e.x += Math.sin(t * 5.0) * 60 * dt;
        e.y += e.speed * dt;
      } else {
        e.x += Math.sin(t * 2.0) * 22 * dt;
        e.y += e.speed * dt;
      }
      e.x = Math.max(-10, Math.min(FIELD.width - e.width + 10, e.x));
    }

    // Pickups drift down and magnet toward the ship when close.
    for (let i = s.pickups.length - 1; i >= 0; i -= 1) {
      const p = s.pickups[i];
      p.life -= dt;
      const dx = ship.x + SHIP.width / 2 - (p.x + PICKUP.size / 2);
      const dy = ship.y - (p.y + PICKUP.size / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < 110) {
        p.x += (dx / dist) * 260 * dt;
        p.y += (dy / dist) * 260 * dt;
      } else {
        p.y += PICKUP.fallSpeed * dt;
      }
      if (p.life <= 0 || p.y > FIELD.height + 30) s.pickups.splice(i, 1);
    }

    // Bullet vs enemy.
    for (let bi = s.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = s.bullets[bi];
      const bcx = b.x + BULLET.width / 2;
      const bcy = b.y + BULLET.height / 2;
      let consumed = false;
      for (let ei = s.enemies.length - 1; ei >= 0; ei -= 1) {
        const e = s.enemies[ei];
        const ecx = e.x + e.width / 2;
        const ecy = e.y + e.height / 2;
        const rr = BULLET.radius + e.width / 2;
        if (Math.abs(bcx - ecx) < rr && Math.abs(bcy - ecy) < rr) {
          s.bullets.splice(bi, 1);
          s.shotsHit += 1;
          consumed = true;
          e.hp -= 1;
          this.burst(bcx, bcy, '#ffffff', 4, 120);
          if (e.hp <= 0) this.killEnemy(ei, true);
          events |= EVENT_KILL;
          break;
        }
      }
      if (consumed) continue;
    }

    // Enemy vs ship, and the graze bonus for a near miss.
    const shipCx = ship.x + SHIP.width / 2;
    const shipCy = ship.y + SHIP.height / 2;
    for (let ei = s.enemies.length - 1; ei >= 0; ei -= 1) {
      const e = s.enemies[ei];
      const ecx = e.x + e.width / 2;
      const ecy = e.y + e.height / 2;
      const overlap = Math.abs(shipCx - ecx) < (SHIP.width / 2 + e.width / 2 - 6)
        && Math.abs(shipCy - ecy) < (SHIP.height / 2 + e.height / 2 - 6);
      if (overlap) {
        if (ship.invuln > 0) {
          this.killEnemy(ei, false);
          events |= EVENT_KILL;
          continue;
        }
        this.killEnemy(ei, false);
        events |= this.damageShip(e);
        if (s.screen === SCREEN_OVER) return events | EVENT_OVER;
        continue;
      }
      const near = Math.hypot(shipCx - ecx, shipCy - ecy);
      if (!e.grazed && near < SHIP.radius + e.width / 2 + SCORING.grazeDistance && ecy > shipCy - 90 && ecy < shipCy + 40) {
        e.grazed = true;
        s.grazed += 1;
        s.score += SCORING.grazePoints;
        this.addText(ecx, ecy - 10, `GRAZE +${SCORING.grazePoints}`, '#35f0ff');
        events |= EVENT_GRAZE;
      }
    }

    // Pickup vs ship.
    for (let i = s.pickups.length - 1; i >= 0; i -= 1) {
      const p = s.pickups[i];
      if (Math.abs(p.x + PICKUP.size / 2 - shipCx) < SHIP.width / 2 + PICKUP.size / 2
        && Math.abs(p.y + PICKUP.size / 2 - shipCy) < SHIP.height / 2 + PICKUP.size / 2) {
        s.pickups.splice(i, 1);
        if (p.kind === 'spread') {
          ship.spreadUntil = s.time + POWERUP_SECONDS.spread;
          this.addText(shipCx, ship.y - 24, 'SPREAD SHOT!', '#ffe066');
        } else if (p.kind === 'rapid') {
          ship.rapidUntil = s.time + POWERUP_SECONDS.rapid;
          this.addText(shipCx, ship.y - 24, 'RAPID FIRE!', '#ff7ae0');
        } else {
          ship.shield = true;
          this.addText(shipCx, ship.y - 24, 'SHIELD UP!', '#35f0ff');
        }
        events |= EVENT_PICKUP;
      }
    }

    // Enemies that slip past the bottom simply leave — but every shard you
    // let through breaks your combo streak.
    const before = s.enemies.length;
    s.enemies = s.enemies.filter((e) => e.y < FIELD.height + 60);
    if (s.enemies.length < before && s.combo > 0) {
      s.combo = 0;
      s.comboTimer = 0;
    }

    // Wave clear: nothing left to spawn and nothing left alive.
    if (s.spawnQueue.length === 0 && s.enemies.length === 0) {
      const bonus = SCORING.waveClearBonus * s.wave;
      s.score += bonus;
      this.addText(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffe066');
      events |= EVENT_WAVE_CLEAR;
      this.beginWave(s.wave + 1);
    }
    return events;
  }

  /** Title-screen drift: a few shards fall for atmosphere, never colliding. */
  driftEnemies(dt) {
    const s = this.state;
    if (s.enemies.length < 7 && this.rng.next() < dt * 1.2) {
      this.spawnEnemy(this.rng.pick([KIND_SHARD, KIND_WEAVER]));
    }
    for (const e of s.enemies) {
      e.y += e.speed * 0.6 * dt;
      e.x += Math.sin((s.time + e.phase) * 2.0) * 22 * dt;
    }
    s.enemies = s.enemies.filter((e) => e.y < FIELD.height + 60);
  }
}
