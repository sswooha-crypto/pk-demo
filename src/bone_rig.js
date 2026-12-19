/**
 * bone_rig.js — Native HTML5 Canvas 2D Spine 4.2 Skeletal Bone Renderer (v2.2)
 * - Exact 1.8-head Pocket Knights SD proportions (large angular head, oversized shield & weapon, compact legs)
 * - True 4-stage bone-locked visual evolution (+0 / +5 / +10 / +15) for ALL 5 hero classes!
 * - Wing-flapping 2D Spine Fire Drake boss ('boss_drake') support!
 */

const RIG_IDS = ['knight_s1', 'knight_s2', 'knight_s3', 'mage', 'berserker', 'archer', 'lancer', 'boss_drake'];
const RIG_CACHE = new Map();
const WHITE_CACHE = new WeakMap();

let _preloaded = false;

export function resolvePkRigId(cls, lv = 0) {
  const n = Number(lv || 0);
  if (cls === 'boss_drake' || cls === 'boss_dragon') return 'boss_drake';
  if (cls === 'sword') return 'berserker';
  if (cls === 'staff') return 'mage';
  if (cls === 'bow') return 'archer';
  if (cls === 'dagger') return 'lancer';
  // Royal Paladin ('hwando' / default): REAL 3-model + Stage 4 Imperial armor evolution!
  if (n >= 10) return 'knight_s3';
  if (n >= 5) return 'knight_s2';
  return 'knight_s1';
}

function getWhitePart(img) {
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  let cached = WHITE_CACHE.get(img);
  if (cached) return cached;
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    WHITE_CACHE.set(img, c);
    return c;
  } catch (_) {
    return null;
  }
}

async function loadOneRig(id) {
  if (RIG_CACHE.has(id)) return RIG_CACHE.get(id);
  const entry = { id, ready: false, data: null, clips: null, imgs: {}, loadedCount: 0, totalCount: 0 };
  RIG_CACHE.set(id, entry);
  try {
    const base = `./art/rigs/${id}`;
    const v = '?v=pk24';
    const [rigRes, clipsRes] = await Promise.all([
      fetch(`${base}/rig.json${v}`),
      fetch(`${base}/clips.json${v}`)
    ]);
    if (!rigRes.ok) return entry;
    const data = await rigRes.json();
    const clips = clipsRes.ok ? await clipsRes.json() : {};
    entry.data = data;
    entry.clips = clips;
    const slots = data.slots || [];
    entry.totalCount = slots.length;
    await Promise.all(slots.map(slot => new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { entry.loadedCount++; resolve(); };
      img.onerror = () => resolve();
      img.src = `${base}/images/${slot.name}.png${v}`;
      entry.imgs[slot.name] = img;
    })));
    entry.ready = entry.loadedCount >= Math.max(1, entry.totalCount - 1);
  } catch (err) {
    console.warn('[bone_rig] load failed:', id, err);
  }
  return entry;
}

export function preloadAllPkRigs() {
  if (_preloaded) return Promise.resolve();
  _preloaded = true;
  return Promise.all(RIG_IDS.map(id => loadOneRig(id)));
}

export function isPkRigReady(id) {
  const e = RIG_CACHE.get(id);
  return !!(e && e.ready && e.data);
}

function sampleTrack(keys, time, channel, smooth = false) {
  if (!keys || !keys.length) return 0;
  let lo = 0, hi = keys.length - 1;
  if (time <= keys[lo].time) return keys[lo][channel] || 0;
  if (time >= keys[hi].time) return keys[hi][channel] || 0;
  while (hi > lo + 1) {
    const mid = (lo + hi) >> 1;
    if (time < keys[mid].time) hi = mid;
    else lo = mid;
  }
  const dt = keys[hi].time - keys[lo].time;
  let u = dt > 1e-6 ? (time - keys[lo].time) / dt : 0;
  if (smooth) u = u * u * (3 - 2 * u);
  const v0 = keys[lo][channel] || 0;
  const v1 = keys[hi][channel] || 0;
  return v0 + (v1 - v0) * u;
}

