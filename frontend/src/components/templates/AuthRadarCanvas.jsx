import { useEffect, useLayoutEffect, useRef } from 'react';

const GLYPHS = '0123456789ABCDEF<>/#$%ΔΣ◈';
const SWEEP_PERIOD_S = 7.5;
const ELLIPSE_RATIO = 0.27; // vertical squash of perspective radar water pool

const BEACONS = [
  { angle: 0.42, radiusFactor: 0.62 },
  { angle: 2.08, radiusFactor: 0.46 },
  { angle: 3.65, radiusFactor: 0.78 },
  { angle: 5.18, radiusFactor: 0.56 },
];

const THREAT_SIGNATURES = [
  { tag: 'SQLi Probe · /api/login', tone: 'critical' },
  { tag: 'XSS Payload · form-input', tone: 'high' },
  { tag: 'Brute Force · auth.lab.test', tone: 'critical' },
  { tag: 'Port Scan · 192.168.56.11', tone: 'high' },
  { tag: 'CSRF Attempt · /transfer', tone: 'high' },
  { tag: 'SSRF Probe · webhook', tone: 'critical' },
  { tag: 'Path Traversal · ../etc', tone: 'medium' },
  { tag: 'SYN Flood · botnet-node', tone: 'critical' },
  { tag: 'IDOR Probe · /users/12', tone: 'medium' },
  { tag: 'RCE Attempt · upload', tone: 'critical' },
];

function randomizeSharkPosition(shark) {
  const dir = Math.random() < 0.5 ? 1 : -1;
  shark.angle = rand(0, Math.PI * 2);
  shark.radiusFactor = rand(0.38, 0.86);
  shark.angularSpeed = dir * rand(0.095, 0.185);
  shark.scale = rand(0.84, 1.12);
  shark.phase = rand(0, Math.PI * 2);
  shark.sigIdx = Math.floor(Math.random() * THREAT_SIGNATURES.length);
}

function createSharks() {
  return Array.from({ length: 3 }, () => {
    const shark = {
      angle: 0,
      radiusFactor: 0.6,
      angularSpeed: 0.14,
      scale: 1,
      wakeTimer: 0,
      phase: 0,
      sigIdx: 0,
      detectLife: 0,
      wasDetected: false,
      wasVisible: false,
      cooldown: rand(0.5, 4.5),
    };
    randomizeSharkPosition(shark);
    return shark;
  });
}

const LIGHT_PALETTE = {
  ring: '71, 56, 196',
  glow: '91, 75, 213',
  head: '59, 42, 168',
  tail: '91, 75, 213',
  ripple: '71, 56, 196',
  splash: '88, 72, 214',
};

const DARK_PALETTE = {
  ring: '167, 139, 250',
  glow: '124, 110, 240',
  head: '237, 233, 254',
  tail: '139, 124, 246',
  ripple: '196, 181, 253',
  splash: '224, 231, 255',
};

