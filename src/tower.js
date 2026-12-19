/**
 * tower.js — Moonlight Hanok 2.5D K-Dot Musou Action Tower (1F ~ 50F)
 * Research-backed player dopamine systems (Archero 2 · Survivor.io · Vampire Survivors · Hades · Slayer Legend):
 * - 3 Distinct Weapon Kits + Cinematic Signature Ultimates (Moon Cross-Slash / Meteor Arrow Rain / Starfall Storm)
 * - 3 Auto-Evolving God-Run Synergies (Meteor Split / Thunder Storm / Moonlight Orbit Aura)
 * - 5F/10F Multi-Pattern Bosses (Telegraph Ring, 5-Orb Flame Fan, Dragon Breath Line) + 0.18s Slow-Mo Just-Dodge Counter
 * - Physical Bouncing Coin & Stone Drops + Full-Arena Magnetic Vacuum Sweep w/ Pitch-Escalating Chime
 * - ZERO Motion Sickness Camera (<= 2.6px ONLY on Ult/Boss Kill/Counter, 0px on normal hits & Shake OFF)
 */

import {
  WEAPON_CLASSES, RULE1_ACTS, RULE3_MOVES, MAX_V1_FLOOR, MAX_HUNT_BUFF_STACKS,
  getWeaponTierIndex, getWeaponTierVisual, calcLoadoutStats, calcMobScale, calcMasterScale, calcBossScale,
  calcHuntEnemyDmg, countHuntBuffStacks, pickSmartAutoHuntBuff,
  calcFloorClearGold, getActiveSynergies, normalizeRules, getCatchupBonus, getBlackMarketPerk,
  calcMasteryBonus, calcAscensionBonus, getSimbeopStats, getHyeongStats, WEAPON_EXTREMES,
  getTowerRealm, getHuntRegionMeta, calcCorridorActiveReward,
  MARTIAL_SKILLS, WEAPON_MARTIAL_TREES, HUNT_TIME_ATTACK_SEC, HUNT_SPEED_CLEAR_SEC,
  HUNT_SKILL_BASE_CDS, HUNT_SKILL_INIT_CDS, calcHuntSpeedClearBonus,
} from './balance.js?v=pk24';
import {
  getAvatarLoadout, getEquippedWeapon, getActiveHeroKey, getAvatarThemeColor,
  getWeaponMastery, getSimbeopState, getHeroCombatBonus,
  getRegionBestFloor, setRegionFloorState,
} from './state.js?v=pk24';
import {
  ART, VFX_META, getVfxSheet, getEntityFrame, getWhiteFlash, drawCover, getGlowDisc,
  getChapterBgKey, drawChapterAmbientParticles, drawChapterForegroundDepth, getEnhanceWuxiaStyle, drawWuxiaInkAura, drawPocketKnightEvolutionAura, drawWuxiaUltCalligraphy,
  drawVfxImpactFrame, drawVfxFeatheredDecal, drawVfxRockShards, drawVfxSoftDusts, drawVfxLocalParticles, drawVfxLowHpVignette,
  drawKDotArrow, drawKDotTalisman, drawKDotTalismanDart, drawKDotFlameDart, drawKDotCrescentBlade,
  drawKDotSwordWave, drawKDotSpearWave, drawKDotSpearThrust, drawKDotSlashTrail, drawKDotLightning, drawKDotWardShield, drawKDotTierSparkles, sfx,
} from './assets.js?v=pk24';
import { drawPkRig, resolvePkRigId } from './bone_rig.js?v=pk24';

export class TowerController {
  constructor(canvas, getState, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getState = getState;
    this.cb = callbacks; // { onHud, onFloorClear, onDefeat }
    this.w = 390; this.h = 560; this.dpr = 1;
    this.active = false;
    this.paused = false;
    this._bgCache = null;
    this._bgW = 0; this._bgH = 0; this._bgDpr = 0;
    this._loCache = null; this._loFrame = -1; this._frameId = 0;
    this._synIds = new Set(); this._synList = [];
    this._vfxLast = new Map();
    this._drawList = [];
    this._hudLastTs = 0;
    this.resetRunState();
  }

  resetRunState() {
    this.region = 1;
    this.floor = 1;
    this.streak = 0;
    this.farmCycles = 0;
    this.isBreakthrough = true;
    this.floorElapsed = 0;
    this.bossBanner = null;
    this.vaultGold = 0;
    this.farmedGold = 0;
    this.vaultStones = 0;
    this.vaultElixirs = 0;
    this.buffs = { hAtk: 0, hSpd: 0, hArea: 0, hVamp: 0, hUlt: 0, hGold: 0 };
    this.player = {
      x: 110, y: 340, hp: 100, maxHp: 100, face: 1, aimAng: 0,
      atkCd: 0, dashCd: 0, dashT: 0, invuln: 0, ult: 0, swingCount: 0,
      swingAnim: 0, swingDir: 1, recoil: 0, moving: false,
      muzzleX: 130, muzzleY: 312, hurtFlash: 0, auraTick: 0,
      lungeX: 0, lungeY: 0, paladinCd: 2.5, spiritCd: 0.7,
      swordPose: 'idle', swordPoseT: 0, actionPose: 'idle', actionPoseT: 0,
      gStack: 0, peelCd: 0, frostBlockLeft: 0, hasteT: 0, hwandoIcd: 0,
      shieldHp: 0, aegisUsed: false, simbeopCd: 0, pokpungEchoCd: 0,
    };
    this.enemies = [];
    this.projs = [];
    this.enemyProjs = [];
    this.bolts = [];
    this.slashes = [];
    this.bladeArcs = [];
    this.groundRings = [];
    this.magicCircles = [];
    this.pendingHits = [];
    this.drops = [];
    this.vfx = [];
    this.floats = [];
    this.sparks = [];
    this.groundZones = [];
    this.decals = [];
    this.rockShards = [];
    this.softDusts = [];
    this.localParts = [];
    this.impactFrame = null;
    this.ultQueue = [];
    this.deathPops = [];
    this.killCombo = 0;
    this.comboTimer = 0;
    this.comboPop = 0;
    this.waveLeft = 0;
    this.waveTotal = 0;
    this.flankAlerted = false;
    this.bossPending = false;
    this._spawnToggle = 0;
    this.spawnCd = 0;
    this.kills = 0;
    this.trauma = 0;
    this.camZoom = 1.0;
    this.camFocusX = 200;
    this.worldW = 1560;
    this.camX = 0;
    this.corridorStage = 0;
    this.stageSpawned = [false, false, false];
    this.advancing = false;
    this.advanceCueT = 0;
    this.gateBroken = false;
    this.gateX = 1485;
    this.hitstop = 0;
    this.hitstopCd = 0;
    this.slowMoT = 0;
    this.clearHarvestT = 0;
    this.lootChimeStep = 0;
    this.boss = null;
    this.telegraph = null;
    this.beamTelegraph = null;
    this.bossPatternIdx = 0;
    this.timeAttackLimit = 0;
    this.timeAttackLeft = 0;
    this.huntSkills = [];
    this._huntSkillsCls = '';
    this.skillGlobalCd = 0;
    this.drag = { active: false, tx: 0, ty: 0 };
    this.keys = {};
    this._vfxLast?.clear();
    this._hudLastTs = 0;
    this._refreshSynergyCache();
  }

  _refreshSynergyCache() {
    this._synList = getActiveSynergies(this.buffs || {});
    this._synIds = new Set(this._synList.map(s => s.id));
  }

  _getBgKeyForRun() {
    const fl = this.floor || 1;
    if (this.region === 2) {
      if (fl >= 76) return 'fortress';
      if (fl >= 51) return 'snow';
      if (fl >= 26) return 'bamboo';
      return 'fortress';
    }
    return getChapterBgKey(fl, false);
  }

  _ensureBgCache() {
    const bgKey = this._getBgKeyForRun();
    const scrollImg = ART.huntScrollBgs?.[bgKey];
    const bgImg = (scrollImg && scrollImg.naturalWidth > 0) ? scrollImg : (ART.bgs?.[bgKey] || ART.bg);
    if (!bgImg || !bgImg.naturalWidth || this.w < 10 || this.h < 10) return null;
    const isScrollArt = (bgImg === scrollImg);
    if (this._bgCache && this._bgKey === bgKey && this._bgIsScroll === isScrollArt && this._bgW === this.w && this._bgH === this.h && this._bgDpr === this.dpr) {
      return this._bgCache;
    }
    // v10.2.0 True Aspect-Preserving Panoramic Side-Scroll Strip (ZERO stretched perspective, ZERO fillRect boxes!)
    const tileH = Math.round(this.h * 0.90);
    const aspect = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
    const tileW = Math.max(this.w, Math.round(tileH * aspect));
    const stripW = tileW * 2;
    const c = document.createElement('canvas');
    c.width = Math.round(stripW * this.dpr);
    c.height = Math.round(this.h * this.dpr);
    const g = c.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    // Fill dark slate base under bottom HUD bar
    g.fillStyle = '#0e0b0a';
    g.fillRect(0, 0, stripW, this.h);
    // Draw [normal | horizontally-flipped] side-scrolling panorama preserving natural 16:9 proportions!
    g.drawImage(bgImg, 0, 0, tileW, tileH);
    g.save();
    g.translate(stripW, 0);
    g.scale(-1, 1);
    g.drawImage(bgImg, 0, 0, tileW, tileH);
    g.restore();
    // Smooth dark bottom transition right beneath the flagstone edge into the bottom controls dock
    const fadeG = g.createLinearGradient(0, tileH - 36, 0, this.h);
    fadeG.addColorStop(0, 'rgba(12,9,8,0)');
    fadeG.addColorStop(0.55, 'rgba(12,9,8,0.82)');
    fadeG.addColorStop(1, 'rgba(10,8,7,0.96)');
    g.fillStyle = fadeG;
    g.fillRect(0, tileH - 36, stripW, this.h - tileH + 36);
    // Gentle top atmospheric fade so HUD bar stays crisp
    const topG = g.createLinearGradient(0, 0, 0, Math.round(this.h * 0.20));
    topG.addColorStop(0, 'rgba(8,6,10,0.52)');
    topG.addColorStop(1, 'rgba(8,6,10,0)');
    g.fillStyle = topG;
    g.fillRect(0, 0, stripW, Math.round(this.h * 0.20));
    this._bgCache = c;
    this._bgStripW = stripW;
    this._bgKey = bgKey;
    this._bgIsScroll = isScrollArt;
    this._bgW = this.w; this._bgH = this.h; this._bgDpr = this.dpr;
    return c;
  }

  _triggerHitstop(dur, force = false) {
    if (!force && this.hitstopCd > 0) return;
    const S = this.getState();
    const turbo = Number(S.cfg?.turbo || 1);
    const effDur = turbo >= 2 ? Math.min(0.026, dur * 0.55) : Math.min(0.044, dur);
    this.hitstop = Math.max(this.hitstop, effDur);
    this.hitstopCd = force ? 0.16 : (turbo >= 2 ? 0.30 : 0.24);
  }