function evalWorldBones(rig, clipName, time, smooth, evoLv = 0) {
  const anim = clipName && rig.animations ? rig.animations[clipName] : null;
  const tracks = anim ? (anim.bones || {}) : {};
  const isDragon = rig.pkMeta?.style === 'dragon';
  // True Pocket Knights 1.8-head SD proportions: large heroic head + oversized shield/weapon + compact boots!
  const headScale = isDragon ? 1.08 : (rig.pkMeta?.headScale || 1.34);
  const n = Number(evoLv || 0);
  const weapScale = isDragon ? 1.0 : (n >= 15 ? 1.38 : (n >= 10 ? 1.26 : (n >= 5 ? 1.15 : 1.02)));
  const frontScale = isDragon ? 1.0 : (n >= 10 ? 1.18 : 1.12);

  const tf = new Map();
  for (let i = 0; i < rig.bones.length; i++) {
    const bone = rig.bones[i];
    const par = bone.parent ? tf.get(bone.parent) : null;
    const px = par ? par.x : 0;
    const py = par ? par.y : 0;
    const pcos = par ? par.cos : 1;
    const psin = par ? par.sin : 0;
    const pang = par ? par.angle : 0;
    const tr = tracks[bone.name];
    let lx = (bone.x || 0) + sampleTrack(tr?.translate, time, 'x', smooth);
    let ly = (bone.y || 0) + sampleTrack(tr?.translate, time, 'y', smooth);
    // Compact lower-body vertical spacing slightly on heroes so head looks authentically 1.8-head SD!
    if (!isDragon && (bone.name === 'pelvis' || bone.name === 'torso')) {
      ly *= 0.88;
    }
    const deg = (bone.rotation || 0) + sampleTrack(tr?.rotate, time, 'value', smooth);
    const ang = pang + (deg * Math.PI) / 180;
    let scX = 1.0, scY = 1.0;
    if (bone.name === 'head') { scX = headScale; scY = headScale; }
    else if (bone.name === 'weapon-arm') { scX = weapScale; scY = weapScale; }
    else if (bone.name === 'front-arm') { scX = frontScale; scY = frontScale; }
    else if (!isDragon && (bone.name === 'front-leg' || bone.name === 'back-leg')) { scX = 1.02; scY = 0.84; }

    tf.set(bone.name, {
      x: px + lx * pcos - ly * psin,
      y: py + lx * psin + ly * pcos,
      cos: Math.cos(ang),
      sin: Math.sin(ang),
      angle: ang,
      scX,
      scY
    });
  }
  return tf;
}

function getEvoPalette(style, evoLv) {
  if (evoLv >= 15) return { main: '#ff6a00', hi: '#fef08a', edge: '#dc2626', ink: '#1c0904' };
  if (style === 'mage') return { main: '#c084fc', hi: '#f5d0fe', edge: '#7e22ce', ink: '#1e0b2e' };
  if (style === 'berserker') return { main: '#ef4444', hi: '#fde047', edge: '#991b1b', ink: '#1c0904' };
  if (style === 'archer') return { main: '#34d399', hi: '#d9f99d', edge: '#047857', ink: '#062016' };
  if (style === 'lancer') return { main: '#38bdf8', hi: '#e0f2fe', edge: '#1d4ed8', ink: '#0a1930' };
  return evoLv >= 10
    ? { main: '#f97316', hi: '#fef08a', edge: '#b91c1c', ink: '#1c0904' }
    : { main: '#38bdf8', hi: '#fef08a', edge: '#0284c7', ink: '#0a1930' };
}