function easeOutBlast(t) {
  return 1 - (1 - t) ** 3.4;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pickGlyph() {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

function createStream(width, poolCenterY, poolRx, poolRy, initial = false) {
  // Slight preference for outer columns so the centered card stays serene & legible
  const zoneRoll = Math.random();
  let xNorm;
  if (zoneRoll < 0.36) xNorm = rand(0.03, 0.32);
  else if (zoneRoll < 0.72) xNorm = rand(0.68, 0.97);
  else xNorm = rand(0.32, 0.68);

  const x = xNorm * width;
  const distFromCenterX = Math.abs(x - width * 0.5);

  // Pick a real landing point inside the perspective radar water surface
  const maxYOffset =
    distFromCenterX < poolRx * 0.98
      ? Math.sqrt(Math.max(0.08, 1 - (distFromCenterX / (poolRx * 0.98)) ** 2)) * poolRy
      : poolRy * 0.28;

  const impactY = poolCenterY + rand(-maxYOffset * 0.42, maxYOffset * 0.92);

  // Truly varied speeds: fast, medium, slow drifting
  const speedTier = Math.random();
  let speed;
  if (speedTier < 0.25) speed = rand(145, 225); // crisp fast
  else if (speedTier < 0.68) speed = rand(78, 128); // medium
  else speed = rand(38, 66); // slow dreamy drift

  const depth = (speed - 38) / (225 - 38); // faster = slightly closer/brighter
  const len = Math.floor(rand(7, 15));
  const fontSize = 10.5 + depth * 2.5;
  const lineH = fontSize * 1.28;
  const alpha = (xNorm > 0.33 && xNorm < 0.67 ? 0.34 : 0.52) + depth * 0.28;

  const chars = Array.from({ length: len }, () => pickGlyph());
  const headY = initial ? rand(-lineH * 6, impactY) : rand(-lineH * len * 1.6, -lineH * 2);

  return {
    x,
    impactY,
    headY,
    speed,
    len,
    fontSize,
    lineH,
    alpha,
    depth,
    chars,
    mutateTimer: rand(0.08, 0.28),
    hasSplashed: false,
    waitTimer: 0,
  };
}

export function AuthRadarCanvas({ isDark, blastRef, bgBaseRef, bgOverlayRef }) {
  const canvasRef = useRef(null);
  const isDarkRef = useRef(isDark);
  const redrawRef = useRef(null);

  // Update palette synchronously when theme changes without resetting the radar loop
  useLayoutEffect(() => {
    isDarkRef.current = isDark;
    redrawRef.current?.();
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let poolCenterX = 0;
    let poolCenterY = 0;
    let poolRx = 0;
    let poolRy = 0;
    let streams = [];
    let ripples = [];
    let droplets = [];
    let sharks = createSharks();
    let sweepAngle = -Math.PI * 0.35;
    let simTime = 0;
    let rafId = 0;
    let lastTime = performance.now();

    function spawnSplash(x, y, strength) {
      // Soft glowing lamp pulse + 2 echoing concentric water ripple rings
      ripples.push({
        x,
        y,
        age: 0,
        duration: rand(1.4, 2.2),
        maxRx: (34 + strength * 38) * rand(0.9, 1.2),
        strength,
        flash: 1,
      });
      ripples.push({
        x,
        y,
        age: -0.22,
        duration: rand(1.7, 2.5),
        maxRx: (50 + strength * 48) * rand(0.95, 1.25),
        strength: strength * 0.72,
        flash: 0,
      });

      const dropCount = 2 + Math.floor(strength * 2);
      for (let i = 0; i < dropCount; i += 1) {
        droplets.push({
          x,
          y,
          vx: rand(-34, 34),
          vy: rand(-62, -26) * (0.7 + strength * 0.45),
          age: 0,
          duration: rand(0.45, 0.78),
          radius: rand(1.2, 2.1),
        });
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      poolCenterX = width * 0.5;
      poolCenterY = height * 0.815;
      poolRx = Math.max(260, Math.min(width * 0.54, 680));
      poolRy = poolRx * ELLIPSE_RATIO;

      const streamCount = width < 640 ? 15 : width < 1024 ? 22 : 28;
      streams = Array.from({ length: streamCount }, () =>
        createStream(width, poolCenterY, poolRx, poolRy, true)
      );

      if (reducedMotion) {
        sharks[0].detectLife = 0.86;
        sharks[0].angle = 2.52;
        sharks[1].detectLife = 0.74;
        sharks[1].angle = 0.32;
        ripples = [
          { x: poolCenterX - poolRx * 0.48, y: poolCenterY - poolRy * 0.08, age: 0.45, duration: 2.0, maxRx: 58, strength: 0.75, flash: 0.25 },
          { x: poolCenterX + poolRx * 0.42, y: poolCenterY + poolRy * 0.16, age: 0.6, duration: 2.1, maxRx: 64, strength: 0.7, flash: 0.2 },
          { x: poolCenterX - poolRx * 0.18, y: poolCenterY + poolRy * 0.42, age: 0.3, duration: 1.9, maxRx: 50, strength: 0.65, flash: 0.3 },
        ];
      }
    }

    function drawRadarPool(dark, palette) {
      ctx.save();

      // Ambient water pool fill glow
      ctx.save();
      ctx.translate(poolCenterX, poolCenterY);
      ctx.scale(1, ELLIPSE_RATIO);
      const poolGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, poolRx * 1.05);
      poolGrad.addColorStop(0, `rgba(${palette.glow}, ${dark ? 0.26 : 0.18})`);
      poolGrad.addColorStop(0.55, `rgba(${palette.glow}, ${dark ? 0.11 : 0.08})`);
      poolGrad.addColorStop(1, `rgba(${palette.glow}, 0)`);
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.arc(0, 0, poolRx * 1.05, 0, Math.PI * 2);
      ctx.fill();

      // Rotating radar sweep wedge across the water surface
      const sweepArc = Math.PI * 0.42;
      const steps = 18;
      for (let i = 0; i < steps; i += 1) {
        const t = i / steps;
        const a0 = sweepAngle - sweepArc * (1 - t);
        const a1 = sweepAngle - sweepArc * (1 - (i + 1) / steps);
        const alpha = (dark ? 0.2 : 0.14) * t * t;
        ctx.fillStyle = `rgba(${palette.ring}, ${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, poolRx, a0, a1);
        ctx.closePath();
        ctx.fill();
      }

      // Leading edge crisp radar beam line
      ctx.strokeStyle = `rgba(${palette.head}, ${dark ? 0.55 : 0.42})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepAngle) * poolRx, Math.sin(sweepAngle) * poolRx);
      ctx.stroke();

      // Concentric radar rings
      const rings = [
        { f: 1.0, alpha: dark ? 0.44 : 0.34, dash: [] },
        { f: 0.78, alpha: dark ? 0.28 : 0.22, dash: [6, 8] },
        { f: 0.56, alpha: dark ? 0.32 : 0.25, dash: [] },
        { f: 0.35, alpha: dark ? 0.24 : 0.18, dash: [4, 7] },
        { f: 0.16, alpha: dark ? 0.3 : 0.22, dash: [] },
      ];
      for (const ring of rings) {
        ctx.save();
        ctx.setLineDash(ring.dash);
        ctx.strokeStyle = `rgba(${palette.ring}, ${ring.alpha})`;
        ctx.lineWidth = ring.f === 1.0 ? 1.8 : 1.15;
        ctx.beginPath();
        ctx.arc(0, 0, poolRx * ring.f, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle radar crosshairs (4 radial axes)
      ctx.strokeStyle = `rgba(${palette.ring}, ${dark ? 0.16 : 0.12})`;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 4; i += 1) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * -poolRx, Math.sin(ang) * -poolRx);
        ctx.lineTo(Math.cos(ang) * poolRx, Math.sin(ang) * poolRx);
        ctx.stroke();
      }

      // Outer perimeter bearing ticks
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const major = deg % 45 === 0;
        const inner = poolRx * (major ? 0.94 : 0.97);
        ctx.strokeStyle = `rgba(${palette.ring}, ${major ? (dark ? 0.55 : 0.42) : (dark ? 0.24 : 0.18)})`;
        ctx.lineWidth = major ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
        ctx.lineTo(Math.cos(rad) * poolRx, Math.sin(rad) * poolRx);
        ctx.stroke();
      }

      ctx.restore();

      // Subtle glowing beacon lamps on the radar pool that brighten when sweep passes
      for (const b of BEACONS) {
        const bx = poolCenterX + Math.cos(b.angle) * poolRx * b.radiusFactor;
        const by = poolCenterY + Math.sin(b.angle) * poolRy * b.radiusFactor;
        let diff = (sweepAngle - b.angle) % (Math.PI * 2);
        if (diff < 0) diff += Math.PI * 2;
        const glowAmt = Math.max(0.18, Math.exp(-diff * 1.45));

        const lampGrad = ctx.createRadialGradient(bx, by, 0, bx, by, 16 + glowAmt * 18);
        lampGrad.addColorStop(0, `rgba(${palette.splash}, ${(dark ? 0.65 : 0.45) * glowAmt})`);
        lampGrad.addColorStop(1, `rgba(${palette.glow}, 0)`);
        ctx.fillStyle = lampGrad;
        ctx.beginPath();
        ctx.arc(bx, by, 16 + glowAmt * 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${palette.head}, ${0.35 + glowAmt * 0.65})`;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + glowAmt * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function drawSharkBodyShadow(bx, by, heading, s, swimSway, visibility, dark, palette) {
      ctx.save();
      ctx.translate(bx, by + 3 * s);
      ctx.rotate(heading);
      ctx.scale(1, 0.56);

      // Soft translucent underwater silhouette shadow beneath the water pool
      const shadowRgb = dark ? '139, 124, 246' : '46, 34, 120';
      const coreAlpha = (dark ? 0.36 : 0.26) * visibility;
      const bodyGrad = ctx.createRadialGradient(8 * s, 0, 2 * s, -6 * s, 0, 48 * s);
      bodyGrad.addColorStop(0, `rgba(${shadowRgb}, ${coreAlpha.toFixed(4)})`);
      bodyGrad.addColorStop(0.58, `rgba(${shadowRgb}, ${(coreAlpha * 0.62).toFixed(4)})`);
      bodyGrad.addColorStop(1, `rgba(${shadowRgb}, 0)`);

      const tailY = swimSway * 9 * s;
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      // Pointed snout -> right pectoral -> narrowing torso -> tail fluke -> left pectoral
      ctx.moveTo(30 * s, 0);
      ctx.quadraticCurveTo(22 * s, -9 * s, 8 * s, -10.5 * s);
      // Right pectoral fin
      ctx.quadraticCurveTo(1 * s, -22 * s, -7 * s, -27 * s);
      ctx.quadraticCurveTo(-4 * s, -16 * s, -2 * s, -9 * s);
      // Posterior torso & caudal peduncle
      ctx.quadraticCurveTo(-18 * s, -6 * s, -32 * s, tailY * 0.55 - 2.4 * s);
      // Upper tail fluke
      ctx.quadraticCurveTo(-41 * s, tailY - 12 * s, -47 * s, tailY - 15 * s);
      ctx.quadraticCurveTo(-42 * s, tailY - 2 * s, -39 * s, tailY);
      // Lower tail fluke
      ctx.quadraticCurveTo(-43 * s, tailY + 5 * s, -45 * s, tailY + 12 * s);
      ctx.quadraticCurveTo(-39 * s, tailY + 7 * s, -32 * s, tailY * 0.55 + 2.4 * s);
      // Return torso -> left pectoral fin
      ctx.quadraticCurveTo(-18 * s, 6 * s, -2 * s, 9 * s);
      ctx.quadraticCurveTo(-4 * s, 16 * s, -7 * s, 27 * s);
      ctx.quadraticCurveTo(1 * s, 22 * s, 8 * s, 10.5 * s);
      ctx.quadraticCurveTo(22 * s, 9 * s, 30 * s, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle glowing sonar spine highlight inside the shadow
      ctx.strokeStyle = `rgba(${palette.ripple}, ${(0.28 * visibility).toFixed(4)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(22 * s, 0);
      ctx.quadraticCurveTo(-8 * s, swimSway * 2 * s, -32 * s, tailY * 0.55);
      ctx.stroke();

      ctx.restore();
    }

    function drawThreatCallout(bx, by, finH, s, signature, tagAlpha, dark, palette) {
      if (tagAlpha <= 0.03) return;
      const isRight = bx >= poolCenterX;
      const label = signature.tag;

      const dotColor =
        signature.tone === 'critical'
          ? dark
            ? 'rgba(248, 113, 113, 1)'
            : 'rgba(220, 38, 38, 1)'
          : signature.tone === 'high'
            ? dark
              ? 'rgba(251, 146, 60, 1)'
              : 'rgba(234, 88, 12, 1)'
            : dark
              ? 'rgba(250, 204, 21, 1)'
              : 'rgba(180, 120, 6, 1)';

      ctx.save();
      ctx.globalAlpha = tagAlpha;

      ctx.font = '600 10.5px "JetBrains Mono", "Cascadia Code", ui-monospace, monospace';
      const textW = ctx.measureText(label).width;
      const padX = 9;
      const dotW = 10;
      const pillH = 22;
      const pillW = Math.ceil(textW + padX * 2 + dotW);

      const elbowX = bx + (isRight ? 18 : -18) * s;
      const elbowY = by - finH - 18 * s;
      const horizLen = 14;
      let pillX = isRight ? elbowX + horizLen : elbowX - horizLen - pillW;
      const pillY = Math.max(14, Math.min(height - pillH - 14, elbowY - pillH * 0.5));

      // Keep callout tags clear of the centered login card when at vertical card height
      const cardHalfW = 216;
      const cardTop = height * 0.5 - 245;
      const cardBottom = height * 0.5 + 245;
      if (pillY + pillH > cardTop && pillY < cardBottom) {
        if (isRight && pillX < poolCenterX + cardHalfW + 10) {
          pillX = poolCenterX + cardHalfW + 12;
        } else if (!isRight && pillX + pillW > poolCenterX - cardHalfW - 10) {
          pillX = poolCenterX - cardHalfW - 12 - pillW;
        }
      }

      pillX = Math.max(12, Math.min(width - pillW - 12, pillX));
      const anchorX = isRight ? pillX : pillX + pillW;

      // Crisp angled leader line from fin tip to callout pill
      ctx.strokeStyle = dark ? `rgba(${palette.ripple}, 0.72)` : `rgba(${palette.head}, 0.65)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + (isRight ? 3 : -3) * s, by - finH + 3 * s);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(anchorX, pillY + pillH * 0.5);
      ctx.stroke();

      // Tiny radar lock dot at origin of leader line
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(bx + (isRight ? 3 : -3) * s, by - finH + 3 * s, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Rounded callout pill
      const r = 6;
      ctx.fillStyle = dark ? 'rgba(9, 9, 11, 0.92)' : 'rgba(248, 248, 253, 0.94)';
      ctx.strokeStyle = dark ? 'rgba(167, 139, 250, 0.42)' : 'rgba(91, 75, 213, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pillX + r, pillY);
      ctx.lineTo(pillX + pillW - r, pillY);
      ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
      ctx.lineTo(pillX + pillW, pillY + pillH - r);
      ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - r, pillY + pillH);
      ctx.lineTo(pillX + r, pillY + pillH);
      ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
      ctx.lineTo(pillX, pillY + r);
      ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Threat severity indicator dot inside tag
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(pillX + padX + 2.5, pillY + pillH * 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Monospace attacker/threat label
      ctx.fillStyle = dark ? '#f3f1ff' : '#1e1838';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + padX + dotW, pillY + pillH * 0.5 + 0.5);

      ctx.restore();
    }

    function drawSharks(dark, palette) {
      for (const shark of sharks) {
        const life = shark.detectLife;
        // Completely hidden until radar sweep detects the shark
        if (life <= 0.02) continue;

        const bx = poolCenterX + Math.cos(shark.angle) * poolRx * shark.radiusFactor;
        const by = poolCenterY + Math.sin(shark.angle) * poolRy * shark.radiusFactor;

        // Tangent direction of travel along the elliptical radar water pool
        const dirSign = shark.angularSpeed >= 0 ? 1 : -1;
        const tx = -Math.sin(shark.angle) * poolRx * dirSign;
        const ty = Math.cos(shark.angle) * poolRy * dirSign;
        const facingRight = tx >= 0;

        // Smooth fade-in right at radar contact, graceful lingering fade-out
        const detectAmt = Math.min(1, life < 0.12 ? life / 0.12 : Math.pow(life, 0.72));
        const tagAlpha = width < 480
          ? 0
          : life > 0.2
            ? Math.min(1, (life - 0.2) / 0.25)
            : 0;

        const s = shark.scale * (width < 640 ? 0.86 : 1.08);
        const heading = Math.atan2(ty, tx);
        const swimSway = Math.sin(simTime * 5.0 + shark.phase);
        const finH = 22 * s;

        ctx.save();

        // 1. Underwater shark body shadow silhouette beneath the water
        drawSharkBodyShadow(bx, by, heading, s, swimSway, detectAmt, dark, palette);

        // 2. Elliptical water surface contact glow & sonar lock ring when detected
        const ringAlpha = (dark ? 0.68 : 0.52) * detectAmt;
        const glowRadius = 24 * s + detectAmt * 24 * s;
        const contactGlow = ctx.createRadialGradient(bx, by, 1, bx, by, glowRadius);
        contactGlow.addColorStop(0, `rgba(${palette.splash}, ${(dark ? 0.48 : 0.3) * detectAmt})`);
        contactGlow.addColorStop(0.55, `rgba(${palette.glow}, ${(dark ? 0.18 : 0.12) * detectAmt})`);
        contactGlow.addColorStop(1, `rgba(${palette.glow}, 0)`);
        ctx.fillStyle = contactGlow;
        ctx.beginPath();
        ctx.arc(bx, by, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        const lockRx = (18 + (1 - life) * 34) * s;
        ctx.strokeStyle = `rgba(${palette.ripple}, ${ringAlpha.toFixed(4)})`;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.ellipse(bx, by, lockRx, lockRx * (ELLIPSE_RATIO + 0.05), 0, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Delicate V-shaped water wake trailing behind the breaking dorsal fin
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(heading);
        const wakeLen = 44 * s;
        const wakeSpread = 12 * s;
        const wakeGrad = ctx.createLinearGradient(0, 0, -wakeLen, 0);
        wakeGrad.addColorStop(0, `rgba(${palette.ripple}, ${(dark ? 0.58 : 0.45) * detectAmt})`);
        wakeGrad.addColorStop(1, `rgba(${palette.ripple}, 0)`);
        ctx.strokeStyle = wakeGrad;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(5 * s, 0);
        ctx.quadraticCurveTo(-wakeLen * 0.45, -wakeSpread * 0.55, -wakeLen, -wakeSpread);
        ctx.moveTo(5 * s, 0);
        ctx.quadraticCurveTo(-wakeLen * 0.45, wakeSpread * 0.55, -wakeLen, wakeSpread);
        ctx.stroke();
        ctx.restore();

        // 4. Sleek dorsal shark-fin silhouette cutting cleanly out of the water
        ctx.save();
        ctx.translate(bx, by + 1);
        if (!facingRight) ctx.scale(-1, 1);

        const finW = 25 * s;
        const finGrad = ctx.createLinearGradient(0, -finH, 0, 2);
        finGrad.addColorStop(0, `rgba(${palette.head}, ${(dark ? 0.96 : 0.9) * detectAmt})`);
        finGrad.addColorStop(0.55, `rgba(${palette.glow}, ${(dark ? 0.78 : 0.72) * detectAmt})`);
        finGrad.addColorStop(1, `rgba(${palette.ring}, ${(dark ? 0.35 : 0.28) * detectAmt})`);

        ctx.fillStyle = finGrad;
        ctx.strokeStyle = `rgba(${palette.splash}, ${(dark ? 0.92 : 0.72) * detectAmt})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-finW * 0.55, 0);
        ctx.bezierCurveTo(-finW * 0.25, -finH * 0.68, finW * 0.08, -finH * 0.98, finW * 0.38, -finH);
        ctx.bezierCurveTo(finW * 0.22, -finH * 0.48, finW * 0.26, -finH * 0.2, finW * 0.48, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp waterline glint at the base of the fin
        ctx.strokeStyle = `rgba(${palette.splash}, ${(dark ? 0.78 : 0.58) * detectAmt})`;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(-finW * 0.74, 0.5);
        ctx.lineTo(finW * 0.64, 0.5);
        ctx.stroke();
        ctx.restore();

        // 5. Cyber threat callout tag linked to the detected shark
        const signature = THREAT_SIGNATURES[shark.sigIdx % THREAT_SIGNATURES.length];
        drawThreatCallout(bx, by, finH, s, signature, tagAlpha, dark, palette);

        ctx.restore();
      }
    }

    function drawRipplesAndDroplets(dark, palette) {
      // Concentric elliptical water ripple echoes + soft impact lamp flash
      for (const r of ripples) {
        if (r.age < 0) continue;
        const p = Math.min(1, r.age / r.duration);
        const eased = 1 - (1 - p) ** 2.4;
        const rx = 4 + r.maxRx * eased;
        const ry = rx * (ELLIPSE_RATIO + 0.03);
        const alpha = (1 - p) ** 1.6 * (dark ? 0.72 : 0.56) * r.strength;

        // Impact lamp flash right at entry spot
        if (r.flash > 0 && p < 0.35) {
          const flashAlpha = (1 - p / 0.35) * (dark ? 0.78 : 0.55) * r.strength;
          const flashRadius = 10 + p * 42;
          const g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, flashRadius);
          g.addColorStop(0, `rgba(${palette.splash}, ${flashAlpha})`);
          g.addColorStop(0.45, `rgba(${palette.glow}, ${flashAlpha * 0.42})`);
          g.addColorStop(1, `rgba(${palette.glow}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(r.x, r.y, flashRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Elliptical water ripple ring
        ctx.strokeStyle = `rgba(${palette.ripple}, ${alpha.toFixed(4)})`;
        ctx.lineWidth = Math.max(0.75, 2.1 * (1 - p));
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Tiny upward light splash droplets
      for (const d of droplets) {
        const p = Math.min(1, d.age / d.duration);
        const alpha = (1 - p) * (dark ? 0.85 : 0.65);
        ctx.fillStyle = `rgba(${palette.splash}, ${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawStreams(dark, palette) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const s of streams) {
        ctx.font = `600 ${s.fontSize.toFixed(1)}px "JetBrains Mono", "Cascadia Code", ui-monospace, monospace`;

        for (let i = 0; i < s.len; i += 1) {
          const cy = s.headY - i * s.lineH;
          if (cy < -s.lineH || cy > s.impactY + 2) continue;

          const tailRatio = 1 - i / s.len;
          const isHead = i === 0;
          const charAlpha = s.alpha * (isHead ? 1 : tailRatio * 0.78);

          // Soft bloom lamp halo around the leading falling glyph
          if (isHead && cy > 0) {
            const halo = ctx.createRadialGradient(s.x, cy, 0, s.x, cy, 12 + s.depth * 6);
            halo.addColorStop(0, `rgba(${palette.splash}, ${(dark ? 0.5 : 0.32) * s.alpha})`);
            halo.addColorStop(1, `rgba(${palette.glow}, 0)`);
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(s.x, cy, 12 + s.depth * 6, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = isHead
            ? `rgba(${palette.head}, ${Math.min(1, charAlpha * 1.15).toFixed(4)})`
            : `rgba(${palette.tail}, ${charAlpha.toFixed(4)})`;
          ctx.fillText(s.chars[i], s.x, cy);
        }
      }
    }

    function drawScene(dark, palette) {
      drawRadarPool(dark, palette);
      drawRipplesAndDroplets(dark, palette);
      drawSharks(dark, palette);
      drawStreams(dark, palette);
    }

    function renderFrame(dt) {
      ctx.clearRect(0, 0, width, height);

      if (dt > 0) {
        simTime += dt;
        sweepAngle = (sweepAngle + (Math.PI * 2 * dt) / SWEEP_PERIOD_S) % (Math.PI * 2);

        for (let i = 0; i < streams.length; i += 1) {
          const s = streams[i];
          if (s.waitTimer > 0) {
            s.waitTimer -= dt;
            continue;
          }

          s.headY += s.speed * dt;
          s.mutateTimer -= dt;
          if (s.mutateTimer <= 0) {
            s.mutateTimer = rand(0.08, 0.25);
            const idx = Math.floor(Math.random() * s.len);
            s.chars[idx] = pickGlyph();
          }

          // Trigger glowing splash + water ripple echo right when head touches the radar pool
          if (!s.hasSplashed && s.headY >= s.impactY) {
            s.hasSplashed = true;
            spawnSplash(s.x, s.impactY, 0.55 + s.depth * 0.55);
          }

          // Once the tail drains into the water, respawn with a fresh random stream
          if (s.headY - s.len * s.lineH > s.impactY) {
            const next = createStream(width, poolCenterY, poolRx, poolRy, false);
            next.waitTimer = rand(0.15, 1.35);
            streams[i] = next;
          }
        }

        for (const shark of sharks) {
          shark.angle = (shark.angle + shark.angularSpeed * dt + Math.PI * 2) % (Math.PI * 2);
          if (shark.cooldown > 0) shark.cooldown = Math.max(0, shark.cooldown - dt);

          // Check angular proximity to the rotating radar sweep beam
          let diff = (sweepAngle - shark.angle) % (Math.PI * 2);
          if (diff < 0) diff += Math.PI * 2;
          const hitBeam = diff < 0.22;

          if (hitBeam && !shark.wasDetected) {
            shark.wasDetected = true;
            // Random chance per sweep so shark contacts feel unpredictable, not scripted
            if (shark.cooldown <= 0 && shark.detectLife <= 0.05 && Math.random() < 0.42) {
              shark.detectLife = 1.0;
              shark.wasVisible = true;
              shark.sigIdx = Math.floor(Math.random() * THREAT_SIGNATURES.length);
              const sx = poolCenterX + Math.cos(shark.angle) * poolRx * shark.radiusFactor;
              const sy = poolCenterY + Math.sin(shark.angle) * poolRy * shark.radiusFactor;
              ripples.push({
                x: sx,
                y: sy,
                age: 0,
                duration: 1.85,
                maxRx: 46 * shark.scale,
                strength: 0.78,
                flash: 0.65,
              });
            }
          } else if (!hitBeam && diff > 0.6) {
            shark.wasDetected = false;
          }

          // Smooth fade-out after radar detection (~3.8s visible echo)
          if (shark.detectLife > 0) {
            shark.detectLife = Math.max(0, shark.detectLife - dt * 0.26);
          } else if (shark.wasVisible) {
            // Reposition shark randomly after each sighting fades away
            shark.wasVisible = false;
            shark.cooldown = rand(4.0, 9.5);
            randomizeSharkPosition(shark);
          }

          // Emit wake ripples only while shark is revealed on radar
          if (shark.detectLife > 0.25) {
            shark.wakeTimer -= dt;
            if (shark.wakeTimer <= 0) {
              shark.wakeTimer = rand(0.5, 0.82);
              const sx = poolCenterX + Math.cos(shark.angle) * poolRx * shark.radiusFactor;
              const sy = poolCenterY + Math.sin(shark.angle) * poolRy * shark.radiusFactor;
              ripples.push({
                x: sx,
                y: sy,
                age: 0,
                duration: 1.4,
                maxRx: 26 * shark.scale,
                strength: 0.44 * shark.detectLife,
                flash: 0,
              });
            }
          }
        }

        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          ripples[i].age += dt;
          if (ripples[i].age >= ripples[i].duration) ripples.splice(i, 1);
        }

        for (let i = droplets.length - 1; i >= 0; i -= 1) {
          const d = droplets[i];
          d.age += dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 175 * dt;
          if (d.age >= d.duration) droplets.splice(i, 1);
        }
      }

      const blast = blastRef?.current;
      if (blast?.active) {
        const elapsed = performance.now() - blast.startTime;
        const rawT = Math.min(1, Math.max(0, elapsed / blast.duration));

        if (rawT >= 1) {
          blast.active = false;
          if (bgBaseRef?.current) {
            bgBaseRef.current.style.background = 'var(--auth-bg)';
          }
          if (bgOverlayRef?.current) {
            bgOverlayRef.current.style.opacity = '0';
            bgOverlayRef.current.style.clipPath = '';
          }
          const curDark = isDarkRef.current;
          drawScene(curDark, curDark ? DARK_PALETTE : LIGHT_PALETTE);
          return;
        }

        const r = easeOutBlast(rawT) * blast.maxRadius;
        if (bgOverlayRef?.current) {
          bgOverlayRef.current.style.clipPath = `circle(${r.toFixed(1)}px at ${blast.x}px ${blast.y}px)`;
        }

        const newDark = blast.toDark;
        const oldDark = !newDark;

        // Pass 1: live old-theme scene outside the expanding shockwave
        drawScene(oldDark, oldDark ? DARK_PALETTE : LIGHT_PALETTE);

        // Pass 2: live new-theme scene clipped cleanly inside the shockwave (no alpha overlap)
        ctx.save();
        ctx.beginPath();
        ctx.arc(blast.x, blast.y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.clearRect(0, 0, width, height);
        drawScene(newDark, newDark ? DARK_PALETTE : LIGHT_PALETTE);
        ctx.restore();
        return;
      }

      const curDark = isDarkRef.current;
      drawScene(curDark, curDark ? DARK_PALETTE : LIGHT_PALETTE);
    }

    function loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt);
      rafId = requestAnimationFrame(loop);
    }

    function onVisibilityChange() {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!reducedMotion && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    }

    redrawRef.current = () => {
      renderFrame(0);
    };

    resize();
    renderFrame(0);
    if (!reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      redrawRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [blastRef, bgBaseRef, bgOverlayRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
