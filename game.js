(function (global) {
  "use strict";

  const TIER_GRAVITY = 940;
  const PLAYER_SPEED = 235;
  const CLIMB_SPEED = 195;
  const JUMP_VY = -325;
  const PUMP_REACH = 70;

  class EmberArchimedesGame {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.levelBar = document.getElementById("level-bar");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnMute = document.getElementById("btn-mute");

      this.renderer = new global.ForgeRenderer(this.canvas);
      this.audio = new global.ForgeAudio();

      this.keys = {};
      this.mouse = { x: -100, y: -100 };
      this.clearedLevels = new Set();
      this.lastFrameTime = performance.now();

      this.buildLevelBar();
      this.bindEvents();
      this.loadLevel(0);

      requestAnimationFrame((ts) => this.loop(ts));
    }

    buildLevelBar() {
      this.levelBar.innerHTML = "";
      global.LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement("button");
        btn.className = "level-pill";
        btn.textContent = `Room ${lvl.id}`;
        btn.title = lvl.name;
        btn.addEventListener("click", () => {
          this.loadLevel(idx);
          this.canvas.focus();
        });
        this.levelBar.appendChild(btn);
      });
    }

    updateLevelBarUI() {
      const pills = this.levelBar.querySelectorAll(".level-pill");
      pills.forEach((pill, idx) => {
        pill.classList.toggle("active", idx === this.state.levelIndex);
        pill.classList.toggle("cleared", this.clearedLevels.has(idx));
      });
    }

    loadLevel(index) {
      const level = global.LEVELS[index];
      const DIR_ANGLES = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

      this.state = {
        levelIndex: index,
        level,
        status: "playing",
        loseReason: "",
        time: 0,
        elapsed: 0,
        activations: 0,
        beat: 0,
        lostParcels: 0,
        hp: level.maxHp,
        spawnTimer: 1.0,
        shakeTimer: 0,
        shakeMagnitude: 0,
        bellowsFlash: 0,
        bannerTimer: 2.2,
        bannerText: `${level.name} — Rotate screw-pumps [E] to lift water!`,
        bannerColor: "#ffcf9e",
        hoveredPump: null,
        nearestPump: null,
        walkTargetX: null,
        pendingAutoPumpId: null,
        conveyors: level.conveyors.map((c) => ({ ...c, flipFlash: 0 })),
        pumps: level.pumps.map((p) => ({
          ...p,
          visualAngle: DIR_ANGLES[p.dir],
          targetAngle: DIR_ANGLES[p.dir]
        })),
        cisterns: level.cisterns.map((c) => ({ ...c, count: 0 })),
        parcels: [],
        particles: [],
        drafts: level.drafts.map((d) => this.initDraft(d)),
        player: {
          x: level.playerSpawn.x,
          y: level.playerSpawn.y,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: true,
          onLadder: false,
          invulnTimer: 0
        }
      };

      this.updateLevelBarUI();
    }

    initDraft(def) {
      if (def.type === "patrol") {
        const span = def.maxX - def.minX;
        const cycle = (def.phase * def.speed) % (span * 2);
        const goingRight = cycle < span;
        const x = goingRight ? def.minX + cycle : def.maxX - (cycle - span);
        return { ...def, x, dir: goingRight ? 1 : -1 };
      }
      return { ...def, isActive: false, isTelegraph: false };
    }

    bindEvents() {
      window.addEventListener("keydown", (e) => {
        const code = e.code;
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
          e.preventDefault();
        }
        const wasDown = this.keys[code];
        this.keys[code] = true;

        if (!wasDown) {
          this.handleKeyPress(code);
        }
      });

      window.addEventListener("keyup", (e) => {
        this.keys[e.code] = false;
      });

      this.canvas.addEventListener("mousemove", (e) => {
        const pos = this.canvasCoords(e);
        this.mouse.x = pos.x;
        this.mouse.y = pos.y;
      });

      this.canvas.addEventListener("mouseleave", () => {
        this.mouse.x = -100;
        this.mouse.y = -100;
      });

      this.canvas.addEventListener("mousedown", (e) => {
        this.canvas.focus();
        const pos = this.canvasCoords(e);
        this.handleCanvasClick(pos.x, pos.y, e.button);
      });

      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

      this.btnRestart.addEventListener("click", () => {
        this.loadLevel(this.state.levelIndex);
        this.canvas.focus();
      });

      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "🔇 Muted [M]" : "🔊 Sound [M]";
        this.canvas.focus();
      });
    }

    canvasCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * this.canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * this.canvas.height
      };
    }

    handleKeyPress(code) {
      if (code === "KeyR") {
        this.loadLevel(this.state.levelIndex);
        return;
      }
      if (code === "KeyM") {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "🔇 Muted [M]" : "🔊 Sound [M]";
        return;
      }
      if (code.startsWith("Digit")) {
        const num = parseInt(code.replace("Digit", ""), 10);
        if (num >= 1 && num <= global.LEVELS.length) {
          this.loadLevel(num - 1);
          return;
        }
      }

      if (this.state.status === "won") {
        if (code === "Enter" || code === "Space") {
          if (this.state.levelIndex < global.LEVELS.length - 1) {
            this.loadLevel(this.state.levelIndex + 1);
          } else {
            this.loadLevel(0);
          }
        }
        return;
      }

      if (this.state.status === "lost") {
        if (code === "Enter" || code === "Space") {
          this.loadLevel(this.state.levelIndex);
        }
        return;
      }

      if (code === "KeyE" || code === "Space") {
        if (this.state.nearestPump) {
          this.rotatePump(this.state.nearestPump, 1);
        }
      } else if (code === "KeyQ") {
        if (this.state.nearestPump) {
          this.rotatePump(this.state.nearestPump, -1);
        }
      } else if (code === "KeyF") {
        this.tryManualSpawn();
      }
    }

    handleCanvasClick(x, y, button) {
      const st = this.state;
      if (st.status !== "playing") {
        const mw = 480;
        const mh = 250;
        const mx = (this.canvas.width - mw) / 2;
        const my = (this.canvas.height - mh) / 2 + 20;
        const isFinalWin = st.status === "won" && st.levelIndex === global.LEVELS.length - 1;

        if (st.status === "won" && !isFinalWin) {
          if (x >= mx + 52 && x <= mx + 227 && y >= my + 162 && y <= my + 206) {
            this.loadLevel(st.levelIndex + 1);
            return;
          }
          if (x >= mx + 253 && x <= mx + 428 && y >= my + 162 && y <= my + 206) {
            this.loadLevel(st.levelIndex);
            return;
          }
        } else {
          if (x >= mx + 140 && x <= mx + 340 && y >= my + 162 && y <= my + 206) {
            this.loadLevel(st.levelIndex);
            return;
          }
        }
        return;
      }

      // Check if clicking a screw-pump
      const clickedPump = st.pumps.find((p) => Math.hypot(x - p.x, y - (p.y - 22)) <= 34);
      const deltaDir = button === 2 ? -1 : 1;

      if (clickedPump) {
        const distToPlayer = Math.hypot(st.player.x - clickedPump.x, st.player.y - 20 - (clickedPump.y - 22));
        if (distToPlayer <= PUMP_REACH) {
          this.rotatePump(clickedPump, deltaDir);
        } else if (Math.abs(st.player.y - clickedPump.y) < 30) {
          // Walk horizontally along same tier & rotate on arrival
          st.walkTargetX = clickedPump.x;
          st.pendingAutoPumpId = clickedPump.id;
          st.pendingAutoDir = deltaDir;
        } else {
          this.showBanner(`Climb ladders to reach ${clickedPump.id}!`, "#ffd166", 1.5);
        }
        return;
      }

      // Click empty area on same tier to walk there
      if (button === 0 && y > 80) {
        st.walkTargetX = x;
        st.pendingAutoPumpId = null;
      }
    }

    tryManualSpawn() {
      const st = this.state;
      if (st.parcels.length >= 5) return;
      if (st.spawnTimer >= 0.75) {
        this.spawnParcel();
        st.spawnTimer = 0;
      }
    }

    spawnParcel() {
      const st = this.state;
      const tap = st.level.tap;
      st.parcels.push({
        x: tap.x,
        y: tap.y - 16,
        vx: tap.dir * 118,
        vy: 0,
        state: "moving",
        pumpId: null,
        pumpTimer: 0,
        lastPumpId: null,
        pumpCooldown: 0,
        glideTimer: 0.2
      });
      this.emitParticles(tap.x, tap.y - 16, "#72efdd", 6, 45);
    }

    rotatePump(pump, step) {
      const st = this.state;
      pump.dir = (pump.dir + step + 4) % 4;
      pump.targetAngle += step * (Math.PI / 2);

      st.activations++;
      st.beat = st.activations % 3;

      this.emitParticles(pump.x, pump.y - 22, "#ffb86c", 8, 65);

      if (st.beat === 0) {
        // Every 3rd activation reverses adjacent conveyor directions!
        pump.adj.forEach((convId) => {
          const conv = st.conveyors.find((c) => c.id === convId);
          if (conv) {
            conv.dir *= -1;
            conv.flipFlash = 1.0;
            this.emitParticles(conv.x + conv.width / 2, conv.y - 6, "#ffd166", 12, 85);
          }
        });
        st.bellowsFlash = 1.0;
        st.shakeTimer = 0.25;
        st.shakeMagnitude = 7;
        this.audio.playReversal();
        const names = pump.adj.join(" & ");
        this.showBanner(`3RD ACTIVATION! ${names} REVERSED!`, "#ff9e3d", 2.3);
      } else {
        this.audio.playRotate(st.beat);
      }
    }

    showBanner(text, color, duration) {
      this.state.bannerText = text;
      this.state.bannerColor = color;
      this.state.bannerTimer = duration;
    }

    emitParticles(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.7) * speed;
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          size: 2 + Math.random() * 2.8,
          color,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7
        });
      }
    }

    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this.update(dt);
      this.renderer.render(this.state);

      requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt) {
      const st = this.state;
      st.time += dt;

      if (st.bannerTimer > 0) st.bannerTimer = Math.max(0, st.bannerTimer - dt);
      if (st.shakeTimer > 0) st.shakeTimer = Math.max(0, st.shakeTimer - dt);
      if (st.bellowsFlash > 0) st.bellowsFlash = Math.max(0, st.bellowsFlash - dt * 2.2);

      // Ambient hearth embers
      if (Math.random() < 0.28) {
        st.particles.push({
          x: 30 + Math.random() * 1060,
          y: 636,
          vx: (Math.random() - 0.5) * 24,
          vy: -35 - Math.random() * 45,
          size: 1.5 + Math.random() * 2,
          color: Math.random() < 0.5 ? "#ff7b29" : "#ffd166",
          life: 0.8 + Math.random() * 0.7,
          maxLife: 1.5
        });
      }

      this.updateParticles(dt);

      // Smooth pump visual rotation
      for (const p of st.pumps) {
        p.visualAngle += (p.targetAngle - p.visualAngle) * Math.min(1, dt * 16);
      }

      for (const c of st.conveyors) {
        if (c.flipFlash > 0) c.flipFlash = Math.max(0, c.flipFlash - dt * 1.4);
      }

      if (st.status !== "playing") {
        return;
      }

      st.elapsed += dt;

      // Hover pump lookup
      st.hoveredPump =
        st.pumps.find((p) => Math.hypot(this.mouse.x - p.x, this.mouse.y - (p.y - 22)) <= 34) || null;

      this.updatePlayer(dt);
      this.updateNearestPump();
      this.updateSpawning(dt);
      this.updateParcels(dt);
      this.updateDrafts(dt);
    }

    updatePlayer(dt) {
      const st = this.state;
      const pl = st.player;
      if (pl.invulnTimer > 0) pl.invulnTimer = Math.max(0, pl.invulnTimer - dt);

      const moveLeft = this.keys["KeyA"] || this.keys["ArrowLeft"];
      const moveRight = this.keys["KeyD"] || this.keys["ArrowRight"];
      const moveUp = this.keys["KeyW"] || this.keys["ArrowUp"];
      const moveDown = this.keys["KeyS"] || this.keys["ArrowDown"];

      let inputX = 0;
      if (moveLeft) inputX -= 1;
      if (moveRight) inputX += 1;

      if (inputX !== 0 || moveUp || moveDown) {
        st.walkTargetX = null;
        st.pendingAutoPumpId = null;
      } else if (st.walkTargetX !== null) {
        const diff = st.walkTargetX - pl.x;
        if (Math.abs(diff) > 8) {
          inputX = diff > 0 ? 1 : -1;
        } else {
          st.walkTargetX = null;
          if (st.pendingAutoPumpId) {
            const p = st.pumps.find((pm) => pm.id === st.pendingAutoPumpId);
            st.pendingAutoPumpId = null;
            if (p && Math.hypot(pl.x - p.x, pl.y - 20 - (p.y - 22)) <= PUMP_REACH) {
              this.rotatePump(p, st.pendingAutoDir || 1);
            }
          }
        }
      }

      if (inputX !== 0) pl.facing = inputX;

      // Check ladder proximity
      const ladder = st.level.ladders.find(
        (l) => Math.abs(pl.x - l.x) <= 22 && pl.y >= l.yTop - 6 && pl.y <= l.yBottom + 12
      );

      if (ladder && ((moveUp && pl.y > ladder.yTop + 2) || (moveDown && pl.y < ladder.yBottom - 2))) {
        pl.onLadder = true;
        pl.x += (ladder.x - pl.x) * Math.min(1, dt * 14);
        pl.vy = 0;
        pl.onGround = false;
      } else if (!ladder) {
        pl.onLadder = false;
      }

      if (pl.onLadder && ladder) {
        let vy = 0;
        if (moveUp) vy -= CLIMB_SPEED;
        if (moveDown) vy += CLIMB_SPEED;
        pl.vx = inputX * PLAYER_SPEED * 0.55;
        pl.x += pl.vx * dt;
        pl.y += vy * dt;

        if (pl.y <= ladder.yTop) {
          pl.y = ladder.yTop;
          pl.onLadder = false;
          pl.onGround = true;
        } else if (pl.y >= ladder.yBottom) {
          pl.y = ladder.yBottom;
          pl.onLadder = false;
          pl.onGround = true;
        }
        return;
      }

      // Conveyor push while standing on one
      let beltPush = 0;
      if (pl.onGround) {
        const standingConv = st.conveyors.find(
          (c) => pl.x >= c.x && pl.x <= c.x + c.width && Math.abs(pl.y - c.y) <= 8
        );
        if (standingConv) {
          beltPush = standingConv.dir * 48;
        }
      }

      pl.vx = inputX * PLAYER_SPEED + beltPush;

      // Jump when on ground and not trying to climb a ladder
      if (moveUp && pl.onGround && !ladder) {
        pl.vy = JUMP_VY;
        pl.onGround = false;
      }

      const prevY = pl.y;
      pl.x += pl.vx * dt;
      pl.vy += TIER_GRAVITY * dt;
      pl.y += pl.vy * dt;
      pl.x = Math.max(36, Math.min(1084, pl.x));

      // Catwalk collision (one-way platforms from above)
      pl.onGround = false;
      if (pl.vy >= 0) {
        for (const cw of st.level.catwalks) {
          if (pl.x >= cw.x - 10 && pl.x <= cw.x + cw.width + 10) {
            if (prevY <= cw.y + 8 && pl.y >= cw.y) {
              pl.y = cw.y;
              pl.vy = 0;
              pl.onGround = true;
              break;
            }
          }
        }
      }

      // Hearth floor fallback safety
      if (pl.y >= 636) {
        this.damagePlayer("Fell into the cinder hearth!", pl.x);
        pl.x = st.level.playerSpawn.x;
        pl.y = st.level.playerSpawn.y;
        pl.vx = 0;
        pl.vy = 0;
        pl.onGround = true;
      }
    }

    updateNearestPump() {
      const st = this.state;
      let best = null;
      let bestDist = PUMP_REACH;
      for (const p of st.pumps) {
        const d = Math.hypot(st.player.x - p.x, st.player.y - 20 - (p.y - 22));
        if (d <= bestDist) {
          bestDist = d;
          best = p;
        }
      }
      st.nearestPump = best;
    }

    updateSpawning(dt) {
      const st = this.state;
      st.spawnTimer += dt;
      if (st.spawnTimer >= st.level.spawnInterval) {
        st.spawnTimer = 0;
        if (st.parcels.length < 5) {
          this.spawnParcel();
        }
      }
    }

    updateParcels(dt) {
      const st = this.state;
      const toRemove = new Set();

      for (let i = 0; i < st.parcels.length; i++) {
        const p = st.parcels[i];
        if (p.pumpCooldown > 0) p.pumpCooldown = Math.max(0, p.pumpCooldown - dt);

        if (p.state === "pumping") {
          const pump = st.pumps.find((pm) => pm.id === p.pumpId);
          p.pumpTimer -= dt;

          if (pump) {
            if (pump.dir === 0) {
              // Visually spiral up the helical column toward upper tier
              const totalDur = 0.48;
              const progress = Math.min(1, 1 - p.pumpTimer / totalDur);
              p.x = pump.x + Math.sin(progress * Math.PI * 4) * 5;
              p.y = pump.y - 20 - progress * 126;
            } else {
              p.x = pump.x;
              p.y = pump.y - 20;
            }
          }

          if (p.pumpTimer <= 0 && pump) {
            p.state = "moving";
            p.lastPumpId = pump.id;
            p.pumpCooldown = 0.45;
            p.glideTimer = 0.24;

            if (pump.dir === 0) {
              p.x = pump.x;
              p.y = pump.y - 130 - 16;
              p.vx = 0;
              p.vy = 0;
            } else if (pump.dir === 1) {
              p.x = pump.x + 28;
              p.y = pump.y - 16;
              p.vx = 122;
              p.vy = 0;
            } else if (pump.dir === 3) {
              p.x = pump.x - 28;
              p.y = pump.y - 16;
              p.vx = -122;
              p.vy = 0;
            } else {
              p.x = pump.x;
              p.y = pump.y + 12;
              p.vx = 0;
              p.vy = 130;
              p.glideTimer = 0;
            }
          }
          continue;
        }

        // Check Cistern delivery collision
        let delivered = false;
        for (const cis of st.cisterns) {
          if (Math.abs(p.x - cis.x) <= 38 && Math.abs(p.y - (cis.y - 24)) <= 34) {
            cis.count++;
            delivered = true;
            toRemove.add(i);
            this.emitParticles(cis.x, cis.y - 32, "#72efdd", 14, 90);
            this.audio.playDeliver();
            this.showBanner(`Parcel delivered to ${cis.label}!`, "#72efdd", 1.5);
            break;
          }
        }
        if (delivered) continue;

        // Check Screw-Pump intake collision
        let captured = false;
        for (const pump of st.pumps) {
          if (p.lastPumpId === pump.id && p.pumpCooldown > 0) continue;
          const dist = Math.hypot(p.x - pump.x, p.y - (pump.y - 20));
          if (dist <= 28) {
            p.state = "pumping";
            p.pumpId = pump.id;
            p.pumpTimer = pump.dir === 0 ? 0.48 : 0.24;
            p.vx = 0;
            p.vy = 0;
            captured = true;
            break;
          }
        }
        if (captured) continue;

        // Check Conveyor Belt contact
        const conv = st.conveyors.find(
          (c) =>
            p.x >= c.x - 6 &&
            p.x <= c.x + c.width + 6 &&
            Math.abs(p.y - (c.y - 16)) <= 16 &&
            p.vy >= -20
        );

        if (conv) {
          p.y = conv.y - 16;
          p.vy = 0;
          p.vx = conv.dir * 118;
          p.glideTimer = 0.1;
          p.x += p.vx * dt;
        } else if (p.glideTimer > 0) {
          p.glideTimer -= dt;
          p.x += p.vx * dt;
        } else {
          p.vy += 650 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }

        // Lost into Cinder Hearth or off-screen
        if (p.y >= 632 || p.x < 8 || p.x > 1112) {
          toRemove.add(i);
          st.lostParcels++;
          this.emitParticles(Math.max(20, Math.min(1100, p.x)), 630, "#ff7b29", 14, 95);
          this.audio.playParcelLost();
          this.showBanner(
            `Water parcel evaporated! (${st.lostParcels}/${st.level.maxLostParcels})`,
            "#ff6b6b",
            1.7
          );
        }
      }

      if (toRemove.size > 0) {
        st.parcels = st.parcels.filter((_, idx) => !toRemove.has(idx));
      }

      // Check Win / Lose states
      if (st.cisterns.every((c) => c.count >= c.quota)) {
        st.status = "won";
        this.clearedLevels.add(st.levelIndex);
        this.updateLevelBarUI();
        this.audio.playWin();
      } else if (st.lostParcels >= st.level.maxLostParcels) {
        st.status = "lost";
        st.loseReason = "Too many water parcels evaporated in the cinder hearth!";
        this.audio.playLose();
      }
    }

    updateDrafts(dt) {
      const st = this.state;
      const pl = st.player;
      const pLeft = pl.x - 9;
      const pRight = pl.x + 9;
      const pTop = pl.y - 38;
      const pBottom = pl.y;

      for (const d of st.drafts) {
        let hit = false;

        if (d.type === "patrol") {
          d.x += d.dir * d.speed * dt;
          if (d.x >= d.maxX) {
            d.x = d.maxX;
            d.dir = -1;
          } else if (d.x <= d.minX) {
            d.x = d.minX;
            d.dir = 1;
          }

          // Circle-AABB collision with player
          const cx = Math.max(pLeft, Math.min(d.x, pRight));
          const cy = Math.max(pTop, Math.min(d.y, pBottom));
          const dist = Math.hypot(d.x - cx, d.y - cy);
          if (dist < d.radius - 3) {
            hit = true;
          }
        } else if (d.type === "flue") {
          const cycle = (st.time + d.phase) % d.period;
          const activeStart = d.period - d.activeDur;
          const warnStart = activeStart - 1.15;
          d.isActive = cycle >= activeStart;
          d.isTelegraph = !d.isActive && cycle >= warnStart;

          if (d.isActive) {
            const dLeft = d.x - d.width / 2 + 4;
            const dRight = d.x + d.width / 2 - 4;
            const dTop = d.y - d.height / 2 + 4;
            const dBottom = d.y + d.height / 2 - 4;
            if (pRight > dLeft && pLeft < dRight && pBottom > dTop && pTop < dBottom) {
              hit = true;
            }
          }
        }

        if (hit && pl.invulnTimer <= 0) {
          this.damagePlayer("Scorched by a dying charcoal draft!", d.x);
          if (st.status !== "playing") return;
        }
      }
    }

    damagePlayer(reason, sourceX) {
      const st = this.state;
      const pl = st.player;
      st.hp--;
      pl.invulnTimer = 1.4;
      pl.vx = pl.x < sourceX ? -160 : 160;
      st.shakeTimer = 0.3;
      st.shakeMagnitude = 11;
      this.emitParticles(pl.x, pl.y - 20, "#ff5c39", 16, 110);
      this.audio.playDraftHit();
      this.showBanner(reason, "#ff5c5c", 1.8);

      if (st.hp <= 0) {
        st.status = "lost";
        st.loseReason = reason;
        this.audio.playLose();
      }
    }

    updateParticles(dt) {
      const st = this.state;
      for (const pt of st.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
      }
      st.particles = st.particles.filter((pt) => pt.life > 0);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    new EmberArchimedesGame();
  });
})(window);
