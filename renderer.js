(function (global) {
  "use strict";

  const DIR_LABELS = ["↑", "→", "↓", "←"];
  const DIR_ANGLES = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  class ForgeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.w = canvas.width;
      this.h = canvas.height;
    }

    render(state) {
      const ctx = this.ctx;
      ctx.save();

      // Screen shake on reversal or hit
      if (state.shakeTimer > 0) {
        const mag = state.shakeMagnitude * (state.shakeTimer / 0.35);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      this.drawBackdrop(ctx, state);
      this.drawHearthFloor(ctx, state);
      this.drawCatwalks(ctx, state);
      this.drawLadders(ctx, state);
      this.drawLinkHighlights(ctx, state);
      this.drawConveyors(ctx, state);
      this.drawTap(ctx, state);
      this.drawCisterns(ctx, state);
      this.drawPumps(ctx, state);
      this.drawParcels(ctx, state);
      this.drawDrafts(ctx, state);
      this.drawPlayer(ctx, state);
      this.drawParticles(ctx, state);
      this.drawHUD(ctx, state);
      this.drawBanner(ctx, state);

      if (state.status === "won" || state.status === "lost") {
        this.drawEndModal(ctx, state);
      }

      ctx.restore();
    }

    drawBackdrop(ctx, state) {
      // Deep forge stone wall gradient
      const bg = ctx.createLinearGradient(0, 76, 0, this.h);
      bg.addColorStop(0, "#15100f");
      bg.addColorStop(0.65, "#1f1512");
      bg.addColorStop(1, "#2f170f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.w, this.h);

      // Subtle brick masonry lines
      ctx.strokeStyle = "rgba(255, 175, 110, 0.035)";
      ctx.lineWidth = 1;
      for (let row = 0; row < 15; row++) {
        const y = 84 + row * 38;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.w, y);
        ctx.stroke();
        const offset = (row % 2) * 36;
        for (let x = offset; x < this.w; x += 72) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 38);
          ctx.stroke();
        }
      }

      // Giant background blacksmith bellows (left & right)
      const pulse = Math.sin(state.time * 2.1) * 0.5 + 0.5;
      const slam = state.bellowsFlash > 0 ? state.bellowsFlash : 0;
      this.drawBackgroundBellows(ctx, 76, 360, 1, pulse, slam);
      this.drawBackgroundBellows(ctx, this.w - 76, 360, -1, 1 - pulse, slam);

      // Ambient warm radial glow from hearth bottom
      const glow = ctx.createRadialGradient(this.w / 2, this.h + 40, 60, this.w / 2, this.h - 40, 560);
      glow.addColorStop(0, `rgba(255, 105, 35, ${0.24 + slam * 0.25})`);
      glow.addColorStop(1, "rgba(255, 80, 20, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 76, this.w, this.h - 76);
    }

    drawBackgroundBellows(ctx, x, y, dir, squeeze, slam) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);

      const spread = 24 + (1 - squeeze) * 18 - slam * 12;
      // Nozzle pointing inward
      ctx.fillStyle = "#3a2a22";
      ctx.fillRect(36, -8, 28, 16);
      ctx.fillStyle = `rgba(255, 120, 40, ${0.22 + slam * 0.55})`;
      ctx.beginPath();
      ctx.arc(66, 0, 10 + slam * 14, 0, Math.PI * 2);
      ctx.fill();

      // Leather pleats
      ctx.fillStyle = "#2b1d17";
      ctx.strokeStyle = "#5c3b24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, -spread);
      ctx.lineTo(36, -12);
      ctx.lineTo(36, 12);
      ctx.lineTo(-40, spread);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Oak paddles
      ctx.fillStyle = "#472c1c";
      ctx.fillRect(-44, -spread - 6, 84, 7);
      ctx.fillRect(-44, spread - 1, 84, 7);
      ctx.restore();
    }

    drawHearthFloor(ctx, state) {
      const y = 636;
      const grad = ctx.createLinearGradient(0, y, 0, this.h);
      grad.addColorStop(0, "#3d180c");
      grad.addColorStop(0.35, "#b33812");
      grad.addColorStop(1, "#ff7b29");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, this.w, this.h - y);

      // Glowing coal lumps & grate bars
      for (let x = 20; x < this.w; x += 36) {
        const flicker = 0.5 + 0.5 * Math.sin(state.time * 4.5 + x * 0.13);
        ctx.fillStyle = `rgba(255, 200, 90, ${0.25 + flicker * 0.4})`;
        ctx.beginPath();
        ctx.ellipse(x + 12, y + 14, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Iron grate top edge
      ctx.fillStyle = "#261b18";
      ctx.fillRect(0, y - 4, this.w, 8);
      for (let x = 0; x < this.w; x += 28) {
        ctx.fillStyle = "#17100e";
        ctx.fillRect(x, y - 4, 10, 44);
      }

      ctx.fillStyle = "rgba(255, 195, 130, 0.55)";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CINDER HEARTH — MISROUTED WATER PARCELS EVAPORATE", this.w / 2, this.h - 10);
    }

    drawCatwalks(ctx, state) {
      for (const cw of state.level.catwalks) {
        // Support struts
        ctx.fillStyle = "#2b201c";
        ctx.fillRect(cw.x + 8, cw.y + 8, 8, 18);
        ctx.fillRect(cw.x + cw.width - 16, cw.y + 8, 8, 18);

        // Main girder
        ctx.fillStyle = "#3a2b24";
        ctx.fillRect(cw.x, cw.y, cw.width, 10);
        ctx.fillStyle = "#694832";
        ctx.fillRect(cw.x, cw.y, cw.width, 3);

        // Rivets
        ctx.fillStyle = "#9c6d49";
        for (let rx = cw.x + 10; rx < cw.x + cw.width - 8; rx += 24) {
          ctx.fillRect(rx, cw.y + 5, 3, 3);
        }
      }
    }

    drawLadders(ctx, state) {
      for (const lad of state.level.ladders) {
        const w = 26;
        const left = lad.x - w / 2;
        const right = lad.x + w / 2;

        ctx.strokeStyle = "#8a603b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(left, lad.yTop);
        ctx.lineTo(left, lad.yBottom);
        ctx.moveTo(right, lad.yTop);
        ctx.lineTo(right, lad.yBottom);
        ctx.stroke();

        ctx.strokeStyle = "#b98553";
        ctx.lineWidth = 3;
        for (let ry = lad.yTop + 14; ry < lad.yBottom - 6; ry += 18) {
          ctx.beginPath();
          ctx.moveTo(left, ry);
          ctx.lineTo(right, ry);
          ctx.stroke();
        }
      }
    }

    drawLinkHighlights(ctx, state) {
      const targetPump = state.hoveredPump || state.nearestPump;
      if (!targetPump) return;

      const isReversalNext = state.beat === 2;
      const color = isReversalNext ? "rgba(255, 155, 55, 0.85)" : "rgba(110, 210, 255, 0.55)";

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = isReversalNext ? 2.5 : 1.75;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -state.time * 28;

      for (const convId of targetPump.adj) {
        const conv = state.conveyors.find((c) => c.id === convId);
        if (!conv) continue;
        ctx.beginPath();
        ctx.moveTo(targetPump.x, targetPump.y - 22);
        ctx.lineTo(conv.x + conv.width / 2, conv.y - 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawConveyors(ctx, state) {
      const targetPump = state.hoveredPump || state.nearestPump;
      const highlightIds = targetPump ? targetPump.adj : [];
      const isReversalNext = state.beat === 2;

      for (const conv of state.conveyors) {
        const isHighlighted = highlightIds.includes(conv.id);
        const flash = conv.flipFlash > 0 ? conv.flipFlash : 0;
        const beltY = conv.y - 12;
        const beltH = 12;

        // Glow if adjacent to target pump or just flipped
        if (isHighlighted || flash > 0) {
          ctx.save();
          ctx.strokeStyle =
            flash > 0
              ? `rgba(255, 190, 70, ${flash})`
              : isReversalNext
              ? "rgba(255, 145, 45, 0.9)"
              : "rgba(95, 205, 255, 0.65)";
          ctx.lineWidth = 3;
          ctx.strokeRect(conv.x - 2, beltY - 2, conv.width + 4, beltH + 4);
          ctx.restore();
        }

        // Belt casing
        ctx.fillStyle = "#1d252b";
        ctx.fillRect(conv.x, beltY, conv.width, beltH);
        ctx.strokeStyle = "#6c7a86";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(conv.x, beltY, conv.width, beltH);

        // Moving directional chevrons
        ctx.save();
        ctx.beginPath();
        ctx.rect(conv.x + 2, beltY + 1, conv.width - 4, beltH - 2);
        ctx.clip();

        const spacing = 22;
        const offset = ((state.time * 52 * conv.dir) % spacing + spacing) % spacing;
        ctx.strokeStyle = flash > 0 ? "#ffd166" : "#4cc9f0";
        ctx.lineWidth = 2;
        for (let cx = conv.x - spacing + offset; cx < conv.x + conv.width + spacing; cx += spacing) {
          const midY = beltY + beltH / 2;
          ctx.beginPath();
          if (conv.dir > 0) {
            ctx.moveTo(cx - 4, midY - 3);
            ctx.lineTo(cx + 2, midY);
            ctx.lineTo(cx - 4, midY + 3);
          } else {
            ctx.moveTo(cx + 4, midY - 3);
            ctx.lineTo(cx - 2, midY);
            ctx.lineTo(cx + 4, midY + 3);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Rollers at ends
        ctx.fillStyle = "#b5814b";
        ctx.beginPath();
        ctx.arc(conv.x + 5, beltY + beltH / 2, 5, 0, Math.PI * 2);
        ctx.arc(conv.x + conv.width - 5, beltY + beltH / 2, 5, 0, Math.PI * 2);
        ctx.fill();

        // Conveyor label + flip warning tag
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        const dirText = conv.dir > 0 ? "→" : "←";
        const label =
          isHighlighted && isReversalNext
            ? `${conv.id} ${dirText} ⇄ FLIP NEXT`
            : `${conv.id} ${dirText}`;
        ctx.fillStyle =
          isHighlighted && isReversalNext ? "#ffb35c" : "rgba(205, 225, 238, 0.78)";
        ctx.fillText(label, conv.x + conv.width / 2, beltY - 5);
      }
    }

    drawTap(ctx, state) {
      const tap = state.level.tap;
      const x = tap.x;
      const y = tap.y - 26;

      ctx.save();
      // Copper boiler spout
      ctx.fillStyle = "#7a4420";
      ctx.fillRect(x - 16, y - 24, 32, 32);
      ctx.strokeStyle = "#c98549";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 16, y - 24, 32, 32);

      // Spout pipe
      ctx.fillStyle = "#4e6d7d";
      ctx.fillRect(x - 6, y + 6, 12, 10);

      // Cooldown ring showing next water parcel
      const pct = Math.min(1, state.spawnTimer / state.level.spawnInterval);
      ctx.strokeStyle = "#48cae4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 8, 9, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#90e0ef";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TAP", x, y - 28);
      ctx.restore();
    }

    drawCisterns(ctx, state) {
      for (const cis of state.cisterns) {
        const w = 54;
        const h = 64;
        const left = cis.x - w / 2;
        const top = cis.y - h;
        const full = cis.count >= cis.quota;

        ctx.save();
        // Tank body
        ctx.fillStyle = "#16242d";
        ctx.fillRect(left, top, w, h);

        // Fill level
        const fillPct = Math.min(1, cis.count / cis.quota);
        const fillH = Math.max(0, (h - 8) * fillPct);
        if (fillH > 0) {
          const waterGrad = ctx.createLinearGradient(0, cis.y - fillH, 0, cis.y);
          waterGrad.addColorStop(0, "#64dfdf");
          waterGrad.addColorStop(1, "#0077b6");
          ctx.fillStyle = waterGrad;
          ctx.fillRect(left + 4, cis.y - 4 - fillH, w - 8, fillH);
        }

        // Frame & rivets
        ctx.strokeStyle = full ? "#70e000" : "#56cfe1";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(left, top, w, h);

        // Brass intake lip
        ctx.fillStyle = "#c98549";
        ctx.fillRect(left - 6, cis.y - 26, 6, 12);
        ctx.fillRect(left + w, cis.y - 26, 6, 12);

        // Label & counter
        ctx.fillStyle = full ? "#b5ff7d" : "#e0f7ff";
        ctx.font = "700 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${cis.count}/${cis.quota}`, cis.x, top + h / 2 + 4);

        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.fillStyle = full ? "#9ef01a" : "#90e0ef";
        ctx.fillText(cis.label.toUpperCase(), cis.x, top - 7);
        ctx.restore();
      }
    }

    drawPumps(ctx, state) {
      for (const pump of state.pumps) {
        const cx = pump.x;
        const cy = pump.y - 22;
        const isNear = state.nearestPump && state.nearestPump.id === pump.id;
        const isHover = state.hoveredPump && state.hoveredPump.id === pump.id;

        ctx.save();

        // If pointing UP, draw the translucent helical lift shaft up to the upper tier!
        if (pump.dir === 0) {
          ctx.fillStyle = "rgba(72, 202, 228, 0.08)";
          ctx.fillRect(cx - 12, pump.y - 130 - 16, 24, 114);
          ctx.strokeStyle = "rgba(217, 155, 82, 0.5)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx - 12, pump.y - 130 - 16, 24, 114);

          // Animated spiral threads rising inside shaft
          ctx.strokeStyle = "rgba(255, 195, 110, 0.55)";
          ctx.lineWidth = 2;
          const phase = (state.time * 42) % 20;
          for (let sy = pump.y - 26 - phase; sy > pump.y - 140; sy -= 20) {
            ctx.beginPath();
            ctx.moveTo(cx - 10, sy + 6);
            ctx.lineTo(cx + 10, sy - 6);
            ctx.stroke();
          }
        }

        // Interaction aura
        if (isNear || isHover) {
          ctx.strokeStyle = isNear ? "#ffd166" : "rgba(255, 209, 102, 0.5)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 30 + Math.sin(state.time * 6) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Pedestal base
        ctx.fillStyle = "#4d311d";
        ctx.fillRect(cx - 16, pump.y - 8, 32, 8);

        // Rotating barrel + helix
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(pump.visualAngle);

        // Brass drum
        ctx.fillStyle = "#8a5226";
        ctx.strokeStyle = "#e0a458";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-18, -14, 36, 28, 6);
        ctx.fill();
        ctx.stroke();

        // Archimedes screw coils inside
        ctx.strokeStyle = "#ffd08a";
        ctx.lineWidth = 2.2;
        const spin = (state.time * 4) % 10;
        for (let sx = -12 + spin * 0.6; sx <= 10; sx += 7) {
          ctx.beginPath();
          ctx.moveTo(sx, -10);
          ctx.lineTo(sx + 4, 10);
          ctx.stroke();
        }

        // Output nozzle (+X in local rotated space)
        ctx.fillStyle = "#ff9f43";
        ctx.beginPath();
        ctx.moveTo(18, -7);
        ctx.lineTo(29, 0);
        ctx.lineTo(18, 7);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        // Node badge & direction arrow
        ctx.fillStyle = "#1b1412";
        ctx.strokeStyle = "#c98549";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - 21, pump.y + 3, 42, 16, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffdfba";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${pump.id} ${DIR_LABELS[pump.dir]}`, cx, pump.y + 14);

        if (isNear && state.status === "playing") {
          ctx.fillStyle = state.beat === 2 ? "#ff9e3d" : "#ffe6a7";
          ctx.font = "700 11px Segoe UI, sans-serif";
          const tag = state.beat === 2 ? "[E] ROTATE (⇄ FLIPS!)" : "[E] ROTATE";
          ctx.fillText(tag, cx, cy - 34);
        }

        ctx.restore();
      }
    }

    drawParcels(ctx, state) {
      for (const p of state.parcels) {
        ctx.save();
        // Outer cyan glow
        const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 16);
        glow.addColorStop(0, "rgba(130, 240, 255, 0.95)");
        glow.addColorStop(0.6, "rgba(35, 185, 245, 0.55)");
        glow.addColorStop(1, "rgba(35, 185, 245, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        ctx.fill();

        // Water parcel core
        ctx.fillStyle = "#3ec6ff";
        ctx.strokeStyle = "#b8f2ff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Specular droplet highlight
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(p.x - 3, p.y - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawDrafts(ctx, state) {
      for (const d of state.drafts) {
        ctx.save();
        if (d.type === "patrol") {
          // Faint sweep track indicator
          ctx.strokeStyle = "rgba(180, 95, 75, 0.18)";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(d.minX, d.y);
          ctx.lineTo(d.maxX, d.y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Swirling charcoal ash vortex
          const spin = state.time * 6;
          const aura = ctx.createRadialGradient(d.x, d.y, 3, d.x, d.y, d.radius + 10);
          aura.addColorStop(0, "rgba(45, 34, 34, 0.95)");
          aura.addColorStop(0.6, "rgba(145, 48, 32, 0.55)");
          aura.addColorStop(1, "rgba(30, 20, 20, 0)");
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius + 10, 0, Math.PI * 2);
          ctx.fill();

          // Dark swirling arcs & dying embers
          ctx.strokeStyle = "#ff5d3a";
          ctx.lineWidth = 2;
          for (let i = 0; i < 3; i++) {
            const a = spin + (i * Math.PI * 2) / 3;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius * 0.68, a, a + 1.2);
            ctx.stroke();
          }

          ctx.fillStyle = "#2b2220";
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.type === "flue") {
          // Periodic flue vent draft
          const left = d.x - d.width / 2;
          const top = d.y - d.height / 2;
          if (d.isActive) {
            ctx.fillStyle = "rgba(38, 28, 26, 0.85)";
            ctx.strokeStyle = "#ff5c39";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(left, top, d.width, d.height, 8);
            ctx.fill();
            ctx.stroke();

            // Wind streaks
            ctx.strokeStyle = "rgba(255, 110, 70, 0.7)";
            ctx.lineWidth = 2;
            const shift = (state.time * 240) % 32;
            for (let gx = left + 8 + shift; gx < left + d.width - 14; gx += 32) {
              ctx.beginPath();
              ctx.moveTo(gx, d.y - 8);
              ctx.lineTo(gx + 14, d.y - 8);
              ctx.moveTo(gx - 6, d.y + 8);
              ctx.lineTo(gx + 10, d.y + 8);
              ctx.stroke();
            }
          } else if (d.isTelegraph) {
            ctx.strokeStyle = `rgba(255, 130, 50, ${0.4 + 0.4 * Math.sin(state.time * 18)})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.strokeRect(left, top, d.width, d.height);
            ctx.setLineDash([]);
            ctx.fillStyle = "#ff9f59";
            ctx.font = "700 10px Segoe UI, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("DRAFT INCOMING!", d.x, top - 5);
          } else {
            ctx.strokeStyle = "rgba(130, 95, 85, 0.25)";
            ctx.lineWidth = 1;
            ctx.strokeRect(left, top, d.width, d.height);
          }

          // Flue grate icon at center
          ctx.fillStyle = d.isActive ? "#ff6b3d" : "#5e463e";
          ctx.fillRect(d.x - 10, d.y + d.height / 2 - 4, 20, 6);
        }
        ctx.restore();
      }
    }

    drawPlayer(ctx, state) {
      const pl = state.player;
      if (pl.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) {
        return; // Invulnerability blink
      }

      ctx.save();
      ctx.translate(pl.x, pl.y);

      // Shadow on platform
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      const walkBob = Math.abs(pl.vx) > 10 ? Math.sin(state.time * 16) * 2 : 0;

      // Boots / legs
      ctx.fillStyle = "#2b1d17";
      const stride = Math.abs(pl.vx) > 10 ? Math.sin(state.time * 16) * 5 : 0;
      ctx.fillRect(-7 + stride, -10, 6, 10);
      ctx.fillRect(1 - stride, -10, 6, 10);

      // Torso + leather blacksmith apron
      ctx.fillStyle = "#4f3b32";
      ctx.fillRect(-9, -28 + walkBob, 18, 19);
      ctx.fillStyle = "#9c5228";
      ctx.fillRect(-7, -25 + walkBob, 14, 16);

      // Wrench / tool in hand
      ctx.strokeStyle = "#c9d6df";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pl.facing * 8, -20 + walkBob);
      ctx.lineTo(pl.facing * 15, -26 + walkBob);
      ctx.stroke();

      // Head & brass goggles
      ctx.fillStyle = "#e8be9e";
      ctx.beginPath();
      ctx.arc(0, -34 + walkBob, 8, 0, Math.PI * 2);
      ctx.fill();

      // Cap
      ctx.fillStyle = "#36251e";
      ctx.beginPath();
      ctx.arc(0, -36 + walkBob, 8.5, Math.PI, Math.PI * 2);
      ctx.fill();

      // Goggles lens
      ctx.fillStyle = "#56cfe1";
      ctx.fillRect(pl.facing > 0 ? 1 : -6, -36 + walkBob, 5, 3);

      ctx.restore();
    }

    drawParticles(ctx, state) {
      for (const pt of state.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawHUD(ctx, state) {
      // Top HUD bar
      const hudGrad = ctx.createLinearGradient(0, 0, 0, 76);
      hudGrad.addColorStop(0, "#241a16");
      hudGrad.addColorStop(1, "#16100e");
      ctx.fillStyle = hudGrad;
      ctx.fillRect(0, 0, this.w, 76);

      ctx.strokeStyle = "#7a4f28";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 76);
      ctx.lineTo(this.w, 76);
      ctx.stroke();

      // Left: Level Title & Strategy Hint
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffd3a3";
      ctx.font = "700 15px Segoe UI, sans-serif";
      ctx.fillText(state.level.name, 16, 24);

      ctx.fillStyle = "#b8a08c";
      ctx.font = "400 12px Segoe UI, sans-serif";
      ctx.fillText(state.level.subtitle, 16, 44);

      ctx.fillStyle = "#ffb86c";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.fillText(`Hint: ${state.level.hint}`, 16, 63);

      // Center-Right: 3-Beat Bellows Reversal Gauge
      const gx = 655;
      ctx.fillStyle = "#291e1a";
      ctx.strokeStyle = state.beat === 2 ? "#ff8c38" : "#614126";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gx, 10, 178, 56, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = state.beat === 2 ? "#ffb366" : "#d9c2ae";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.fillText("3RD ACTIVATION REVERSAL", gx + 89, 25);

      for (let i = 0; i < 3; i++) {
        const px = gx + 34 + i * 55;
        const py = 45;
        const filled = i < state.beat;
        const nextIsThird = i === 2 && state.beat === 2;

        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.fillStyle = filled ? "#ff8c38" : nextIsThird ? "rgba(255, 115, 40, 0.25)" : "#191210";
        ctx.fill();
        ctx.strokeStyle = filled || nextIsThird ? "#ffba75" : "#5e4028";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = filled ? "#1b1008" : nextIsThird ? "#ffba75" : "#8c7462";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(i === 2 ? "3⇄" : `${i + 1}`, px, py + 4);
      }

      // Far Right: Cisterns, Shield, Lost, Time
      const rx = 848;
      ctx.fillStyle = "#291e1a";
      ctx.strokeStyle = "#614126";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(rx, 10, 256, 56, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      // Total Delivered
      const totalDelivered = state.cisterns.reduce((acc, c) => acc + Math.min(c.count, c.quota), 0);
      const totalQuota = state.cisterns.reduce((acc, c) => acc + c.quota, 0);
      ctx.fillStyle = "#72efdd";
      ctx.font = "700 12px Segoe UI, sans-serif";
      ctx.fillText(`Water: ${totalDelivered}/${totalQuota}`, rx + 12, 29);

      // Operator Hearth Shield
      let hearts = "";
      for (let i = 0; i < state.level.maxHp; i++) {
        hearts += i < state.hp ? "◆" : "◇";
      }
      ctx.fillStyle = state.hp <= 1 ? "#ff5c5c" : "#ff9f43";
      ctx.fillText(`Shield: ${hearts}`, rx + 128, 29);

      // Lost Parcels & Activations
      ctx.fillStyle = state.lostParcels >= state.level.maxLostParcels - 1 ? "#ff6b6b" : "#cdb8a6";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.fillText(`Lost: ${state.lostParcels}/${state.level.maxLostParcels}`, rx + 12, 52);

      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60).toString().padStart(2, "0");
      ctx.fillStyle = "#cdb8a6";
      ctx.fillText(`Turns: ${state.activations}  |  ${mins}:${secs}`, rx + 102, 52);
    }

    drawBanner(ctx, state) {
      if (state.bannerTimer <= 0 || !state.bannerText) return;
      const alpha = Math.min(1, state.bannerTimer / 0.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(22, 14, 11, 0.88)";
      ctx.strokeStyle = state.bannerColor || "#ff9e3d";
      ctx.lineWidth = 2;
      const bw = 480;
      const bx = (this.w - bw) / 2;
      ctx.beginPath();
      ctx.roundRect(bx, 88, bw, 34, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = state.bannerColor || "#ffd166";
      ctx.font = "700 14px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.bannerText, this.w / 2, 110);
      ctx.restore();
    }

    drawEndModal(ctx, state) {
      ctx.save();
      ctx.fillStyle = "rgba(10, 7, 6, 0.74)";
      ctx.fillRect(0, 76, this.w, this.h - 76);

      const mw = 480;
      const mh = 250;
      const mx = (this.w - mw) / 2;
      const my = (this.h - mh) / 2 + 20;

      ctx.fillStyle = "#211714";
      ctx.strokeStyle = state.status === "won" ? "#72efdd" : "#ff595e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      const isFinalWin = state.status === "won" && state.levelIndex === global.LEVELS.length - 1;

      ctx.fillStyle = state.status === "won" ? "#80ffdb" : "#ff758f";
      ctx.font = "800 26px Segoe UI, sans-serif";
      ctx.fillText(
        isFinalWin
          ? "MASTER OF THE HEARTH!"
          : state.status === "won"
          ? "CISTERNS FILLED!"
          : "FORGE QUENCHED!",
        this.w / 2,
        my + 52
      );

      ctx.fillStyle = "#e6d5c5";
      ctx.font = "500 14px Segoe UI, sans-serif";
      const reason =
        state.status === "won"
          ? isFinalWin
            ? "All 5 blacksmith bellows rooms conquered!"
            : `${state.level.name} cleared!`
          : state.loseReason || "Too many water parcels or shield lost.";
      ctx.fillText(reason, this.w / 2, my + 86);

      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60).toString().padStart(2, "0");
      ctx.fillStyle = "#ffb86c";
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.fillText(
        `Activations: ${state.activations} (Par ${state.level.parActivations})   •   Lost: ${state.lostParcels}   •   Time: ${mins}:${secs}`,
        this.w / 2,
        my + 122
      );

      // Action buttons drawn on canvas (click regions handled in game.js)
      if (state.status === "won" && !isFinalWin) {
        this.drawModalButton(ctx, mx + 52, my + 162, 175, 44, "Next Room [Enter]", "#237a57", "#80ffdb");
        this.drawModalButton(ctx, mx + 253, my + 162, 175, 44, "Replay [R]", "#4a3226", "#ffb86c");
      } else {
        this.drawModalButton(ctx, mx + 140, my + 162, 200, 44, "Instant Restart [R]", "#8c3b1e", "#ffd166");
      }

      ctx.restore();
    }

    drawModalButton(ctx, x, y, w, h, text, bg, border) {
      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff7ed";
      ctx.font = "700 14px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(text, x + w / 2, y + 27);
    }
  }

  global.ForgeRenderer = ForgeRenderer;
})(window);
