// Pippo the Sprout: a round seed with two leaves and a soft glow (brand "Sprout", docs/brand.md).
// Original artwork, drawn in code. The leaves and the glow show Pippo's mood so a child who
// can't read still sees what Pippo is doing:
//   idle       not started yet: sleepy grey seed, leaves down
//   resting    waiting for its name: sage, eyes closed, leaves droop, a little "z", faint glow
//   listening  green, big eyes, leaves perked up, glow
//   hearing    a child is talking: leaves perk higher and bounce with the voice, glow pulses
//   thinking   sunflower yellow, eyes look up, leaves twirl, three dots
//   speaking   sky blue, mouth moves with the voice, leaves sway
"use strict";

window.BuddyMascot = (function () {
  const LEAF = "#3FB36B", LEAF_DEEP = "#2A8A4E", INK = "#2E2A26", CHEEK = "#FFB088";
  const BODY = { idle: "#CFC8B5", resting: "#A9C9A4", listening: "#3FB36B", hearing: "#3FB36B",
                 thinking: "#FFC23C", speaking: "#55AEEA" };
  const GLOW = { idle: 0, resting: 0.12, listening: 0.32, hearing: 0.42, thinking: 0.26, speaking: 0.34 };
  // leaf angle from upright (radians, each side mirrored) and size
  function leafPose(state, t, level) {
    switch (state) {
      case "resting": return [1.05 + 0.05 * Math.sin(t * 1.2), 0.95];
      case "idle": return [1.15, 0.9];
      case "listening": return [0.38 + 0.05 * Math.sin(t * 2.2), 1.18];
      case "hearing": return [0.25 - level * 0.25 + 0.04 * Math.sin(t * 9), 1.25];
      case "thinking": return [0.5 + 0.45 * Math.sin(t * 3.2), 1.1];
      case "speaking": return [0.6 + 0.25 * Math.sin(t * 5) + level * 0.2, 1.15];
      default: return [0.6, 1];
    }
  }

  function leaf(ctx, x, y, ang, side, size, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(side * ang);
    ctx.scale(side * size, size);
    const L = r * 0.62, W = r * 0.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(W * 0.2, -L * 0.45, W * 1.4, -L * 0.85, W * 0.9, -L);
    ctx.bezierCurveTo(W * 0.2, -L * 0.75, -W * 0.15, -L * 0.4, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = r * 0.035;
    ctx.strokeStyle = LEAF_DEEP;
    ctx.stroke();
    ctx.beginPath();  // the vein
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(W * 0.5, -L * 0.5, W * 0.85, -L * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  // draw Pippo centred in a w x h box; level 0..1 = loudness of whoever is talking
  function draw(ctx, w, h, state, level, t, feeling) {
    const cx = w / 2, cy = h * 0.58, r = Math.min(w, h) * 0.3;
    ctx.clearRect(0, 0, w, h);
    const breathe = state === "resting" || state === "idle" ? 1 + 0.03 * Math.sin(t * 1.3) : 1;
    const squash = state === "speaking" ? level * 0.06 : state === "hearing" ? level * 0.04 : 0;
    const rx = r * 1.04 * breathe * (1 + squash), ry = r * breathe * (1 - squash);
    const body = BODY[state] || BODY.listening;

    // glow (from the Starlight direction): brighter when Pippo listens, pulses with a voice
    const g0 = GLOW[state] || 0;
    if (g0) {
      const gr = r * (1.55 + level * 0.45 + 0.05 * Math.sin(t * 2));
      const g = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, gr);
      g.addColorStop(0, hexA(body, g0));
      g.addColorStop(1, hexA(body, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, gr, 0, Math.PI * 2); ctx.fill();
    }
    // stem + leaves
    const [ang, size] = leafPose(state, t, level);
    const top = cy - ry + r * 0.05, stemTop = top - r * 0.18;
    ctx.lineCap = "round";
    ctx.strokeStyle = LEAF_DEEP; ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.moveTo(cx, top + r * 0.05); ctx.lineTo(cx, stemTop); ctx.stroke();
    const leafColor = state === "resting" || state === "idle" ? "#7FB38A" : LEAF;
    leaf(ctx, cx, stemTop, ang, -1, size, r, leafColor);
    leaf(ctx, cx, stemTop, ang, 1, size, r, leafColor);
    // the seed
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = r * 0.04; ctx.strokeStyle = hexA(INK, 0.12); ctx.stroke();
    ctx.beginPath();  // shine
    ctx.ellipse(cx - r * 0.42, cy - r * 0.48, r * 0.24, r * 0.13, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fill();
    face(ctx, cx, cy + r * 0.04, r, state, level, t, feeling);
  }

  // While Pippo speaks, the face shows the sentence's mood (the shared rule voice_moods):
  // joyful / excited happy eyes, playful a wink, tender soft eyes, sad worried brows, laugh both.
  function face(ctx, cx, cy, r, state, level, t, feeling) {
    const mood = state === "speaking" ? (feeling || "everyday") : "everyday";
    const happy = mood === "joyful" || mood === "excited" || mood === "laugh";
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = "round";
    const ex = r * 0.34, ey = cy - r * 0.12;
    for (const s of [-1, 1]) {  // cheeks
      ctx.beginPath(); ctx.ellipse(cx + s * r * 0.58, cy + r * 0.12, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
      ctx.fillStyle = hexA(CHEEK, 0.55); ctx.fill();
    }
    ctx.fillStyle = INK;
    const closed = state === "resting";
    const blink = !closed && (t % 4.2) < 0.13;
    for (const s of [-1, 1]) {
      const x = cx + s * ex + (state === "thinking" ? r * 0.06 : 0), y = ey - (state === "thinking" ? r * 0.07 : 0);
      if (happy || (mood === "playful" && s === 1)) {  // ^ ^ (or a wink)
        ctx.lineWidth = r * 0.06;
        ctx.beginPath(); ctx.arc(x, y + r * 0.04, r * 0.1, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
        continue;
      }
      if (mood === "tender") {  // soft, half-closed
        ctx.lineWidth = r * 0.06;
        ctx.beginPath(); ctx.arc(x, y - r * 0.03, r * 0.09, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
        continue;
      }
      if (mood === "sad") {  // a worried brow over each eye
        ctx.lineWidth = r * 0.045;
        ctx.beginPath(); ctx.moveTo(x - s * r * 0.11, y - r * 0.15); ctx.lineTo(x + s * r * 0.07, y - r * 0.21); ctx.stroke();
      }
      if (closed || state === "idle" || blink) {
        ctx.lineWidth = r * 0.06;
        ctx.beginPath();
        if (closed || blink) ctx.arc(x, y - r * 0.05, r * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
        else { ctx.moveTo(x - r * 0.1, y); ctx.lineTo(x + r * 0.1, y); }  // idle: sleepy half-open
        ctx.stroke();
      } else {
        const er = (state === "listening" || state === "hearing") ? r * 0.12 : r * 0.105;
        ctx.beginPath(); ctx.ellipse(x, y, er * 0.82, er, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + er * 0.28, y - er * 0.38, er * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff"; ctx.fill(); ctx.fillStyle = INK;
      }
    }
    ctx.lineWidth = r * 0.06;
    if (mood === "laugh") {  // a big open laugh
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.27, r * 0.2, r * (0.14 + level * 0.1), 0, 0, Math.PI); ctx.fill();
    } else if (state === "speaking" && level > 0.04) {
      const open = r * (0.06 + level * 0.22);
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.27, r * 0.17, open, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.27 + open * 0.45, r * 0.09, open * 0.35, 0, 0, Math.PI * 2);
      ctx.fillStyle = CHEEK; ctx.fill(); ctx.fillStyle = INK;
    } else if (state === "thinking") {
      ctx.beginPath(); ctx.moveTo(cx - r * 0.1, cy + r * 0.27); ctx.lineTo(cx + r * 0.12, cy + r * 0.25); ctx.stroke();
      for (let i = 0; i < 3; i++) {  // thinking dots
        const a = 0.35 + 0.35 * Math.max(0, Math.sin(t * 4 - i * 0.8));
        ctx.beginPath(); ctx.arc(cx + r * (0.78 + i * 0.22), cy - r * (0.85 + i * 0.2), r * (0.055 + i * 0.025), 0, Math.PI * 2);
        ctx.fillStyle = hexA(INK, a); ctx.fill();
      }
      ctx.fillStyle = INK;
    } else {
      const wide = state === "listening" || state === "hearing" ? 0.22 : 0.16;
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * wide, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    }
    if (state === "resting") {  // a little "z" floating up
      const zt = (t * 0.55) % 1;
      ctx.globalAlpha = 1 - zt;
      ctx.font = `800 ${Math.round(r * 0.36)}px "Baloo 2", sans-serif`;
      ctx.fillStyle = "#5E8A68";
      ctx.fillText("z", cx + r * 0.82, cy - r * 0.9 - zt * r * 0.45);
      ctx.globalAlpha = 1; ctx.fillStyle = INK;
    }
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // the live avatar (the "avatar hook" in app.js: mount / setState / setLevel / onBotText)
  function avatar(canvas) {
    const ctx = canvas.getContext("2d");
    let state = "idle", level = 0, smooth = 0, t = 0, feeling = "everyday";
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function frame() {
      t += still ? 0 : 1 / 60;
      smooth += (level - smooth) * 0.25;
      draw(ctx, canvas.width, canvas.height, state, smooth, t, feeling);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return { mount() {}, setState(s) { state = s; }, setLevel(l) { level = l; }, setFeeling(f) { feeling = f || "everyday"; },
             onBotText() {}, botAudioStream: null };
  }

  // a small still picture (the brand mark next to "Pippo")
  function still(state, px) {
    const c = document.createElement("canvas");
    c.width = c.height = px * 2;
    c.style.width = c.style.height = px + "px";
    draw(c.getContext("2d"), c.width, c.height, state, 0, 0.6);
    return c;
  }

  return { draw, avatar, still, BODY };
})();
