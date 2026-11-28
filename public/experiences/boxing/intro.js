(function (global) {
  'use strict';

  var PAL = {
    paper: '#e9ecdf',
    paperLight: '#f3f5ec',
    paperWarm: '#dfe3d2',
    ink: '#394c39',
    inkDeep: '#263526',
    inkDark: '#1c281c',
    cedar: '#986c50',
    cedarDark: '#6b4934',
    cedarLight: '#bf9578',
    bamboo: '#77826e',
    sage: '#8b9b85',
    sagePale: '#c4ceb9',
    cinnabar: '#b93a2c',
    ochre: '#c48f32',
    ochreLight: '#deb15a',
    ivory: '#f7f8f0'
  };

  var SCENE_DURATION = 12.0;
  var FADE_DURATION = 0.9;
  var STAMP_TIMES = [1.5, 3.8, 6.2, 8.4];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var u = clamp(t, 0, 1);
    return 1 - Math.pow(1 - u, 3);
  }

  function easeInOutQuad(t) {
    var u = clamp(t, 0, 1);
    return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }

  function EchoIntroRenderer() {
    this.bambooStalks = [
      { side: -1, xFrac: 0.028, width: 11, lean: 0.055, segs: 6, phase: 0.4, alpha: 0.78, scale: 1.05 },
      { side: -1, xFrac: 0.072, width: 7.5, lean: 0.09, segs: 5, phase: 1.9, alpha: 0.5, scale: 0.86 },
      { side: -1, xFrac: 0.115, width: 5.5, lean: 0.04, segs: 5, phase: 3.1, alpha: 0.3, scale: 0.72 },
      { side: 1, xFrac: 0.972, width: 11, lean: -0.055, segs: 6, phase: 1.1, alpha: 0.78, scale: 1.05 },
      { side: 1, xFrac: 0.928, width: 7.5, lean: -0.09, segs: 5, phase: 2.5, alpha: 0.5, scale: 0.86 },
      { side: 1, xFrac: 0.885, width: 5.5, lean: -0.04, segs: 5, phase: 4.0, alpha: 0.3, scale: 0.72 }
    ];

    // Deterministic drifting leaves for Scene 1 & Scene 3
    this.leaves = [];
    for (var i = 0; i < 18; i++) {
      this.leaves.push({
        xFrac: (i * 0.173) % 1,
        yFrac: 0.16 + ((i * 0.293) % 0.56),
        speed: 0.065 + (i % 5) * 0.018,
        size: 7 + (i % 4) * 2.5,
        phase: i * 1.13,
        rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 3) * 0.45)
      });
    }
  }

  EchoIntroRenderer.prototype.render = function (ctx, w, h, dpr, introState, paperCache, reducedMotion) {
    var st = introState || { elapsed: 0, stamps: ['暴力？', '戾气？', '失控？', '斗狠？'] };
    var elapsed = clamp(st.elapsed || 0, 0, 60);
    var reduced = !!reducedMotion;
    var sc = clamp(Math.min(w / 980, h / 680), 0.58, 1.24);
    var sceneIdx = Math.min(4, Math.floor(elapsed / SCENE_DURATION));
    var sceneSec = elapsed - sceneIdx * SCENE_DURATION;

    ctx.save();
    ctx.scale(dpr || 1, dpr || 1);

    // 1. Seamless Rice-Paper Base Shared With Main Gameplay
    this._drawPaperBase(ctx, w, h, paperCache);

    // 2. Smooth 0.9s Crossfade Between Adjacent Scenes
    if (sceneIdx > 0 && sceneSec < FADE_DURATION) {
      var mix = easeInOutQuad(sceneSec / FADE_DURATION);
      ctx.save();
      ctx.globalAlpha = 1 - mix;
      this._renderScene(ctx, w, h, sc, sceneIdx - 1, SCENE_DURATION, st, reduced);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = mix;
      this._renderScene(ctx, w, h, sc, sceneIdx, sceneSec, st, reduced);
      ctx.restore();
    } else {
      var openAlpha = (sceneIdx === 0 && sceneSec < FADE_DURATION) ? easeOutCubic(sceneSec / FADE_DURATION) : 1;
      ctx.save();
      ctx.globalAlpha = openAlpha;
      this._renderScene(ctx, w, h, sc, sceneIdx, sceneSec, st, reduced);
      ctx.restore();
    }

    ctx.restore();
  };

  EchoIntroRenderer.prototype._drawPaperBase = function (ctx, w, h, paperCache) {
    if (paperCache) {
      var pat = ctx.createPattern(paperCache, 'repeat');
      ctx.fillStyle = pat || PAL.paper;
    } else {
      ctx.fillStyle = PAL.paper;
    }
    ctx.fillRect(0, 0, w, h);

    var skyGrad = ctx.createRadialGradient(w * 0.5, h * 0.24, 24, w * 0.5, h * 0.44, Math.max(w, h) * 0.78);
    skyGrad.addColorStop(0, 'rgba(247, 248, 240, 0.7)');
    skyGrad.addColorStop(0.6, 'rgba(233, 236, 223, 0.1)');
    skyGrad.addColorStop(1, 'rgba(119, 130, 110, 0.16)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
  };

  EchoIntroRenderer.prototype._renderScene = function (ctx, w, h, sc, idx, sec, st, reduced) {
    if (idx === 0) {
      this._drawScene0Stereotype(ctx, w, h, sc, sec, st, reduced);
    } else if (idx === 1) {
      this._drawScene1Restraint(ctx, w, h, sc, sec, reduced);
    } else if (idx === 2) {
      this._drawScene2Cadence(ctx, w, h, sc, sec, reduced);
    } else if (idx === 3) {
      this._drawScene3Composure(ctx, w, h, sc, sec, reduced);
    } else {
      this._drawScene4Hollow(ctx, w, h, sc, sec, reduced);
    }
  };

  // ============================================================================
  // SCENE 0 (0-12s): THE STEREOTYPE — Storm Wash, Jagged Ink Fist & Red Stamps
  // ============================================================================
  EchoIntroRenderer.prototype._drawScene0Stereotype = function (ctx, w, h, sc, sec, st, reduced) {
    var cx = w * 0.5;
    var cy = h * 0.42;

    // Micro-tremor right after each vermilion seal slams (disabled in reducedMotion)
    var tremorX = 0;
    var tremorY = 0;
    if (!reduced) {
      for (var k = 0; k < STAMP_TIMES.length; k++) {
        var dtStamp = sec - STAMP_TIMES[k];
        if (dtStamp >= 0 && dtStamp < 0.24) {
          var mag = (1 - dtStamp / 0.24) * 6.5 * sc;
          tremorX += Math.sin(sec * 95 + k) * mag;
          tremorY += Math.cos(sec * 82 + k) * mag * 0.7;
        }
      }
    }

    ctx.save();
    ctx.translate(tremorX, tremorY);

    // Storm-tinted darker ink-wash vignette
    var stormGrad = ctx.createRadialGradient(cx, cy, 40 * sc, cx, cy, Math.max(w, h) * 0.7);
    stormGrad.addColorStop(0, 'rgba(119, 130, 110, 0.08)');
    stormGrad.addColorStop(0.6, 'rgba(38, 53, 38, 0.16)');
    stormGrad.addColorStop(1, 'rgba(28, 40, 28, 0.34)');
    ctx.fillStyle = stormGrad;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // Jagged chaotic ink-and-cinnabar slash lines
    var chaosPulse = reduced ? 0.55 : (0.5 + 0.5 * Math.sin(sec * 2.4));
    ctx.save();
    ctx.translate(cx, cy);
    for (var i = 0; i < 14; i++) {
      var ang = (i / 14) * Math.PI * 2 + (reduced ? 0 : Math.sin(sec * 0.9 + i) * 0.06);
      var rIn = (46 + (i % 3) * 18) * sc;
      var rOut = (145 + (i % 4) * 36 + chaosPulse * 14) * sc;
      var midA = ang + (i % 2 === 0 ? 0.12 : -0.12);
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(185, 58, 44, 0.42)' : 'rgba(38, 53, 38, 0.34)';
      ctx.lineWidth = (i % 3 === 0 ? 3.2 : 1.7) * sc;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
      ctx.lineTo(Math.cos(midA) * ((rIn + rOut) * 0.54), Math.sin(midA) * ((rIn + rOut) * 0.54));
      ctx.lineTo(Math.cos(ang - 0.04) * rOut, Math.sin(ang - 0.04) * rOut);
      ctx.stroke();
    }

    // Tangled dark-ink fist crashing blindly into fractured jagged arcs
    var lunge = reduced ? 0.72 : (0.55 + 0.45 * Math.sin(sec * 2.1 - 0.4));
    var fistX = lerp(-130 * sc, 18 * sc, easeOutCubic(lunge));
    var fistY = lerp(24 * sc, -6 * sc, easeOutCubic(lunge));

    // Tangled ink forearm mass
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 34 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-240 * sc, 64 * sc);
    ctx.quadraticCurveTo(-110 * sc, 36 * sc, fistX - 24 * sc, fistY + 6 * sc);
    ctx.stroke();

    // Scratchy angry ink brush wraps around arm
    ctx.strokeStyle = 'rgba(185, 58, 44, 0.5)';
    ctx.lineWidth = 2.4 * sc;
    for (var s = 0; s < 5; s++) {
      var sx = lerp(-180 * sc, fistX - 18 * sc, s / 4);
      ctx.beginPath();
      ctx.moveTo(sx - 12 * sc, fistY - 28 * sc + s * 6 * sc);
      ctx.lineTo(sx + 18 * sc, fistY + 34 * sc - s * 4 * sc);
      ctx.stroke();
    }

    // Heavy clenched silhouette fist
    ctx.fillStyle = PAL.inkDeep;
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 3 * sc;
    ctx.beginPath();
    ctx.ellipse(fistX, fistY, 50 * sc, 42 * sc, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Knuckle ridge & fractured cinnabar impact shards
    ctx.strokeStyle = 'rgba(233, 236, 223, 0.22)';
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.arc(fistX + 12 * sc, fistY - 6 * sc, 24 * sc, -0.9, 0.9);
    ctx.stroke();

    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 3.2 * sc;
    for (var f = -2; f <= 2; f++) {
      var fa = f * 0.42;
      var fr0 = 56 * sc;
      var fr1 = (88 + Math.abs(f) * 14 + lunge * 22) * sc;
      ctx.beginPath();
      ctx.moveTo(fistX + Math.cos(fa) * fr0, fistY + Math.sin(fa) * fr0);
      ctx.lineTo(fistX + Math.cos(fa + 0.08) * ((fr0 + fr1) * 0.52), fistY + Math.sin(fa + 0.08) * ((fr0 + fr1) * 0.52));
      ctx.lineTo(fistX + Math.cos(fa - 0.04) * fr1, fistY + Math.sin(fa - 0.04) * fr1);
      ctx.stroke();
    }
    ctx.restore();

    // 4 Vermilion Bias Stamp Seals slamming onto rice paper in rhythm
    var stamps = (st && Array.isArray(st.stamps) && st.stamps.length >= 4)
      ? st.stamps
      : ['VIOLENCE?', 'RAGE?', 'BRUTALITY?', 'CHAOS?'];
    var slots = [
      { x: w * 0.23, y: h * 0.26, rot: -0.14 },
      { x: w * 0.77, y: h * 0.25, rot: 0.12 },
      { x: w * 0.24, y: h * 0.58, rot: 0.09 },
      { x: w * 0.76, y: h * 0.57, rot: -0.11 }
    ];

    for (var m = 0; m < 4; m++) {
      var appear = clamp((sec - STAMP_TIMES[m]) / (reduced ? 0.35 : 0.18), 0, 1);
      if (appear <= 0) continue;
      this._drawBiasStamp(ctx, slots[m].x, slots[m].y, slots[m].rot, stamps[m], appear, sc, reduced);
    }

    ctx.restore();
  };

  EchoIntroRenderer.prototype._drawBiasStamp = function (ctx, x, y, rot, label, appear, sc, reduced) {
    var scale = reduced ? 1 : lerp(1.75, 1.0, easeOutCubic(appear));
    var alpha = clamp(appear * 1.1, 0, 0.92);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    ctx.font = '700 ' + Math.round(24 * sc) + 'px "Noto Serif SC", "Songti SC", Georgia, serif';
    var tw = ctx.measureText(label).width;
    var bw = Math.max(104 * sc, tw + 30 * sc);
    var bh = 46 * sc;

    // Slight paper stain behind seal
    ctx.fillStyle = 'rgba(185, 58, 44, 0.09)';
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);

    // Double woodblock seal frame
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 3.2 * sc;
    ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
    ctx.lineWidth = 1.1 * sc;
    ctx.strokeRect(-bw / 2 + 4 * sc, -bh / 2 + 4 * sc, bw - 8 * sc, bh - 8 * sc);

    ctx.fillStyle = PAL.cinnabar;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  };

  // ============================================================================
  // SCENE 1 (12-24s): RESTRAINT — Bamboo Wind Clears Chaos, High Guard & Enso
  // ============================================================================
  EchoIntroRenderer.prototype._drawScene1Restraint = function (ctx, w, h, sc, sec, reduced) {
    var cx = w * 0.5;
    var cy = h * 0.43;
    var windProg = clamp(sec / 4.2, 0, 1);
    var formReveal = easeOutCubic(clamp((sec - 1.2) / 2.6, 0, 1));
    var breath = reduced ? 0 : Math.sin((sec - 2.0) * 1.55);

    // 1. Dissolving ink-sage bamboo wind ribbons sweeping left -> right
    ctx.save();
    var windFade = 1 - clamp((sec - 3.0) / 3.5, 0, 0.65);
    ctx.globalAlpha = windFade * 0.52;
    for (var i = 0; i < 6; i++) {
      var wy = h * (0.18 + i * 0.1);
      var offset = reduced ? 0 : (sec * (165 + i * 24)) % (w + 340);
      var gx = -170 + offset;
      ctx.strokeStyle = i % 2 === 0 ? PAL.sage : PAL.bamboo;
      ctx.lineWidth = (2.4 - (i % 3) * 0.5) * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx - 150 * sc, wy);
      ctx.quadraticCurveTo(gx - 40 * sc, wy - 16 * sc, gx + 120 * sc, wy + 6 * sc);
      ctx.stroke();
    }
    ctx.restore();

    // Fading remnants of Scene 0 cinnabar fragments turning into drifting leaves
    if (windProg < 0.95) {
      ctx.save();
      ctx.globalAlpha = (1 - windProg) * 0.45;
      for (var d = 0; d < 8; d++) {
        var dx = w * (0.2 + d * 0.08) + windProg * 190 * sc;
        var dy = h * (0.24 + (d % 3) * 0.16) - windProg * 28 * sc;
        ctx.fillStyle = d % 2 === 0 ? PAL.cinnabar : PAL.ink;
        ctx.fillRect(dx, dy, 8 * sc * (1 - windProg * 0.5), 4 * sc);
      }
      ctx.restore();
    }

    this._drawDriftingLeaves(ctx, w, h, sc, sec, reduced, 0.58);

    // 2. Calligraphic Breathing Enso Circle framing the boxer
    var ensoDraw = easeOutCubic(clamp((sec - 1.6) / 3.0, 0, 1));
    var ensoR = (132 + breath * 10) * sc;
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle ochre breath aura on inhale/exhale
    ctx.strokeStyle = 'rgba(196, 143, 50, ' + (0.14 + (breath * 0.5 + 0.5) * 0.16) + ')';
    ctx.lineWidth = 2.0 * sc;
    ctx.beginPath();
    ctx.arc(0, 0, ensoR + 18 * sc, 0, Math.PI * 2 * ensoDraw);
    ctx.stroke();

    // Main ink brush Enso
    ctx.strokeStyle = 'rgba(57, 76, 57, 0.52)';
    ctx.lineWidth = 6.2 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, ensoR, -Math.PI * 0.62, -Math.PI * 0.62 + Math.PI * 1.84 * ensoDraw);
    ctx.stroke();
    ctx.restore();

    // 3. Serene Woodblock Boxer Silhouette Raising Disciplined High Guard
    ctx.save();
    ctx.translate(cx, cy + 16 * sc + (reduced ? 0 : breath * 3.5 * sc));
    ctx.globalAlpha = formReveal;

    // Ground ink oval
    ctx.fillStyle = 'rgba(38, 53, 38, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 108 * sc, 64 * sc, 11 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso martial vest (ink green + cedar sash, matching renderer.js)
    ctx.fillStyle = PAL.ink;
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.moveTo(-48 * sc, 96 * sc);
    ctx.quadraticCurveTo(-60 * sc, 34 * sc, -48 * sc, -18 * sc);
    ctx.lineTo(48 * sc, -18 * sc);
    ctx.quadraticCurveTo(60 * sc, 34 * sc, 48 * sc, 96 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cedar waist sash & crossed lapel
    ctx.strokeStyle = PAL.cedarLight;
    ctx.lineWidth = 3.5 * sc;
    ctx.beginPath();
    ctx.moveTo(-22 * sc, -16 * sc);
    ctx.lineTo(14 * sc, 46 * sc);
    ctx.moveTo(22 * sc, -16 * sc);
    ctx.lineTo(-4 * sc, 20 * sc);
    ctx.stroke();

    ctx.fillStyle = PAL.cedar;
    ctx.fillRect(-48 * sc, 72 * sc, 96 * sc, 12 * sc);

    // Neck & calm composed head
    ctx.fillStyle = '#d7cbb8';
    ctx.fillRect(-13 * sc, -34 * sc, 26 * sc, 18 * sc);
    ctx.fillStyle = '#e5dcc8';
    ctx.beginPath();
    ctx.ellipse(0, -60 * sc, 29 * sc, 35 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.2 * sc;
    ctx.stroke();

    // Ink hair & cedar headband
    ctx.fillStyle = PAL.inkDeep;
    ctx.beginPath();
    ctx.arc(0, -66 * sc, 29 * sc, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PAL.cedar;
    ctx.fillRect(-28 * sc, -74 * sc, 56 * sc, 8 * sc);

    // Calm focused eyes above guard
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 2.1 * sc;
    ctx.beginPath();
    ctx.moveTo(-16 * sc, -60 * sc); ctx.lineTo(-6 * sc, -60 * sc);
    ctx.moveTo(6 * sc, -60 * sc); ctx.lineTo(16 * sc, -60 * sc);
    ctx.stroke();

    // Raising Arms into Disciplined High Guard (guardLift 0 -> 1)
    var guardLift = easeOutCubic(clamp((sec - 2.0) / 2.2, 0, 1));
    var sides = [-1, 1];
    for (var sIdx = 0; sIdx < 2; sIdx++) {
      var side = sides[sIdx];
      var gx = side * lerp(58 * sc, 26 * sc, guardLift);
      var gy = lerp(16 * sc, -36 * sc, guardLift);

      // Forearm
      ctx.strokeStyle = PAL.inkDeep;
      ctx.lineWidth = 15 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 46 * sc, -6 * sc);
      ctx.quadraticCurveTo(side * 56 * sc, 28 * sc, gx, gy + 14 * sc);
      ctx.stroke();

      // Stitched cedar glove protecting cheekbones
      ctx.fillStyle = PAL.cedar;
      ctx.strokeStyle = PAL.inkDeep;
      ctx.lineWidth = 2.2 * sc;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 21 * sc, 24 * sc, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PAL.paperLight;
      ctx.fillRect(gx - 13 * sc, gy + 15 * sc, 26 * sc, 9 * sc);
      ctx.strokeRect(gx - 13 * sc, gy + 15 * sc, 26 * sc, 9 * sc);
    }

    // Disciplined center-line ochre guard arc
    if (guardLift > 0.65) {
      ctx.save();
      ctx.globalAlpha = ((guardLift - 0.65) / 0.35) * 0.7;
      ctx.strokeStyle = PAL.ochre;
      ctx.lineWidth = 3.2 * sc;
      ctx.beginPath();
      ctx.arc(0, -14 * sc, 64 * sc, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  // ============================================================================
  // SCENE 2 (24-36s): CADENCE — Swinging Speed Bag & Glowing Footwork Step-Prints
  // ============================================================================
  EchoIntroRenderer.prototype._drawScene2Cadence = function (ctx, w, h, sc, sec, reduced) {
    var cx = w * 0.5;
    var beatDur = 1.1;
    var beatIdx = Math.floor(sec / beatDur);
    var beatPhase = (sec % beatDur) / beatDur;

    // 1. Upper Half: Suspended Cedar Speed Bag + Concentric Ochre Beat Rings
    var boardY = h * 0.16;
    var pivotY = boardY + 13 * sc;
    var swingAngle = reduced ? 0.14 : Math.sin(sec * (Math.PI / beatDur)) * 0.36;
    var squash = reduced ? 0 : Math.max(0, 1 - beatPhase * 4.2) * 0.22;

    // Synchronized ochre & ink beat rings radiating from speed bag
    var ringY = pivotY + 84 * sc;
    for (var r = 0; r < 3; r++) {
      var rp = (beatPhase + r * 0.33) % 1;
      var rad = lerp(42 * sc, 185 * sc, easeOutCubic(rp));
      ctx.save();
      ctx.globalAlpha = (1 - rp) * (r === 0 ? 0.52 : 0.28);
      ctx.strokeStyle = r === 0 ? PAL.ochre : PAL.ink;
      ctx.lineWidth = (r === 0 ? 3.0 : 1.6) * sc * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.arc(cx, ringY, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Timber beams + Cedar rebound drum
    ctx.save();
    ctx.fillStyle = 'rgba(107, 73, 52, 0.72)';
    ctx.fillRect(cx - 38 * sc, 0, 6 * sc, boardY - 8 * sc);
    ctx.fillRect(cx + 32 * sc, 0, 6 * sc, boardY - 8 * sc);
    ctx.fillStyle = PAL.cedarDark;
    ctx.fillRect(cx - 76 * sc, boardY - 10 * sc, 152 * sc, 9 * sc);
    ctx.fillStyle = PAL.cedar;
    ctx.beginPath();
    ctx.ellipse(cx, boardY, 80 * sc, 10 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brass swivel
    ctx.fillStyle = PAL.ochre;
    ctx.beginPath();
    ctx.arc(cx, boardY + 10 * sc, 6 * sc, 0, Math.PI * 2);
    ctx.fill();

    // Teardrop leather speed bag
    ctx.translate(cx, pivotY);
    ctx.rotate(-swingAngle);
    ctx.scale(1 + squash * 0.3, 1 - squash * 0.22);

    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 4.2 * sc;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 18 * sc);
    ctx.stroke();

    var bGrad = ctx.createRadialGradient(-12 * sc, 62 * sc, 6 * sc, 0, 74 * sc, 52 * sc);
    bGrad.addColorStop(0, PAL.cedarLight);
    bGrad.addColorStop(0.55, PAL.cedar);
    bGrad.addColorStop(1, PAL.cedarDark);
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(0, 15 * sc);
    ctx.bezierCurveTo(32 * sc, 30 * sc, 46 * sc, 72 * sc, 33 * sc, 102 * sc);
    ctx.quadraticCurveTo(0, 124 * sc, -33 * sc, 102 * sc);
    ctx.bezierCurveTo(-46 * sc, 72 * sc, -32 * sc, 30 * sc, 0, 15 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.2 * sc;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(185, 58, 44, 0.56)';
    ctx.lineWidth = 1.6 * sc;
    ctx.beginPath();
    ctx.arc(0, 74 * sc, 13 * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. Subtle Ink Horizon Divider
    var floorY = h * 0.51;
    ctx.strokeStyle = 'rgba(57, 76, 57, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, floorY);
    ctx.lineTo(w * 0.86, floorY);
    ctx.stroke();

    // 3. Lower Half: Orthodox Boxing Footwork Step-Prints & Cedar Dashed Pivot Arcs
    var steps = [
      { x: cx - 190 * sc, y: h * 0.62, rot: -0.28, foot: 'L' },
      { x: cx - 115 * sc, y: h * 0.66, rot: 0.18, foot: 'R' },
      { x: cx - 22 * sc, y: h * 0.58, rot: -0.15, foot: 'L' },
      { x: cx + 62 * sc, y: h * 0.64, rot: 0.22, foot: 'R' },
      { x: cx + 152 * sc, y: h * 0.59, rot: -0.32, foot: 'L' },
      { x: cx + 215 * sc, y: h * 0.65, rot: 0.14, foot: 'R' }
    ];

    // Cedar dashed movement trajectory arcs connecting footprints
    ctx.save();
    ctx.strokeStyle = 'rgba(152, 108, 80, 0.55)';
    ctx.lineWidth = 2.0 * sc;
    ctx.setLineDash([7 * sc, 6 * sc]);
    ctx.beginPath();
    for (var s = 0; s < steps.length - 1; s++) {
      var a = steps[s];
      var b = steps[s + 1];
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) * 0.5, Math.min(a.y, b.y) - 24 * sc, b.x, b.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    var activeStep = reduced ? steps.length - 1 : (beatIdx % steps.length);
    for (var f = 0; f < steps.length; f++) {
      var stp = steps[f];
      var isCurrent = f === activeStep;
      var dist = (activeStep - f + steps.length) % steps.length;
      var glow = isCurrent ? 1 : (dist === 1 ? 0.52 : (dist === 2 ? 0.3 : 0.18));
      this._drawFootprint(ctx, stp.x, stp.y, stp.rot, stp.foot, glow, isCurrent ? beatPhase : 0, sc);
    }
  };

  EchoIntroRenderer.prototype._drawFootprint = function (ctx, x, y, rot, foot, glow, beatPhase, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Expanding ochre pivot ring on active step
    if (glow > 0.9) {
      var pr = lerp(16 * sc, 42 * sc, easeOutCubic(beatPhase));
      ctx.strokeStyle = PAL.ochre;
      ctx.globalAlpha = (1 - beatPhase) * 0.72;
      ctx.lineWidth = 2.4 * sc;
      ctx.beginPath();
      ctx.arc(0, -10 * sc, pr, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 0.2 + glow * 0.76;
    ctx.fillStyle = glow > 0.9 ? PAL.inkDeep : PAL.ink;
    ctx.strokeStyle = glow > 0.9 ? PAL.ochre : 'rgba(57, 76, 57, 0.4)';
    ctx.lineWidth = 1.6 * sc;

    // Forefoot ball sole
    var flip = foot === 'R' ? 1 : -1;
    ctx.beginPath();
    ctx.ellipse(flip * 2 * sc, -11 * sc, 11 * sc, 16 * sc, flip * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Heel print
    ctx.beginPath();
    ctx.ellipse(-flip * 1 * sc, 14 * sc, 8.5 * sc, 10.5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // ============================================================================
  // SCENE 3 (36-48s): COMPOSURE — Poised Straight Cross & Tranquil Valley Waves
  // ============================================================================
  EchoIntroRenderer.prototype._drawScene3Composure = function (ctx, w, h, sc, sec, reduced) {
    var horizon = h * 0.62;

    // Misty valley ridge backdrop warming & brightening toward the right
    this._drawValleyRidges(ctx, w, h, sec, reduced, 0.85);
    this._drawBambooMargins(ctx, w, h, sec, reduced, 0.45 + Math.sin(sec * 0.8) * 0.2);

    // Left-side tangled anxiety knots untangling and fading as punch extends
    var release = easeOutCubic(clamp((sec - 2.4) / 2.2, 0, 1));
    if (release < 0.98) {
      ctx.save();
      ctx.globalAlpha = (1 - release) * 0.42;
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 2.0 * sc;
      for (var k = 0; k < 6; k++) {
        var kx = w * 0.17 + Math.cos(k * 1.4) * 38 * sc - release * 24 * sc;
        var ky = h * 0.38 + Math.sin(k * 2.1) * 46 * sc;
        ctx.beginPath();
        ctx.arc(kx, ky, (22 + k * 7) * sc, k, k + Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Three-quarter poised woodblock boxer throwing one crisp straight cross
    var bx = w * 0.34;
    var by = h * 0.46;
    var punchExt = reduced ? 1 : easeOutCubic(clamp((sec - 2.2) / 1.5, 0, 1));
    var fistX = bx + lerp(28 * sc, 132 * sc, punchExt);
    var fistY = by - 16 * sc;

    // Tranquil concentric valley echo waves expanding smoothly from the fist
    if (punchExt > 0.45) {
      var waveSec = Math.max(0, sec - 3.0);
      for (var wv = 0; wv < 5; wv++) {
        var age = reduced ? (0.2 + wv * 0.18) : ((waveSec * 0.34 + wv * 0.2) % 1);
        var rad = lerp(24 * sc, Math.max(w * 0.62, 420 * sc), easeOutCubic(age));
        ctx.save();
        ctx.globalAlpha = (1 - age) * (wv % 2 === 0 ? 0.5 : 0.32);
        ctx.strokeStyle = wv === 0 ? PAL.ochre : (wv % 2 === 1 ? PAL.cedar : PAL.ink);
        ctx.lineWidth = (wv === 0 ? 3.2 : 2.0) * sc * (1 - age * 0.5);
        ctx.beginPath();
        ctx.arc(fistX + 14 * sc, fistY, rad, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Boxer silhouette (side/three-quarter martial poise)
    ctx.save();
    ctx.translate(bx, by);

    // Shadow
    ctx.fillStyle = 'rgba(38, 53, 38, 0.18)';
    ctx.beginPath();
    ctx.ellipse(8 * sc, 126 * sc, 78 * sc, 13 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grounded orthodox boxing stance legs
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 20 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12 * sc, 48 * sc);
    ctx.lineTo(-42 * sc, 118 * sc);
    ctx.moveTo(18 * sc, 48 * sc);
    ctx.lineTo(54 * sc, 116 * sc);
    ctx.stroke();

    // Torso rotating smoothly into the cross
    ctx.fillStyle = PAL.ink;
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.moveTo(-36 * sc, 54 * sc);
    ctx.quadraticCurveTo(-44 * sc, 6 * sc, -26 * sc + punchExt * 10 * sc, -36 * sc);
    ctx.lineTo(30 * sc + punchExt * 14 * sc, -34 * sc);
    ctx.quadraticCurveTo(44 * sc, 12 * sc, 34 * sc, 54 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cedar sash & flowing headband tails
    ctx.fillStyle = PAL.cedar;
    ctx.fillRect(-36 * sc, 38 * sc, 70 * sc, 12 * sc);

    var tailSway = reduced ? 0 : Math.sin(sec * 3.8) * 7 * sc;
    ctx.strokeStyle = PAL.cedar;
    ctx.lineWidth = 5 * sc;
    ctx.beginPath();
    ctx.moveTo(-22 * sc, -70 * sc);
    ctx.quadraticCurveTo(-56 * sc, -66 * sc + tailSway, -80 * sc, -48 * sc + tailSway);
    ctx.stroke();

    // Profile head
    ctx.fillStyle = '#e5dcc8';
    ctx.beginPath();
    ctx.ellipse(6 * sc + punchExt * 8 * sc, -64 * sc, 25 * sc, 31 * sc, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.2 * sc;
    ctx.stroke();
    ctx.fillStyle = PAL.inkDeep;
    ctx.beginPath();
    ctx.arc(4 * sc + punchExt * 8 * sc, -70 * sc, 25 * sc, Math.PI * 0.95, Math.PI * 1.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PAL.cedar;
    ctx.fillRect(-19 * sc + punchExt * 8 * sc, -78 * sc, 48 * sc, 7 * sc);

    // Lead guard hand protecting chin
    ctx.fillStyle = PAL.cedarDark;
    ctx.beginPath();
    ctx.ellipse(26 * sc, -36 * sc, 16 * sc, 18 * sc, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Extending rear straight cross arm & cedar leather glove
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 15 * sc;
    ctx.beginPath();
    ctx.moveTo(-6 * sc + punchExt * 10 * sc, -20 * sc);
    ctx.lineTo(fistX - bx - 10 * sc, fistY - by);
    ctx.stroke();

    ctx.fillStyle = PAL.cedar;
    ctx.beginPath();
    ctx.ellipse(fistX - bx, fistY - by, 23 * sc, 18 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.2 * sc;
    ctx.stroke();

    ctx.restore();

    // Open sunlit rice-paper air wash & floating bamboo leaves on the right
    var airGrad = ctx.createRadialGradient(w * 0.78, horizon - h * 0.22, 20, w * 0.78, horizon - h * 0.16, w * 0.42);
    airGrad.addColorStop(0, 'rgba(247, 248, 240, ' + (0.28 + release * 0.35) + ')');
    airGrad.addColorStop(1, 'rgba(247, 248, 240, 0)');
    ctx.fillStyle = airGrad;
    ctx.fillRect(0, 0, w, h);

    this._drawDriftingLeaves(ctx, w, h, sc, sec + 4.2, reduced, 0.4 + release * 0.35);
  };

  // ============================================================================
  // SCENE 4 (48-60s): ENTER THE HOLLOW — Exact Echo Hollow Ring & Rising Guard
  // ============================================================================
  EchoIntroRenderer.prototype._drawScene4Hollow = function (ctx, w, h, sc, sec, reduced) {
    var glide = reduced ? 1 : easeOutCubic(clamp(sec / 7.5, 0, 1));
    var zoom = lerp(1.06, 1.0, glide);
    var sunRise = easeOutCubic(clamp(sec / 5.0, 0, 1));

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(zoom, zoom);
    ctx.translate(-w * 0.5, -h * 0.5);

    // 1. Rising warm ochre sun-disc matching renderer.js (w*0.5, h*0.31)
    var discR = Math.min(w, h) * 0.11;
    var sunY = lerp(h * 0.42, h * 0.31, sunRise);
    ctx.save();
    var sunGrad = ctx.createRadialGradient(w * 0.5, sunY, discR * 0.15, w * 0.5, sunY, discR * 1.8);
    sunGrad.addColorStop(0, 'rgba(196, 143, 50, 0.26)');
    sunGrad.addColorStop(0.55, 'rgba(243, 245, 236, 0.55)');
    sunGrad.addColorStop(1, 'rgba(243, 245, 236, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.5, sunY, discR * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(243, 245, 236, 0.62)';
    ctx.beginPath();
    ctx.arc(w * 0.5, sunY, discR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 143, 50, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // 2. Exact Valley Ridges, Mist & Bamboo Margins matching renderer.js
    this._drawValleyRidges(ctx, w, h, sec, reduced, 1.0);
    this._drawBambooMargins(ctx, w, h, sec, reduced, 0);

    // 3. Exact Cedar Ring Deck, Inscribed Floor Ellipse, Corner Posts & 3 Ropes
    var matTopY = h * 0.68;
    var matBotY = h + 10;
    var deckGrad = ctx.createLinearGradient(0, matTopY, 0, matBotY);
    deckGrad.addColorStop(0, 'rgba(223, 227, 210, 0.55)');
    deckGrad.addColorStop(0.45, 'rgba(214, 218, 198, 0.78)');
    deckGrad.addColorStop(1, 'rgba(182, 189, 168, 0.85)');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, matTopY);
    ctx.lineTo(w * 0.92, matTopY);
    ctx.lineTo(w + 40, matBotY);
    ctx.lineTo(-40, matBotY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(57, 76, 57, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, matTopY);
    ctx.lineTo(w * 0.94, matTopY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(152, 108, 80, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.77, w * 0.24, h * 0.055, 0, 0, Math.PI * 2);
    ctx.stroke();

    var postLX = w * 0.14;
    var postRX = w * 0.86;
    var postTop = h * 0.45;
    var postBot = matTopY + 12;
    var posts = [postLX, postRX];
    for (var p = 0; p < 2; p++) {
      var px = posts[p];
      ctx.fillStyle = PAL.cedar;
      ctx.fillRect(px - 6 * sc, postTop, 12 * sc, postBot - postTop);
      ctx.fillStyle = PAL.cedarDark;
      ctx.fillRect(px + 2 * sc, postTop, 4 * sc, postBot - postTop);
      ctx.fillStyle = PAL.inkDeep;
      ctx.fillRect(px - 8 * sc, postTop - 4 * sc, 16 * sc, 5 * sc);
    }
    var ropeYs = [
      postTop + (postBot - postTop) * 0.18,
      postTop + (postBot - postTop) * 0.48,
      postTop + (postBot - postTop) * 0.78
    ];
    for (var r = 0; r < 3; r++) {
      ctx.strokeStyle = r === 0 ? 'rgba(152, 108, 80, 0.5)' : 'rgba(57, 76, 57, 0.34)';
      ctx.lineWidth = (r === 0 ? 2.4 : 1.7) * sc;
      ctx.beginPath();
      ctx.moveTo(postLX, ropeYs[r]);
      ctx.quadraticCurveTo(w * 0.5, ropeYs[r] + 5 * sc, postRX, ropeYs[r]);
      ctx.stroke();
    }

    // 4. Calm Breathing Enso Bridging Directly Into CALIB
    var ensoFade = easeOutCubic(clamp((sec - 6.0) / 3.5, 0, 1));
    if (ensoFade > 0.01) {
      ctx.save();
      ctx.globalAlpha = ensoFade;
      ctx.strokeStyle = 'rgba(57, 76, 57, 0.22)';
      ctx.lineWidth = 4.2 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.47, 68 * sc, -Math.PI * 0.4, Math.PI * 1.38);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(152, 108, 80, 0.2)';
      ctx.lineWidth = 1.6 * sc;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.47, 84 * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Woodblock Echo Sparrer Fading In Calmly, Raising Guard, Then Dissolving Into CALIB
    var sparrerIn = easeOutCubic(clamp((sec - 1.4) / 2.6, 0, 1));
    var sparrerOut = 1 - easeInOutQuad(clamp((sec - 9.8) / 2.0, 0, 1));
    var guardRaise = easeOutCubic(clamp((sec - 4.0) / 2.2, 0, 1));
    if (sparrerIn * sparrerOut > 0.01) {
      this._drawRespectfulSparrer(ctx, w * 0.5, h * 0.46, sc, sec, sparrerIn * sparrerOut, guardRaise, reduced);
    }

    // 6. Final Concentric Echo Ripple Across Valley
    if (sec > 5.8) {
      var rp = clamp((sec - 5.8) / 5.4, 0, 1);
      ctx.save();
      ctx.globalAlpha = (1 - rp) * 0.5;
      ctx.strokeStyle = PAL.ochre;
      ctx.lineWidth = 3.0 * sc * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.47, lerp(36 * sc, Math.min(w, h) * 0.52, easeOutCubic(rp)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  EchoIntroRenderer.prototype._drawRespectfulSparrer = function (ctx, x, y, sc, sec, alpha, guardRaise, reduced) {
    var bob = reduced ? 0 : Math.sin(sec * 2.4) * 3.5 * sc;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.globalAlpha = alpha;

    // Ground shadow
    ctx.fillStyle = 'rgba(38, 53, 38, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 170 * sc, 72 * sc, 13 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Minimal woodblock stance silhouette (trunks + legs)
    ctx.fillStyle = '#253525';
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 2.0 * sc;
    ctx.beginPath();
    ctx.moveTo(-48 * sc, 56 * sc);
    ctx.lineTo(48 * sc, 56 * sc);
    ctx.lineTo(54 * sc, 110 * sc);
    ctx.lineTo(10 * sc, 112 * sc);
    ctx.lineTo(0, 92 * sc);
    ctx.lineTo(-10 * sc, 112 * sc);
    ctx.lineTo(-54 * sc, 110 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 14 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28 * sc, 110 * sc); ctx.lineTo(-42 * sc, 164 * sc);
    ctx.moveTo(28 * sc, 110 * sc); ctx.lineTo(42 * sc, 160 * sc);
    ctx.stroke();

    // Torso vest
    ctx.fillStyle = PAL.ink;
    ctx.strokeStyle = PAL.inkDeep;
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    ctx.moveTo(-48 * sc, 60 * sc);
    ctx.quadraticCurveTo(-60 * sc, 16 * sc, -48 * sc, -26 * sc);
    ctx.lineTo(48 * sc, -26 * sc);
    ctx.quadraticCurveTo(60 * sc, 16 * sc, 48 * sc, 60 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.cedar;
    ctx.fillRect(-48 * sc, 48 * sc, 96 * sc, 12 * sc);

    // Head & headband
    ctx.fillStyle = '#e5dcc8';
    ctx.beginPath();
    ctx.ellipse(0, -66 * sc, 30 * sc, 36 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.inkDeep;
    ctx.beginPath();
    ctx.arc(0, -73 * sc, 30 * sc, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PAL.cedar;
    ctx.fillRect(-29 * sc, -81 * sc, 58 * sc, 8 * sc);

    // Raising respectful guard gloves
    var sides = [-1, 1];
    for (var i = 0; i < 2; i++) {
      var sd = sides[i];
      var gx = sd * lerp(60 * sc, 42 * sc, guardRaise);
      var gy = lerp(24 * sc, -18 * sc, guardRaise);
      ctx.strokeStyle = PAL.inkDeep;
      ctx.lineWidth = 14 * sc;
      ctx.beginPath();
      ctx.moveTo(sd * 46 * sc, -12 * sc);
      ctx.quadraticCurveTo(sd * 62 * sc, 18 * sc, gx, gy + 10 * sc);
      ctx.stroke();

      ctx.fillStyle = PAL.cedar;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 20 * sc, 22 * sc, sd * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.inkDeep;
      ctx.lineWidth = 2.0 * sc;
      ctx.stroke();
    }

    ctx.restore();
  };

  // ============================================================================
  // SHARED INK-WASH VALLEY, BAMBOO & DRIFTING LEAF HELPERS
  // ============================================================================
  EchoIntroRenderer.prototype._drawValleyRidges = function (ctx, w, h, t, reduced, alphaScale) {
    var horizon = h * 0.62;
    var ridges = [
      { yBase: horizon - h * 0.14, amp: h * 0.095, freq: 0.0031, phase: 0.6, colTop: 'rgba(139, 155, 133, 0.22)' },
      { yBase: horizon - h * 0.075, amp: h * 0.075, freq: 0.0044, phase: 2.3, colTop: 'rgba(119, 130, 110, 0.25)' },
      { yBase: horizon - h * 0.01, amp: h * 0.048, freq: 0.006, phase: 4.1, colTop: 'rgba(57, 76, 57, 0.16)' }
    ];

    ctx.save();
    ctx.globalAlpha = alphaScale || 1;
    for (var r = 0; r < ridges.length; r++) {
      var rg = ridges[r];
      var grad = ctx.createLinearGradient(0, rg.yBase - rg.amp, 0, horizon + h * 0.18);
      grad.addColorStop(0, rg.colTop);
      grad.addColorStop(1, 'rgba(233, 236, 223, 0.02)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-40, h);
      for (var x = -40; x <= w + 40; x += 28) {
        var nx = x * rg.freq + rg.phase;
        var y = rg.yBase - Math.sin(nx) * rg.amp * 0.62 - Math.cos(nx * 1.9 + r) * rg.amp * 0.38;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w + 40, h);
      ctx.closePath();
      ctx.fill();
    }

    for (var m = 0; m < 3; m++) {
      var drift = reduced ? 0 : Math.sin(t * (0.22 + m * 0.07) + m * 2.1) * 32;
      var my = horizon - h * 0.04 + m * h * 0.065;
      var mg = ctx.createLinearGradient(0, my - 26, 0, my + 26);
      mg.addColorStop(0, 'rgba(243, 245, 236, 0)');
      mg.addColorStop(0.5, 'rgba(243, 245, 236, ' + (0.34 - m * 0.06) + ')');
      mg.addColorStop(1, 'rgba(243, 245, 236, 0)');
      ctx.fillStyle = mg;
      ctx.fillRect(-40 + drift, my - 26, w + 80, 52);
    }
    ctx.restore();
  };

  EchoIntroRenderer.prototype._drawBambooMargins = function (ctx, w, h, t, reduced, gust) {
    for (var i = 0; i < this.bambooStalks.length; i++) {
      var b = this.bambooStalks[i];
      var baseX = w * b.xFrac;
      var baseY = h + 18;
      var sway = reduced ? 0 : (Math.sin(t * 1.15 + b.phase) * 0.036 + (gust || 0) * 0.075);
      var totalLean = b.lean + sway;
      var segLen = (h * 0.195) * b.scale;

      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = PAL.ink;
      ctx.fillStyle = PAL.ink;
      ctx.lineCap = 'round';

      var px = baseX;
      var py = baseY;
      for (var s = 0; s < b.segs; s++) {
        var frac = (s + 1) / b.segs;
        var ang = -Math.PI / 2 + totalLean * (0.45 + frac * 1.35);
        var nx = px + Math.cos(ang) * segLen;
        var ny = py + Math.sin(ang) * segLen;
        var segW = Math.max(2, b.width * (1 - frac * 0.42));

        ctx.lineWidth = segW;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(nx - segW * 0.65, ny + 1);
        ctx.lineTo(nx + segW * 0.65, ny - 1);
        ctx.stroke();

        if (s >= 1) {
          var dir = -b.side;
          var count = s % 2 === 0 ? 3 : 2;
          for (var k = 0; k < count; k++) {
            var a = (dir > 0 ? -0.35 : Math.PI + 0.35) + (k - 1) * 0.34 * dir + sway * 1.4;
            var len = (26 + k * 7) * b.scale;
            var wid = 4.2 * b.scale;
            ctx.save();
            ctx.translate(nx, ny);
            ctx.rotate(a);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(len * 0.42, -wid, len, 0);
            ctx.quadraticCurveTo(len * 0.42, wid, 0, 0);
            ctx.fill();
            ctx.restore();
          }
        }
        px = nx;
        py = ny;
      }
      ctx.restore();
    }
  };

  EchoIntroRenderer.prototype._drawDriftingLeaves = function (ctx, w, h, sc, sec, reduced, alpha) {
    ctx.save();
    ctx.fillStyle = PAL.ink;
    for (var i = 0; i < this.leaves.length; i++) {
      var lf = this.leaves[i];
      var fx = reduced ? lf.xFrac : ((lf.xFrac + sec * lf.speed) % 1.14) - 0.07;
      var fy = lf.yFrac + (reduced ? 0 : Math.sin(sec * 1.4 + lf.phase) * 0.03);
      var rot = lf.phase + (reduced ? 0 : sec * lf.rotSpeed);
      var len = lf.size * 2.1 * sc;
      var wid = lf.size * 0.48 * sc;

      ctx.save();
      ctx.globalAlpha = (alpha || 0.55) * (0.45 + (i % 3) * 0.22);
      ctx.translate(fx * w, fy * h);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
      ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  global.EchoIntroRenderer = EchoIntroRenderer;
})(window);