// Pure Radiant Painterly Sacred Seal + Flame Plume Aura behind torso (+10 / +15 — zero flat vector stickers!)
function drawBoneBackMantle(ctx, torsoBone, evoLv, style, animClock) {
  if (!torsoBone || evoLv < 10) return;
  const pal = getEvoPalette(style, evoLv);
  const isMax = evoLv >= 15;
  ctx.save();
  ctx.translate(torsoBone.x, -torsoBone.y - 14);
  ctx.rotate(-torsoBone.angle);
  ctx.globalCompositeOperation = 'screen';

  // Soft radiant backlight aura halo behind armor
  const rad = isMax ? 185 : 138;
  const bg = ctx.createRadialGradient(0, 0, 18, 0, 0, rad);
  bg.addColorStop(0, isMax ? 'rgba(255,190,60,0.68)' : 'rgba(251,191,36,0.42)');
  bg.addColorStop(0.55, isMax ? 'rgba(239,68,68,0.34)' : 'rgba(249,115,22,0.18)');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();

  // Rotating Sacred Golden Rune Ring behind shoulders
  ctx.save();
  ctx.rotate(animClock * (isMax ? 1.25 : 0.75));
  ctx.strokeStyle = pal.hi;
  ctx.globalAlpha = isMax ? 0.72 : 0.48;
  ctx.lineWidth = isMax ? 6 : 4;
  const rRing = isMax ? 142 : 108;
  ctx.beginPath(); ctx.arc(0, 0, rRing, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([22, 14]);
  ctx.beginPath(); ctx.arc(0, 0, rRing * 0.82, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const rays = isMax ? 8 : 6;
  for (let k = 0; k < rays; k++) {
    const a = (k * Math.PI * 2) / rays;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (rRing - 14), Math.sin(a) * (rRing - 14));
    ctx.lineTo(Math.cos(a) * (rRing + (isMax ? 28 : 16)), Math.sin(a) * (rRing + (isMax ? 28 : 16)));
    ctx.stroke();
  }
  ctx.restore();

  // Rising Painterly Flame Ribbons & Embers (+15 Mythic Imperial Aura!)
  if (isMax) {
    for (let i = 0; i < 6; i++) {
      const ph = (animClock * 1.35 + i / 6) % 1;
      const side = (i % 2 === 0 ? -1 : 1);
      const fx = side * (55 + (i % 3) * 34) + Math.sin(animClock * 6 + i * 2) * 18;
      const fy = 45 - ph * 220;
      const fr = (26 + (i % 2) * 12) * Math.sin(ph * Math.PI);
      const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, Math.max(4, fr));
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.5, pal.main);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.82;
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy, Math.max(4, fr), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Soft Radiant Halo Glint locked to 'head' bone (+10 / +15 — subtle & atmospheric, zero flat stickers!)
function drawBoneHeadCrest(ctx, headBone, evoLv, style, animClock) {
  if (!headBone || evoLv < 10) return;
  const pal = getEvoPalette(style, evoLv);
  const bob = Math.sin(animClock * 4.2) * 5;
  const isMax = evoLv >= 15;
  ctx.save();
  ctx.translate(headBone.x, -headBone.y);
  ctx.rotate(-headBone.angle);
  ctx.translate(0, -172 + bob);
  ctx.globalCompositeOperation = 'screen';

  // Glowing ethereal golden ring halo above head
  const hg = ctx.createRadialGradient(0, 0, 8, 0, 0, isMax ? 76 : 56);
  hg.addColorStop(0, 'rgba(254,240,138,0.55)');
  hg.addColorStop(0.6, isMax ? 'rgba(249,115,22,0.28)' : 'rgba(56,189,248,0.18)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(0, 0, isMax ? 76 : 56, isMax ? 22 : 16, 0, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = isMax ? '#fef08a' : pal.hi;
  ctx.lineWidth = isMax ? 6 : 4;
  ctx.globalAlpha = isMax ? 0.85 : 0.65;
  ctx.beginPath(); ctx.ellipse(0, 0, isMax ? 56 : 44, isMax ? 13 : 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// Glowing Elemental Aura + Dynamic Slash Smear locked directly to the moving 'weapon-arm' bone!
function drawBoneWeaponEffects(ctx, weapBone, evoLv, style, clipName, t, animClock) {
  if (!weapBone) return;
  const pal = getEvoPalette(style, evoLv);
  // 1. Enchanted Weapon Blade Glow (+5 / +10 / +15)
  if (evoLv >= 5) {
    ctx.save();
    ctx.translate(weapBone.x, -weapBone.y);
    ctx.rotate(-weapBone.angle);
    ctx.globalCompositeOperation = 'screen';
    const len = evoLv >= 15 ? 210 : (evoLv >= 10 ? 175 : 135);
    const wid = evoLv >= 15 ? 42 : (evoLv >= 10 ? 30 : 20);
    const g = ctx.createLinearGradient(25, 10, len, -len * 0.72);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, pal.main);
    g.addColorStop(1, pal.hi);
    ctx.globalAlpha = evoLv >= 15 ? 0.72 : (evoLv >= 10 ? 0.55 : 0.38);
    ctx.strokeStyle = g;
    ctx.lineWidth = wid;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 6);
    ctx.lineTo(len * 0.82, -len * 0.68);
    ctx.stroke();

    // Orbiting elemental fire sparks along weapon blade
    const spN = evoLv >= 15 ? 5 : (evoLv >= 10 ? 3 : 2);
    for (let i = 0; i < spN; i++) {
      const ph = (animClock * 2.2 + i / spN) % 1;
      const sx = 45 + ph * (len * 0.78) + Math.sin(animClock * 9 + i * 2) * 14;
      const sy = -ph * (len * 0.66) + Math.cos(animClock * 8 + i * 3) * 14;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.hi;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.95;
      ctx.beginPath(); ctx.arc(sx, sy, evoLv >= 15 ? 11 : 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 2. High-Speed Pocket Knights Curved Slash Arc during 'attack' cleave!
  if (clipName === 'attack' && t >= 0.02 && t <= 0.22) {
    const u = 1 - Math.abs((t - 0.10) / 0.12);
    ctx.save();
    ctx.translate(weapBone.x + 24, -weapBone.y - 10);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.max(0, Math.min(0.92, u * 1.15));
    const rOuter = 215 * (evoLv >= 10 ? 1.18 : 1.0);
    const rInner = rOuter * 0.62;
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, -1.25, 0.75, false);
    ctx.arc(-18, 6, rInner, 0.75, -1.25, true);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = Math.max(0, Math.min(0.95, u));
    ctx.beginPath();
    ctx.arc(0, 0, rOuter * 0.94, -1.05, 0.62, false);
    ctx.arc(-10, 4, rInner * 1.12, 0.62, -1.05, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draw a live 2D Spine bone-animated Pocket Knights character (or wing-flapping Dragon Boss!) onto Canvas 2D.
 * Anchor (x, y) is exact ground contact at the feet!
 */
export function drawPkRig(ctx, rigId, opts = {}) {
  const entry = RIG_CACHE.get(rigId);
  if (!entry || !entry.ready || !entry.data) {
    if (!entry) loadOneRig(rigId);
    return false;
  }
  const rig = entry.data;
  const style = rig.pkMeta?.style || 'melee';
  const isDragon = style === 'dragon';
  const evoLv = Number(opts.evoLv || 0);
  const animClock = Number(opts.clock || opts.time || (performance.now() * 0.001));

  const clipName = (opts.clip && rig.animations?.[opts.clip]) ? opts.clip : 'idle';
  const clipMeta = entry.clips?.[clipName] || { duration: 0.9, loop: true };
  const dur = Math.max(0.05, clipMeta.duration || 0.9);
  let t = Number(opts.time || 0);
  if (clipMeta.loop) {
    t = ((t % dur) + dur) % dur;
  } else {
    t = Math.max(0, Math.min(dur, t));
  }
  const smooth = (clipName === 'idle' || clipName === 'run');
  const tf = evalWorldBones(rig, clipName, t, smooth, evoLv);

  // Subtle heroic scale growth on high evolution (+10 = 1.05x, +15 = 1.11x!)
  const evoScaleBoost = isDragon ? 1.0 : (evoLv >= 15 ? 1.11 : (evoLv >= 10 ? 1.05 : 1.0));
  const drawH = (opts.height || 138) * evoScaleBoost;
  const baseScale = drawH / 416;
  const face = opts.face === -1 ? -1 : 1;
  const sx = (opts.scaleX || 1) * baseScale * face;
  const sy = (opts.scaleY || 1) * baseScale;
  const extraRot = opts.rotate || 0;
  const x = Math.round(opts.x || 0);
  const y = Math.round(opts.y || 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.translate(x, y);
  if (extraRot) ctx.rotate(extraRot);
  ctx.scale(sx, sy);

  // 1. Back Evolution Mantle Blades & Sacred Seal behind Hero (+10 / +15!)
  if (!isDragon && evoLv >= 10) {
    drawBoneBackMantle(ctx, tf.get('torso'), evoLv, style, animClock);
  }

  const slots = rig.slots || [];
  const attachments = rig.skins?.[0]?.attachments || {};
  const hitFlash = Number(opts.hitFlash || 0);

  // 2. Render Spine 4.2 Bone-Driven Body Parts in exact back-to-front order!
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const img = entry.imgs[slot.name];
    if (!img || !img.complete || img.naturalWidth === 0) continue;
    const b = tf.get(slot.bone);
    if (!b) continue;
    const att = attachments[slot.name]?.[slot.attachment];
    if (!att) continue;

    const scX = b.scX || 1.0;
    const scY = b.scY || 1.0;
    const cx = b.x + att.x * scX * b.cos - att.y * scY * b.sin;
    const cy = b.y + att.x * scX * b.sin + att.y * scY * b.cos;
    const dw = att.width * scX;
    const dh = att.height * scY;

    ctx.save();
    ctx.translate(cx, -cy);
    ctx.rotate(-b.angle);
    ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
    if (hitFlash > 0.08) {
      const wf = getWhitePart(img);
      if (wf) {
        ctx.globalAlpha = Math.min(0.85, hitFlash * 0.85);
        ctx.drawImage(wf, -dw * 0.5, -dh * 0.5, dw, dh);
      }
    }
    ctx.restore();

    // Immediately after drawing weapon-arm, draw bone-locked weapon enchantment & cleave smear!
    if (!isDragon && slot.name === 'weapon-arm') {
      drawBoneWeaponEffects(ctx, b, evoLv, style, clipName, t, animClock);
    }
  }

  // 3. Floating Evolution Crown / Halo Crest locked to moving 'head' bone (+5 / +10 / +15!)
  if (!isDragon && evoLv >= 5) {
    drawBoneHeadCrest(ctx, tf.get('head'), evoLv, style, animClock);
  }

  ctx.restore();
  return true;
}

preloadAllPkRigs();