  resize() {
    const r = this.canvas.parentElement?.getBoundingClientRect();
    if (!r || r.width < 10 || r.height < 10) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.round(r.width);
    this.h = Math.round(r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  _bindControls() {
    const pos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active || this.paused) return;
      const p = pos(e);
      this.drag = { active: true, tx: p.x, ty: p.y };
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drag.active) return;
      const p = pos(e);
      this.drag.tx = p.x; this.drag.ty = p.y;
    });
    const end = () => { this.drag.active = false; };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space' && this.active && !this.paused) { e.preventDefault(); this.triggerDash(true); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
  }

  hasSynergy(id) {
    return this._synIds.has(id);
  }

  applyHuntBuff(id) {
    if (countHuntBuffStacks(this.buffs) >= MAX_HUNT_BUFF_STACKS) return false;
    if (id && Object.prototype.hasOwnProperty.call(this.buffs, id)) {
      this.buffs[id] = (this.buffs[id] || 0) + 1;
      this._refreshSynergyCache();
      return true;
    }
    return false;
  }

  _loadout() {
    if (this._loCache && this._loFrame === this._frameId) return this._loCache;
    const S = this.getState();
    const av = getAvatarLoadout(S);
    const cls = av.weapon?.cls || 'hwando';
    const rawLo = calcLoadoutStats(av.weapon, av.armor.id, av.offhand.id, this.buffs.hAtk, av.rules, av.enchant.id);
    const wm = getWeaponMastery(S, cls);
    const mBon = calcMasteryBonus(wm.lv);
    const ascBon = calcAscensionBonus(S.ascensionTier || 0);
    const simbeop = getSimbeopState(S).info;
    const hyeong = getHyeongStats(cls, wm.hyeongStar || 1);
    const extId = wm.extremeId && WEAPON_EXTREMES[wm.extremeId]?.weaponCls === cls ? wm.extremeId : null;
    const extreme = extId ? WEAPON_EXTREMES[extId] : null;
    const hb = getHeroCombatBonus(S);
    const sBon = hb.statBon;
    const tBon = hb.temperBon;
    const combat = { ...(rawLo.combat || {}) };
    if (mBon.critAdd) combat.critAdd = (combat.critAdd || 0) + mBon.critAdd;
    if (mBon.critDmgAdd) combat.critDmg = (combat.critDmg || 1.85) + mBon.critDmgAdd;
    if (mBon.cdReduceSec) combat.spdMult = (combat.spdMult || 1.0) * (1 + mBon.cdReduceSec * 0.14);
    if (sBon.critAdd) combat.critAdd = (combat.critAdd || 0) + sBon.critAdd;
    if (sBon.critDmgAdd) combat.critDmg = (combat.critDmg || 1.85) + sBon.critDmgAdd;
    if (sBon.huntSpdMult > 1) combat.spdMult = (combat.spdMult || 1.0) * sBon.huntSpdMult;
    if (sBon.defAdd > 0) combat.dmgTakenMult = (combat.dmgTakenMult || 1.0) * (100 / (100 + sBon.defAdd));
    if (extId === 'ext_sw_moon') combat.critAdd = (combat.critAdd || 0) + 0.12;
    else if (extId === 'ext_sw_counter') { combat.dmgTakenMult = (combat.dmgTakenMult || 1.0) * 0.84; combat.reflectPct = (combat.reflectPct || 0) + 0.08; }
    else if (extId === 'ext_sp_wind') combat.spdMult = (combat.spdMult || 1.0) * 1.15;
    else if (extId === 'ext_bw_snipe') combat.critDmg = (combat.critDmg || 1.85) + 0.35;
    else if (extId === 'ext_bw_poison' || extId === 'ext_st_freeze') combat.critAdd = (combat.critAdd || 0) + 0.08;
    const atkMult = mBon.statMult * ascBon.statMult * (hyeong.tier?.dmgMult || 1.0) * sBon.atkMult * tBon.statMult;
    const hpMult = mBon.statMult * ascBon.statMult * sBon.hpMult * tBon.statMult;
    this._loCache = {
      ...rawLo,
      mw: av.weapon,
      atk: Math.max(1, Math.round(rawLo.atk * atkMult)),
      maxHp: Math.max(20, Math.round(rawLo.maxHp * hpMult)),
      combat,
      wm, mBon, ascBon, simbeop, hyeong, extId, extreme, hb,
    };
    this._loFrame = this._frameId;
    return this._loCache;
  }

  startExpedition(startFloor = 1, region = 1) {
    this.resetRunState();
    this.region = Number(region) === 2 ? 2 : 1;
    this.active = true;
    this.paused = false;
    this.floor = Math.max(1, Math.min(MAX_V1_FLOOR, startFloor));
    const lo = this._loadout();
    this.player.maxHp = lo.maxHp;
    this.player.hp = this.player.maxHp;
    this._setupFloor(this.floor);
  }

  continueNextFloor() {
    this.floor = Math.min(MAX_V1_FLOOR, this.floor + 1);
    this.paused = false;
    this.player.hp = Math.min(this.player.maxHp, Math.round(this.player.hp + this.player.maxHp * 0.25));
    this._setupFloor(this.floor);
  }

  stop() {
    this.active = false;
    this.paused = false;
  }

  cashoutAndStop() {
    const out = { gold: this.vaultGold || 0, stones: this.vaultStones || 0, elixirs: this.vaultElixirs || 0 };
    this.vaultGold = 0; this.vaultStones = 0; this.vaultElixirs = 0;
    this.stop();
    return out;
  }

  _bounds() {
    // v10.5.0 Ground heroes & monsters on stone road cleanly above slim 3+1 Skill Bar + EXP Bar!
    const top = Math.max(194, Math.round(this.h * 0.60));
    const bot = Math.max(top + 58, this.h - (this.boss ? 168 : 150));
    return { top, bot };
  }

  _syncHuntSkills(resetCds = false) {
    const lo = this._loadout();
    const cls = lo.mw?.cls || 'hwando';
    const tree = WEAPON_MARTIAL_TREES[cls] || WEAPON_MARTIAL_TREES.hwando;
    const rawOrder = (Array.isArray(lo.wm?.order) && lo.wm.order.length === 3) ? lo.wm.order : tree.basics;
    const cdCut = Number(lo.mBon?.cdReduceSec || 0);
    const windMult = (lo.extId === 'ext_sp_wind') ? 0.85 : 1.0;
    const clsChanged = this._huntSkillsCls !== cls || this.huntSkills.length !== 3;
    this._huntSkillsCls = cls;

    const next = rawOrder.slice(0, 3).map((id, idx) => {
      const def = MARTIAL_SKILLS[id] || MARTIAL_SKILLS[tree.basics[idx]] || MARTIAL_SKILLS.sw_yeon;
      const baseCd = HUNT_SKILL_BASE_CDS[idx] ?? 5.5;
      const maxCd = Math.max(2.4, +((baseCd - cdCut) * windMult).toFixed(2));
      const prev = (!resetCds && !clsChanged) ? this.huntSkills[idx] : null;
      const initCd = HUNT_SKILL_INIT_CDS[idx] ?? (0.8 + idx * 1.4);
      const cd = prev ? Math.min(maxCd, Math.max(0, prev.cd)) : Math.min(maxCd, initCd);
      return {
        idx,
        id: def.id,
        icon: def.icon || '⚡',
        label: def.label || '스킬',
        short: def.short || def.label || '초식',
        col: def.col || '#5eead4',
        cd,
        maxCd,
      };
    });
    this.huntSkills = next;
  }

  triggerMartialSkill(slotIdx = 0, isManual = false) {
    if (!this.active || this.paused || this.clearHarvestT > 0) return false;
    this._syncHuntSkills(false);
    const sk = this.huntSkills[slotIdx];
    if (!sk || sk.cd > 0.02) return false;
    const lo = this._loadout();
    const p = this.player;
    const wCls = lo.mw?.cls || 'hwando';

    // Pick nearest living enemy (for manual cast allow casting defensive/buff skills even without enemy nearby)
    let near = null, minD = 9999;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < minD) { minD = d; near = e; }
    }
    const isSelfUtility = (sk.id === 'sw_heul' || sk.id === 'bl_gihap' || sk.id === 'sp_hoijeon' || sk.id === 'st_ward');
    if (!near && !isSelfUtility) return false;

    sk.cd = sk.maxCd;
    this.skillGlobalCd = 0.42;
    p.ult = Math.min(100, (p.ult || 0) + 14);
    p.swingAnim = 1.0;
    p.swordPose = 'slash';
    p.swordPoseT = 0.36;
    p.actionPose = 'attack';
    p.actionPoseT = 0.36;

    const ampM = (!isSelfUtility && (p.skillAmpT || 0) > 0) ? 1.45 : 1.0;
    if (ampM > 1) p.skillAmpT = 0;
    const skillPow = this._calcAtk()
      * (lo.mBon?.skillMult || 1.0)
      * (lo.hb?.statBon?.skillMult || 1.0)
      * (lo.hyeong?.tier?.dmgMult || 1.0)
      * ampM;

    const hitCone = (rangeX, rangeY, mult, opts = {}) => {
      let hits = 0;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = (e.x - p.x) * p.face;
        const dy = Math.abs(e.y - p.y);
        const inHit = opts.around
          ? (Math.hypot(e.x - p.x, e.y - p.y) <= rangeX + e.r)
          : (dx >= -28 && dx <= rangeX + e.r && dy <= rangeY + e.r);
        if (!inHit) continue;
        hits++;
        this._hitEnemy(e, skillPow * mult, !!opts.forceCrit, opts.dmgType || 'phys', false, true);
        if (opts.shredSec) e.shredT = Math.max(e.shredT || 0, opts.shredSec);
        if (opts.stunSec) e.stunT = Math.max(e.stunT || 0, (e.boss ? opts.stunSec * 0.45 : opts.stunSec));
        if (opts.slowSec) e.slowT = Math.max(e.slowT || 0, opts.slowSec);
        if (opts.rootSec) e.rootT = Math.max(e.rootT || 0, (e.boss ? opts.rootSec * 0.45 : opts.rootSec));
        if (opts.burnSec) {
          e.burnT = Math.max(e.burnT || 0, opts.burnSec);
          e.burnDmg = Math.max(e.burnDmg || 0, Math.round(skillPow * 0.24));
        }
        if (opts.kb && !e.boss && !e.isElite) {
          e.kbVx = (e.kbVx || 0) + p.face * Math.min(145, opts.kb * 9.0);
        }
      }
      return hits;
    };

    const col = sk.col || '#5eead4';
    const skyCallY = Math.min(p.y - 118, this._bounds().top - 74);
    this._pushFloat({
      x: p.x, y: skyCallY, vy: -20,
      txt: `${sk.icon} ${sk.label}!!`, col, sz: 12, life: 0.78, maxLife: 0.78,
    });
    this._addMicroShake(0.18);

    switch (sk.id) {
      // ── 🗡️ 성기사 (hwando) ──
      case 'sw_yeon':
        p.hasteT = Math.max(p.hasteT || 0, 3.5);
        this.spawnVfx('double_slash', p.x + p.face * 22, p.y + 4, { flip: p.face < 0, scale: 1.45 });
        this.bladeArcs.push(
          { x: p.x + p.face * 24, y: p.y - 18, ang: p.face > 0 ? -0.25 : Math.PI + 0.25, r: 78, dir: p.face, col, heavy: true, life: 0.28, maxLife: 0.28 },
          { x: p.x + p.face * 42, y: p.y - 12, ang: p.face > 0 ? 0.22 : Math.PI - 0.22, r: 86, dir: -p.face, col: '#fef08a', heavy: false, life: 0.26, maxLife: 0.26 },
        );
        sfx.play('hwando', 0.72, 1.14, 60);
        hitCone(158, 76, 1.50, { kb: 10 });
        break;
      case 'sw_baldo':
        p.dashVx = p.face * 210;
        p.lungeX = p.face * 12;
        p.skillAmpT = 5.0;
        this.spawnVfx('sword_slash', p.x + p.face * 20, p.y + 4, { flip: p.face < 0, scale: 1.55 });
        this.slashes.push({ x1: p.x - p.face * 28, y1: p.y - 24, x2: p.x + p.face * 150, y2: p.y - 24, col: '#a7f3d0', life: 0.28, maxLife: 0.28, pierce: true });
        sfx.play('hwando', 0.78, 0.96, 60);
        hitCone(176, 74, 1.85, { forceCrit: true, kb: 10 });
        break;
      case 'sw_heul': {
        const sh = Math.round(p.maxHp * 0.14);
        p.shieldHp = Math.min(Math.round(p.maxHp * 0.45), (p.shieldHp || 0) + sh);
        this.spawnVfx('spin_slash', p.x, p.y + 4, { scale: 1.40 });
        this.spawnVfx('parry', p.x + p.face * 12, p.y - 14, { scale: 1.15 });
        sfx.play('parry', 0.70, 1.05, 60);
        hitCone(136, 90, 1.25, { around: true, kb: 22 });
        break;
      }

      // ── ⚔️ 대검 (sword) ──
      case 'bl_naeryeo':
        p.swordPose = 'slam'; p.swordPoseT = 0.44;
        this.spawnVfx('heavy_cleave', p.x + p.face * 26, p.y + 4, { flip: p.face < 0, scale: 1.68 });
        this._spawnDecal('crater', p.x + p.face * 62, p.y + 4, 64, '#f97316', 3.0);
        this._spawnSlamDebris(p.x + p.face * 62, p.y + 4, 8, '#f97316');
        sfx.play('sword', 0.82, 0.84, 60);
        hitCone(175, 86, 2.15, { forceCrit: true, burnSec: 3.5, kb: 12 });
        break;
      case 'bl_pagap':
        this.spawnVfx('heavy_cleave', p.x + p.face * 20, p.y + 4, { flip: p.face < 0, scale: 1.48 });
        if (this.groundRings.length < 10) this.groundRings.push({ x: p.x + p.face * 48, y: p.y + 2, r: 16, maxR: 112, col: '#fbbf24', life: 0.34, maxLife: 0.34 });
        sfx.play('sword', 0.76, 0.94, 60);
        hitCone(165, 80, 1.65, { shredSec: 4.5, kb: 14 });
        break;
      case 'bl_gihap': {
        p.atkBuffT = 4.5;
        p.skillAmpT = 5.0;
        const sh = Math.round(p.maxHp * 0.12);
        p.shieldHp = Math.min(Math.round(p.maxHp * 0.45), (p.shieldHp || 0) + sh);
        this.spawnVfx('holy_pillar', p.x, p.y + 6, { scale: 0.78, startFrame: 12 });
        if (this.groundRings.length < 10) this.groundRings.push({ x: p.x, y: p.y + 2, r: 14, maxR: 122, col: '#fb7185', life: 0.38, maxLife: 0.38 });
        sfx.play('ult', 0.60, 1.12, 80);
        hitCone(130, 88, 1.15, { around: true, kb: 16 });
        break;
      }

      // ── 🔱 성창 (dagger) ──
      case 'sp_yeonhwan':
        p.lungeX = p.face * 14;
        for (let k = -1; k <= 1; k++) {
          this.slashes.push({
            x1: p.x + p.face * 4, y1: p.y - 30 + k * 6,
            x2: p.x + p.face * (178 + (k === 0 ? 18 : 0)), y2: p.y - 30 + k * 18,
            col: k === 0 ? '#fb7185' : '#5eead4', spearThrust: true, heavy: k === 0, pierce: true, life: 0.34, maxLife: 0.34,
          });
        }
        this.spawnVfx('spin_slash', p.x + p.face * 34, p.y + 4, { flip: p.face < 0, scale: 1.32 });
        sfx.play('dagger', 0.78, 1.06, 60);
        hitCone(188, 82, 1.78, { burnSec: 4.0, kb: 8 });
        break;
      case 'sp_doljin':
        p.dashVx = p.face * 235;
        p.lungeX = p.face * 14;
        this.slashes.push({
          x1: p.x - p.face * 24, y1: p.y - 30,
          x2: p.x + p.face * 195, y2: p.y - 30,
          col: '#5eead4', spearThrust: true, heavy: true, pierce: true, life: 0.36, maxLife: 0.36,
        });
        this._spawnLocalParticles(p, '#5eead4', 7, 'trail');
        sfx.play('dagger', 0.80, 0.94, 60);
        hitCone(198, 72, 2.02, { forceCrit: true, stunSec: 1.1, kb: 14 });
        break;
      case 'sp_hoijeon': {
        const sh = Math.round(p.maxHp * 0.13);
        const hl = Math.round(p.maxHp * 0.10);
        p.shieldHp = Math.min(Math.round(p.maxHp * 0.45), (p.shieldHp || 0) + sh);
        p.hp = Math.min(p.maxHp, p.hp + hl);
        this.spawnVfx('spin_slash', p.x, p.y + 4, { scale: 1.46 });
        this.spawnVfx('holy_pillar', p.x, p.y + 6, { scale: 0.70, startFrame: 14 });
        sfx.play('parry', 0.68, 1.02, 60);
        hitCone(140, 92, 1.18, { around: true, kb: 22 });
        break;
      }

      // ── 🏹 장궁 (bow) ──
      case 'bw_soksa': {
        p.hasteT = Math.max(p.hasteT || 0, 3.5);
        const aim = near ? Math.atan2((near.y - 12) - (p.y - 26), Math.max(24, near.x - p.x)) : 0;
        for (const spread of [-0.22, -0.11, 0, 0.11, 0.22]) {
          const a = aim + spread;
          this.projs.push({
            kind: 'arrow', x: p.x + p.face * 22, y: p.y - 28,
            vx: Math.cos(a) * 580, vy: Math.sin(a) * 580,
            r: 10, dmg: skillPow * 0.78, pierce: 2, hit: new Set(), dmgType: 'phys', life: 1.15, lv: lo.mw?.lv || 0,
          });
        }
        sfx.play('bow', 0.74, 1.14, 60);
        break;
      }
      case 'bw_gwantong': {
        const aim = near ? Math.atan2((near.y - 12) - (p.y - 26), Math.max(24, near.x - p.x)) : 0;
        this.projs.push({
          kind: 'mega_arrow', sniperShot: true, forceCrit: true,
          x: p.x + p.face * 24, y: p.y - 28,
          vx: Math.cos(aim) * 690, vy: Math.sin(aim) * 690,
          r: 14, dmg: skillPow * 2.25, pierce: 8, hit: new Set(), dmgType: 'phys', life: 1.25, lv: lo.mw?.lv || 0,
        });
        sfx.play('bow', 0.80, 0.92, 60);
        break;
      }
      case 'bw_backstep': {
        p.dashVx = -p.face * 215;
        const sh = Math.round(p.maxHp * 0.12);
        p.shieldHp = Math.min(Math.round(p.maxHp * 0.45), (p.shieldHp || 0) + sh);
        this.spawnVfx('feather_burst', p.x, p.y - 8, { scale: 1.05 });
        const aim = near ? Math.atan2((near.y - 12) - (p.y - 26), Math.max(24, near.x - p.x)) : 0;
        for (const spread of [-0.14, 0, 0.14]) {
          const a = aim + spread;
          this.projs.push({
            kind: 'arrow', x: p.x + p.face * 18, y: p.y - 28,
            vx: Math.cos(a) * 540, vy: Math.sin(a) * 540,
            r: 10, dmg: skillPow * 0.95, pierce: 2, hit: new Set(), dmgType: 'phys', life: 1.05, lv: lo.mw?.lv || 0,
          });
        }
        hitCone(210, 88, 0.55, { rootSec: 1.2, kb: 12 });
        sfx.play('dodge', 0.68, 1.08, 60);
        break;
      }

      // ── 🔮 스태프 (staff) ──
      case 'st_fire': {
        const tx = near ? near.x : (p.x + p.face * 130);
        const ty = near ? near.y : p.y;
        this.spawnVfx('flame_pillar', tx, ty + 6, { scale: 1.08 });
        this.spawnVfx('small_explosion', tx, ty - 8, { scale: 1.12 });
        this._spawnDecal('crater', tx, ty + 4, 58, '#f97316', 2.8);
        sfx.play('ult', 0.66, 1.12, 70);
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 120 + e.r) {
            this._hitEnemy(e, skillPow * 1.95, true, 'magic', false, true);
            e.burnT = Math.max(e.burnT || 0, 5.0);
            e.burnDmg = Math.max(e.burnDmg || 0, Math.round(skillPow * 0.28));
          }
        }
        break;
      }
      case 'st_frost': {
        const tx = near ? near.x : (p.x + p.face * 130);
        const ty = near ? near.y : p.y;
        this.spawnVfx('magic_circle_cast', tx, ty + 4, { scale: 1.25 });
        if (this.groundRings.length < 10) this.groundRings.push({ x: tx, y: ty + 2, r: 16, maxR: 124, col: '#38bdf8', life: 0.42, maxLife: 0.42 });
        sfx.play('staff', 0.76, 1.08, 60);
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 128 + e.r) {
            this._hitEnemy(e, skillPow * 1.55, false, 'magic', false, true);
            e.stunT = Math.max(e.stunT || 0, e.boss ? 0.75 : 1.75);
            e.slowT = Math.max(e.slowT || 0, 3.5);
          }
        }
        break;
      }
      case 'st_ward': {
        const sh = Math.round(p.maxHp * 0.14);
        const hl = Math.round(p.maxHp * 0.12);
        p.shieldHp = Math.min(Math.round(p.maxHp * 0.45), (p.shieldHp || 0) + sh);
        p.hp = Math.min(p.maxHp, p.hp + hl);
        this.spawnVfx('holy_pillar', p.x, p.y + 6, { scale: 0.85, startFrame: 12 });
        if (this.groundRings.length < 10) this.groundRings.push({ x: p.x, y: p.y + 2, r: 16, maxR: 130, col: '#818cf8', life: 0.38, maxLife: 0.38 });
        sfx.play('parry', 0.66, 1.08, 60);
        hitCone(145, 95, 1.15, { around: true, dmgType: 'magic', kb: 20 });
        break;
      }
      default:
        hitCone(150, 75, 1.45, {});
        break;
    }

    // Extreme synergy bonus on skill cast!
    if (lo.extId === 'ext_sw_moon' && near) {
      this._hitEnemy(near, skillPow * 0.62, false, 'magic', false, true);
    } else if (lo.extId === 'ext_st_thunder' && near) {
      this.bolts.push({ x1: near.x, y1: near.y - 160, x2: near.x, y2: near.y - 14, col: '#c084fc', life: 0.28 });
      this._hitEnemy(near, skillPow * 0.55, false, 'magic', false, true);
    }
    return true;
  }

  _setupFloor(fl) {
    const S = this.getState();
    const reg = this.region === 2 ? 2 : 1;
    this.isBreakthrough = (fl > getRegionBestFloor(S, reg));
    this.floorElapsed = 0;
    this.timeAttackLimit = (this.isBreakthrough || fl % 5 === 0) ? HUNT_TIME_ATTACK_SEC : 0;
    this.timeAttackLeft = this.timeAttackLimit;
    this.skillGlobalCd = 0;
    this._syncHuntSkills(false);
    this.bossBanner = null;
    this._resetSeq = (this._resetSeq || 0) + 1;
    this.enemies = []; this.projs = []; this.enemyProjs = []; this.bolts = []; this.slashes = [];
    this.bladeArcs = []; this.groundRings = []; this.magicCircles = []; this.pendingHits = [];
    this.player.swordPose = 'idle'; this.player.swordPoseT = 0;
    this.player.actionPose = 'idle'; this.player.actionPoseT = 0;
    this.drops = []; this.vfx = []; this.floats = []; this.sparks = []; this.groundZones = []; this.ultQueue = [];
    this.decals = []; this.rockShards = []; this.softDusts = []; this.localParts = []; this.deathPops = []; this.impactFrame = null;
    this.telegraph = null; this.beamTelegraph = null; this.boss = null;
    this.camZoom = 1.0;
    this.worldW = 1560;
    this.gateX = 1485;
    this.camX = 0;
    this.corridorStage = 0; // 0: 선봉(0~100보), 1: 정예(100~200보), 2: 관문 수문고수/대보스(200~300보)
    this.stageSpawned = [true, false, false];
    this.advancing = false;
    this.advanceCueT = 0;
    this.gateBroken = false;
    this.bossPending = true;
    this.flankAlerted = false;
    this._spawnToggle = 0;
    this.clearHarvestT = 0; this.slowMoT = 0; this.lootChimeStep = 0; this.bossPatternIdx = 0;
    const isBoss = (fl % 5 === 0);
    const realm = getTowerRealm(fl, this.region);
    const lo = this._loadout();
    const { top, bot } = this._bounds();
    this.player.maxHp = lo.maxHp;
    this.player.hp = Math.min(this.player.maxHp, Math.max(this.player.hp, Math.round(this.player.maxHp * 0.65)));
    // v10.1.0 Long Joseon Corridor Run — Hero starts at corridor entrance (x=96) and charges through 300보!
    this.player.x = 96;
    this.player.y = Math.round((top + bot) * 0.56);
    this.player.face = 1;
    this.player.dashVx = 0;
    this.player.aegisUsed = false;
    this.player.shieldHp = lo.combat?.awakeStartShieldPct ? Math.round(this.player.maxHp * lo.combat.awakeStartShieldPct) : 0;
    this.player.gStack = 0;
    this.player.peelCd = 0;
    this.player.hasteT = 0;
    this.player.hwandoIcd = 0;
    this.player.frostBlockLeft = lo.enchant?.ccBlockCharges || 0;
    if (lo.enchant?.startUlt > 0) this.player.ult = Math.min(100, Math.max(this.player.ult, lo.enchant.startUlt));

    const stage0Count = isBoss ? 4 : 5;
    const stage1Count = isBoss ? 5 : 6;
    const stage2Escorts = isBoss ? (fl % 10 === 0 ? 2 : 2) : 2;
    this._stagePlan = { stage0Count, stage1Count, stage2Escorts };
    this.waveTotal = stage0Count + stage1Count + stage2Escorts + (fl % 10 === 0 ? 2 : 1);
    this.waveLeft = stage1Count + stage2Escorts; // Stage 0 spawns immediately below
    this.spawnCd = 0.45;
    this.kills = 0;

    // Stage 0 Vanguard Pack ahead down the corridor (x = 310..500)
    for (let i = 0; i < stage0Count; i++) {
      this._spawnMobAt(305 + (i * 36) + Math.random() * 24, i, stage0Count, false);
    }
    this.bossBanner = {
      txt: `${realm.icon} ${this.region === 2 ? '2막 ' : ''}${fl}F ${realm.name} · 몬스터 토벌 개시!`,
      seal: realm.shortProv,
      col: realm.col || '#fde047',
      life: 1.15,
      maxLife: 1.15,
    };
    this.cb.onHud(this._hudSnap());
  }

  _chapterTheme(fl = this.floor) {
    if (this.region === 2) {
      if (fl >= 76) return { idx: 4, bossName: '후지 천마 대황제', wardenName: '혈월 막부 대장군', eliteName: '혈월 천마 몬스터', col: '#fb7185', glow: 'rgba(251,113,133,0.38)', seal: '천마' };
      if (fl >= 51) return { idx: 3, bossName: '구미 백귀 신궁왕', wardenName: '교토 텐구 대장군', eliteName: '백귀 야행 몬스터', col: '#c084fc', glow: 'rgba(192,132,252,0.36)', seal: '백귀' };
      if (fl >= 26) return { idx: 2, bossName: '오사카 흑갑 오니왕', wardenName: '세토 붉은 신사장', eliteName: '흑철 오니 몬스터', col: '#fb923c', glow: 'rgba(251,146,60,0.36)', seal: '오니' };
      return { idx: 1, bossName: '현해탄 흑조 해룡왕', wardenName: '대마 흑조 대장군', eliteName: '흑조 해협 몬스터', col: '#38bdf8', glow: 'rgba(56,189,248,0.36)', seal: '흑조' };
    }
    if (fl >= 76) return { idx: 4, bossName: '현무 빙설 용왕', wardenName: '설산 혹한 장군', eliteName: '빙설 수문 몬스터', col: '#7dd3fc', glow: 'rgba(125,211,252,0.34)', seal: '설산' };
    if (fl >= 51) return { idx: 3, bossName: '적염 마왕 고블린', wardenName: '화옥 대장군', eliteName: '적염 돌격 몬스터', col: '#fb7185', glow: 'rgba(251,113,133,0.34)', seal: '성채' };
    if (fl >= 26) return { idx: 2, bossName: '청죽 취풍 용왕', wardenName: '대숲 검귀 대장', eliteName: '죽림 암습 몬스터', col: '#5eead4', glow: 'rgba(94,234,212,0.34)', seal: '죽림' };
    return { idx: 1, bossName: '심연 청룡 용왕', wardenName: '성채 고블린 대장', eliteName: '정예 수호 몬스터', col: '#fde047', glow: 'rgba(253,224,71,0.34)', seal: '등장' };
  }

  _spawnStage1Pack() {
    if (this.stageSpawned[1]) return;
    this.stageSpawned[1] = true;
    const cnt = this._stagePlan?.stage1Count || 5;
    for (let i = 0; i < cnt; i++) {
      const isElite = (i === 0) || ((this.region === 2 || this.floor >= 26) && i === cnt - 1);
      this._spawnMobAt(820 + i * 38 + Math.random() * 24, i, cnt, isElite);
      this.waveLeft = Math.max(0, this.waveLeft - 1);
    }
    const cth = this._chapterTheme(this.floor);
    this.bossBanner = {
      txt: `⚔️ 회랑 중반 정예 수문대 출현! (150보)`,
      seal: '정예',
      col: cth.col || '#5eead4',
      life: 1.15,
      maxLife: 1.15,
    };
    sfx.play('floor_step', 0.28, 1.05, 180);
  }

  _spawnYokaiCaptain() {
    const fl = this.floor;
    const effFl = this.region === 2 ? (100 + fl) : fl;
    const { top, bot } = this._bounds();
    const realm = getTowerRealm(fl, this.region);
    const cth = this._chapterTheme(fl);
    const capKeys = effFl >= 10 ? ['mob_golem', 'mob_archer', 'mob_slime'] : (effFl >= 4 ? ['mob_archer', 'mob_slime', 'mob_goblin'] : ['mob_goblin', 'mob_slime']);
    const cKey = capKeys[(fl - 1) % capKeys.length];
    const kindNames = this.region === 2
      ? {
        mob_goblin: '흑조 몬스터 두목',
        mob_slime: '화마 오니 수장',
        mob_archer: '텐구 신궁 대장',
        mob_golem: '흑철 수호 무장',
      }
      : {
        mob_goblin: '고블린 우두머리',
        mob_slime: '불고블린 수장',
        mob_archer: '몬스터 명사수 대장',
        mob_golem: '수호 장승 대장',
      };
    const mScale = calcMasterScale(fl, this.region);
    const capBoost = 1.25 + Math.min(0.65, Math.max(0, effFl - 1) * 0.04);
    const cHp = Math.round(490 * mScale * capBoost);
    const capTitle = `👹 [우두머리] ${realm.shortProv} ${kindNames[cKey] || '몬스터 대장'}`;
    const cap = {
      id: 'boss',
      key: cKey,
      isCaptain: true,
      boss: true,
      isElite: true,
      eliteCol: cth.col || realm.col || '#fde047',
      displayName: capTitle,
      x: 1385,
      y: Math.round((top + bot) * 0.54),
      hp: cHp, maxHp: cHp, hpTrail: cHp,
      r: 28,
      spd: cKey === 'mob_golem' ? 66 : 80,
      atkCd: 1.35, hitFlash: 0, sx: 1, sy: 1, recoilX: 0,
      pose: 'idle', poseT: 0,
      stunT: 0, rootT: 0, slowT: 0, shredT: 0, burnT: 0, burnTick: 0, burnDmg: 0,
      entryT: 0.22, entryDur: 0.22, entryLanded: false,
    };
    this.enemies.push(cap);
    this.boss = cap;
    this.bossPending = false;
    this.bossBanner = {
      txt: `${capTitle} 출현!!`,
      seal: '우두머리',
      col: cth.col || '#fde047',
      life: 2.0,
      maxLife: 2.0,
    };
    sfx.play('floor_step', 0.34, 0.86, 180);
    return cap;
  }

  _spawnStage2Gate() {
    if (this.stageSpawned[2]) return;
    this.stageSpawned[2] = true;
    const fl = this.floor;
    const isBoss = (fl % 5 === 0);
    const escorts = this._stagePlan?.stage2Escorts || 2;
    if (isBoss) {
      this._spawnBoss();
    } else {
      this._spawnYokaiCaptain();
    }
    for (let k = 0; k < escorts; k++) {
      this._spawnMobAt(1290 + k * 48, k, Math.max(2, escorts), false);
      this.waveLeft = Math.max(0, this.waveLeft - 1);
    }
    this.waveLeft = 0;
  }

  _spawnBoss() {
    const fl = this.floor;
    const effFl = this.region === 2 ? (100 + fl) : fl;
    const { top, bot } = this._bounds();
    const bScale = calcBossScale(fl, this.region);
    const bossBoost = 1.15 + Math.min(0.55, Math.max(0, effFl - 1) * 0.03);
    const bHp = Math.round(520 * bScale * bossBoost);
    const bKey = (fl % 10 === 0) ? 'boss_dragon' : 'boss_warden';
    const cth = this._chapterTheme(fl);
    const realm = getTowerRealm(fl, this.region);
    const bTitle = bKey === 'boss_dragon'
      ? `🐉 ${this.region === 2 ? '2막 ' : ''}${fl}F ${realm.shortProv} ${cth.bossName}`
      : `👹 ${this.region === 2 ? '2막 ' : ''}${fl}F ${realm.shortProv} ${cth.wardenName}`;
    this.boss = {
      id: 'boss', key: bKey, boss: true, displayName: bTitle,
      x: 1390,
      y: Math.round((top + bot) * 0.56),
      hp: bHp, maxHp: bHp, hpTrail: bHp, r: 34, spd: 56,
      atkCd: 1.45, hitFlash: 0, sx: 1, sy: 1, recoilX: 0,
      pose: 'idle', poseT: 0,
      stunT: 0, rootT: 0, slowT: 0, shredT: 0, burnT: 0, burnTick: 0, burnDmg: 0,
      entryT: 0.24, entryDur: 0.24, entryLanded: false,
    };
    this.enemies.push(this.boss);
    this.bossPending = false;
    this.bossBanner = {
      txt: `${bTitle} 강림! 관문 결전!`,
      seal: cth.seal,
      col: cth.col, life: 2.3, maxLife: 2.3,
    };
    sfx.play('floor_step', 0.36, 0.78, 200);
  }

  forceSpawnDragonBoss() {
    this.startExpedition(10, 1);
    this.corridorStage = 2;
    this.enemies = [];
    this.waveLeft = 0;
    this.boss = null;
    this.bossPending = false;
    const { top, bot } = this._bounds();
    const laneY = Math.round((top + bot) * 0.58);
    if (this.player) {
      this.player.x = 1190;
      this.player.y = laneY;
      this.player.face = 1;
      this.player.vx = 0; this.player.vy = 0;
    }
    this.camX = Math.max(0, Math.min(this.worldW - (this.w || 360), 1140));
    this._spawnBoss();
    if (this.boss) {
      this.boss.x = 1435;
      this.boss.y = laneY;
      this.boss.entryT = 0.22;
      this.boss.entryDur = 0.22;
    }
  }

  _spawnMobAt(worldX, laneIdx = -1, laneTotal = 0, forceElite = false) {
    const { top, bot } = this._bounds();
    const fl = this.floor;
    const effFl = this.region === 2 ? (100 + fl) : fl;
    const keys = effFl >= 10 ? ['mob_slime', 'mob_archer', 'mob_golem'] : (effFl >= 4 ? ['mob_slime', 'mob_archer'] : ['mob_slime', 'mob_goblin']);
    const key = keys[Math.floor(Math.random() * keys.length)];
    const isElite = forceElite || (effFl >= 21 && Math.random() < (this.region === 2 ? 0.28 : 0.20));
    const cth = isElite ? this._chapterTheme(fl) : null;
    const hpBoost = 1.65 + Math.min(1.45, Math.max(0, effFl - 1) * 0.095);
    const hp = Math.round((key === 'mob_golem' ? 78 : 60) * calcMobScale(fl, this.region) * hpBoost * (isElite ? 1.55 : 1));
    const laneSpan = Math.max(40, bot - top - 28);
    const sy = (laneIdx >= 0 && laneTotal > 1)
      ? top + 14 + ((laneIdx + 0.22 + Math.random() * 0.56) / laneTotal) * laneSpan
      : top + 14 + Math.random() * laneSpan;
    this.enemies.push({
      id: Math.random().toString(36).slice(2),
      key, boss: false, isElite,
      eliteCol: cth ? cth.col : null,
      eliteGlow: cth ? cth.glow : null,
      x: Math.max(180, Math.min(this.worldW - 60, worldX)),
      y: Math.max(top + 12, Math.min(bot - 10, sy)),
      hp, maxHp: hp, hpTrail: hp,
      r: key === 'mob_golem' ? 22 : 17,
      spd: key === 'mob_golem' ? 84 : (key === 'mob_goblin' ? 116 : (key === 'mob_archer' ? 86 : 98)),
      atkCd: 0.58 + Math.random() * 0.36,
      hitFlash: 0, sx: 1, sy: 1, recoilX: 0,
      pose: 'idle', poseT: 0,
      stunT: 0, rootT: 0, slowT: 0, shredT: 0, burnT: 0, burnTick: 0, burnDmg: 0,
    });
  }

  triggerDash(isManual = false) {
    const p = this.player;
    if (p.dashCd > 0) return;
    const inRingWindow = !!(this.telegraph && this.telegraph.t > this.telegraph.dur * 0.42);
    const inBeamWindow = !!(this.beamTelegraph && this.beamTelegraph.t > this.beamTelegraph.dur * 0.42);
    const nearBullet = this.enemyProjs.some(ep => Math.hypot(ep.x - p.x, ep.y - (p.y - 12)) < 76);
    const isJust = inRingWindow || inBeamWindow || nearBullet;

    if (!isManual) {
      // v10.1.0 Auto-AI Dodge: fair defensive sidestep only (5.8s CD, never deletes Boss spells or gives free 1.65x AoE cheese!)
      p.dashT = 0.18; p.invuln = 0.34; p.dashCd = 5.8;
      this._spawnLocalParticles(p, '#94a3b8', 4, 'trail');
      if (isJust) {
        this._pushFloat({ x: p.x, y: p.y - 110, vy: -18, txt: '회피', col: '#cbd5e1', sz: 10, life: 0.48, maxLife: 0.48 });
      }
      sfx.play('dodge', 0.40, 0.96, 120);
      return;
    }

    p.dashT = 0.24; p.invuln = 0.50; p.dashCd = 3.2;
    this._spawnLocalParticles(p, isJust ? '#5eead4' : '#cbd5e1', isJust ? 8 : 5, 'trail');
    if (isJust) {
      // Manual Just-Dodge Counterstrike: rewards watching & tapping [⚡ 반격!!] during Master/Boss patterns!
      this.enemyProjs = this.enemyProjs.filter(ep => Math.hypot(ep.x - p.x, ep.y - (p.y - 12)) > 110);
      this.slowMoT = 0.14;
      p.ult = Math.min(100, p.ult + 20);
      this._triggerImpactFrame(p.x - this.camX, p.y - 24, '#5eead4', p.face > 0 ? -0.38 : 0.38, 0.092);
      this.spawnVfx('parry', p.x, p.y - 16, { scale: 1.12 });
      this.spawnVfx('sunburst', p.x, p.y - 16, { scale: 0.82 });
      this._addMicroShake(0.36);
      this._pushFloat({ x: p.x, y: p.y - 118, vy: -22, txt: '⚡ 회피 반격! ×1.65', col: '#5eead4', sz: 12.5, life: 0.80, maxLife: 0.80 });
      sfx.play('dodge', 0.82, 1.14, 80);
      const dmg = this._calcAtk() * 1.65;
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 210) this._hitEnemy(e, dmg, true, 'phys', true);
      }
    } else {
      sfx.play('dodge', 0.48, 0.94, 100);
    }
  }

  _spawnGroundZone(kind, opts = {}) {
    if (!this.groundZones) this.groundZones = [];
    if (this.groundZones.length >= 14) this.groundZones.shift();
    const life = opts.life || (kind === 'crack' ? 1.10 : (kind === 'dash_rect' ? 0.44 : 0.60));
    this.groundZones.push({
      kind,
      x: opts.x || 0,
      y: opts.y || 0,
      x2: opts.x2 ?? (opts.x || 0),
      y2: opts.y2 ?? (opts.y || 0),
      r: opts.r || 64,
      hw: opts.hw || 16,
      col: opts.col || '#5eead4',
      life,
      maxLife: life,
      seed: Math.random() * 1000,
    });
  }

  _pulseCamZoom(boost = 0.032, focusX = null) {
    this.camZoom = Math.min(1.052, Math.max(this.camZoom || 1.0, 1.0 + boost));
    if (typeof focusX === 'number' && Number.isFinite(focusX)) {
      this.camFocusX = Math.max(this.w * 0.25, Math.min(this.w * 0.75, focusX));
    }
  }

  _spawnDecal(kind, x, y, r = 52, col = '#fbbf24', life = 3.2) {
    if (!this.decals) this.decals = [];
    if (this.decals.length >= 6) this.decals.shift();
    this.decals.push({ kind, x, y, r, col, life, maxLife: life, seed: Math.random() * 6.28 });
  }

  _spawnSlamDebris(x, y, count = 9, col = '#fbbf24') {
    if (!this.rockShards) this.rockShards = [];
    if (!this.softDusts) this.softDusts = [];
    for (let i = 0; i < count; i++) {
      if (this.rockShards.length >= 22) this.rockShards.shift();
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = 75 + Math.random() * 145;
      const life = 1.15 + Math.random() * 0.55;
      this.rockShards.push({
        x: x + Math.cos(ang) * (8 + Math.random() * 12),
        y: y - 4,
        groundY: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: -(115 + Math.random() * 130),
        rot: Math.random() * 6.28,
        vrot: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 9),
        sz: 2.1 + Math.random() * 1.6,
        bounces: 0,
        col: i % 3 === 0 ? '#64748b' : '#475569',
        rim: i % 2 === 0 ? '#e2e8f0' : col,
        life,
        maxLife: life,
      });
    }
    for (let k = 0; k < 5; k++) {
      if (this.softDusts.length >= 14) this.softDusts.shift();
      const a = (k / 5) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 24 + Math.random() * 36;
      const life = 0.85 + Math.random() * 0.35;
      this.softDusts.push({
        x: x + Math.cos(a) * 12,
        y: y + Math.sin(a) * 5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.32 - 5,
        r: 11 + Math.random() * 8,
        alpha: 0.22,
        rgb: '203,196,184',
        life,
        maxLife: life,
      });
    }
  }

  _spawnLocalParticles(owner, col = '#fef08a', count = 6, mode = 'gather') {
    if (!owner) return;
    if (!this.localParts) this.localParts = [];
    for (let i = 0; i < count; i++) {
      if (this.localParts.length >= 20) this.localParts.shift();
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = mode === 'gather' ? (32 + Math.random() * 22) : (10 + Math.random() * 16);
      const life = mode === 'gather' ? (0.24 + Math.random() * 0.14) : (0.26 + Math.random() * 0.16);
      this.localParts.push({
        owner,
        mode,
        ox: Math.cos(a) * dist,
        oy: -30 + Math.sin(a) * dist * 0.72,
        vx: mode === 'gather' ? -Math.cos(a) * (dist / life) : (-(owner.face || 1) * (42 + Math.random() * 55)),
        vy: mode === 'gather' ? -Math.sin(a) * (dist * 0.72 / life) : ((Math.random() - 0.5) * 32 - 14),
        sz: 2.2 + Math.random() * 1.5,
        col,
        life,
        maxLife: life,
      });
    }
  }

  _triggerImpactFrame(x, y, col = '#fef08a', ang = -0.44, dur = 0.095) {
    const S = this.getState();
    if (S.cfg && S.cfg.shake === false) return;
    this.impactFrame = { x, y, col, ang, life: dur, maxLife: dur };
  }

  triggerUlt() {
    const p = this.player;
    if (p.ult < 100) return;
    p.ult = 0;
    const lo = this._loadout();
    const w = lo.mw;
    const oh = lo.offhand;
    const wCls = w?.cls || 'hwando';
    const hyTier = lo.hyeong?.tier || { ultMult: 1.55, qiGainMult: 1.0 };
    const hyStar = lo.hyeong?.star || 1;
    const ultScale = ((hyTier.ultMult || 1.55) / 1.55) * (1 + (lo.mBon?.ultMultAdd || 0)) * (lo.hb?.statBon?.skillMult || 1.0);
    const baseDmg = this._calcAtk() * ultScale * ((hyTier.qiGainMult || 1.0) >= 1.3 ? 1.08 : 1.0);

    this._addMicroShake(hyStar >= 4 ? 0.58 : 0.52);
    this._triggerHitstop(hyStar >= 4 ? 0.056 : 0.044, true);
    this._pulseCamZoom(hyStar >= 4 ? 0.052 : 0.044, p.x - this.camX);
    const viewMidX = this.camX + this.w * 0.54;
    if (hyStar >= 4) {
      this._spawnSlamDebris(viewMidX, (this._bounds().top + this._bounds().bot) * 0.54, 10, lo.hyeong?.col || '#fde047');
    }
    sfx.play('ult', 0.84, 1.0, 150);
    const ultSkillName = lo.hyeong?.ultName || (wCls === 'dagger' ? '성창 3연 관통'
      : (wCls === 'sword' ? '대검 폭쇄 강타'
        : (wCls === 'hwando' ? (oh.id === 'shield' ? '방패 충격파' : (oh.id === 'solo' ? '성광 발도 일격' : '성기사 연쇄 일섬'))
          : (wCls === 'bow' ? '유성 화살비 폭격' : '마법 벼락 폭풍'))));
    this.cb.onUlt?.({ cls: wCls, label: ultSkillName });

    if (wCls === 'dagger') {
      // 🔱 JOSEON LONG-SPEAR ULTIMATE: 5 Full-Length Piercing Azure Dragon Spear Thrusts (zero bullet gun look!)
      const midY = (this._bounds().top + this._bounds().bot) * 0.52;
      this._triggerImpactFrame(p.x - this.camX + 84, midY - 12, '#38bdf8', -0.22, 0.095);
      this._spawnLocalParticles(p, '#5eead4', 8, 'trail');
      this._spawnDecal('lightning', viewMidX + 14, midY + 8, 56, '#38bdf8', 3.0);
      for (let k = -2; k <= 2; k++) {
        this.slashes.push({
          x1: Math.max(16, p.x + p.face * 4), y1: p.y - 26 + k * 7,
          x2: p.x + p.face * (185 + (k === 0 ? 30 : 0)), y2: p.y - 26 + k * 24,
          col: k === 0 ? '#38bdf8' : '#5eead4', spearThrust: true, heavy: k === 0, pierce: true, life: 0.40, maxLife: 0.40,
        });
      }
      this.spawnVfx('spin_slash', p.x + p.face * 34, p.y + 4, { scale: 1.38 });
      for (let wave = 0; wave < 2; wave++) {
        this.ultQueue.push({ delay: wave * 0.14, cls: 'dagger', dmg: baseDmg * 2.45 });
      }
      this.bossBanner = { txt: '🔱 성창 3연 관통!!', seal: '관통', col: '#5eead4', life: 1.35, maxLife: 1.35 };
    } else if (wCls === 'sword' || wCls === 'hwando') {
      const cY = (this._bounds().top + this._bounds().bot) * 0.54;
      const impCol = wCls === 'sword' ? '#fb923c' : '#fef08a';
      this._triggerImpactFrame(this.w * 0.52, cY - 14, impCol, -0.44, 0.095);
      this._spawnLocalParticles(p, impCol, 8, 'trail');
      this._spawnDecal('crater', viewMidX, cY + 4, 72, impCol, 3.4);
      this._spawnSlamDebris(viewMidX, cY + 4, 8, impCol);
      if (this.bladeArcs.length < 10) {
        this.bladeArcs.push(
          { x: this.camX + this.w * 0.44, y: cY - 10, ang: -0.18, r: 84, dir: 1, col: impCol, heavy: true, life: 0.34, maxLife: 0.34 },
          { x: this.camX + this.w * 0.56, y: cY + 4, ang: 0.22, r: 96, dir: -1, col: '#fde047', heavy: true, life: 0.38, maxLife: 0.38 },
        );
      }
      if (oh.id === 'shield') {
        this.spawnVfx('thunderclap', viewMidX, (this._bounds().top + this._bounds().bot) * 0.5, { scale: 1.18, startFrame: 3 });
        this.spawnVfx('parry', viewMidX, (this._bounds().top + this._bounds().bot) * 0.5, { scale: 1.32 });
      } else {
        this.spawnVfx('heavy_cleave', viewMidX, (this._bounds().top + this._bounds().bot) * 0.5, { scale: 1.45 });
      }
      this.spawnVfx('spin_slash', p.x, p.y + 4, { scale: 1.30 });
      for (let wave = 0; wave < 2; wave++) {
        this.ultQueue.push({ delay: wave * 0.14, cls: 'sword', dmg: baseDmg * 2.15 });
      }
      const ultLabel = oh.id === 'shield' ? '🛡️ 방패 충격파!!'
        : (oh.id === 'solo' ? '🗡️ 성광 발도 일격!!' : (wCls === 'sword' ? '⚔️ 대검 폭쇄 강타!!' : '🗡️ 성기사 연쇄 일섬!!'));
      const ultSeal = oh.id === 'shield' ? '충격' : (wCls === 'sword' ? '폭쇄' : '일섬');
      this.bossBanner = { txt: ultLabel, seal: ultSeal, col: '#fef08a', life: 1.35, maxLife: 1.35 };
    } else if (wCls === 'bow') {
      // 🏹 METEOR ARROW RAIN + Ground Volley Zone!
      const cY = (this._bounds().top + this._bounds().bot) * 0.54;
      this._pulseCamZoom(0.048, this.w * 0.58);
      this._spawnLocalParticles(p, '#fbbf24', 7, 'trail');
      this._spawnDecal('scorch', this.camX + this.w * 0.62, cY + 6, 68, '#fb923c', 3.2);
      this.spawnVfx('sunburst', p.muzzleX + p.face * 14, p.muzzleY, { scale: 0.76 });
      this.spawnVfx('feather_burst', p.muzzleX + p.face * 16, p.muzzleY, { scale: 0.72 });
      for (let k = 0; k < 6; k++) {
        this.ultQueue.push({ delay: k * 0.08, cls: 'bow', dmg: baseDmg * 1.45 });
      }
      this.bossBanner = { txt: '🏹 유성 화살비 폭격!!', seal: '폭격', col: '#fb923c', life: 1.35, maxLife: 1.35 };
    } else {
      // ⚡ CONSTELLATION THUNDERSTORM + Celestial Hex Sanctuary & Ground Zone!
      const cY = (this._bounds().top + this._bounds().bot) * 0.54;
      this._pulseCamZoom(0.048, this.w * 0.58);
      this._spawnLocalParticles(p, '#7dd3fc', 8, 'gather');
      this._spawnDecal('lightning', viewMidX, cY + 4, 68, '#38bdf8', 3.4);
      this.spawnVfx('magic_circle_cast', p.x, p.y + 4, { scale: 0.92, startFrame: 20 });
      this.spawnVfx('thunderclap', p.x, p.y + 4, { scale: 1.05, startFrame: 3 });
      for (let wave = 0; wave < 3; wave++) {
        this.ultQueue.push({ delay: wave * 0.16, cls: 'staff', dmg: baseDmg * 1.55 });
      }
      this.bossBanner = { txt: '⚡ 마법 벼락 폭풍!!', seal: '낙뢰', col: '#7dd3fc', life: 1.35, maxLife: 1.35 };
    }
  }

  _execUltBeat(item) {
    const alive = this.enemies.filter(e => e.hp > 0);
    if (!alive.length) return;
    if (item.cls === 'dagger') {
      sfx.play('dagger', 0.65, 1.05, 60);
      for (const e of alive) {
        this.spawnVfx('crit_hit', e.x, e.y - 10, { scale: 0.85 });
        this._hitEnemy(e, item.dmg, true, 'phys', false);
      }
    } else if (item.cls === 'sword') {
      sfx.play('sword', 0.65, 0.85, 60);
      for (const e of alive) {
        this.spawnVfx('double_slash', e.x, e.y + 2, { scale: 1.05 });
        this._hitEnemy(e, item.dmg, true, 'phys', false);
      }
    } else if (item.cls === 'bow') {
      const target = alive[Math.floor(Math.random() * alive.length)];
      this.spawnVfx('star_fall', target.x, target.y + 4, { scale: 0.96, startFrame: 8 });
      this.spawnVfx('flame_pillar', target.x, target.y + 8, { scale: 0.85 });
      sfx.play('crit', 0.55, 1.05, 50);
      for (const e of alive) {
        if (Math.hypot(e.x - target.x, e.y - target.y) <= 95) {
          this._hitEnemy(e, item.dmg, true, 'phys', false);
        }
      }
    } else {
      sfx.play('staff', 0.65, 0.92, 60);
      for (const e of alive) {
        this.spawnVfx('lightning_strike', e.x, e.y + 6, { scale: 0.92, startFrame: 15 });
        this._hitEnemy(e, item.dmg, true, 'magic', false);
      }
    }
  }

  _calcAtk() {
    const lo = this._loadout();
    let atk = lo.atk;
    const p = this.player;
    if ((p.atkBuffT || 0) > 0) atk *= 1.25;
    if (lo.simbeop?.id === 'pokpung' && p.hp > 0 && p.maxHp > 0 && (p.hp / p.maxHp) < 0.50) {
      atk *= (1 + (lo.simbeop.tier?.lowHpAtkPct || 0.12));
    }
    return atk;
  }

  _addMicroShake(amount) {
    const S = this.getState();
    if (S.cfg?.shake === false) return;
    this.trauma = Math.min(0.60, Math.max(this.trauma, amount));
  }

  _pushFloat(f) {
    const padX = Math.min(110, Math.max(32, Math.round(String(f.txt || '').length * (f.sz || 11) * 0.33)));
    const minX = (this.camX || 0) + padX;
    const maxX = (this.camX || 0) + (this.w || 390) - padX;
    let x = Math.max(minX, Math.min(maxX, f.x));
    let y = Math.max(166, f.y);
    const hasCombo = (this.killCombo || 0) >= 3 && (this.comboTimer || 0) > 0;
    const comboCy = Math.max(176, Math.min(208, this._bounds().top - 102));
    const comboSafeY = comboCy + 30;
    if (hasCombo && x > (this.camX || 0) + (this.w || 390) - 116 && y < comboSafeY) {
      y = comboSafeY;
    }
    for (let tries = 0; tries < 4; tries++) {
      const clash = this.floats.some(o => Math.abs(o.x - x) < 38 && Math.abs(o.y - y) < 14);
      if (!clash) break;
      y -= 14;
      x = Math.max(minX, Math.min(maxX, x + (tries % 2 === 0 ? 15 : -15)));
    }
    if (hasCombo && x > (this.camX || 0) + (this.w || 390) - 116 && y < comboSafeY) {
      y = comboSafeY;
    }
    // v10.5.1 Keep damage numbers & skill callouts strictly separated and ultra-clean (max 4 dmg + 2 callout)
    if (f._dmg) {
      let dmgCount = 0;
      let firstDmgIdx = -1;
      for (let i = 0; i < this.floats.length; i++) {
        if (this.floats[i]._dmg) {
          if (firstDmgIdx < 0) firstDmgIdx = i;
          dmgCount++;
        }
      }
      if (dmgCount >= 4 && firstDmgIdx >= 0) this.floats.splice(firstDmgIdx, 1);
    } else {
      let callCount = 0;
      let firstCallIdx = -1;
      for (let i = 0; i < this.floats.length; i++) {
        if (!this.floats[i]._dmg) {
          if (firstCallIdx < 0) firstCallIdx = i;
          callCount++;
        }
      }
      if (callCount >= 2 && firstCallIdx >= 0) this.floats.splice(firstCallIdx, 1);
    }
    if (this.floats.length >= 6) this.floats.shift();
    this.floats.push({ ...f, x, y: Math.max(166, y) });
  }

  spawnVfx(key, x, y, opts = {}) {
    if (!ART.vfx[key] || !VFX_META[key]) return;
    const now = performance.now();
    const minGap = (key === 'hit_spark' || key === 'magic_hit') ? 45 : (key === 'small_explosion' || key === 'crit_hit' || key === 'sunburst' ? 35 : 22);
    if (!opts.force && now - (this._vfxLast.get(key) || 0) < minGap) return;
    this._vfxLast.set(key, now);
    const m = VFX_META[key];
    const startFrame = Math.max(0, Math.min(m.count - 1, opts.startFrame ?? m.defaultStart ?? 0));
    const endFrame = Math.max(startFrame + 1, Math.min(m.count, opts.endFrame ?? m.defaultEnd ?? m.count));
    const frameSpan = endFrame - startFrame;
    const defaultBehind = (key === 'magic_circle_cast' || key === 'holy_pillar');
    const behind = opts.behind ?? defaultBehind;
    if (this.vfx.length >= 16) this.vfx.shift();
    this.vfx.push({
      key, x, y, t: 0, dur: frameSpan / (opts.fps || m.fps),
      startFrame, endFrame, behind,
      flip: !!opts.flip, rot: opts.rot || 0,
      scale: (opts.scale || 1) * m.scale, alpha: opts.alpha ?? (behind ? 0.72 : 1),
    });
  }

  update(rawDt, ts) {
    if (!this.active) return;
    this._frameId++;
    const S = this.getState();
    const turbo = Number(S.cfg?.turbo || 1);
    const wallDt = Math.min(0.05, rawDt);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - wallDt * 6.5);
    if (this.impactFrame) {
      this.impactFrame.life -= wallDt;
      if (this.impactFrame.life <= 0) this.impactFrame = null;
    }
    if (this.hitstopCd > 0) this.hitstopCd = Math.max(0, this.hitstopCd - wallDt);
    if (this.paused) { this._render(ts); return; }
    if (this.hitstop > 0) { this.hitstop -= wallDt; this._render(ts); return; }

    let timeScale = turbo >= 2 ? 1.62 : 1.0;
    if (this.slowMoT > 0) {
      this.slowMoT = Math.max(0, this.slowMoT - wallDt);
      timeScale *= 0.28; // Crisp Hades-style slow-mo feel on Just Dodge & Boss Lethal Blow!
    }
    const dt = wallDt * timeScale;
    const runSeq = this._resetSeq || 0;
    const p = this.player;
    const lo = this._loadout();
    const w = lo.mw;
    const arm = lo.armor;
    const oh = lo.offhand;
    const cb = lo.combat;
    const wCls = w?.cls || 'hwando';
    const wMeta = lo.wMeta;
    const { top, bot } = this._bounds();
    if (lo.maxHp && lo.maxHp !== p.maxHp) {
      const ratio = p.maxHp > 0 ? Math.min(1, p.hp / p.maxHp) : 1;
      p.maxHp = lo.maxHp;
      p.hp = Math.max(1, Math.round(p.maxHp * ratio));
    }

    // 0. Process Staggered Ultimate Waves & pixelfx Act-Synced Sword Contact Frames!
    for (let i = this.ultQueue.length - 1; i >= 0; i--) {
      this.ultQueue[i].delay -= wallDt;
      if (this.ultQueue[i].delay <= 0) {
        const item = this.ultQueue.splice(i, 1)[0];
        this._execUltBeat(item);
      }
    }
    for (let i = this.pendingHits.length - 1; i >= 0; i--) {
      const ph = this.pendingHits[i];
      ph.delay -= dt;
      if (ph.delay <= 0) {
        this.pendingHits.splice(i, 1);
        if (ph.kind === 'bow') this._execBowRelease(ph);
        else if (ph.kind === 'staff') this._execStaffContact(ph);
        else this._execSwordContact(ph);
      }
    }
    if (p.swordPoseT > 0) {
      p.swordPoseT = Math.max(0, p.swordPoseT - dt);
      if (p.swordPoseT <= 0) p.swordPose = 'idle';
    }
    if (p.actionPoseT > 0) {
      p.actionPoseT = Math.max(0, p.actionPoseT - dt);
      if (p.actionPoseT <= 0) p.actionPose = 'idle';
    }

    // 0B. End-of-Floor Magnetic Vacuum Harvest Beat (0.52s — Vampire Survivors Dopamine!)
    if (this.clearHarvestT > 0) {
      this.clearHarvestT -= wallDt;
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const dr = this.drops[i];
        const dx = p.x - dr.x, dy = (p.y - 16) - dr.y, d = Math.max(1, Math.hypot(dx, dy));
        dr.x += (dx / d) * 920 * wallDt; dr.y += (dy / d) * 920 * wallDt;
        if (d < 24) {
          this.drops.splice(i, 1);
          this._playLootChime();
        }
      }
      this._updateEffectsOnly(dt);
      if (this.clearHarvestT <= 0) {
        this.drops = [];
        this._completeFloorClear(S);
      }
      this.cb.onHud(this._hudSnap());
      this._render(ts);
      return;
    }

    // 1. v10.1.0 3-Stage Side-Scrolling Joseon Corridor Progression (Stage 0 선봉 -> Stage 1 정예 -> Stage 2 관문 고수/보스!)
    const aliveCount = this.enemies.length;
    if (this.corridorStage === 0 && aliveCount === 0) {
      this.corridorStage = 1;
      this.advancing = true;
      this.advanceCueT = 1.6;
      this._spawnStage1Pack();
    } else if (this.corridorStage === 1 && aliveCount === 0) {
      this.corridorStage = 2;
      this.advancing = true;
      this.advanceCueT = 1.6;
      this._spawnStage2Gate();
    }
    if ((this.advanceCueT || 0) > 0) this.advanceCueT = Math.max(0, this.advanceCueT - wallDt);

    // 2. 100% Autonomous Avatar Corridor Advance & Combat Driven by Your 3-Line Tactics!
    const rules = normalizeRules(lo.rules);
    const mv = RULE3_MOVES[rules.r3Move] || RULE3_MOVES.balanced;
    const r1Act = RULE1_ACTS[rules.r1Act] || RULE1_ACTS.parry_counter;

    // 2.0 Autonomous Rule ① Reaction (Defensive Auto-Sidestep / Spirit Heal / Breath — Manual tap keeps full Just-Dodge Counter!)
    if (p.dashCd <= 0) {
      const inRing = !!(this.telegraph && this.telegraph.t > this.telegraph.dur * 0.56 && Math.hypot(p.x - this.telegraph.x, p.y - this.telegraph.y) <= this.telegraph.r + 12);
      const inBeam = !!(this.beamTelegraph && this.beamTelegraph.t > this.beamTelegraph.dur * 0.56 && Math.abs((p.y - 12) - this.beamTelegraph.y) <= this.beamTelegraph.h * 0.65);
      const nearBul = this.enemyProjs.some(ep => Math.hypot(ep.x - p.x, ep.y - (p.y - 12)) < 46);
      if (inRing || inBeam || nearBul) {
        this.triggerDash(false);
      } else if (r1Act.id === 'spirit_heal' && p.hp / p.maxHp <= 0.56) {
        p.dashCd = 4.6;
        const heal = Math.round(p.maxHp * 0.11);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        this.spawnVfx('holy_pillar', p.x, p.y + 6, { scale: 0.68, startFrame: 16 });
        this.floats.push({ x: p.x, y: p.y - 48, vy: -24, txt: `① 💚+${heal} HP`, col: '#4ade80', sz: 13.5, life: 0.85, maxLife: 0.85 });
      } else if (r1Act.id === 'breath' && p.ult < 80 && this.enemies.length > 0) {
        p.dashCd = 3.8;
        p.ult = Math.min(100, p.ult + 22);
        this.floats.push({ x: p.x, y: p.y - 48, vy: -22, txt: '① 💥 필살기 +22%', col: '#38bdf8', sz: 12.5, life: 0.75, maxLife: 0.75 });
      }
    }

    // 2.0B Autonomous Rule ② Weapon Signature Finisher (ONLY when autoSkill ON & an enemy is within visible range!)
    if ((S.cfg?.autoSkill !== false) && p.ult >= 100 && this.enemies.some(e => e.hp > 0 && Math.abs(e.x - p.x) <= this.w * 0.86)) {
      const bossDanger = !!(this.telegraph || this.beamTelegraph);
      const bossLow = !!(this.boss && this.boss.hp > 0 && this.boss.hp / this.boss.maxHp <= 0.55);
      const shouldUlt = rules.r2Cond === 'stam_ready'
        || (rules.r2Cond === 'foe_heavy' && (bossDanger || this.enemies.length >= 4 || this.corridorStage >= 2))
        || ((rules.r2Cond === 'foe_hp_half' || rules.r2Cond === 'foe_exhausted') && (bossLow || this.enemies.length >= 5 || this.corridorStage >= 2));
      if (shouldUlt) this.triggerUlt();
    }

    let near = null, minD = 9999;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < minD) { minD = d; near = e; }
    }
    let mvx = 0, mvy = 0;
    const midLaneY = Math.round((top + bot) * 0.56);
    if (near) {
      const isMelee = (wCls === 'sword' || wCls === 'hwando' || wCls === 'dagger');
      let desired = wCls === 'dagger' ? 68 : (isMelee ? 56 : 162);
      if (rules.r3Move === 'rush') desired = isMelee ? 48 : 132;
      else if (rules.r3Move === 'kite') desired = isMelee ? 72 : 188;

      const targetX = Math.max(40, Math.min(this.worldW - 110, near.x - desired));
      const targetY = near.y;
      const dx = targetX - p.x;
      const dy = targetY - p.y;
      const dd = Math.hypot(dx, dy);
      if (dd > 14) {
        mvx = dx / dd;
        mvy = dy / dd;
      }
      // Sprint smoothly forward down the corridor whenever the next encounter pack is far ahead!
      this.advancing = (dx > 95);
    } else if (this.corridorStage < 2) {
      mvx = 1;
      mvy = Math.abs(midLaneY - p.y) > 12 ? Math.sign(midLaneY - p.y) * 0.35 : 0;
      this.advancing = true;
    } else {
      this.advancing = false;
    }
    const isMeleeHero = (wCls === 'sword' || wCls === 'hwando' || wCls === 'dagger');
    const inStrikeStance = (p.swingAnim > 0.28 && !this.advancing && p.dashT <= 0);
    const stanceSlow = inStrikeStance ? (isMeleeHero ? 0.16 : 0.42) : 1.0;
    // v10.5.4 Calibrated smooth martial-arts sprint & combat pace (eliminates rocket-sled blur!)
    const baseSpd = this.advancing ? 196 : (p.dashT > 0 ? 235 : 132);
    const spd = baseSpd * (cb.moveSpdMult || 1.0) * (rules.r3Move === 'rush' ? 1.06 : 1.0) * stanceSlow;
    p.moving = (mvx !== 0 || mvy !== 0) && !inStrikeStance;
    if (Math.abs(p.dashVx || 0) > 2) {
      p.x = Math.max(36, Math.min(this.worldW - 96, p.x + p.dashVx * dt));
      p.dashVx *= Math.pow(0.0004, dt);
    } else {
      p.dashVx = 0;
    }
    if (mvx !== 0 || mvy !== 0) {
      const prevPx = p.x, prevPy = p.y;
      const n = Math.hypot(mvx, mvy) || 1;
      p.x = Math.max(36, Math.min(this.worldW - 96, p.x + (mvx / n) * spd * dt));
      p.y = Math.max(top + 10, Math.min(bot - 6, p.y + (mvy / n) * spd * dt));
      const movedPx = Math.hypot(p.x - prevPx, p.y - prevPy);
      if (p.moving && movedPx > 0.1) {
        const prevStep = Math.floor((p.strideDist || 0) / 34);
        p.strideDist = (p.strideDist || 0) + movedPx;
        const curStep = Math.floor(p.strideDist / 34);
        if (curStep > prevStep && this.softDusts) {
          if (this.softDusts.length >= 26) this.softDusts.shift();
          this.softDusts.push({
            x: p.x - p.face * 10 + (Math.random() - 0.5) * 6,
            y: p.y + 1,
            vx: -p.face * (22 + Math.random() * 24),
            vy: -12 - Math.random() * 14,
            r: 4.5 + Math.random() * 2.8,
            life: 0.28,
            maxLife: 0.28,
            col: 'rgba(214,200,178,0.44)',
          });
        }
      }
      if (this.advancing && Math.random() < dt * 9) {
        this._spawnLocalParticles(p, '#fde68a', 1, 'trail');
      }
    }
    // Smooth horizontal corridor camera tracking (Hero framed at ~27% left so 73% ahead shows the corridor!)
    const maxCamX = Math.max(0, this.worldW - this.w);
    const targetCamX = Math.max(0, Math.min(maxCamX, p.x - this.w * 0.27));
    this.camX += (targetCamX - this.camX) * Math.min(1, wallDt * 7.8);

    if (near) {
      p.aimAng = Math.atan2((near.y - 12) - (p.y - 24), Math.max(12, near.x - p.x));
      p.face = near.x >= p.x - 10 ? 1 : -1;
    } else {
      p.face = 1;
    }

    p.dashT = Math.max(0, p.dashT - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.peelCd = Math.max(0, (p.peelCd || 0) - dt);
    p.hasteT = Math.max(0, (p.hasteT || 0) - dt);
    p.atkBuffT = Math.max(0, (p.atkBuffT || 0) - dt);
    p.skillAmpT = Math.max(0, (p.skillAmpT || 0) - dt);
    p.hwandoIcd = Math.max(0, (p.hwandoIcd || 0) - dt);
    p.spearBurstIcd = Math.max(0, (p.spearBurstIcd || 0) - dt);
    p.simbeopCd = Math.max(0, (p.simbeopCd || 0) - dt);
    p.masteryEchoCd = Math.max(0, (p.masteryEchoCd || 0) - dt);
    p.pokpungEchoCd = Math.max(0, (p.pokpungEchoCd || 0) - dt);
    this.floorElapsed = (this.floorElapsed || 0) + dt;

    // v10.5.0 35s Breakthrough / Boss Gate Time-Attack Countdown (zero-penalty soft fail on timeout!)
    if (this.timeAttackLimit > 0 && this.clearHarvestT <= 0) {
      this.timeAttackLeft = Math.max(0, this.timeAttackLeft - dt);
      if (this.timeAttackLeft <= 0) {
        this.paused = true;
        const rescuedGold = Math.round(this.vaultGold * 0.75);
        const bossHpPct = (this.boss && this.boss.hp > 0) ? Math.max(1, Math.round((this.boss.hp / this.boss.maxHp) * 100)) : null;
        this.cb.onDefeat({
          floor: this.floor, region: this.region, rescuedGold, vaultStones: this.vaultStones, vaultElixirs: this.vaultElixirs,
          bossHpPct, leftEnemies: this.waveLeft + this.enemies.length, timeout: true,
        });
        this._render(ts);
        return;
      }
    }

    // v10.5.0 Tick & Auto-Cast 3 Equipped Martial Skills (staggered by 0.42s global rhythm!)
    this._syncHuntSkills(false);
    this.skillGlobalCd = Math.max(0, (this.skillGlobalCd || 0) - dt);
    for (const sk of this.huntSkills) {
      if (sk.cd > 0) sk.cd = Math.max(0, sk.cd - dt);
    }
    const autoSkillOn = (S.cfg?.autoSkill !== false);
    if (autoSkillOn && this.skillGlobalCd <= 0 && near) {
      const castDist = isMeleeHero ? 235 : 340;
      if (minD <= castDist) {
        for (let si = 0; si < this.huntSkills.length; si++) {
          if (this.huntSkills[si].cd <= 0.02) {
            this.triggerMartialSkill(si, false);
            break;
          }
        }
      }
    }
    if (this.bossBanner) {
      this.bossBanner.life -= wallDt;
      if (this.bossBanner.life <= 0) this.bossBanner = null;
    }
    p.swingAnim = Math.max(0, p.swingAnim - dt * 3.6);
    p.recoil = Math.max(0, p.recoil - dt * 4.5);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt * 3.5);
    p.lungeX *= Math.pow(0.002, dt);
    p.lungeY *= Math.pow(0.002, dt);

    // 2.5 Ranged Weapon Peel CC in Auto-Hunt (🏹 장궁 돌풍 화살 / ⚡ 스태프 서리 파동!)
    if (near && minD < 72 && p.peelCd <= 0 && (wCls === 'bow' || wCls === 'staff')) {
      p.peelCd = 4.5;
      const isBow = (wCls === 'bow');
      this.spawnVfx(isBow ? 'feather_burst' : 'magic_circle_cast', p.x, p.y, { scale: 0.92 });
      this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: isBow ? '🌪️ 돌풍 속박!' : '❄️ 서리 둔화!', col: isBow ? '#5eead4' : '#7dd3fc', sz: 11.5, life: 0.72, maxLife: 0.72 });
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 95 + e.r) {
          this._hitEnemy(e, this._calcAtk() * 0.72, false, isBow ? 'phys' : 'magic', false, true);
          const dir = e.x >= p.x ? 1 : -1;
          if (!e.boss && !e.isMaster) e.kbVx = (e.kbVx || 0) + dir * (isBow ? 210 : 175);
          if (isBow) e.rootT = Math.max(e.rootT || 0, (e.boss || e.isMaster) ? 0.45 : 1.10);
          else e.slowT = Math.max(e.slowT || 0, (e.boss || e.isMaster) ? 0.80 : 1.65);
        }
      }
    }

    // 2A. Free Offhand & Armor Passives: Shield Sanctuary Whirlwind (4.8s) & Robe Moonlight Orbs!
    const hasShield = (oh.id === 'shield');
    const hasSpiritOrb = (arm.id === 'robe' && (wCls === 'bow' || wCls === 'staff'));
    if (hasShield && this.enemies.length > 0 && minD < 155) {
      p.paladinCd -= dt;
      if (p.paladinCd <= 0) {
        p.paladinCd = 4.8;
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.04));
        this.spawnVfx('spin_slash', p.x, p.y + 4, { scale: 1.25 });
        this.spawnVfx('holy_pillar', p.x, p.y + 6, { scale: 0.65, startFrame: 16 });
        const holyDmg = this._calcAtk() * 1.05;
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 122 + e.r) {
            this._hitEnemy(e, holyDmg, false, 'magic', false, true);
            if (!e.boss && !e.isMaster) e.kbVx = (e.kbVx || 0) + (e.x >= p.x ? 95 : -95);
          }
        }
      }
    }
    if (hasSpiritOrb && near) {
      p.spiritCd -= dt;
      if (p.spiritCd <= 0) {
        p.spiritCd = 1.05;
        for (let k = 0; k < 2; k++) {
          const ang = ts * 0.0045 + k * Math.PI;
          const ox = p.x + Math.cos(ang) * 34, oy = p.y - 34 + Math.sin(ang) * 14;
          const aim = Math.atan2((near.y - 12) - oy, near.x - ox);
          this.projs.push({
            kind: 'spirit', x: ox, y: oy, vx: Math.cos(aim) * 460, vy: Math.sin(aim) * 460,
            r: 10, dmg: this._calcAtk() * 0.55, pierce: 1, hit: new Set(), dmgType: 'magic', life: 0.85,
          });
        }
      }
    }

    // 2B. Evolution Synergy: Moonlight Orbit Aura (synMoonAura)
    if (this.hasSynergy('synMoonAura')) {
      p.auraTick -= dt;
      if (p.auraTick <= 0) {
        p.auraTick = 0.42;
        const auraR = 84 * (1 + this.buffs.hArea * 0.15);
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= auraR + e.r) {
            this._hitEnemy(e, this._calcAtk() * 0.58, false, 'magic', false, true);
          }
        }
      }
    }

    // 3. Auto-Attack with Overdrive DPS Invariance driven by Weapon + Armor/Offhand + Enchant + Rule ③ Move!
    p.atkCd -= dt;
    const engageRange = isMeleeHero ? (wMeta.range + 22) : (wMeta.range + 48);
    if (near && p.atkCd <= 0 && minD <= engageRange) {
      const openStorm = (lo.enchant?.id === 'stormstart' && this.floorElapsed <= (lo.enchant.openingSec || 4.5));
      const openSpd = openStorm ? (lo.enchant.openingSpdMult || 1.08) : 1.0;
      const openAtk = openStorm ? (lo.enchant.openingAtkMult || 1.155) : 1.0;
      const daggerHaste = (p.hasteT || 0) > 0 ? 1.20 : 1.0;
      const bmPerk = getBlackMarketPerk(w?.bmPerk);
      const bmSpd = bmPerk?.huntSpdMult || 1.0;
      const hasteMult = (cb.spdMult || 1.0) * (mv.spdBon || 1.0) * (1 + this.buffs.hSpd * 0.22) * openSpd * daggerHaste * bmSpd;
      const rawCd = Math.max(0.10, wMeta.baseCd / hasteMult);
      // v10.5.4 Readable visual swing cadence floor (+0.08s) with 100% exact DPS preserved via overdrive!
      const visFloor = Math.min(0.46, (wMeta.visMinCd || 0.30) + 0.08);
      const finalCd = Math.max(visFloor, rawCd);
      const overdrive = rawCd < visFloor ? (visFloor / rawCd) : 1.0;
      p.atkCd = finalCd;
      this._fireAttack(wCls, arm, oh, w?.lv || 0, near, this._calcAtk() * overdrive * openAtk);
    }

    // 4. Update Player Projectiles (World-Space Camera Culling)
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const pr = this.projs[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (pr.life <= 0 || pr.x < this.camX - 60 || pr.x > this.camX + this.w + 90 || pr.y < 40 || pr.y > this.h + 20) {
        this.projs.splice(i, 1); continue;
      }
      for (const e of this.enemies) {
        if (e.hp <= 0 || pr.hit.has(e.id)) continue;
        if (Math.hypot(e.x - pr.x, (e.y - 12) - pr.y) <= e.r + pr.r) {
          pr.hit.add(e.id);
          const ang = Math.atan2(pr.vy, pr.vx);
          const cx = Math.cos(ang), sy = Math.sin(ang);
          this._hitEnemy(e, pr.dmg, !!pr.forceCrit, pr.dmgType, false, !!pr.isSplit);
          if (pr.kind === 'mega_arrow') {
            // 💥 Crisp Piercing Through-Streak + Exit-Cone Sparks + Bright Impact BOOM (ZERO Dark Orb!)
            const pCol = pr.sniperShot ? '#ffd56b' : '#fb923c';
            if (this.slashes.length < 10) {
              this.slashes.push({
                x1: e.x - cx * 24, y1: (e.y - 14) - sy * 24,
                x2: e.x + cx * 64, y2: (e.y - 14) + sy * 64,
                col: pCol, life: 0.22, maxLife: 0.22, pierce: true,
              });
            }
            // Directional punch-through recoil & exit-side spark shower!
            e.sx = 1.40; e.sy = 0.66;
            if (!e.boss && !e.isMaster) e.x = Math.min(this.worldW - 56, Math.max(36, e.x + cx * 12));
            for (let s = 0; s < 8 && this.sparks.length < 48; s++) {
              const sa = ang + (Math.random() - 0.5) * 0.65;
              const spd = 210 + Math.random() * 220;
              this.sparks.push({ x: e.x + cx * 10, y: e.y - 14 + sy * 10, vx: Math.cos(sa) * spd, vy: Math.sin(sa) * spd, col: s % 2 === 0 ? '#ffffff' : pCol, life: 0.26 });
            }
            this.spawnVfx('small_explosion', e.x + cx * 8, e.y - 6, { scale: pr.sniperShot ? 0.88 : 0.80 });
            this.spawnVfx('crit_hit', e.x, e.y - 14, { scale: 0.94 });
            if (!pr.sniperShot) this.spawnVfx('flame_pillar', e.x, e.y + 8, { scale: 0.68 });
            else this.spawnVfx('sunburst', e.x, e.y - 12, { scale: 0.78 });
            sfx.play('crit', 0.68, pr.sniperShot ? 0.92 : 0.98, 65);
            this._addMicroShake(0.18);
          } else if (pr.kind === 'arrow') {
            // Sharp directional pierce-tick & exit sparks so even normal arrows bite cleanly!
            const aCol = pr.sniperShot ? '#ffd56b' : '#fde047';
            if (this.slashes.length < 10) {
              this.slashes.push({
                x1: e.x - cx * 10, y1: (e.y - 14) - sy * 10,
                x2: e.x + cx * 30, y2: (e.y - 14) + sy * 30,
                col: aCol, life: 0.12, maxLife: 0.12, pierce: true,
              });
            }
            for (let s = 0; s < 3 && this.sparks.length < 48; s++) {
              const sa = ang + (Math.random() - 0.5) * 0.55;
              const spd = 150 + Math.random() * 140;
              this.sparks.push({ x: e.x + cx * 8, y: e.y - 14 + sy * 8, vx: Math.cos(sa) * spd, vy: Math.sin(sa) * spd, col: s === 0 ? '#ffffff' : aCol, life: 0.20 });
            }
          } else if (pr.kind === 'spirit') {
            // Joseon Talisman Blade seal-pop burst!
            this.spawnVfx('sunburst', e.x, e.y - 12, { scale: 0.56 });
          }
          // Evolution Synergy: Meteor Split (synMeteor) -> spawns 2 explosive split shards!
          if (!pr.isSplit && this.hasSynergy('synMeteor')) {
            const baseA = Math.atan2(pr.vy, pr.vx);
            for (const off of [-0.52, 0.52]) {
              const a = baseA + off;
              this.projs.push({
                kind: 'split', x: pr.x, y: pr.y, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440,
                r: 9, dmg: pr.dmg * 0.45, pierce: 1, hit: new Set([e.id]), dmgType: pr.dmgType, life: 0.36, isSplit: true,
              });
            }
          }
          pr.pierce--;
          if (pr.pierce <= 0) { this.projs.splice(i, 1); break; }
        }
      }
    }

    // 4B. Update Boss / Master / Enemy Projectiles (World-Space!)
    for (let i = this.enemyProjs.length - 1; i >= 0; i--) {
      const ep = this.enemyProjs[i];
      if (!ep) continue;
      ep.x += ep.vx * dt; ep.y += ep.vy * dt; ep.life -= dt;
      if (ep.life <= 0 || ep.x < this.camX - 60 || ep.x > this.camX + this.w + 90 || ep.y < 60 || ep.y > this.h + 24) {
        this.enemyProjs.splice(i, 1); continue;
      }
      if (Math.hypot(ep.x - p.x, ep.y - (p.y - 14)) <= ep.r + 12) {
        this.enemyProjs.splice(i, 1);
        this._damagePlayer(ep.dmg);
        if ((this._resetSeq || 0) !== runSeq || this.paused || !this.active) { this._render(ts); return; }
      }
    }

    // 5. Update Enemies & Multi-Pattern Boss AI (With CC, Shred, Thorns Burn & Scaled Damage!)
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      // v10.5.3 Boss <= 25% HP Clutch Callout ("최후의 일격!!" tension before the boss killing blow!)
    if (e.boss && !e.isCaptain && e.hp > 0 && !e._clutchBannered && e.maxHp > 0 && (e.hp / e.maxHp) <= 0.25) {
      e._clutchBannered = true;
      this._pulseCamZoom(0.036, e.x - this.camX);
      this.bossBanner = {
        txt: `🔥 ${e.title || '관문 보스'} 빈사 · 최후의 일격!!`,
        seal: '결전',
        col: '#fb7185',
        life: 1.15,
        maxLife: 1.15,
      };
    }

    if (e.hp <= 0) { this.enemies.splice(i, 1); continue; }
      e.hpTrail += (e.hp - e.hpTrail) * Math.min(1, dt * 7);
      e.hitFlash = Math.max(0, e.hitFlash - dt * 9);
      e.sx += (1 - e.sx) * Math.min(1, dt * 12);
      e.sy += (1 - e.sy) * Math.min(1, dt * 12);
      e.recoilX *= Math.pow(0.02, dt);
      if ((e.poseT || 0) > 0) {
        e.poseT = Math.max(0, e.poseT - dt);
        if (e.poseT <= 0) e.pose = 'idle';
      }
      if ((e.entryT || 0) > 0) {
        e.entryT = Math.max(0, e.entryT - dt);
        if (e.entryT <= 0 && !e.entryLanded) {
          e.entryLanded = true;
          this._spawnDecal('crater', e.x, e.y + 4, 72, '#fb923c', 2.8);
          this._spawnSlamDebris(e.x, e.y + 4, 8, '#fb923c');
          this._addMicroShake(0.28);
        }
        continue;
      }
      if (Math.abs(e.kbVx || 0) > 2) {
        e.x = Math.min(this.worldW - 56, Math.max(36, e.x + e.kbVx * dt));
        e.kbVx *= Math.pow(0.0005, dt);
      } else {
        e.kbVx = 0;
      }
      e.stunT = Math.max(0, (e.stunT || 0) - dt);
      e.rootT = Math.max(0, (e.rootT || 0) - dt);
      e.slowT = Math.max(0, (e.slowT || 0) - dt);
      e.shredT = Math.max(0, (e.shredT || 0) - dt);
      if ((e.burnT || 0) > 0) {
        e.burnT -= dt; e.burnTick = (e.burnTick || 0) - dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.65;
          this._hitEnemy(e, Math.max(4, e.burnDmg || 6), false, 'magic', false, true);
          // v10.5.3 Boss <= 25% HP Clutch Callout ("최후의 일격!!" tension before the boss killing blow!)
    if (e.boss && !e.isCaptain && e.hp > 0 && !e._clutchBannered && e.maxHp > 0 && (e.hp / e.maxHp) <= 0.25) {
      e._clutchBannered = true;
      this._pulseCamZoom(0.036, e.x - this.camX);
      this.bossBanner = {
        txt: `🔥 ${e.title || '관문 보스'} 빈사 · 최후의 일격!!`,
        seal: '결전',
        col: '#fb7185',
        life: 1.15,
        maxLife: 1.15,
      };
    }

    if (e.hp <= 0) { this.enemies.splice(i, 1); continue; }
        }
      }
      if (e.stunT > 0) continue;

      const dx = p.x - e.x, dy = p.y - e.y, d = Math.max(1, Math.hypot(dx, dy));
      const spdM = e.slowT > 0 ? 0.55 : 1.0;
      // Don't aggro monsters offscreen until the hero approaches within visible corridor reach!
      if (d > this.w * 0.96) continue;

      if (e.isMaster) {
        // v10.1.0 Named Joseon Martial Master AI — real weapon-authentic martial skills & clash pressure!
        const mCls = e.masterCls || 'hwando';
        const isRangedM = (mCls === 'bow' || mCls === 'staff');
        const prefDist = isRangedM ? 155 : (mCls === 'dagger' ? 76 : 56);
        if (d > prefDist + 16 && e.rootT <= 0) {
          e.x = Math.max(60, Math.min(this.worldW - 56, e.x + (dx / d) * e.spd * spdM * dt));
          e.y = Math.max(top + 14, Math.min(bot - 12, e.y + (dy / d) * e.spd * spdM * dt));
        } else if (isRangedM && d < 96 && e.rootT <= 0) {
          e.x = Math.max(60, Math.min(this.worldW - 56, e.x - (dx / d) * e.spd * 0.65 * spdM * dt));
        }
        e.atkCd -= dt;
        e.skillCd = (e.skillCd ?? 2.2) - dt;
        const mDmg = calcHuntEnemyDmg(this.floor, false, true, this.region);
        if (e.skillCd <= 0 && !this.telegraph && !this.beamTelegraph) {
          e.skillCd = 2.65;
          const aim = Math.atan2((p.y - 16) - (e.y - 22), p.x - e.x);
          if (mCls === 'staff') {
            this.telegraph = { x: p.x, y: p.y, r: 54, t: 0, dur: 0.88, dmg: Math.round(mDmg * 1.25), label: `⚡ ${e.masterInfo?.name || '도사'} 낙뢰진!` };
            e.pose = 'windup'; e.poseT = 0.88;
          } else if (mCls === 'bow') {
            e.pose = 'attack'; e.poseT = 0.36;
            for (let k = -1; k <= 1; k++) {
              const a = aim + k * 0.20;
              this.enemyProjs.push({ x: e.x - 16, y: e.y - 26, vx: Math.cos(a) * 245, vy: Math.sin(a) * 245, r: 7, dmg: Math.round(mDmg * 0.78), life: 2.0 });
            }
            sfx.play('bow', 0.48, 0.86, 120);
          } else if (mCls === 'dagger') {
            e.pose = 'attack'; e.poseT = 0.36;
            const dir = p.x < e.x ? -1 : 1;
            this.slashes.push({
              x1: e.x + dir * 8, y1: e.y - 32,
              x2: e.x + dir * 155, y2: e.y - 32,
              col: '#fb7185', spearThrust: true, heavy: true, pierce: true, life: 0.30, maxLife: 0.30,
            });
            sfx.play('dagger', 0.50, 0.86, 120);
            if (d <= 165 && Math.abs(e.y - p.y) <= 58) {
              this._damagePlayer(Math.round(mDmg * 1.15), e);
              if ((this._resetSeq || 0) !== runSeq || this.paused || !this.active) { this._render(ts); return; }
            }
          } else {
            // hwando / sword: crimson crescent sword wave!
            e.pose = 'attack'; e.poseT = 0.38;
            this.bladeArcs.push({ x: e.x - 12, y: e.y - 14, ang: aim, r: 68, dir: -1, col: '#fb7185', heavy: true, life: 0.28, maxLife: 0.28 });
            this.enemyProjs.push({ x: e.x - 16, y: e.y - 20, vx: Math.cos(aim) * 255, vy: Math.sin(aim) * 255, r: 10, dmg: Math.round(mDmg * 1.05), life: 1.8 });
            sfx.play('sword', 0.50, 0.82, 120);
          }
        } else if (e.atkCd <= 0 && d <= (isRangedM ? 210 : e.r + 48)) {
          e.atkCd = 1.08;
          e.pose = 'attack'; e.poseT = 0.30;
          if (isRangedM) {
            const aim = Math.atan2((p.y - 16) - (e.y - 22), p.x - e.x);
            this.enemyProjs.push({ x: e.x - 14, y: e.y - 24, vx: Math.cos(aim) * 225, vy: Math.sin(aim) * 225, r: 7, dmg: Math.round(mDmg * 0.82), life: 2.0 });
          } else {
            this._damagePlayer(mDmg, e);
            if ((this._resetSeq || 0) !== runSeq || this.paused || !this.active) { this._render(ts); return; }
          }
        }
      } else if (e.boss) {
        e.moving = false;
        if (d > e.r + 48 && e.rootT <= 0) {
          const ex0 = e.x, ey0 = e.y;
          e.x = Math.max(60, Math.min(this.worldW - 56, e.x + (dx / d) * e.spd * spdM * dt));
          e.y = Math.max(top + 14, Math.min(bot - 12, e.y + (dy / d) * e.spd * spdM * dt));
          const em = Math.hypot(e.x - ex0, e.y - ey0);
          if (em > 0.2) { e.moving = true; e.walkDist = (e.walkDist || 0) + em; }
        }
        e.atkCd -= dt;
        if (e.atkCd <= 0 && !this.telegraph && !this.beamTelegraph) {
          e.atkCd = 1.75;
          const pat = this.bossPatternIdx % 2;
          this.bossPatternIdx++;
          const bDmg = calcHuntEnemyDmg(this.floor, !e.isCaptain, !!e.isCaptain, this.region);
          if (pat === 0) {
            this.telegraph = { x: p.x, y: p.y, r: e.isCaptain ? 52 : 62, t: 0, dur: 0.90, dmg: bDmg, label: e.isCaptain ? '⚠️ 우두머리 강타!' : '⚠️ 보스 강타 예고!' };
            e.pose = 'windup'; e.poseT = 0.90;
          } else if (e.key === 'boss_dragon') {
            this.beamTelegraph = { y: p.y - 10, h: 42, t: 0, dur: 0.92, dmg: Math.round(bDmg * 1.15) };
            e.pose = 'windup'; e.poseT = 0.92;
          } else {
            e.pose = 'attack'; e.poseT = 0.42;
            const aim = Math.atan2((p.y - 12) - (e.y - 18), p.x - e.x);
            const fan = e.isCaptain ? [-1, 0, 1] : [-2, -1, 0, 1, 2];
            for (const k of fan) {
              const a = aim + k * 0.23;
              this.enemyProjs.push({
                x: e.x, y: e.y - 18, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205,
                r: 8, dmg: Math.round(bDmg * 0.76), life: 2.2,
              });
            }
            this.spawnVfx('flame_pillar', e.x, e.y + 4, { scale: 0.6 });
          }
        }
      } else if (e.key === 'mob_archer') {
        // v10.1.0 Ranged Yokai Archer AI — fires real crimson flame-bolts from mid-corridor range!
        e.moving = false;
        if (d > 205 && e.rootT <= 0) {
          const ex0 = e.x, ey0 = e.y;
          e.x = Math.max(40, Math.min(this.worldW - 44, e.x + (dx / d) * e.spd * spdM * dt));
          e.y = Math.max(top + 10, Math.min(bot - 6, e.y + (dy / d) * e.spd * spdM * dt));
          const em = Math.hypot(e.x - ex0, e.y - ey0);
          if (em > 0.2) { e.moving = true; e.walkDist = (e.walkDist || 0) + em; }
        } else {
          e.atkCd -= dt;
          if (e.atkCd > 0 && e.atkCd <= 0.28 && e.pose === 'idle') {
            e.pose = 'windup'; e.poseT = 0.28;
          }
          if (e.atkCd <= 0) {
            e.atkCd = 1.48;
            e.pose = 'attack'; e.poseT = 0.28;
            const aim = Math.atan2((p.y - 14) - (e.y - 18), p.x - e.x);
            const mDmg = calcHuntEnemyDmg(this.floor, false, false, this.region);
            this.enemyProjs.push({
              x: e.x - 10, y: e.y - 18, vx: Math.cos(aim) * 238, vy: Math.sin(aim) * 238,
              r: 6.5, dmg: mDmg, life: 2.0,
            });
          }
        }
      } else if (d > e.r + 24 && e.rootT <= 0) {
        const ex0 = e.x, ey0 = e.y;
        const minFrontX = Math.max(40, p.x + e.r + 12);
        e.x = Math.max(minFrontX, Math.min(this.worldW - 44, e.x + (dx / d) * e.spd * spdM * dt));
        e.y = Math.max(top + 10, Math.min(bot - 6, e.y + (dy / d) * e.spd * spdM * dt));
        const em = Math.hypot(e.x - ex0, e.y - ey0);
        e.moving = em > 0.2;
        if (e.moving) e.walkDist = (e.walkDist || 0) + em;
      } else if (d <= e.r + 36) {
        e.moving = false;
        e.atkCd -= dt;
        if (e.atkCd > 0 && e.atkCd <= 0.22 && e.pose === 'idle') {
          e.pose = 'windup'; e.poseT = 0.22;
        }
        if (e.atkCd <= 0) {
          e.atkCd = 0.86;
          e.pose = 'attack'; e.poseT = 0.26;
          const mDmg = calcHuntEnemyDmg(this.floor, false, false, this.region);
          this._damagePlayer(mDmg, e);
          if ((this._resetSeq || 0) !== runSeq || this.paused || !this.active) { this._render(ts); return; }
        }
      }
    }

    if (this.telegraph) {
      const tg = this.telegraph;
      tg.t += dt;
      if (tg.t >= tg.dur) {
        this.telegraph = null;
        if (this.boss && this.boss.hp > 0) { this.boss.pose = 'attack'; this.boss.poseT = 0.42; }
        // v9.21.0 6-Layer Boss Slam (Flipbook + Shockwave Ring + Feathered Crater Decal + Bouncing Rock Shards + PASS-1 Dust + 0.095s Impact Frame!)
        this.spawnVfx('small_explosion', tg.x, tg.y - 6, { scale: 1.08 });
        if (this.groundRings.length < 10) {
          this.groundRings.push({ x: tg.x, y: tg.y + 2, r: 14, maxR: tg.r * 1.45, col: '#fb923c', life: 0.45, maxLife: 0.45 });
        }
        this._spawnDecal('crater', tg.x, tg.y + 4, tg.r * 1.15, '#fb923c', 3.8);
        this._spawnSlamDebris(tg.x, tg.y + 4, 10, '#fb923c');
        this._triggerImpactFrame(tg.x - this.camX, tg.y - 12, '#fb923c', -0.34, 0.095);
        this._addMicroShake(0.36);
        if (Math.hypot(p.x - tg.x, p.y - tg.y) <= tg.r) {
          this._damagePlayer(tg.dmg);
          if ((this._resetSeq || 0) !== runSeq || this.paused || !this.active) { this._render(ts); return; }
        }
      }
    }
    if (this.beamTelegraph) {
      const bt = this.beamTelegraph;
      bt.t += dt;
      if (bt.t >= bt.dur) {
        this.beamTelegraph = null;
        if (this.boss && this.boss.hp > 0) { this.boss.pose = 'attack'; this.boss.poseT = 0.48; }
        this.spawnVfx('flame_pillar', p.x, bt.y + 18, { scale: 1.1 });
        if (Math.abs((p.y - 12) - bt.y) <= bt.h * 0.55) {
          this._damagePlayer(bt.dmg);
          if ((this._resetSeq || 0) !== runSeq || this.paused || !this.active) { this._render(ts); return; }
        }
      }
    }

    // 6. Physical Bouncing Drops + Magnetic Pull
    const magR = this.buffs.hGold > 0 ? 185 : 95;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.age += dt;
      if (dr.age < 0.28) {
        dr.x += dr.vx * dt;
        dr.y += dr.vy * dt;
        dr.vy += 420 * dt;
        if (dr.y > dr.floorY) { dr.y = dr.floorY; dr.vy *= -0.45; dr.vx *= 0.6; }
      } else {
        const dx = p.x - dr.x, dy = (p.y - 16) - dr.y, d = Math.max(1, Math.hypot(dx, dy));
        if (d < magR || dr.age > 0.72) {
          dr.x += (dx / d) * 720 * dt; dr.y += (dy / d) * 720 * dt;
          if (d < 22) {
            this.drops.splice(i, 1);
            this._playLootChime();
            continue;
          }
        }
      }
    }

    // 7. Update VFX, Bolts, Slashes, Sparks, Floats
    this._updateEffectsOnly(dt);

    // 8. Corridor End-Gate Clear (Stage 2 Guardian + All Escorts Defeated! Wait for Boss lethal slow-mo finisher before floor transition!)
    if (this.corridorStage >= 2 && this.stageSpawned[2] && this.enemies.length === 0 && !this.bossPending && (this.slowMoT || 0) <= 0) {
      this.gateBroken = true;
      this.enemyProjs = [];
      this.telegraph = null;
      this.beamTelegraph = null;
      this.drops = [];
      this._completeFloorClear(S);
    }

    if (!this._hudLastTs || ts - this._hudLastTs >= 70) {
      this._hudLastTs = ts;
      this.cb.onHud(this._hudSnap());
    }
    this._render(ts);
  }

  _playLootChime() {
    // v9.3.6: Soft throttled wooden/pouch pickup (replaces shrill 45ms rising coin "ding-ding-dong"!)
    const rate = 0.86 + (this.lootChimeStep % 3) * 0.05;
    this.lootChimeStep++;
    sfx.play('loot_soft', 0.18, rate, 260);
  }

  _updateEffectsOnly(dt) {
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      this.vfx[i].t += dt;
      if (this.vfx[i].t >= this.vfx[i].dur) this.vfx.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.bladeArcs.length - 1; i >= 0; i--) {
      this.bladeArcs[i].life -= dt;
      if (this.bladeArcs[i].life <= 0) this.bladeArcs.splice(i, 1);
    }
    for (let i = this.groundRings.length - 1; i >= 0; i--) {
      const g = this.groundRings[i];
      g.r += (g.maxR - g.r) * Math.min(1, dt * 11);
      g.life -= dt;
      if (g.life <= 0) this.groundRings.splice(i, 1);
    }
    for (let i = this.magicCircles.length - 1; i >= 0; i--) {
      this.magicCircles[i].life -= dt;
      if (this.magicCircles[i].life <= 0) this.magicCircles.splice(i, 1);
    }
    if (this.groundZones) {
      for (let i = this.groundZones.length - 1; i >= 0; i--) {
        this.groundZones[i].life -= dt;
        if (this.groundZones[i].life <= 0) this.groundZones.splice(i, 1);
      }
    }
    if (this.decals) {
      for (let i = this.decals.length - 1; i >= 0; i--) {
        this.decals[i].life -= dt;
        if (this.decals[i].life <= 0) this.decals.splice(i, 1);
      }
    }
    if (this.rockShards) {
      for (let i = this.rockShards.length - 1; i >= 0; i--) {
        const rs = this.rockShards[i];
        rs.x += rs.vx * dt;
        rs.y += rs.vy * dt;
        rs.vy += 520 * dt;
        rs.rot += rs.vrot * dt;
        if (rs.y >= rs.groundY) {
          rs.y = rs.groundY;
          if (rs.bounces < 2 && Math.abs(rs.vy) > 45) {
            rs.vy = -rs.vy * 0.42;
            rs.vx *= 0.62;
            rs.vrot *= 0.55;
            rs.bounces++;
          } else {
            rs.vy = 0; rs.vx *= 0.72; rs.vrot *= 0.5;
          }
        }
        rs.life -= dt;
        if (rs.life <= 0) this.rockShards.splice(i, 1);
      }
    }
    if (this.softDusts) {
      for (let i = this.softDusts.length - 1; i >= 0; i--) {
        const sd = this.softDusts[i];
        sd.x += sd.vx * dt; sd.y += sd.vy * dt;
        sd.vx *= Math.pow(0.18, dt); sd.vy *= Math.pow(0.25, dt);
        sd.life -= dt;
        if (sd.life <= 0) this.softDusts.splice(i, 1);
      }
    }
    if (this.localParts) {
      for (let i = this.localParts.length - 1; i >= 0; i--) {
        const lp = this.localParts[i];
        lp.ox += lp.vx * dt; lp.oy += lp.vy * dt;
        lp.life -= dt;
        if (lp.life <= 0) this.localParts.splice(i, 1);
      }
    }
    if ((this.camZoom || 1.0) > 1.0005) {
      this.camZoom = 1.0 + (this.camZoom - 1.0) * Math.pow(0.002, dt);
    } else {
      this.camZoom = 1.0;
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
    if (this.floats) {
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.y += f.vy * dt; f.life -= dt;
        if (f.life <= 0) this.floats.splice(i, 1);
      }
    }
    if (this.deathPops) {
      for (let i = this.deathPops.length - 1; i >= 0; i--) {
        const dp = this.deathPops[i];
        dp.x += dp.vx * dt;
        dp.y += dp.vy * dt;
        dp.vy += 540 * dt;
        dp.rot += dp.vrot * dt;
        dp.life -= dt;
        if (dp.life <= 0) this.deathPops.splice(i, 1);
      }
    }
    if ((this.comboTimer || 0) > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.killCombo = 0;
    }
    if ((this.comboPop || 0) > 0) {
      this.comboPop = Math.max(0, this.comboPop - dt * 6);
    }
  }

  _completeFloorClear(S) {
    const reg = this.region === 2 ? 2 : 1;
    const auraBon = this.hasSynergy('synMoonAura') ? 1.18 : 1.0;
    const isBoss = (this.floor % 5 === 0);
    const firstClearMult = this.isBreakthrough ? 1.50 : 1.0;
    const catchupMult = reg === 2 ? 1.0 : getCatchupBonus(S?.bestFloor || 0).goldMult;
    const eqW = getEquippedWeapon(S);
    const bmGoldMult = getBlackMarketPerk(eqW?.bmPerk)?.huntGoldMult || 1.0;
    const actRew = calcCorridorActiveReward(this.floor, {
      region: reg,
      isBreakthrough: this.isBreakthrough,
      streak: this.streak,
      bestFloor: getRegionBestFloor(S, reg),
    });
    const baseClearGold = Math.round(calcFloorClearGold(this.floor, this.streak, this.buffs.hGold, reg) * auraBon * firstClearMult * catchupMult * bmGoldMult * (actRew.goldMult || 1.0));
    const elapsedSec = Math.max(0.1, Math.round((this.floorElapsed || 0) * 10) / 10);
    const isTimeAttack = this.timeAttackLimit > 0;
    const speedClear = calcHuntSpeedClearBonus(baseClearGold, elapsedSec, isTimeAttack);
    const clearGold = baseClearGold + (speedClear.bonusGold || 0);
    const addStones = (isBoss ? 3 : 1) + (actRew.bonusStones || 0) + (speedClear.bonusStones || 0);
    const addScrolls = actRew.scrolls || 0;
    const addMasteryXp = actRew.masteryXp || 28;
    const addCharmShards = actRew.charmShards || 0;
    const addElixir = (reg === 1 && isBoss && this.floor === 10 && this.isBreakthrough && (S.bestFloor || 0) < 10) ? 1 : 0;
    this.streak += 1;
    if (isBoss) this._addMicroShake(0.45);
    if (this.isBreakthrough && isBoss) {
      sfx.play('clear', 0.56, 0.96, 400);
    } else {
      sfx.play('floor_step', 0.28, 0.96, 350);
    }
    const speedTag = speedClear.achieved ? ` · ⚡S랭크 속공(+${speedClear.bonusGold.toLocaleString()}G·🪨+1)!` : '';
    const regTag = reg === 2 ? '2막 ' : '';

    if (this.isBreakthrough) {
      const prevBest = getRegionBestFloor(S, reg);
      if (this.floor > prevBest) {
        setRegionFloorState(S, reg, { best: this.floor, selected: this.floor });
        S.huntFloorManual = false;
      }
      const autoClimbOn = (S.cfg?.autoClimb !== false);
      const canGrantBuff = isBoss && countHuntBuffStacks(this.buffs) < MAX_HUNT_BUFF_STACKS;

      if (!autoClimbOn && canGrantBuff && this.floor < MAX_V1_FLOOR) {
        this.paused = true;
        this.vaultGold += clearGold;
        this.vaultStones += addStones;
        this.vaultElixirs += addElixir;
        this.cb.onFloorClear({
          floor: this.floor, region: reg, clearGold, addStones, addElixir, addScrolls, addMasteryXp, addCharmShards,
          isBoss, streak: this.streak, elapsedSec, activeStreakPct: actRew.activeStreakPct,
          isTimeAttack, speedClear,
          vaultGold: this.vaultGold, vaultStones: this.vaultStones, vaultElixirs: this.vaultElixirs,
          firstClear: true, autoContinue: false, autoBuff: null,
        });
      } else {
        let autoBuff = null;
        if (canGrantBuff) {
          autoBuff = pickSmartAutoHuntBuff(this.buffs);
          if (autoBuff) this.applyHuntBuff(autoBuff.id);
        }
        this.farmedGold += clearGold;
        this.cb.onFloorClear({
          floor: this.floor, region: reg, clearGold, addStones, addElixir, addScrolls, addMasteryXp, addCharmShards,
          isBoss, streak: this.streak, elapsedSec, activeStreakPct: actRew.activeStreakPct,
          isTimeAttack, speedClear,
          vaultGold: this.vaultGold + this.farmedGold, vaultStones: this.vaultStones, vaultElixirs: this.vaultElixirs,
          firstClear: true, autoContinue: true, autoBuff,
        });
        const clearedFl = this.floor;
        this.player.hp = Math.min(this.player.maxHp, Math.round(this.player.hp + this.player.maxHp * 0.30));
        if (clearedFl < MAX_V1_FLOOR && autoClimbOn) {
          this.floor = clearedFl + 1;
          this._setupFloor(this.floor);
          const buffTag = autoBuff ? ` · 자동버프[${autoBuff.icon}${autoBuff.name}]` : '';
          this.bossBanner = {
            txt: `⛩️ ${regTag}${clearedFl}F 관문 돌파! (+${clearGold.toLocaleString()}G · ⚡+${addMasteryXp}XP${speedTag}${addScrolls ? ` · 📜+${addScrolls}` : ''}${buffTag}) → ${regTag}${this.floor}F!`,
            col: isBoss ? '#fde047' : '#5eead4', life: 2.2, maxLife: 2.2,
          };
        } else {
          this._setupFloor(clearedFl);
          this.bossBanner = {
            txt: clearedFl >= MAX_V1_FLOOR
              ? (reg === 2
                ? `👑 2막 ${MAX_V1_FLOOR}F 후지 천마 화산옥좌 정복 (${elapsedSec.toFixed(1)}s)${speedTag}!`
                : `👑 ${MAX_V1_FLOOR}F 한양 천명옥좌 정복 (${elapsedSec.toFixed(1)}s)${speedTag}! 🌊 2막 동해 열림!`)
              : `⛩️ ${regTag}${clearedFl}F 관문 돌파 (${elapsedSec.toFixed(1)}s)${speedTag}! ⚡+${addMasteryXp}XP · 수동 대기`,
            col: '#fde047', life: 2.2, maxLife: 2.2,
          };
        }
      }
    } else {
      this.farmCycles += 1;
      this.farmedGold += clearGold;
      if (this.cb.onFarmWave) {
        this.cb.onFarmWave({
          floor: this.floor, region: reg, clearGold, addStones, addElixir, addScrolls, addMasteryXp, addCharmShards,
          isBoss, farmCycles: this.farmCycles, elapsedSec, activeStreakPct: actRew.activeStreakPct,
          isTimeAttack, speedClear,
        });
      }
      this.player.hp = Math.min(this.player.maxHp, Math.round(this.player.hp + this.player.maxHp * 0.35));
      this._setupFloor(this.floor);
      this.bossBanner = {
        txt: `♻️ ${regTag}${this.floor}F 회랑 완주 (${elapsedSec.toFixed(1)}s)${speedTag}! +${clearGold.toLocaleString()}G · ⚡+${addMasteryXp}XP${addScrolls ? ` · 📜+${addScrolls}` : ''}${addCharmShards ? ` · 🧿조각+${addCharmShards}` : ''}`,
        col: speedClear.achieved ? '#fde047' : '#5eead4', life: 2.0, maxLife: 2.0,
      };
    }
  }

  _fireAttack(wCls, arm, oh, lv, target, dmg) {
    const p = this.player;
    const lo = this._loadout();
    const areaM = 1 + this.buffs.hArea * 0.25;
    p.swingCount++;
    const is2nd = (p.swingCount % 2 === 0);
    const is3rd = (p.swingCount % 3 === 0);
    const hyQiMult = lo.hyeong?.tier?.qiGainMult || 1.0;
    const pokQiMult = lo.simbeop?.id === 'pokpung' ? (lo.simbeop.tier?.qiMult || 1.08) : 1.0;
    const mQiMult = (1 + (lo.mBon?.qiGainAdd || 0)) * (lo.hb?.statBon?.qiGainMult || 1.0);
    p.ult = Math.min(100, p.ult + Math.round((this.buffs.hUlt > 0 ? 15 : 10) * (arm.ultGainMult || 1) * hyQiMult * pokQiMult * mQiMult));
    if (is3rd && (lo.hyeong?.star || 1) >= 3 && target) {
      this._spawnSlamDebris(target.x, target.y + 4, 5, lo.hyeong?.col || '#fde047');
    }
    if ((lo.mBon?.echoChance || 0) > 0 && target && target.hp > 0 && (p.masteryEchoCd || 0) <= 0 && Math.random() < lo.mBon.echoChance) {
      p.masteryEchoCd = 1.4;
      const rCol = lo.mBon.realm?.col || '#38bdf8';
      this.spawnVfx('hit_spark', target.x, target.y - 16, { scale: 0.92 });
      this._pushFloat({ x: p.x, y: p.y - 120, vy: -20, txt: `✦${lo.mBon.realm?.badge || '절기'} 잔영!`, col: rCol, sz: 11, life: 0.62, maxLife: 0.62 });
      this._hitEnemy(target, dmg * 0.42, false, 'phys', false, true);
    }
    if (lo.simbeop?.id === 'pokpung' && target && target.hp > 0 && (p.pokpungEchoCd || 0) <= 0 && Math.random() < (lo.simbeop.tier?.comboAdd || 0.10)) {
      p.pokpungEchoCd = 1.25;
      this.spawnVfx('hit_spark', target.x, target.y - 12, { scale: 0.95 });
      this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: '🔥 폭풍 연격!', col: '#fb7185', sz: 11.5, life: 0.66, maxLife: 0.66 });
      this._hitEnemy(target, dmg * 0.45, false, 'phys', false, true);
    }

    if (wCls === 'sword' || wCls === 'hwando' || wCls === 'dagger') {
      // ⚔️ MELEE (쌍수도 / 성검 / 비수): patch-gg/pixelfx ACT-SYNCED 3-HIT + OFFHAND/ARMOR IDENTITY!
      const step = ((p.swingCount - 1) % 3) + 1;
      const isDagger = wCls === 'dagger';
      const isHwando = wCls === 'hwando';
      const isShieldOh = oh.id === 'shield';
      p.swingAnim = 1.0;
      p.swingDir = step === 2 ? 1 : -1;
      p.swordPose = 'windup';
      p.swordPoseT = step === 3 ? 0.50 : 0.30;
      p.actionPose = 'windup';
      p.actionPoseT = p.swordPoseT;
      p.lungeX = -p.face * (step === 3 ? 8 : 5);

      const bladeCol = isDagger ? '#38bdf8' : (arm.col || '#fde047');
      if (step === 1) {
        if (!isDagger) {
          this.spawnVfx('sword_slash', p.x + p.face * 12, p.y + 4, { flip: p.face < 0, scale: isHwando ? 1.24 : 1.38 });
        }
        sfx.play(isDagger ? 'dagger' : (isHwando ? 'hwando' : 'sword'), 0.62, isDagger ? 1.04 : (isHwando ? 1.02 : 0.92), 70);
        this.pendingHits.push({
          kind: 'sword', delay: isDagger ? 0.042 : (isHwando ? 0.048 : 0.055), pose: 'slash', poseHold: 0.28, lunge: isDagger ? 32 : 10,
          rng: (isDagger ? 156 : 120) * areaM, dmg: dmg * (isDagger ? 1.18 : 1.12), forceCrit: false, stop: isDagger ? 0.032 : 0.044,
          kb: isShieldOh ? 24 : (isDagger ? 20 : 16), shake: 0, bladeCol, lv, areaM, fireWave: !isDagger && lv >= 3, isHeavy: false, is360: false, face: p.face, step: 1, wCls, arm, oh, target,
        });
      } else if (step === 2) {
        if (!isDagger) {
          this.spawnVfx('double_slash', p.x + p.face * 12, p.y + 4, { flip: p.face < 0, scale: isHwando ? 1.25 : 1.36 });
        }
        sfx.play(isDagger ? 'dagger' : (isHwando ? 'hwando' : 'sword'), 0.66, isDagger ? 1.10 : (isHwando ? 1.06 : 0.96), 70);
        this.pendingHits.push({
          kind: 'sword', delay: 0.048, pose: 'slash', poseHold: 0.16, lunge: isDagger ? 28 : 9,
          rng: (isDagger ? 152 : 118) * areaM, dmg: dmg * (isDagger ? 0.78 : 0.72), forceCrit: false, stop: 0.024,
          kb: 12, shake: 0, bladeCol, lv, areaM, fireWave: false, isHeavy: false, is360: false, face: p.face, step: 2, subStep: 1, wCls, arm, oh, target,
        });
        this.pendingHits.push({
          kind: 'sword', delay: 0.130, pose: 'slash', poseHold: 0.28, lunge: isDagger ? 36 : 13,
          rng: (isDagger ? 162 : 124) * areaM, dmg: dmg * (isDagger ? 0.96 : 0.88), forceCrit: false, stop: 0.048,
          kb: 20, shake: 0.15, bladeCol, lv, areaM, fireWave: !isDagger && (lv >= 3 || wCls === 'sword'), isHeavy: false, is360: false, face: p.face, step: 2, subStep: 2, wCls, arm, oh, target,
        });
      } else {
        p.atkCd = Math.max(p.atkCd, isDagger ? 0.42 : (isHwando ? 0.48 : 0.54));
        const isSpinFinisher = (oh.id === 'dual' || oh.id === 'solo');
        if (isDagger) {
          this.spawnVfx('spin_slash', p.x + p.face * 34, p.y + 4, { flip: p.face < 0, scale: 1.26 });
        } else if (oh.id === 'dual') {
          this.spawnVfx('spin_slash', p.x + p.face * 10, p.y + 4, { flip: p.face < 0, scale: 1.28 });
        } else if (isShieldOh) {
          this.spawnVfx('heavy_cleave', p.x + p.face * 14, p.y + 4, { flip: p.face < 0, scale: 1.32 });
          this.spawnVfx('parry', p.x + p.face * 22, p.y - 16, { scale: 1.05 });
        } else {
          this.spawnVfx('heavy_cleave', p.x + p.face * 16, p.y + 4, { flip: p.face < 0, scale: 1.54 });
          if (oh.id === 'solo') this.spawnVfx('spin_slash', p.x, p.y + 4, { flip: p.face < 0, scale: 1.26 });
        }
        sfx.play(isDagger ? 'dagger' : (isHwando ? 'hwando' : 'sword'), 0.76, isDagger ? 0.96 : (isHwando ? 0.94 : 0.84), 70);
        this.pendingHits.push({
          kind: 'sword', delay: isDagger ? 0.115 : (isHwando ? 0.155 : 0.195), pose: 'slam', poseHold: 0.36, lunge: isDagger ? 40 : 15,
          rng: (isDagger ? 182 : 144) * areaM, dmg: dmg * (isDagger ? 1.88 : 1.72), forceCrit: true, stop: isDagger ? 0.056 : 0.076,
          kb: 32, shake: 0.34, bladeCol, lv, areaM, fireWave: !isDagger, isHeavy: true, is360: isSpinFinisher, face: p.face, step: 3, wCls, arm, oh, target,
        });
      }
    } else if (wCls === 'bow') {
      const isRobe = (arm.id === 'robe');
      const drawDelay = is3rd ? (isRobe ? 0.118 : 0.098) : 0.058;
      p.actionPose = 'windup';
      p.actionPoseT = drawDelay + 0.24;
      p.lungeX = -p.face * (is3rd ? 6 : 3);
      if (is3rd) {
        p.atkCd = Math.max(p.atkCd, 0.44);
        this.spawnVfx('hit_spark', p.muzzleX, p.muzzleY, { scale: 0.52 });
      }
      this.pendingHits.push({
        kind: 'bow', delay: drawDelay, is2nd, is3rd, lv, dmg, areaM, arm, target,
      });
    } else {
      const chantDelay = is3rd ? 0.150 : 0.072;
      p.actionPose = 'windup';
      p.actionPoseT = chantDelay + 0.28;
      p.lungeX = -p.face * (is3rd ? 6 : 3);
      if (is3rd) {
        p.atkCd = Math.max(p.atkCd, 0.54);
        this.spawnVfx('magic_circle_cast', p.x, p.y + 4, { scale: 0.84, startFrame: 22 });
      }
      this.pendingHits.push({
        kind: 'staff', delay: chantDelay, is2nd, is3rd, lv, dmg, areaM, arm, target,
      });
    }
  }

  _execSwordContact(ph) {
    const p = this.player;
    p.swordPose = ph.pose;
    p.swordPoseT = ph.poseHold;
    p.actionPose = ph.isHeavy ? 'finish' : 'attack';
    p.actionPoseT = ph.poseHold;
    p.lungeX = p.face * ph.lunge;
    p.lungeY = Math.sin(p.aimAng) * 6;

    let hitCount = 0;
    let mainHit = null;
    const atkFace = ph.face || p.face;
    const maxVert = Math.max(62, ph.rng * 0.65);
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist > ph.rng + e.r) continue;
      // v9.3.8: Forward-only directional hitbox! Rear enemies NEVER get hit by forward slashes (only true 360 spin_slash hits behind)
      if (!ph.is360) {
        const fwd = (e.x - p.x) * atkFace;
        if (fwd < -14 || Math.abs(e.y - p.y) > maxVert + e.r) continue;
      }
      {
        hitCount++;
        if (!mainHit) mainHit = e;
        if (ph.wCls === 'sword' && ph.isHeavy) {
          e.shredT = Math.max(e.shredT || 0, 3.0);
        }
        this._hitEnemy(e, ph.dmg, ph.forceCrit, 'phys', false);
        if (!e.boss && !e.isMaster && !e.isElite) e.x = Math.min(this.worldW - 56, Math.max(36, e.x + (e.x >= p.x ? 5 : -5)));
        for (let s = 0; s < (ph.isHeavy ? 8 : 4); s++) {
          const sa = p.aimAng + (Math.random() - 0.5) * 0.9;
          const sp = 165 + Math.random() * 215;
          this.sparks.push({ x: e.x, y: e.y - 16, vx: Math.cos(sa) * sp, vy: Math.sin(sa) * sp - 42, col: s % 2 === 0 ? '#ffffff' : ph.bladeCol, life: 0.28 });
        }
      }
    }
    if (ph.wCls === 'sword' && ph.isHeavy && hitCount > 0) {
      this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: '💥 갑옷 파괴!', col: '#fde047', sz: 11.5, life: 0.68, maxLife: 0.68 });
    }
    if (ph.wCls === 'dagger') {
      // v10.0.1 Authentic Long-Spear (성창) Physical Piercing Thrust — aligned directly with Heukyeong's grip (y-34)!
      const gripX = p.x + p.face * 10;
      const gripY = p.y - 34;
      const aimA = Number.isFinite(p.aimAng) ? p.aimAng : (p.face > 0 ? 0 : Math.PI);
      const spLen = ph.isHeavy ? 176 : (ph.step === 2 ? 156 : 146);
      if (ph.isHeavy) {
        for (const off of [-0.15, 0, 0.15]) {
          const a = aimA + off;
          this.slashes.push({
            x1: gripX, y1: gripY,
            x2: gripX + Math.cos(a) * (off === 0 ? spLen + 18 : spLen - 8),
            y2: gripY + Math.sin(a) * spLen,
            col: off === 0 ? '#38bdf8' : '#5eead4', spearThrust: true, heavy: off === 0, pierce: true, life: 0.34, maxLife: 0.34,
          });
        }
      } else {
        const tilt = ph.subStep === 1 ? -0.10 : (ph.subStep === 2 ? 0.08 : 0);
        const a = aimA + tilt;
        this.slashes.push({
          x1: gripX, y1: gripY,
          x2: gripX + Math.cos(a) * spLen,
          y2: gripY + Math.sin(a) * spLen,
          col: ph.subStep === 2 ? '#38bdf8' : '#5eead4', spearThrust: true, heavy: ph.subStep === 2, pierce: true, life: 0.28, maxLife: 0.28,
        });
      }
    }
    if (hitCount > 0 || ph.isHeavy) {
      sfx.play(ph.isHeavy ? 'crit' : 'hit', ph.isHeavy ? 0.74 : 0.56, ph.isHeavy ? 0.88 : 0.96, 55);
      if (ph.shake > 0) this._addMicroShake(ph.shake * 0.75);
    }
    const fxTarget = mainHit || (ph.target && ph.target.hp > 0 ? ph.target : null);
    if (ph.isHeavy) {
      if (fxTarget && ph.wCls !== 'dagger') {
        if (ph.wCls === 'sword' || ph.oh?.id === 'shield') {
          this._spawnDecal('crater', fxTarget.x, fxTarget.y + 4, 54, ph.bladeCol, 2.8);
          this._spawnSlamDebris(fxTarget.x, fxTarget.y + 4, 5, ph.bladeCol);
        } else {
          this._spawnDecal('scorch', fxTarget.x, fxTarget.y + 4, 42, ph.bladeCol, 2.4);
        }
      }
      if (fxTarget) {
        this.spawnVfx('small_explosion', fxTarget.x, fxTarget.y - 6, { scale: 0.84 });
        if (ph.wCls === 'dagger') {
          this.spawnVfx('spin_slash', fxTarget.x, fxTarget.y + 4, { scale: 1.15 });
          this.spawnVfx('crit_hit', fxTarget.x, fxTarget.y - 12, { scale: 0.92 });
        } else if (ph.oh?.id === 'shield') {
          this.spawnVfx('parry', fxTarget.x, fxTarget.y - 10, { scale: 1.15 });
          this.spawnVfx('thunderclap', fxTarget.x, fxTarget.y + 4, { scale: 0.92, startFrame: 3 });
        }
        else if (ph.oh?.id === 'solo') this.spawnVfx('sunburst', fxTarget.x, fxTarget.y - 8, { scale: 0.95 });
        else this.spawnVfx('flame_pillar', fxTarget.x, fxTarget.y + 8, { scale: 1.02 });
      }
    }
    if (ph.fireWave) {
      const isSpearWave = (ph.wCls === 'dagger');
      const offsets = (ph.lv >= 8 && ph.isHeavy) ? [-0.20, 0, 0.20] : ((ph.lv >= 8 || ph.wCls === 'sword') ? [-0.12, 0.12] : [0]);
      for (const off of offsets) {
        const a = p.aimAng + off;
        this.projs.push({
          kind: isSpearWave ? 'spear_wave' : 'wave',
          x: p.x + Math.cos(a) * (isSpearWave ? 42 : 32), y: p.y - 24 + Math.sin(a) * 14,
          vx: Math.cos(a) * (isSpearWave ? 520 : 440), vy: Math.sin(a) * (isSpearWave ? 520 : 440),
          r: (ph.isHeavy ? 32 : 24) * ph.areaM, dmg: ph.dmg * 0.68,
          pierce: 6, hit: new Set(), dmgType: 'phys', life: 0.60, lv: ph.lv, col: isSpearWave ? '#38bdf8' : ph.bladeCol,
        });
      }
    }
  }

  _execBowRelease(ph) {
    const p = this.player;
    const { is3rd, lv, dmg, areaM, arm } = ph;
    const isRobe = (arm?.id === 'robe');

    p.recoil = 1.0;
    p.actionPose = is3rd ? 'finish' : 'attack';
    p.actionPoseT = is3rd ? 0.28 : 0.18;
    p.lungeX = -p.face * (is3rd ? (isRobe ? 14 : 11) : 6);
    sfx.play('bow', is3rd ? 0.66 : 0.52, is3rd ? 0.86 : 1.06, 90);

    const cnt = (lv >= 8 ? 3 : (lv >= 3 ? 2 : 1)) + (this.buffs.hSpd >= 2 ? 1 : 0);
    for (let k = 0; k < cnt; k++) {
      const a = p.aimAng + (k - (cnt - 1) / 2) * (isRobe ? 0.09 : 0.14);
      const spd = isRobe ? 650 : 540;
      this.projs.push({
        kind: 'arrow', x: p.muzzleX, y: p.muzzleY,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: 11 * areaM, dmg: dmg * (cnt > 1 ? 0.72 : 1.0), pierce: (lv >= 6 ? 3 : 2) + (isRobe ? 2 : 0),
        hit: new Set(), dmgType: 'phys', life: 0.72, lv, sniperShot: isRobe,
      });
    }
    if (is3rd) {
      if (isRobe) {
        // 🏹 Spirit Piercing War-Arrow (Robe 3rd Shot — Blazing Moonlight Great-Arrow, ZERO Laser Beam!)
        this.spawnVfx('feather_burst', p.muzzleX, p.muzzleY, { scale: 0.86 });
        this.spawnVfx('sunburst', p.muzzleX, p.muzzleY, { scale: 0.62 });
        sfx.play('bow', 0.78, 0.78, 70);
        this.projs.push({
          kind: 'mega_arrow', x: p.muzzleX, y: p.muzzleY,
          vx: Math.cos(p.aimAng) * 760, vy: Math.sin(p.aimAng) * 760,
          r: 22 * areaM, dmg: dmg * 1.78, pierce: 14,
          hit: new Set(), dmgType: 'phys', life: 0.75, lv, sniperShot: true, forceCrit: true,
        });
        for (const sgn of [-1, 1]) {
          const a2 = p.aimAng + sgn * 0.11;
          this.projs.push({
            kind: 'arrow', x: p.muzzleX, y: p.muzzleY,
            vx: Math.cos(a2) * 680, vy: Math.sin(a2) * 680,
            r: 12 * areaM, dmg: dmg * 0.65, pierce: 5,
            hit: new Set(), dmgType: 'phys', life: 0.68, lv, sniperShot: true,
          });
        }
        this._addMicroShake(0.18);
      } else {
        this.spawnVfx('feather_burst', p.muzzleX, p.muzzleY, { scale: 0.72 });
        this.projs.push({
          kind: 'mega_arrow', x: p.muzzleX, y: p.muzzleY,
          vx: Math.cos(p.aimAng) * 640, vy: Math.sin(p.aimAng) * 640,
          r: 20 * areaM, dmg: dmg * 1.54, pierce: 10,
          hit: new Set(), dmgType: 'phys', life: 0.72, lv, sniperShot: false, forceCrit: true,
        });
      }
    }
  }

  _execStaffContact(ph) {
    const p = this.player;
    const { is3rd, lv, dmg, areaM, arm } = ph;
    const isRobe = (arm?.id === 'robe');

    p.recoil = 1.0;
    p.actionPose = is3rd ? 'finish' : 'attack';
    p.actionPoseT = is3rd ? 0.34 : 0.22;
    p.lungeX = p.face * (is3rd ? 14 : 9);
    sfx.play('staff', is3rd ? 0.72 : 0.54, is3rd ? 0.80 : 1.04, 80);

    const chainN = (lv >= 6 ? 4 : (lv >= 3 ? 3 : 2)) + (this.buffs.hArea > 0 ? 1 : 0) + (isRobe ? 1 : 0);
    const sorted = [...this.enemies].filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, chainN);
    let prevX = p.muzzleX, prevY = p.muzzleY;
    for (const e of sorted) {
      this.bolts.push({ x1: prevX, y1: prevY, x2: e.x, y2: e.y - 14, col: isRobe ? '#c084fc' : '#38bdf8', life: 0.20, thick: is3rd });
      if (is3rd) e.stunT = Math.max(e.stunT || 0, e.boss ? 0.45 : 0.80);
      this._hitEnemy(e, dmg * (is3rd ? 1.40 : 0.98), is3rd, 'magic', false);
      prevX = e.x; prevY = e.y - 14;
    }
    if (is3rd && sorted.length > 0) {
      p.ult = Math.min(100, p.ult + 14);
      this._pushFloat({ x: sorted[0].x, y: sorted[0].y - (sorted[0].boss ? 124 : 98), vy: -20, txt: '⚡ 번개 기절!', col: '#38bdf8', sz: 11.5, life: 0.68, maxLife: 0.68 });
    }

    if (sorted.length > 0) {
      const primary = sorted[0];
      if (!is3rd) {
        this.spawnVfx('lightning_strike', primary.x, primary.y + 6, { scale: 0.72, startFrame: 18 });
      } else {
        this._spawnDecal('lightning', primary.x, primary.y + 4, 54, isRobe ? '#e879f9' : '#38bdf8', 2.9);
        this._spawnLocalParticles(p, isRobe ? '#e879f9' : '#38bdf8', 5, 'gather');
        const skyTargets = isRobe ? sorted.slice(0, 2) : [primary];
        for (const t0 of skyTargets) {
          if (isRobe) {
            this.spawnVfx('star_fall', t0.x, t0.y + 4, { scale: 0.98, startFrame: 8 });
            this.spawnVfx('holy_pillar', t0.x, t0.y + 6, { scale: 0.78, startFrame: 15 });
          } else {
            this.spawnVfx('lightning_strike', t0.x, t0.y + 6, { scale: 1.04, startFrame: 15 });
            this.spawnVfx('thunderclap', t0.x, t0.y + 4, { scale: 0.96, startFrame: 4 });
          }
          this.spawnVfx('small_explosion', t0.x, t0.y - 6, { scale: 0.76 });
          for (const e of this.enemies) {
            if (e.hp > 0 && e.id !== t0.id && Math.hypot(e.x - t0.x, e.y - t0.y) <= 78 * areaM) {
              this._hitEnemy(e, dmg * 0.70, false, 'magic', false, true);
            }
          }
        }
        sfx.play('crit', 0.72, 0.86, 70);
        this._addMicroShake(0.22);
      }
    }
  }

  _hitEnemy(e, rawDmg, forceCrit, dmgType, isCounter, noChain = false) {
    const lo = this._loadout();
    const w = lo.mw, cb = lo.combat;
    const p = this.player;
    const bowLongRange = (w?.cls === 'bow' && Math.hypot(e.x - p.x, e.y - p.y) >= 120);
    const critChance = 0.14 + (cb.critAdd || 0) + (this.buffs.hAtk || 0) * 0.08 + (bowLongRange ? 0.22 : 0);
    const isCrit = forceCrit || Math.random() < critChance;
    const critMult = cb.critDmg || 1.85;
    const shredMult = (e.shredT || 0) > 0 ? 1.20 : 1.0;
    const bowMult = bowLongRange ? 1.18 : 1.0;
    let extMult = 1.0;
    if (lo.extId === 'ext_bl_pacheon' || lo.extId === 'ext_sp_thunder') extMult *= 1.12;
    else if (lo.extId === 'ext_bw_snipe' && e.maxHp > 0 && (e.hp / e.maxHp) <= 0.45) extMult *= 1.28;
    else if (lo.extId === 'ext_bl_blood' && p.maxHp > 0) extMult *= (1 + Math.min(0.25, Math.max(0, 1 - p.hp / p.maxHp) * 0.45));
    else if (lo.extId === 'ext_st_thunder' && (p.swingCount % 3 === 0)) extMult *= 1.16;
    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? critMult : 1.0) * shredMult * bowMult * extMult));
    if (!noChain && lo.extId === 'ext_bl_blood' && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + Math.max(1, Math.round(finalDmg * 0.08)));
    }

    e.hp -= finalDmg;
    e.hitFlash = 1.0;
    e.sx = 1.28; e.sy = 0.76;
    e.recoilX = (e.x >= this.player.x ? 1 : -1) * ((e.boss || e.isMaster) ? 3 : 6);
    if (!e.boss && !e.isMaster && !e.isElite) e.x = Math.min(this.worldW - 56, Math.max(36, e.x + e.recoilX * 0.25));
    // Trigger 4-pose hit-recoil animation (don't interrupt boss attack telegraph roar!)
    if (!e.boss || e.pose !== 'windup') {
      e.pose = 'hurt';
      e.poseT = e.boss ? 0.20 : 0.24;
    }

    // 🔱 SPEAR GIMMICK: 5 Spear-Wind stacks -> Piercing AoE Spear-Wind Burst + 2.5s Haste (+20% SPD) (1.8s ICD prevents multi-mob chain nuke!)
    if (!noChain && w?.cls === 'dagger' && (p.spearBurstIcd || 0) <= 0) {
      p.gStack = (p.gStack || 0) + 1;
      if (p.gStack >= 5) {
        p.gStack = 0;
        p.spearBurstIcd = 1.85;
        p.hasteT = Math.max(p.hasteT || 0, 2.5);
        this.spawnVfx('small_explosion', e.x, e.y - 6, { scale: 0.85 });
        this.spawnVfx('spin_slash', e.x, e.y + 4, { scale: 1.15 });
        if (this.groundRings.length < 10) this.groundRings.push({ x: e.x, y: e.y - 4, r: 12, maxR: 86, col: '#38bdf8', life: 0.32, maxLife: 0.32 });
        this._pushFloat({ x: e.x, y: e.y - (e.boss ? 124 : 98), vy: -22, txt: '🔱 출혈 폭발!!', col: '#5eead4', sz: 11.5, life: 0.70, maxLife: 0.70 });
        const burst = this._calcAtk() * 1.45;
        for (const o of this.enemies) {
          if (o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) <= 88 + o.r) this._hitEnemy(o, burst, true, 'phys', false, true);
        }
      }
    }

    if (isCrit || isCounter) {
      this.spawnVfx('sunburst', e.x, e.y - 12, { scale: e.boss ? 0.78 : 0.52 });
      this.spawnVfx('crit_hit', e.x, e.y - 12, { scale: e.boss ? 1.0 : 0.80 });
      if (e.boss) this._triggerHitstop(0.028);
      sfx.play('crit', 0.56, 1.0, 115);

      // v9.22.0 +35/+40 Transcendent Awakening: every 3rd attack wave triggers ⚡ 무극 파쇄 burst!
      if (!noChain && (cb.awake3rdPct || 0) > 0 && (p.swingCount % 3 === 0) && (!p._awakeIcd || (performance.now() - p._awakeIcd) >= 380)) {
        p._awakeIcd = performance.now();
        const awakeCol = lo.awakening?.col || '#38bdf8';
        if (this.groundRings.length < 10) this.groundRings.push({ x: e.x, y: e.y - 4, r: 12, maxR: 84, col: awakeCol, life: 0.30, maxLife: 0.30 });
        this._spawnDecal('lightning', e.x, e.y + 4, 48, awakeCol, 2.4);
        this._hitEnemy(e, rawDmg * cb.awake3rdPct, true, 'magic', false, true);
      }

      // Evolution Synergy: Thunder Storm (synStorm) -> Crits strike 3 nearby foes with chain lightning!
      if (!noChain && this.hasSynergy('synStorm')) {
        const others = this.enemies.filter(o => o.hp > 0 && o.id !== e.id).slice(0, 3);
        let px = e.x, py = e.y - 14;
        for (const o of others) {
          this.bolts.push({ x1: px, y1: py, x2: o.x, y2: o.y - 14, col: '#fef08a', life: 0.22 });
          this._hitEnemy(o, rawDmg * 0.52, false, 'magic', false, true);
          px = o.x; py = o.y - 14;
        }
      }
    } else if (dmgType === 'magic') {
      this.spawnVfx('magic_hit', e.x, e.y - 14, { scale: 0.78 });
      sfx.play('hit', 0.34, 0.94, 175);
    } else {
      this.spawnVfx('hit_spark', e.x, e.y - 12, { scale: 0.92 });
      sfx.play('hit', 0.34, 0.92, 175);
    }

    // v10.5.1 Clean sky-high damage numbers clamped above back-row sprites (foreground hits NEVER cover back-row mobs!)
    const nowFl = performance.now();
    const dmgHeadY = Math.min(e.y - (e.boss ? 116 : (e.isCaptain ? 96 : 86)), this._bounds().top - 42);
    if (e._lastFl && this.floats.includes(e._lastFl) && (nowFl - (e._lastFlAt || 0)) < 170) {
      e._lastFl._acc = (e._lastFl._acc || 0) + finalDmg;
      e._lastFl.txt = (isCrit || e._lastFl._crit) ? `${e._lastFl._acc.toLocaleString()}!` : e._lastFl._acc.toLocaleString();
      e._lastFl._crit = e._lastFl._crit || isCrit;
      if (e._lastFl._crit) { e._lastFl.col = '#fde047'; e._lastFl.sz = 12.5; }
      e._lastFl.life = 0.44;
      e._lastFlAt = nowFl;
    } else {
      const flObj = {
        x: e.x + (Math.random() - 0.5) * 16, y: dmgHeadY, vy: -42,
        txt: isCrit ? `${finalDmg.toLocaleString()}!` : finalDmg.toLocaleString(),
        col: isCrit ? '#fde047' : '#ffffff', sz: isCrit ? 12.5 : 10, life: 0.42, maxLife: 0.42,
        _dmg: true, _acc: finalDmg, _crit: isCrit,
      };
      this._pushFloat(flObj);
      e._lastFl = this.floats[this.floats.length - 1];
      e._lastFlAt = nowFl;
    }

    // v10.5.3 Boss <= 25% HP Clutch Callout ("최후의 일격!!" tension before the boss killing blow!)
    if (e.boss && !e.isCaptain && e.hp > 0 && !e._clutchBannered && e.maxHp > 0 && (e.hp / e.maxHp) <= 0.25) {
      e._clutchBannered = true;
      this._pulseCamZoom(0.036, e.x - this.camX);
      this.bossBanner = {
        txt: `🔥 ${e.title || '관문 보스'} 빈사 · 최후의 일격!!`,
        seal: '결전',
        col: '#fb7185',
        life: 1.15,
        maxLife: 1.15,
      };
    }

    if (e.hp <= 0) {
      this.kills++;
      this.killCombo = (this.killCombo || 0) + 1;
      this.comboTimer = 3.2;
      this.comboPop = 1.0;
      if (this.killCombo === 10 || this.killCombo === 25 || this.killCombo === 50 || this.killCombo === 100) {
        this._addMicroShake(0.18);
      }
      if (!this.deathPops) this.deathPops = [];
      if (this.deathPops.length >= 12) this.deathPops.shift();
      // v10.5.4 Grounded martial-arts knockback dissolve (replaces wild flying ragdoll spin!)
      this.deathPops.push({
        key: e.key, x: e.x, y: e.y,
        vx: (e.x >= this.player.x ? 1 : -1) * (58 + Math.random() * 28),
        vy: -28 - Math.random() * 18,
        rot: 0, vrot: (e.x >= this.player.x ? 1 : -1) * (1.2 + Math.random() * 0.7),
        face: e.x > this.player.x ? 1 : -1,
        boss: !!e.boss, life: 0.28, maxLife: 0.28,
      });
      this._spawnLocalParticles(e, e.isElite ? '#fde047' : '#fb923c', e.boss ? 8 : 4, 'burst');
      if (e.boss && this.hitstopCd <= 0) {
        this.hitstop = Math.max(this.hitstop || 0, 0.065);
        this.hitstopCd = 0.24;
        this._addMicroShake(0.24);
      } else {
        this._addMicroShake(0.06);
      }
      if (this.buffs.hVamp > 0) this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.buffs.hVamp * 7);
      const loKill = this._loadout();
      if (loKill.combat?.lifestealPct > 0) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.max(2, Math.round(this.player.maxHp * loKill.combat.lifestealPct * 0.24)));
      }
      const bmKillHeal = getBlackMarketPerk(loKill?.weapon?.bmPerk)?.huntKillHealPct || 0;
      if (bmKillHeal > 0) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.max(2, Math.round(this.player.maxHp * bmKillHeal)));
      }
      if (e.isElite && !e.isCaptain) {
        this.player.ult = Math.min(100, (this.player.ult || 0) + 15);
        this._pushFloat({ x: e.x, y: e.y - 98, vy: -22, txt: '✨ 정예 격파 · 기력+15%', col: e.eliteCol || '#5eead4', sz: 11, life: 0.68, maxLife: 0.68 });
      }
      // v10.2.0 Real-Time MMORPG Hero EXP & Dramatic LEVEL UP Burst!
      if (this.cb.onMobKill) {
        const killKind = e.boss ? (e.isCaptain ? 'captain' : 'boss') : (e.isElite ? 'elite' : 'mob');
        const xpRes = this.cb.onMobKill({ floor: this.floor, region: this.region, kind: killKind, x: e.x, y: e.y });
        if (xpRes?.leveledUp) {
          this.spawnVfx('holy_pillar', this.player.x, this.player.y + 8, { scale: 1.05, startFrame: 14 });
          this.spawnVfx('sunburst', this.player.x, this.player.y - 24, { scale: 1.05 });
          this._spawnLocalParticles(this.player, '#fde047', 10, 'trail');
          sfx.play('clear', 0.65, 1.12, 160);
          this._pushFloat({ x: this.player.x, y: this.player.y - 122, vy: -22, txt: `🌟 Lv.${xpRes.newLv}!`, col: '#fef08a', sz: 13, life: 0.95, maxLife: 0.95 });
          this.bossBanner = {
            txt: `🌟 레벨 업! Lv.${xpRes.newLv} 달성 · 자유 스탯 +${xpRes.ptsGained}!`,
            seal: '성취',
            col: '#fef08a',
            life: 1.65,
            maxLife: 1.65,
          };
        } else if (xpRes?.xpGain > 0 && (e.isElite || e.boss)) {
          this._pushFloat({ x: e.x, y: e.y - (e.boss ? 122 : 96), vy: -22, txt: `+${xpRes.xpGain} EXP`, col: '#fde68a', sz: 10.5, life: 0.60, maxLife: 0.60 });
        }
      }
      const isOverkill = finalDmg >= e.maxHp * 1.15 || e.boss;
      if (isOverkill) {
        this.spawnVfx('small_explosion', e.x, e.y - 6, { scale: e.boss ? 1.25 : 0.86 });
        this._addMicroShake(e.boss ? 0.38 : 0.16);
        if (e.boss) {
          this._spawnDecal('crater', e.x, e.y + 4, 78, '#fde047', 3.2);
          this._spawnSlamDebris(e.x, e.y + 4, 10, '#fb923c');
          this._pulseCamZoom(0.055, e.x - this.camX);
          if (!e.isCaptain) {
            // v10.5.3 Dramatic 0.48s Gate Boss Lethal Blow Slow-Mo + Su-muk Impact Frame!
            this.slowMoT = Math.max(this.slowMoT || 0, 0.48);
            this.hitstop = Math.max(this.hitstop || 0, 0.085);
            this.impactFrame = {
              x: Math.max(40, Math.min(this.w - 40, e.x - this.camX)),
              y: e.y - 36,
              col: '#fde047',
              ang: -0.40,
              life: 0.12,
              maxLife: 0.12,
            };
            this.bossBanner = {
              txt: `⚔️ ${e.title || '관문 보스'} 일격 격파!!`,
              seal: '결착',
              col: '#fde047',
              life: 1.25,
              maxLife: 1.25,
            };
          }
        }
      }
      for (let s = 0; s < 7 && this.sparks.length < 48; s++) {
        const a = Math.random() * Math.PI * 2;
        this.sparks.push({ x: e.x, y: e.y - 10, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, col: s % 2 === 0 ? '#ffffff' : '#fde047', life: 0.28 });
      }
    }
  }

  _damagePlayer(amt, attacker = null) {
    const p = this.player;
    if (p.invuln > 0) return;
    const lo = this._loadout();
    // ❄️ FROSTVEIL ENCHANT: Block first heavy hit/CC completely per floor!
    if ((p.frostBlockLeft || 0) > 0 && amt >= Math.max(12, p.maxHp * 0.08)) {
      p.frostBlockLeft -= 1;
      p.invuln = 0.65;
      this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: '❄️ 빙결 방어!', col: '#7dd3fc', sz: 11.5, life: 0.70, maxLife: 0.70 });
      sfx.play('dodge', 0.65, 1.2, 60);
      return;
    }
    // ☯️ JOSEON SIMBEOP PASSIVE REACTIONS IN HUNT (유수 잔상회피 역습 / 금강 합 쳐내기)
    let simDmgMult = 1.0;
    if ((p.simbeopCd || 0) <= 0 && lo.simbeop) {
      const sb = lo.simbeop;
      if (sb.id === 'yusu' && Math.random() < (sb.tier?.procChance || 0.14)) {
        p.simbeopCd = 2.0;
        p.invuln = 0.36;
        p.ult = Math.min(100, p.ult + (sb.tier?.qiBonus || 10));
        this.spawnVfx('parry', p.x, p.y - 14, { scale: 1.08 });
        this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: '🌙 유수 역습!!', col: sb.col || '#5eead4', sz: 11.5, life: 0.72, maxLife: 0.72 });
        sfx.play('dodge', 0.72, 1.14, 70);
        const cDmg = this._calcAtk() * (sb.tier?.counterMult || 1.25);
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 185 + e.r) this._hitEnemy(e, cDmg, true, 'phys', true, true);
        }
        return;
      }
      if (sb.id === 'geumgang' && Math.random() < (sb.tier?.procChance || 0.14)) {
        p.simbeopCd = 2.0;
        const sh = Math.round(p.maxHp * (sb.tier?.shieldPct || 0.055));
        p.shieldHp = (p.shieldHp || 0) + sh;
        p.ult = Math.min(100, p.ult + (sb.tier?.qiBonus || 10));
        simDmgMult = Math.max(0.2, 1 - (sb.tier?.drPct || 0.55));
        this.spawnVfx('parry', p.x + p.face * 18, p.y - 12, { scale: 1.12 });
        this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: '🛡️ 금강 합!!', col: sb.col || '#fbbf24', sz: 11.5, life: 0.72, maxLife: 0.72 });
        const rDmg = this._calcAtk() * (sb.tier?.reflectMult || 0.90);
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 155 + e.r) this._hitEnemy(e, rDmg, false, 'phys', true, true);
        }
      }
    }
    let dmgTaken = Math.max(1, Math.round(amt * (lo.combat?.dmgTakenMult || 1.0) * simDmgMult));
    if ((p.shieldHp || 0) > 0) {
      const abs = Math.min(p.shieldHp, dmgTaken);
      p.shieldHp -= abs;
      dmgTaken -= abs;
    }
    p.hp = Math.max(0, p.hp - dmgTaken);
    if (!p.aegisUsed && lo.enchant?.id === 'aegis' && p.hp > 0 && p.hp / p.maxHp <= 0.48) {
      p.aegisUsed = true;
      p.shieldHp = Math.round(p.maxHp * 0.16);
      this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: `🛡️ 보호막 +${p.shieldHp}`, col: '#fde047', sz: 11.5, life: 0.72, maxLife: 0.72 });
    }
    // 🔥 THORNS / SHIELD REFLECT + BURN DoT!
    if ((lo.combat?.reflectPct || 0) > 0) {
      const refD = Math.max(4, Math.round(this._calcAtk() * lo.combat.reflectPct * 2.4));
      const burnPct = lo.combat?.burnPct || 0;
      for (const e of this.enemies) {
        if (e.hp > 0 && (e === attacker || Math.hypot(e.x - p.x, e.y - p.y) <= 105 + e.r)) {
          this._hitEnemy(e, refD, false, 'phys', false, true);
          if (burnPct > 0) {
            e.burnT = Math.max(e.burnT || 0, 2.2);
            e.burnDmg = Math.max(e.burnDmg || 0, Math.round(this._calcAtk() * burnPct));
          }
        }
      }
    }
    // 🗡️ HWANDO GIMMICK: Taking hits charges 🌙 4 stacks -> Moonlight Draw Cleave + 6% HP Heal!
    if (lo.mw?.cls === 'hwando' && p.hp > 0 && (p.hwandoIcd || 0) <= 0) {
      p.hwandoIcd = 0.65;
      p.gStack = (p.gStack || 0) + 1;
      if (p.gStack >= 4) {
        p.gStack = 0;
        const heal = Math.round(p.maxHp * 0.06);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        this.spawnVfx('spin_slash', p.x + p.face * 20, p.y + 4, { flip: p.face < 0, scale: 1.32 });
        this._pushFloat({ x: p.x, y: p.y - 116, vy: -20, txt: `🌙 검기 발도 (+${heal}HP)`, col: '#fde047', sz: 11.5, life: 0.74, maxLife: 0.74 });
        const cleave = this._calcAtk() * 1.45;
        for (const e of this.enemies) {
          if (e.hp > 0 && (e.x - p.x) * p.face >= -14 && Math.abs(e.y - p.y) <= 84 + e.r && Math.hypot(e.x - p.x, e.y - p.y) <= 130 + e.r) {
            this._hitEnemy(e, cleave, true, 'phys', false, true);
          }
        }
      }
    }
    p.invuln = 0.44; p.hurtFlash = 1.0;
    if (p.hp <= 0) {
      this.paused = true;
      const rescuedGold = Math.round(this.vaultGold * 0.5);
      const bossHpPct = (this.boss && this.boss.hp > 0) ? Math.max(1, Math.round((this.boss.hp / this.boss.maxHp) * 100)) : null;
      this.cb.onDefeat({
        floor: this.floor, region: this.region, rescuedGold, vaultStones: this.vaultStones, vaultElixirs: this.vaultElixirs,
        bossHpPct, leftEnemies: this.waveLeft + this.enemies.length,
      });
    }
  }

  _hudSnap() {
    const S = this.getState();
    const inRingWindow = !!(this.telegraph && this.telegraph.t > this.telegraph.dur * 0.42);
    const inBeamWindow = !!(this.beamTelegraph && this.beamTelegraph.t > this.beamTelegraph.dur * 0.42);
    const nearBullet = this.enemyProjs.some(ep => Math.hypot(ep.x - this.player.x, ep.y - (this.player.y - 12)) < 76);
    const justWindow = this.player.dashCd <= 0 && (inRingWindow || inBeamWindow || nearBullet);
    const progSpan = Math.max(1, (this.gateX || 1485) - 130);
    const progressPct = Math.max(0, Math.min(100, Math.round(((this.player.x - 80) / progSpan) * 100)));
    const corridorMeters = Math.max(0, Math.min(300, Math.round(progressPct * 3)));
    const stageLabels = ['1구간 · 선봉', '2구간 · 정예', '3구간 · 관문'];
    const hb = getHeroCombatBonus(S);
    return {
      region: this.region,
      regionMeta: getHuntRegionMeta(this.region),
      floor: this.floor, streak: this.streak, farmCycles: this.farmCycles,
      floorElapsed: Math.round((this.floorElapsed || 0) * 10) / 10,
      isBreakthrough: this.isBreakthrough,
      nextBreakFloor: Math.min(MAX_V1_FLOOR, getRegionBestFloor(S, this.region) + 1),
      left: this.waveLeft + this.enemies.length + (this.bossPending ? 1 : 0),
      progressPct,
      corridorMeters,
      corridorStage: this.corridorStage || 0,
      corridorStageLabel: stageLabels[Math.min(2, this.corridorStage || 0)],
      advancing: !!this.advancing,
      hp: this.player.hp, maxHp: this.player.maxHp, ult: Math.floor(this.player.ult),
      dashReady: this.player.dashCd <= 0,
      dashCd: Math.max(0, Math.round((this.player.dashCd || 0) * 10) / 10),
      justWindow,
      vaultGold: this.vaultGold + this.farmedGold,
      bossHp: this.boss && this.boss.hp > 0 ? this.boss.hp : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 0,
      bossName: this.boss?.displayName || `👑 ${this.floor}F 보스`,
      isMasterBoss: !!(this.boss && (this.boss.isMaster || this.boss.isCaptain)),
      heroLv: hb.heroLv,
      heroXp: hb.heroXp,
      heroXpNeed: hb.heroXpNeed,
      heroStatPts: hb.heroStatPts,
      isTimeAttack: this.timeAttackLimit > 0,
      timeAttackLimit: this.timeAttackLimit,
      timeAttackLeft: Math.round((this.timeAttackLeft || 0) * 10) / 10,
      autoSkill: S.cfg?.autoSkill !== false,
      skills: (this.huntSkills || []).map(sk => ({
        idx: sk.idx, id: sk.id, icon: sk.icon, short: sk.short, col: sk.col,
        cd: Math.round(sk.cd * 10) / 10, maxCd: sk.maxCd, ready: sk.cd <= 0.02,
      })),
      temperLv: hb.temperLv,
      synergies: this._synList,
      buffCount: Object.values(this.buffs).reduce((a, b) => a + b, 0),
    };
  }

  _render(ts) {
    if (this.w < 10 || this.h < 10) this.resize();
    if (this.w < 10 || this.h < 10) return;
    const ctx = this.ctx, S = this.getState(), W = this.w, H = this.h;
    const shakeOn = !(S.cfg && S.cfg.shake === false);
    const tr = shakeOn ? this.trauma : 0;
    const shk = tr * tr;
    const sx = shk > 0.01 ? 2.6 * shk * Math.sin(ts * 0.045) : 0;
    const sy = shk > 0.01 ? 1.8 * shk * Math.cos(ts * 0.055) : 0;
    const zm = shakeOn ? (this.camZoom || 1.0) : 1.0;
    const fx = this.camFocusX || (W * 0.5);
    const fy = H * 0.58;
    ctx.setTransform(
      this.dpr * zm, 0, 0, this.dpr * zm,
      (sx + fx * (1 - zm)) * this.dpr,
      (sy + fy * (1 - zm)) * this.dpr,
    );

    // 1. v10.2.0 Pure Seamless Aspect-Preserving Panoramic Side-Scroll Backdrop (ZERO crude fillRect vector boxes!)
    const bgKey = this._getBgKeyForRun();
    const bgC = this._ensureBgCache();
    const camX = Math.round(this.camX || 0);
    if (bgC) {
      const stripW = this._bgStripW || (W * 2);
      const parX = ((Math.round(camX * 0.85) % stripW) + stripW) % stripW;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bgC, -parX, 0, stripW, H);
      if (parX > stripW - W) {
        ctx.drawImage(bgC, stripW - parX, 0, stripW, H);
      }
    } else if (ART.huntScrollBgs?.[bgKey] || ART.bgs?.[bgKey] || ART.bg) {
      ctx.imageSmoothingEnabled = true;
      drawCover(ctx, ART.huntScrollBgs?.[bgKey] || ART.bgs?.[bgKey] || ART.bg, W, H);
    } else {
      ctx.fillStyle = '#181a2c'; ctx.fillRect(0, 0, W, H);
    }

    // 1A-R2. Region 2 Donghae Archipelago Atmospheric Grading (Oceanic Indigo / Volcanic / Violet Shrine / Bloodmoon)
    if (this.region === 2) {
      const fl = this.floor || 1;
      const g2 = ctx.createLinearGradient(0, 0, 0, H);
      if (fl >= 76) {
        g2.addColorStop(0, 'rgba(136,19,55,0.28)');
        g2.addColorStop(0.55, 'rgba(69,10,10,0.12)');
        g2.addColorStop(1, 'rgba(15,6,12,0.22)');
      } else if (fl >= 51) {
        g2.addColorStop(0, 'rgba(88,28,135,0.26)');
        g2.addColorStop(0.55, 'rgba(49,16,80,0.10)');
        g2.addColorStop(1, 'rgba(12,8,24,0.20)');
      } else if (fl >= 26) {
        g2.addColorStop(0, 'rgba(154,52,18,0.24)');
        g2.addColorStop(0.55, 'rgba(67,20,7,0.10)');
        g2.addColorStop(1, 'rgba(16,10,8,0.20)');
      } else {
        g2.addColorStop(0, 'rgba(12,74,110,0.32)');
        g2.addColorStop(0.55, 'rgba(7,89,133,0.12)');
        g2.addColorStop(1, 'rgba(6,18,28,0.22)');
      }
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    }

    // 1B. Chapter-Matched Drifting Ambient Particles (Petals / Bamboo Leaves / Crimson Embers / Snow)
    drawChapterAmbientParticles(ctx, W, H, bgKey, ts, 9);

    // === WORLD-SPACE CAMERA TRANSFORM (-camX) FOR 1,560px LONG SIDE-SCROLL HUNTING TRAIL! ===
    ctx.save();
    ctx.translate(-camX, 0);

    // 2. Boss / Master Telegraph Ring & Breath Line (World-Space!)
    const cthTele = (this.telegraph || this.beamTelegraph) ? this._chapterTheme(this.floor) : null;
    if (this.telegraph) {
      const tg = this.telegraph;
      const u = Math.min(1, tg.t / tg.dur);
      const hot = u > 0.48;
      ctx.save();
      ctx.fillStyle = hot ? `rgba(251,146,60,${0.20 + u * 0.16})` : `rgba(239,68,68,${0.15 + u * 0.20})`;
      ctx.strokeStyle = hot ? '#fdba74' : (cthTele?.col || '#fb7185');
      ctx.lineWidth = hot ? 3 : 1.8;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r * u, 0, Math.PI * 2); ctx.stroke();
      if (hot) {
        ctx.font = '900 11px -apple-system, sans-serif'; ctx.textAlign = 'center';
        const tLbl = tg.label || '⚠️ 보스 강타 예고!';
        const tLblY = Math.min(tg.y - tg.r - 12, this._bounds().top - 48);
        ctx.strokeStyle = '#090710'; ctx.lineWidth = 2.6; ctx.strokeText(tLbl, tg.x, tLblY);
        ctx.fillStyle = '#fde68a'; ctx.fillText(tLbl, tg.x, tLblY);
      }
      ctx.restore();
    }
    if (this.beamTelegraph) {
      const bt = this.beamTelegraph;
      const u = Math.min(1, bt.t / bt.dur);
      const hot = u > 0.48;
      ctx.save();
      ctx.fillStyle = hot ? 'rgba(251,146,60,0.24)' : 'rgba(239,68,68,0.20)';
      ctx.fillRect(camX, bt.y - bt.h / 2, W, bt.h);
      ctx.strokeStyle = hot ? '#fdba74' : (cthTele?.col || '#fb7185'); ctx.lineWidth = 2.5;
      ctx.strokeRect(camX, bt.y - bt.h / 2, W, bt.h);
      ctx.fillStyle = hot ? 'rgba(253,186,116,0.45)' : 'rgba(251,113,133,0.42)';
      ctx.fillRect(camX, bt.y - (bt.h * u) / 2, W, bt.h * u);
      ctx.font = '900 11.5px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#090710'; ctx.lineWidth = 2.6;
      const lbl = hot ? `⚠️ ${cthTele?.bossName || '용왕'} 브레스 발사 직전!` : `⚠️ ${cthTele?.bossName || '용왕'} 브레스 충전 중!`;
      const bLblY = Math.min(bt.y - bt.h / 2 - 12, this._bounds().top - 48);
      ctx.strokeText(lbl, camX + W / 2, bLblY);
      ctx.fillStyle = hot ? '#fde68a' : (cthTele?.col || '#fda4af'); ctx.fillText(lbl, camX + W / 2, bLblY);
      ctx.restore();
    }

    // 2B. Feathered Floor Decals & PASS-1 Rolling Dust (v9.24.3: removed cheap neon floor range boxes/rings)
    if (this.decals) {
      for (let i = 0; i < this.decals.length; i++) drawVfxFeatheredDecal(ctx, this.decals[i]);
    }
    drawVfxSoftDusts(ctx, this.softDusts);

    // 2C. Moonlight Orbit Aura (synMoonAura) — Spinning Golden Crescent Blades (ZERO generic floor circle!)
    if (this.hasSynergy('synMoonAura')) {
      const p = this.player;
      const auraR = 72 * (1 + this.buffs.hArea * 0.12);
      ctx.save();
      for (let k = 0; k < 3; k++) {
        const a = ts * 0.0065 + (k * Math.PI * 2) / 3;
        const bx = p.x + Math.cos(a) * auraR, by = p.y - 10 + Math.sin(a) * auraR * 0.52;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + Math.PI * 0.5);
        drawKDotCrescentBlade(ctx, { r: 8.5, col: '#fde047' });
        ctx.restore();
      }
      ctx.restore();
    }

    // 3B. PASS 1 Ground/Cast VFX (Behind Entities — top-edge feathered so sky pillars NEVER show a flat box cutoff!)
    for (const v of this.vfx) {
      if (!v.behind) continue;
      const img = getVfxSheet(v.key), m = VFX_META[v.key];
      if (!img || !m) continue;
      const sf = v.startFrame || 0, ef = v.endFrame || m.count;
      const idx = Math.min(ef - 1, sf + Math.floor((v.t / v.dur) * (ef - sf)));
      const col = idx % m.cols, row = Math.floor(idx / m.cols);
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = v.alpha;
      ctx.translate(Math.round(v.x), Math.round(v.y));
      if (v.rot) ctx.rotate(v.rot);
      if (v.flip) ctx.scale(-1, 1);
      const dw = Math.round(m.w * v.scale), dh = Math.round(m.h * v.scale);
      ctx.drawImage(img, col * m.w, row * m.h, m.w, m.h, -Math.round(m.px * v.scale), -Math.round(m.py * v.scale), dw, dh);
      ctx.restore();
    }

    // 4. Y-Sorted Enemies & Player (Reusable Buffer — ZERO Per-Frame Array/Object Churn!)
    const drawables = this._drawList;
    drawables.length = 0;
    for (let i = 0; i < this.enemies.length; i++) drawables.push(this.enemies[i]);
    drawables.push(this.player);
    drawables.sort((a, b) => a.y - b.y);

    const fr = Math.floor(ts / 260) % 2;
    for (let i = 0; i < drawables.length; i++) {
      const obj = drawables[i];
      if (obj === this.player) this._drawPlayer(ctx, obj, fr, ts);
      else this._drawEnemy(ctx, obj, fr);
    }

    // 4B. Knockback-Pop Dissolving Monsters (punchy Skul/Hades kill impact!)
    if (this.deathPops && this.deathPops.length > 0) {
      for (const dp of this.deathPops) {
        const poseMap = ART.mobPoses?.[dp.key];
        const has4 = !!(poseMap && poseMap.idle);
        const spr = has4 ? (poseMap.hurt || poseMap.idle) : getEntityFrame(dp.key, 0);
        if (!spr) continue;
        const u = Math.max(0, dp.life / dp.maxLife);
        const sc = 0.55 + u * 0.48;
        const drawSz = has4
          ? (dp.key === 'boss_dragon' ? 152 : (dp.key === 'boss_warden' ? 148 : (dp.key === 'mob_golem' ? 98 : (dp.key === 'mob_archer' ? 102 : (dp.key === 'mob_goblin' ? 92 : 94)))))
          : (dp.boss ? 114 : (dp.key === 'mob_golem' ? 78 : 68));
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.globalAlpha = Math.min(1, u * 1.45);
        ctx.translate(Math.round(dp.x), Math.round(dp.y - 26));
        ctx.rotate(dp.rot);
        ctx.scale(dp.face * sc, sc);
        const showFlash = u > 0.72;
        const img = showFlash ? (getWhiteFlash(spr) || spr) : spr;
        ctx.drawImage(img, -Math.round(drawSz * 0.5), -Math.round(drawSz * 0.5), drawSz, drawSz);
        ctx.restore();
      }
    }

    // 5. Player Projectiles (with v9.13.0 High-Enhance Wuxia Ink & Color Evolution!)
    const wuxiaSt = getEnhanceWuxiaStyle(this._loadout().mw?.lv || 0);
    for (const pr of this.projs) {
      const ang = Math.atan2(pr.vy, pr.vx);
      const pWux = (pr.lv != null) ? getEnhanceWuxiaStyle(pr.lv) : wuxiaSt;
      const inkOutline = pWux.tier >= 2 ? pWux.ink : null;
      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(ang);
      if (pr.kind === 'mega_arrow') {
        drawKDotArrow(ctx, {
          mega: true, scale: 1.06,
          shaftCol: pr.sniperShot ? '#fffbeb' : (pWux.tier >= 1 ? pWux.edge : '#fde68a'),
          rimCol: pr.sniperShot ? '#ffd56b' : (pWux.col || '#fb923c'),
          featherCol: pr.sniperShot ? '#ef4444' : (pWux.tier >= 2 ? pWux.col : '#fb7185'),
          windCol: pr.sniperShot ? 'rgba(251,191,36,0.58)' : (pWux.col ? `${pWux.col}88` : 'rgba(251,146,60,0.52)'),
        });
      } else if (pr.kind === 'arrow') {
        const hiLv = (pr.lv || 0) >= 10;
        drawKDotArrow(ctx, {
          mega: false, scale: 0.96,
          shaftCol: pr.sniperShot ? '#fef3c7' : '#e6c387',
          rimCol: pr.sniperShot ? '#ffd56b' : (pWux.col || (hiLv ? '#fb923c' : '#fde047')),
          featherCol: pr.sniperShot ? '#fbbf24' : (pWux.tier >= 1 ? pWux.ember : '#fef3c7'),
          windCol: pr.sniperShot ? 'rgba(251,191,36,0.48)' : (pWux.col ? `${pWux.col}77` : 'rgba(254,249,195,0.44)'),
        });
      } else if (pr.kind === 'split') {
        drawKDotArrow(ctx, {
          mega: false, scale: 0.72,
          shaftCol: '#fed7aa', rimCol: pWux.col || '#fb923c', featherCol: '#fef08a',
          windCol: 'rgba(251,146,60,0.42)',
        });
      } else if (pr.kind === 'spirit') {
        drawKDotTalismanDart(ctx, { bodyCol: '#fef08a', rimCol: pWux.col || '#c084fc', glyphCol: '#dc2626' });
      } else if (pr.kind === 'spear_wave') {
        // v9.13.0 Joseon Piercing Spear Wind-Lance w/ High-Enhance Color & Sumi-e Ink Evolution!
        drawKDotSpearWave(ctx, {
          r: Math.max(22, Math.min(38, pr.r || 26)),
          col: pWux.col || pr.col || '#38bdf8',
          coreCol: pWux.edge || '#f0f9ff',
          alpha: Math.min(1, (pr.life || 1) * 4.2),
          inkCol: inkOutline,
        });
      } else {
        // v9.13.0 Razor-Thin Moonlight Crescent Sword Wave w/ High-Enhance Sumi-e Ink Evolution!
        drawKDotSwordWave(ctx, {
          r: Math.max(22, Math.min(36, pr.r || 26)),
          col: pWux.col || pr.col || '#fde047',
          coreCol: pWux.edge || '#fffbeb',
          alpha: Math.min(1, (pr.life || 1) * 4.2),
          inkCol: inkOutline,
        });
      }
      ctx.restore();
    }

    // 5A. v9.9.1 Razor-Thin Luminous Crescent Slash Arcs (ZERO pie-slice wedge, ZERO thick cartoon ribbon!)
    for (const ba of this.bladeArcs) {
      const u = Math.max(0, ba.life / ba.maxLife);
      const span = ba.heavy ? 2.15 : 1.78;
      const a0 = ba.ang - span * 0.52 * ba.dir;
      const a1 = ba.ang + span * 0.52 * ba.dir;
      const steps = 18;
      const maxThick = (ba.heavy ? 14 : 9.5) * (0.44 + 0.56 * u);
      const outerPts = [];
      const innerPts = [];
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const a = a0 + (a1 - a0) * f;
        const taper = Math.pow(Math.sin(f * Math.PI), 1.18) * (0.55 + 0.55 * f);
        const rOut = ba.r + (ba.heavy ? 3 : 0);
        const rIn = Math.max(12, rOut - maxThick * taper);
        outerPts.push({ x: Math.cos(a) * rOut, y: Math.sin(a) * rOut });
        innerPts.push({ x: Math.cos(a) * rIn, y: Math.sin(a) * rIn });
      }
      ctx.save();
      ctx.translate(ba.x, ba.y);
      ctx.globalCompositeOperation = 'screen';

      // Sleek razor-thin crescent ribbon (ZERO pie-wedge fill to center!) + v9.13.0 high-enhance color evolution
      const baCol = wuxiaSt.col || ba.col;
      ctx.globalAlpha = Math.min(0.92, u * 1.45);
      const midPt = outerPts[Math.floor(steps * 0.55)];
      const arcGrad = ctx.createLinearGradient(midPt.x * 0.55, midPt.y * 0.55, midPt.x, midPt.y);
      arcGrad.addColorStop(0, `${baCol}00`);
      arcGrad.addColorStop(0.45, `${baCol}cc`);
      arcGrad.addColorStop(0.88, baCol);
      arcGrad.addColorStop(1, '#ffffff');
      ctx.beginPath();
      outerPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i].x, innerPts[i].y);
      ctx.closePath();
      ctx.fillStyle = arcGrad;
      ctx.fill();

      // Blazing white-hot razor cutting rim
      ctx.globalAlpha = Math.min(1, u * 1.65);
      ctx.beginPath();
      for (let i = 2; i < outerPts.length - 1; i++) {
        const pt = outerPts[i];
        if (i === 2) ctx.moveTo(pt.x * 0.99, pt.y * 0.99);
        else ctx.lineTo(pt.x * 0.99, pt.y * 0.99);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (ba.heavy ? 2.6 : 1.8) * u;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 5B. High-Contrast Boss/Yokai Flame Darts (Sharp Dokkaebi Flame Shards — ZERO plain marbles!)
    for (const ep of this.enemyProjs) {
      const eAng = Math.atan2(ep.vy || 0, ep.vx || 1);
      ctx.save();
      ctx.translate(ep.x, ep.y);
      ctx.rotate(eAng);
      drawKDotFlameDart(ctx, { r: ep.r || 6 });
      ctx.restore();
    }

    // 6. v9.9.0 Multi-Segment Branched Lightning & Tapered Slash Trails
    for (let bi = 0; bi < this.bolts.length; bi++) {
      const b = this.bolts[bi];
      drawKDotLightning(ctx, b.x1, b.y1, b.x2, b.y2, {
        col: wuxiaSt.col || b.col || '#38bdf8',
        a: Math.min(1, b.life * 5.2),
        thick: !!b.thick,
        seed: bi + Math.floor(ts / 45),
      });
    }
    for (const sl of this.slashes) {
      const a = Math.max(0, sl.life / sl.maxLife);
      if (sl.spearThrust) {
        drawKDotSpearThrust(ctx, sl.x1, sl.y1, sl.x2, sl.y2, {
          col: sl.col || '#5eead4',
          a,
          heavy: !!sl.heavy,
        });
      } else {
        drawKDotSlashTrail(ctx, sl.x1, sl.y1, sl.x2, sl.y2, {
          col: sl.col || '#fde047',
          a,
          pierce: !!sl.pierce,
          width: sl.pierce ? 6.5 : 8.5,
        });
      }
    }

    // 7. PASS 2 Foreground `pixelfx` VFX Sheets (top-edge feathered pillars + screen blend on thunderclap/star_fall/sunburst!)
    for (const v of this.vfx) {
      if (v.behind) continue;
      const img = getVfxSheet(v.key), m = VFX_META[v.key];
      if (!img || !m) continue;
      const sf = v.startFrame || 0, ef = v.endFrame || m.count;
      const idx = Math.min(ef - 1, sf + Math.floor((v.t / v.dur) * (ef - sf)));
      const col = idx % m.cols, row = Math.floor(idx / m.cols);
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (v.key === 'thunderclap' || v.key === 'star_fall' || v.key === 'sunburst' || v.key === 'lightning_strike') {
        ctx.globalCompositeOperation = 'screen';
      }
      ctx.globalAlpha = v.key === 'thunderclap' ? v.alpha * 0.78 : v.alpha;
      ctx.translate(Math.round(v.x), Math.round(v.y));
      if (v.rot) ctx.rotate(v.rot);
      if (v.flip) ctx.scale(-1, 1);
      const dw = Math.round(m.w * v.scale), dh = Math.round(m.h * v.scale);
      ctx.drawImage(img, col * m.w, row * m.h, m.w, m.h, -Math.round(m.px * v.scale), -Math.round(m.py * v.scale), dw, dh);
      ctx.restore();
    }

    // 8. v9.16.1 High-Contrast Directional Impact Spark Needles, Rock Shards, Local Particles & Damage Floats
    drawVfxRockShards(ctx, this.rockShards);
    drawVfxLocalParticles(ctx, this.localParts);
    ctx.save();
    ctx.lineCap = 'round';
    for (const sp of this.sparks) {
      const spd = Math.max(1, Math.hypot(sp.vx || 0, sp.vy || 0));
      const nx = (sp.vx || 0) / spd, ny = (sp.vy || 0) / spd;
      const slen = 7.5 * Math.min(1.2, (sp.life / 0.28) + 0.35);
      const x1 = sp.x, y1 = sp.y;
      const x2 = sp.x - nx * slen, y2 = sp.y - ny * slen;
      ctx.strokeStyle = sp.col;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - nx * slen * 0.62, y1 - ny * slen * 0.62); ctx.stroke();
    }
    ctx.restore();
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      const u = Math.max(0, f.life / f.maxLife);
      const pop = u > 0.78 ? (1.24 - ((1 - u) / 0.22) * 0.24) : 1.0;
      ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, u * 2.3);
      ctx.font = `900 ${f.sz}px -apple-system, sans-serif`;
      ctx.strokeStyle = '#090710'; ctx.lineWidth = f._dmg ? 2.4 : 2.8; ctx.lineJoin = 'round'; ctx.strokeText(f.txt, 0, 0);
      ctx.fillStyle = f.col; ctx.fillText(f.txt, 0, 0);
      ctx.restore();
    }

    // === END WORLD-SPACE TRANSFORM ===
    ctx.restore();

    // 8B. PASS 3 2.5D Foreground Atmospheric Framing + Impact Frame + Low-HP Vignette + Calligraphy + Advance Cue + Combo HUD!
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    drawChapterForegroundDepth(ctx, W, H, bgKey, ts);
    if (this.impactFrame) {
      drawVfxImpactFrame(ctx, W, H, this.impactFrame);
    }
    drawVfxLowHpVignette(ctx, W, H, this.player.hp / Math.max(1, this.player.maxHp), ts);
    if (this.bossBanner) {
      drawWuxiaUltCalligraphy(ctx, W, this.bossBanner);
    }
    if (this.advancing || (this.advanceCueT || 0) > 0) {
      const pulse = 0.55 + 0.45 * Math.sin(ts * 0.014);
      const ay = Math.round(Math.max(176, Math.min(208, this._bounds().top - 102)) + ((this.killCombo || 0) >= 3 && (this.comboTimer || 0) > 0 ? 34 : 0));
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.textAlign = 'right';
      ctx.font = '900 12px -apple-system, sans-serif';
      ctx.strokeStyle = '#090710'; ctx.lineWidth = 2.8; ctx.lineJoin = 'round';
      const cueTxt = this.corridorStage >= 2 ? '⚔️ 최종 구간 돌격 ⏩' : '⏩ 전진!';
      ctx.strokeText(cueTxt, W - 14 + Math.sin(ts * 0.018) * 3, ay);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(cueTxt, W - 14 + Math.sin(ts * 0.018) * 3, ay);
      ctx.restore();
    }
    if ((this.killCombo || 0) >= 3 && (this.comboTimer || 0) > 0) {
      const kc = this.killCombo;
      const tier = kc >= 40 ? { tag: '🌙 성광 광란!!', col: '#ffd56b' }
        : (kc >= 20 ? { tag: '⚡ 일당백 무쌍!', col: '#38bdf8' }
          : (kc >= 10 ? { tag: '🔥 파죽지세!', col: '#fbbf24' } : { tag: '⚔️ 연격', col: '#fde68a' }));
      const sc = 1 + (this.comboPop || 0) * 0.22;
      const a = Math.min(1, this.comboTimer * 1.6);
      const cy = Math.max(176, Math.min(208, this._bounds().top - 102));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W - 12, cy);
      ctx.scale(sc, sc);
      ctx.textAlign = 'right';
      ctx.font = '900 15px -apple-system, sans-serif';
      ctx.strokeStyle = '#090710'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      const mainTxt = `${kc} COMBO`;
      ctx.strokeText(mainTxt, 0, 0);
      ctx.fillStyle = tier.col;
      ctx.fillText(mainTxt, 0, 0);
      ctx.font = '900 10px -apple-system, sans-serif';
      ctx.strokeText(tier.tag, 0, 13);
      ctx.fillStyle = '#fffaf0';
      ctx.fillText(tier.tag, 0, 13);
      ctx.restore();
    }
  }

  _drawEnemy(ctx, e, fr) {
    const poseMap = ART.mobPoses?.[e.key];
    const has4Pose = !!(poseMap && poseMap.idle);
    const pKey = e.pose || 'idle';
    const spr = has4Pose ? (poseMap[pKey] || poseMap.idle) : getEntityFrame(e.key, fr);
    if (!spr) return;
    const isBoss = !!e.boss;
    const baseDrawSz = has4Pose
      ? (e.key === 'boss_dragon' ? 152 : (e.key === 'boss_warden' ? 148 : (e.key === 'mob_golem' ? 98 : (e.key === 'mob_archer' ? 102 : (e.key === 'mob_goblin' ? 92 : 94)))))
      : (isBoss ? 114 : (e.key === 'mob_golem' ? 78 : 68));
    const drawSz = e.isCaptain ? Math.round(baseDrawSz * 1.28) : (e.isElite ? Math.round(baseDrawSz * 1.08) : baseDrawSz);
    const cxFrac = e.key === 'boss_warden' ? 0.58 : (e.key === 'boss_dragon' || e.key === 'mob_slime' || e.key === 'mob_goblin' ? 0.56 : (e.key === 'mob_archer' || e.key === 'mob_golem' ? 0.54 : 0.50));
    const shR = e.isCaptain ? 36 : (isBoss ? 44 : (e.key === 'mob_golem' ? 28 : 24));
    if (e.isElite || e.isCaptain) {
      const pulse = 0.68 + 0.32 * Math.sin(performance.now() * 0.008 + e.y);
      ctx.save();
      ctx.strokeStyle = e.isCaptain ? '#fb7185' : (e.eliteCol || '#5eead4');
      ctx.lineWidth = e.isCaptain ? 2.4 : 2.0;
      ctx.globalAlpha = (e.isCaptain ? 0.65 : 0.52) * pulse;
      if (e.isCaptain) {
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -(performance.now() * 0.03);
      }
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, shR * 1.32, Math.round(shR * 0.38), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    const eWalkPhase = ((e.walkDist || 0) / 26) * Math.PI;
    const isEnemyWalking = !!(e.moving && pKey === 'idle' && !(e.entryT > 0));
    const walkHop = isEnemyWalking ? Math.abs(Math.sin(eWalkPhase)) * (isBoss ? 5.5 : 8.5) : 0;
    const walkTilt = isEnemyWalking ? Math.sin(eWalkPhase) * (isBoss ? 0.045 : 0.105) : 0;
    const shScale = isEnemyWalking ? Math.max(0.76, 1 - (walkHop / 26)) : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, shR * shScale, Math.round(shR * 0.28 * shScale), 0, 0, Math.PI * 2); ctx.fill();
    const idleBob = (!isEnemyWalking && has4Pose && pKey === 'idle' && !(e.entryT > 0)) ? Math.sin((performance.now() * 0.007) + (e.y * 0.1)) * 2.2 : 0;
    const dropOff = (e.entryT || 0) > 0 ? -Math.pow(e.entryT / (e.entryDur || 0.24), 2) * 90 : 0;
    const drawEx = Math.round(e.x + e.recoilX);
    const drawEy = Math.round(e.y + idleBob - walkHop + dropOff);

    // Live 2D Spine Wing-Flapping Fire Drake Boss!
    let drewBossRig = false;
    if (e.key === 'boss_dragon') {
      const nowS = performance.now() * 0.001;
      const bClip = e.hitFlash > 0.25 ? 'hurt' : (pKey === 'windup' ? 'windup' : (pKey === 'attack' ? 'attack' : 'idle'));
      if (e._pkClip !== bClip) { e._pkClip = bClip; e._pkClipT = 0; e._pkLastS = nowS; }
      else { e._pkClipT = (e._pkClipT || 0) + Math.min(0.05, Math.max(0, nowS - (e._pkLastS || nowS))); e._pkLastS = nowS; }
      drewBossRig = drawPkRig(ctx, 'boss_drake', {
        x: drawEx,
        y: drawEy,
        height: 196,
        face: (e.x > this.player.x ? 1 : -1),
        clip: bClip,
        time: bClip === 'idle' ? nowS : e._pkClipT,
        clock: nowS,
        hitFlash: e.hitFlash > 0.15 ? e.hitFlash : 0
      });
    }

    if (!drewBossRig) {
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.translate(drawEx, drawEy);
      ctx.scale((e.x > this.player.x ? 1 : -1) * (has4Pose ? (0.5 + 0.5 * e.sx) : e.sx), has4Pose ? (0.5 + 0.5 * e.sy) : e.sy);
      if (walkTilt !== 0) ctx.rotate(walkTilt);
      if (has4Pose) {
        const offX = Math.round(drawSz * cxFrac);
        const offY = Math.round(drawSz * 0.96);
        ctx.drawImage(spr, -offX, -offY, drawSz, drawSz);
        if (e.hitFlash > 0.15) {
          const wf = getWhiteFlash(spr);
          if (wf) { ctx.globalAlpha = Math.min(0.88, e.hitFlash); ctx.drawImage(wf, -offX, -offY, drawSz, drawSz); }
        }
      } else {
        ctx.drawImage(spr, -Math.round(drawSz / 2), -Math.round(drawSz * 0.85), drawSz, drawSz);
        if (e.hitFlash > 0.15) {
          const wf = getWhiteFlash(spr);
          if (wf) { ctx.globalAlpha = Math.min(0.92, e.hitFlash); ctx.drawImage(wf, -Math.round(drawSz / 2), -Math.round(drawSz * 0.85), drawSz, drawSz); }
        }
      }
      ctx.restore();
    }

    if (!e.boss && e.hp > 0) {
      // Classic Pocket Knights Crisp Black-Outlined Bright Red Overhead Unit HP Bar + Golden Rank Chevron!
      const bw = 44, bh = 6;
      const bx = Math.round(e.x - bw / 2), by = Math.round(e.y - (has4Pose ? 82 : drawSz * 0.92));
      ctx.save();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = '#3f2e26';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx, by, Math.round(bw * Math.max(0, e.hpTrail / e.maxHp)), bh);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx, by, Math.round(bw * Math.max(0, e.hp / e.maxHp)), bh);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + 0.5); ctx.lineTo(bx - 5.5, by + 3.5); ctx.lineTo(bx - 2, by + 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPlayer(ctx, p, fr, ts) {
    const S = this.getState();
    const lo = this._loadout();
    const w = lo.mw, arm = lo.armor, oh = lo.offhand;
    const wCls = w?.cls || 'hwando';
    const tv = getWeaponTierVisual(w?.lv || 0);
    const tIdx = tv.idx;
    const auraCol = tIdx >= 3 ? tv.col : (getAvatarThemeColor(S) || arm.col || '#fde047');
    const isHigh = (w?.lv || 0) >= 10;

    const heroKey = getActiveHeroKey(S);
    const isGatArcher4Pose = (wCls === 'bow' && !!ART.rangerPoses?.atk0);
    const isSword4Pose = (wCls === 'sword' && !!ART.swordPoses?.idle);
    const isHwando4Pose = (wCls === 'hwando' && !!ART.hwandoPoses?.idle);
    const isSpear4Pose = (wCls === 'dagger' && !!ART.spearPoses?.idle);
    const isStaff4Pose = (wCls === 'staff' && !!ART.staffPoses?.idle);
    const isNewSq4Pose = isHwando4Pose || isSpear4Pose || isStaff4Pose;
    const isAny4Pose = isSword4Pose || isGatArcher4Pose || isNewSq4Pose;

    // v9.10.0 Refined Soft Grounded Floor Aura (matches 1:1 Duel — ZERO harsh neon oval ring under boots!)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const disc = getGlowDisc(auraCol);
    const rx = isHigh ? 42 : 34, ry = isHigh ? 14 : 11;
    ctx.globalAlpha = isHigh ? 0.42 : 0.32;
    ctx.drawImage(disc, Math.round(p.x - rx), Math.round(p.y - 2 - ry), rx * 2, ry * 2);
    if (arm.id === 'light' && p.dashT > 0) {
      ctx.strokeStyle = '#2dd4bf';
      for (let k = 0; k < 2; k++) {
        const ly = p.y - 18 - k * 14;
        ctx.globalAlpha = 0.42 - k * 0.12; ctx.lineWidth = 1.8 - k * 0.4;
        ctx.beginPath(); ctx.moveTo(p.x - p.face * 14, ly); ctx.lineTo(p.x - p.face * (32 + k * 5), ly); ctx.stroke();
      }
    } else if (arm.id === 'robe') {
      // ✨ Joseon Floating Moonlight Talismans (왕국 부적 2장 — replaces pink floating orbs!)
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      for (let k = 0; k < 2; k++) {
        const ang = ts * 0.0042 + k * Math.PI;
        const ox = p.x + Math.cos(ang) * 34, oy = p.y - 36 + Math.sin(ang) * 10 + Math.sin(ts * 0.009 + k) * 2.5;
        ctx.save();
        ctx.translate(Math.round(ox), Math.round(oy));
        ctx.rotate(Math.sin(ts * 0.007 + k * 2) * 0.16);
        drawKDotTalisman(ctx, { scale: 0.92, paperCol: '#fef08a', borderCol: '#c084fc', glyphCol: '#dc2626' });
        ctx.restore();
      }
    }
    ctx.restore();

    const ap = p.actionPose || 'idle';
    const strideDist = p.strideDist || 0;
    const stridePhase = (strideDist / 34) * Math.PI;
    const runFrame = (Math.floor(strideDist / 34) % 2 === 0) ? 'run0' : 'run1';
    const isHeroRunning = !!(p.moving && (isStaff4Pose ? ap === 'idle' : ((p.swordPose || 'idle') === 'idle')));
    const heroHop = isHeroRunning ? Math.abs(Math.sin(stridePhase)) * (this.advancing ? 8.5 : 5.5) : 0;
    const heroShScale = isHeroRunning ? Math.max(0.74, 1 - (heroHop / 26)) : 1;

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 26 * heroShScale, 7 * heroShScale, 0, 0, Math.PI * 2); ctx.fill();

    // v9.13.0 Korean Sumi-e (수묵화) High-Enhance Rotating Ink Aura & Rising Qi Embers (+10/+20/+35/+50!)
    if ((w?.lv || 0) >= 10) {
      drawWuxiaInkAura(ctx, p.x, p.y, w.lv, ts);
    }
    // v10.0.0 Martial Realm Lv.15+ (절정/화경/종사) Rotating Foot Ring!
    if ((lo.mBon?.auraTier || 0) >= 1) {
      const mCol = lo.mBon.realm?.col || '#fbbf24';
      const tier = lo.mBon.auraTier;
      ctx.save();
      ctx.strokeStyle = mCol;
      ctx.globalAlpha = 0.42 + tier * 0.14 + Math.sin(ts * 0.008) * 0.08;
      ctx.lineWidth = 1.4 + tier * 0.4;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -(ts * 0.032);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 33 + tier * 3, 9.5 + tier, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 🛡️ v9.9.0 Refined Joseon Ward Shield / ❄️ Frostveil Charge Halo in Auto-Hunt!
    if ((p.shieldHp || 0) > 0) {
      drawKDotWardShield(ctx, p.x, p.y - 34, 38, ts, { col: '#fde047', fillRgba: 'rgba(253,224,71,0.10)' });
    } else if ((p.frostBlockLeft || 0) > 0) {
      drawKDotWardShield(ctx, p.x, p.y - 34, 36, ts, { col: '#38bdf8', fillRgba: 'rgba(56,189,248,0.08)' });
    }

    let spr;
    if (isSword4Pose) {
      const spKey = (isHeroRunning && ART.swordPoses[runFrame]) ? runFrame : (p.swordPose || 'idle');
      spr = ART.swordPoses[spKey] || ART.swordPoses.idle;
    } else if (isHwando4Pose) {
      const spKey = (isHeroRunning && ART.hwandoPoses[runFrame]) ? runFrame : (p.swordPose || 'idle');
      spr = ART.hwandoPoses[spKey] || ART.hwandoPoses.idle;
    } else if (isSpear4Pose) {
      const spKey = (isHeroRunning && ART.spearPoses[runFrame]) ? runFrame : (p.swordPose || 'idle');
      spr = ART.spearPoses[spKey] || ART.spearPoses.idle;
    } else if (isStaff4Pose) {
      const stKey = ap === 'windup' ? 'windup' : (ap === 'finish' ? 'slam' : (ap === 'attack' ? 'slash' : ((isHeroRunning && ART.staffPoses[runFrame]) ? runFrame : 'idle')));
      spr = ART.staffPoses[stKey] || ART.staffPoses.idle;
    } else if (isGatArcher4Pose) {
      const pose = ap === 'windup' ? 'atk0'
        : ((ap === 'attack' || ap === 'finish' || p.recoil > 0.25) ? 'atk1'
          : (p.moving ? runFrame : 'atk0'));
      spr = ART.rangerPoses[pose] || getEntityFrame('hero_ranger', fr);
    } else {
      spr = getEntityFrame(heroKey, fr);
    }
    if (!spr) return;

    const sz = isGatArcher4Pose ? 102 : (isSpear4Pose ? 108 : 96);
    const drawX = Math.round(p.x + (p.lungeX || 0));
    const staffLift = (wCls === 'staff' && !isStaff4Pose && ap === 'windup') ? -7 : ((wCls === 'staff' && !isStaff4Pose && ap === 'finish') ? 3 : 0);
    const drawY = Math.round(p.y + (p.lungeY || 0) + staffLift);
    const runLean = isHeroRunning ? (this.advancing ? 0.055 : 0.032) : 0;
    const bodyLean = (isSword4Pose || isNewSq4Pose) ? runLean
      : (ap === 'windup' ? -0.13 : (ap === 'attack' ? 0.14 : (ap === 'finish' ? 0.18 : runLean)));
    const squashX = (ap === 'finish' && !isSword4Pose && !isNewSq4Pose) ? 1.08 : (isHeroRunning ? (1 + Math.cos(stridePhase * 2) * 0.032) : (ap === 'windup' && wCls === 'staff' && !isStaff4Pose ? 0.94 : 1.0));
    const squashY = (ap === 'finish' && !isSword4Pose && !isNewSq4Pose) ? 0.92 : (isHeroRunning ? (1 - Math.cos(stridePhase * 2) * 0.036) : (ap === 'windup' && wCls === 'staff' && !isStaff4Pose ? 1.07 : 1.0));

    // v9.0 Spear (성창) is now a full-length Joseon polearm — no floating twin-dagger behind shoulder!

    // Authentic Pocket Knights Fiery Ground Aura Rings under Hero!
    drawPocketKnightEvolutionAura(ctx, drawX, drawY, w?.lv || 0, ts, 0.88);

    // Drive Continuous 60fps REAL 2D Spine 4.2 Skeletal Bone Animation in Hunt!
    const pkRigId = resolvePkRigId(wCls, w?.lv || 0);
    const nowS = ts * 0.001;
    let rigClip = 'idle';
    if (p.hurtFlash > 0.25) rigClip = 'hurt';
    else if (ap === 'windup') rigClip = 'windup';
    else if (ap === 'attack' || ap === 'finish') rigClip = 'attack';
    else if (isHeroRunning) rigClip = 'run';

    if (p._pkClip !== rigClip) {
      p._pkClip = rigClip;
      p._pkClipT = 0;
      p._pkLastS = nowS;
    } else {
      const dtS = Math.min(0.05, Math.max(0, nowS - (p._pkLastS || nowS)));
      p._pkClipT = (p._pkClipT || 0) + dtS * (rigClip === 'run' ? 1.25 : 1.15);
      p._pkLastS = nowS;
    }
    const rigTime = (rigClip === 'idle' || rigClip === 'run') ? p._pkClipT : p._pkClipT;

    const drewRig = drawPkRig(ctx, pkRigId, {
      x: drawX,
      y: Math.round(drawY - heroHop),
      height: 118,
      face: p.face,
      clip: rigClip,
      time: rigTime,
      clock: nowS,
      evoLv: w?.lv || 0,
      alpha: p.hurtFlash > 0.1 ? 0.72 : 1,
      hitFlash: p.hurtFlash > 0.18 ? p.hurtFlash : 0
    });

    if (!drewRig) {
      const idleBreath = (!isHeroRunning && ap === 'idle') ? Math.sin(ts * 0.0062) : 0;
      const pkTilt = bodyLean + (ap === 'windup' ? -0.10 : ((ap === 'attack' || ap === 'finish') ? 0.13 : idleBreath * 0.028));
      const pkSx = squashX * (ap === 'windup' ? 0.94 : ((ap === 'attack' || ap === 'finish') ? 1.09 : (1 - idleBreath * 0.032)));
      const pkSy = squashY * (ap === 'windup' ? 1.07 : ((ap === 'attack' || ap === 'finish') ? 0.92 : (1 + idleBreath * 0.036)));

      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = p.hurtFlash > 0.1 ? 0.65 : 1;
      ctx.translate(drawX, drawY);
      ctx.scale(p.face * pkSx, pkSy);
      if (pkTilt !== 0) ctx.rotate(pkTilt);
      if (isSword4Pose) {
        const drawSz = 142;
        const footOffX = Math.round(drawSz * 0.46);
        ctx.drawImage(spr, -footOffX, -Math.round(drawSz * 0.97 + heroHop), drawSz, drawSz);
      } else if (isGatArcher4Pose) {
        const drawSz = 138;
        const footOffX = Math.round(drawSz * 0.46);
        ctx.drawImage(spr, -footOffX, -Math.round(drawSz * 0.97 + heroHop), drawSz, drawSz);
      } else if (isNewSq4Pose) {
        const drawSz = isSpear4Pose ? 144 : 138;
        const cxFrac = 0.46;
        const footOffX = Math.round(drawSz * cxFrac);
        ctx.drawImage(spr, -footOffX, -Math.round(drawSz * 0.97 + heroHop), drawSz, drawSz);
      } else {
        ctx.drawImage(spr, -Math.round(sz / 2), -Math.round(sz * 0.84 + heroHop), sz, sz);
      }
      ctx.restore();
    }

    // Classic Pocket Knights Hero Overhead HP Bar + Double Gold Rank Chevron (>>)
    {
      const bw = 48, bh = 6;
      const bx = Math.round(drawX - bw / 2), by = Math.round(drawY - 126);
      const hpFrac = Math.max(0, Math.min(1, (p.hp || 1) / Math.max(1, p.maxHp || 1)));
      ctx.save();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = '#27272a';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx, by, Math.round(bw * hpFrac), bh);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      for (let ci = 0; ci < 2; ci++) {
        const cy0 = by - 1 + ci * 3.5;
        ctx.beginPath();
        ctx.moveTo(bx - 10, cy0); ctx.lineTo(bx - 6, cy0 + 3); ctx.lineTo(bx - 2, cy0);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (isAny4Pose) {
      if (isStaff4Pose) {
        p.muzzleX = drawX + p.face * (ap === 'windup' ? 19 : (ap === 'finish' ? 48 : 57));
        p.muzzleY = drawY - (ap === 'windup' ? 89 : (ap === 'finish' ? 16 : 53));
      } else if (isSpear4Pose) {
        p.muzzleX = drawX + p.face * 54;
        p.muzzleY = drawY - 28;
      } else if (isHwando4Pose) {
        p.muzzleX = drawX + p.face * 44;
        p.muzzleY = drawY - 30;
      } else if (isGatArcher4Pose) {
        p.muzzleX = drawX + p.face * 38;
        p.muzzleY = drawY - 32;
      } else {
        p.muzzleX = drawX + p.face * (isSword4Pose ? 48 : 34);
        p.muzzleY = drawY - 30;
      }
      // v9.10.0 Delicate orbiting tier sparkles for +4↑ 4-pose heroes (zero duplicate floating weapon!)
      if (tIdx >= 1) {
        drawKDotTierSparkles(ctx, drawX, drawY - 40, 32, 16, ts, tv.col, tIdx >= 3 ? 3 : 2);
      }
      if ((isGatArcher4Pose && ap === 'windup') || (isStaff4Pose && (ap === 'windup' || ap === 'attack' || ap === 'finish'))) {
        // Crisp 4-point star glint on drawn arrowhead / jade staff orb (ZERO opaque ball!)
        const r = (isStaff4Pose ? (ap === 'windup' ? 8.5 : 6.5) : 7) + Math.sin(ts * 0.04) * 1.8;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.translate(p.muzzleX, p.muzzleY);
        ctx.strokeStyle = isStaff4Pose ? '#38bdf8' : auraCol; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0); ctx.moveTo(0, -r * 0.55); ctx.lineTo(0, r * 0.55); ctx.stroke();
        ctx.restore();
      }
      // Physical Joseon Shield on Off-Hand for 성검 + 방패 (compact forward-low guard stance, zero chest sticker!)
      if (oh.id === 'shield') {
        const shSpr = ART.weapons.shield?.[tIdx];
        if (shSpr) {
          ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 4;
          ctx.drawImage(shSpr, Math.round(drawX + p.face * 18 - 15), Math.round(drawY - 19 - 15), 30, 30);
          ctx.restore();
        }
      }
      return;
    }

    const wSpr = ART.weapons[wCls]?.[tIdx];
    if (!wSpr) return;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (wCls === 'hwando' || wCls === 'dagger') {
      const isSpear = wCls === 'dagger';
      const wsz = isSpear ? 82 : 76;
      // v9.10.0 Smooth eased weapon swing/thrust interpolation (eliminates rigid 2-angle snapping!)
      const sw = Math.max(0, Math.min(1, p.swingAnim || 0));
      const easeSw = 1 - Math.pow(1 - sw, 3);
      const thrustSlide = isSpear
        ? (ap === 'windup' ? -6 : (ap === 'attack' || ap === 'finish' ? 14 + easeSw * 14 : 0))
        : (ap === 'attack' || ap === 'finish' ? 10 : 0);
      const wx = drawX + p.face * (22 + thrustSlide);
      const wy = drawY - (ap === 'windup' ? 38 : (isSpear ? 28 : 26));
      const idleTilt = isSpear ? 0.34 : 0.22;
      const tilt = p.face * (isSpear
        ? (ap === 'windup' ? -0.22 : (ap === 'attack' || ap === 'finish' ? (1.42 + (1 - easeSw) * 0.10) : idleTilt))
        : (ap === 'windup' ? -0.68 : (ap === 'attack' || ap === 'finish' ? (1.18 - easeSw * 0.28) : idleTilt)));
      p.muzzleX = wx + p.face * (isSpear ? 30 : 22); p.muzzleY = wy;
      ctx.translate(Math.round(wx), Math.round(wy)); ctx.rotate(tilt);
      ctx.drawImage(wSpr, -Math.round(wsz / 2), -Math.round(wsz * (isSpear ? 0.62 : 0.72)), wsz, wsz);
    } else if (wCls === 'bow') {
      const wsz = 66;
      const pullOff = ap === 'windup' ? -6 : (ap === 'attack' || ap === 'finish' ? -3 : 0);
      const bx = drawX + Math.cos(p.aimAng) * (25 + pullOff), by = drawY - 28 + Math.sin(p.aimAng) * 10;
      p.muzzleX = bx + Math.cos(p.aimAng) * 18; p.muzzleY = by + Math.sin(p.aimAng) * 18;
      ctx.translate(Math.round(bx), Math.round(by)); ctx.rotate(p.aimAng);
      if (Math.cos(p.aimAng) < 0) ctx.scale(1, -1);
      ctx.drawImage(wSpr, -Math.round(wsz * 0.44), -Math.round(wsz * 0.50), wsz, wsz);
      if (ap === 'windup') {
        const r = 7 + Math.sin(ts * 0.05) * 2;
        ctx.strokeStyle = auraCol; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(14 - r, 0); ctx.lineTo(14 + r, 0); ctx.moveTo(14, -r); ctx.lineTo(14, r); ctx.stroke();
      }
    } else {
      const wsz = 72;
      let sx = drawX + p.face * 24, sy = drawY - 28;
      let tilt = p.face * 0.14;
      let orbR = 5.5;
      if (ap === 'windup') {
        sx = drawX + p.face * 18; sy = drawY - 36;
        tilt = -p.face * 0.36;
        orbR = 8.5 + Math.sin(ts * 0.05) * 1.8;
      } else if (ap === 'attack') {
        sx = drawX + p.face * 32; sy = drawY - 28;
        tilt = p.face * 0.72;
        orbR = 7.5;
      } else if (ap === 'finish') {
        sx = drawX + p.face * 28; sy = drawY - 22;
        tilt = p.face * 0.10;
        orbR = 9.0;
      } else {
        sy += Math.sin(ts * 0.008) * 2.2;
      }
      p.muzzleX = sx + Math.sin(tilt) * 24; p.muzzleY = sy - Math.cos(tilt) * 24;
      ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(tilt);
      ctx.drawImage(wSpr, -Math.round(wsz * 0.50), -Math.round(wsz * 0.60), wsz, wsz);
      // v9.10.0 Delicate 4-point star glint ONLY on cast frames (never covers the pixel-art staff crystal!)
      if (ap === 'windup' || ap === 'attack' || ap === 'finish') {
        const sr = ap === 'windup' ? 8.5 : 6.5;
        const gy = -wsz * 0.35;
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = auraCol; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-sr, gy); ctx.lineTo(sr, gy); ctx.moveTo(0, gy - sr); ctx.lineTo(0, gy + sr); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(-sr * 0.55, gy); ctx.lineTo(sr * 0.55, gy); ctx.moveTo(0, gy - sr * 0.55); ctx.lineTo(0, gy + sr * 0.55); ctx.stroke();
      }
    }
    ctx.restore();

    // Physical Joseon Shield on Off-Hand for 성검 + 방패!
    if (oh.id === 'shield') {
      const shSpr = ART.weapons.shield?.[tIdx];
      if (shSpr) {
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(shSpr, Math.round(drawX + p.face * 10 - 21), Math.round(drawY - 26 - 21), 42, 42);
        ctx.restore();
      }
    }
  }
}
