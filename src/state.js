/**
 * state.js — Clean Single-Avatar State & Local Persistence for 《모루의 탑》 v3.4
 * - Unified Single Avatar ("가상의 나"): Weapon + Weapon-Locked Offhand + Pure-Trait 3-Armor + Shared Armor Enchant + 3-Line Tactics
 * - 6 Functional Unlockable Armor Enchants (1-time Gold Unlock -> Free Swap, shared across Heavy/Light/Robe!)
 * - Seamless zero-loss migration from v3.3 and earlier saves.
 */

import {
  WEAPON_CLASSES, WEAPON_ORDER, WEAPON_MARTIAL_TREES, WEAPON_EXTREMES, MAX_WEAPON_MASTERY_LV, EXTREME_SWITCH_GOLD,
  AVATAR_THEMES, TACTIC_PRESETS, DUEL_RIVALS, MAX_V1_FLOOR, MAX_TOWER_DOM_FLOOR, MAX_ASCENSION_TIER, MAX_RAW_BONUS, ARMOR_ENCHANTS,
  TALISMANS, BASIC_TOME_ORDER, ASCENSION_MINDS, FREE_STARTER_TALISMANS, normalizeBoard, getDefaultBoardForWeapon,
  normalizeBoardForWeapon, calcMasteryXpNeeded, calcMasteryUpgradeCost, isExtremeUnlocked, getNextAscensionReqFloor,
  getUnlockedMartialSlots, getBossUnlockedTomes, getWeaponDisplayName,
  getValidArmor, getValidEnchant, getValidOffhand, getUnlockedRawSlots, getDefaultHuntFloor,
  migrateLegacyStanceToArmorOffhand, normalizeRules,
  CHARM_SHARDS_PER_CHARM, DAILY_DUNGEON_KEY_CAP, DAILY_DUNGEON_FREE_PER_ID, MAX_DISPATCH_SLOTS,
  DISPATCH_TIERS, calcDispatchGreatChance, calcDispatchReward,
  DAILY_QUESTS, DAILY_ALL_CLEAR_REWARD, ACHIEVEMENTS,
  REWARDED_AD_DAILY_CAP, REWARDED_AD_OFFLINE_DAILY_CAP, REWARDED_AD_BM_DAILY_CAP, REWARDED_AD_REWARD, REWARDED_AD_FULL_BONUS, FAIR_SUPPORT_PACK, OPEN_BETA_FREE_AD,
  TICKET_SHARDS_PER_TICKET, BLACK_MARKET_MAX_REFRESH, CLIMB_PASS_MILESTONES,
  getBlackMarketCycleInfo, buildBlackMarketStock, getBlackMarketPerk, getPatronBonus,
  BETA_TICKET_STARTER_GRANT, BETA_TICKET_PACKS, HAMMER_TIERS, ANVIL_TIERS,
  PIONEER_REWARD, getPioneerRewardMeta, getDailyRankReward, LAUNCH_PATCH_NOTES, MAJOR_UPDATE_ALERT,
  MAX_MARTIAL_STAR, SIMBEOP_ORDER, SIMBEOP_DEFS, SIMBEOP_UNLOCK_FLOORS, MARTIAL_STAR_REQ_FLOORS,
  getMasteryRealmCap, calcMartialStarUpgradeCost, getSimbeopStats, getHyeongStats,
  calcFloorClearGold, calcFloorFirstRecordReward,
  calcRapidStokeCost, FORGE_CATALYST_RECIPES,
  CURRENT_SEASON_ID, SEASON2_REBOOT_REWARD, REFERRAL_REWARDS,
  getKstWeekKey, calcWeeklyGovernorReward,
  MAX_HERO_LV, STAT_POINTS_PER_LV, HERO_STAT_ORDER, HERO_STAT_PRESETS,
  calcHeroXpNeeded, calcHeroStatBonus, MAX_TEMPER_LV, calcTemperXpNeeded, calcTemperBonus,
  GUIDE_QUESTS, calcEnhanceCost, getHuntRecommendedLv,
} from './balance.js?v=pk23';

const SAVE_KEY = 'pk_demo_knights_save_v1';
const LEGACY_S1_SAVE_KEY = 'pk_demo_knights_legacy_v1';

function _generateRefCode(seedStr = '') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = 2166136261;
  const src = String(seedStr || `${Date.now()}_${Math.random()}`);
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.abs(h >>> (i * 7)) % chars.length];
    h = Math.imul(h ^ (i + 17), 2654435761);
  }
  return `DAL-${code}`;
}

let _nextWeaponSeq = 1;
export function makeWeapon(cls = 'hwando', lv = 0, pureStars = 0, makerMark = null, tier = 0, bmPerk = null) {
  const safeCls = WEAPON_CLASSES[cls] ? cls : (cls === 'shield' ? 'hwando' : 'sword');
  return {
    id: `w_${Date.now().toString(36)}_${_nextWeaponSeq++}`,
    cls: safeCls,
    tier: Math.max(0, Math.min(4, Number(tier || 0))),
    lv,
    pureStars,
    makerMark,
    bmPerk: getBlackMarketPerk(bmPerk) ? bmPerk : null,
    cracked: false,
    locked: false,
    divineGauge: 0,
    divineLeft: 0,
  };
}

function _makeDefaultWeaponMasteries() {
  const out = {};
  for (const cls of WEAPON_ORDER) {
    const tree = WEAPON_MARTIAL_TREES[cls] || WEAPON_MARTIAL_TREES.hwando;
    out[cls] = { lv: 1, xp: 0, hyeongStar: 1, order: [...tree.basics], extremeId: null };
  }
  return out;
}

function _makeDefaultSimbeop() {
  return { active: 'yusu', stars: { yusu: 1, geumgang: 1, pokpung: 1 } };
}

export function createInitialState(starterCls = 'hwando') {
  const safeCls = WEAPON_CLASSES[starterCls] ? starterCls : 'hwando';
  const wMeta = WEAPON_CLASSES[safeCls];
  const mainW = makeWeapon(safeCls, 5, 1);
  const demoWeapons = [mainW];
  for (const c of WEAPON_ORDER) {
    if (c !== safeCls) demoWeapons.push(makeWeapon(c, 5, 1));
  }
  const defPreset = (safeCls === 'bow' || safeCls === 'staff')
    ? TACTIC_PRESETS[1].rules
    : TACTIC_PRESETS[0].rules;
  return {
    version: 10,
    seasonId: CURRENT_SEASON_ID,
    season1Record: null,
    season2GiftClaimed: true,
    season2VeteranTopupDone: true,
    season2NoticeSeen: true,
    myRefCode: _generateRefCode(`${Date.now()}_${Math.random()}`),
    referredByCode: '',
    referralInvitesCount: 0,
    weeklyGovWeekKey: getKstWeekKey(),
    weeklyGovHoldMins: 0,
    weeklyGovPeakTower: 1,
    weeklyGovPeakFloor: 0,
    weeklyGovClaimedWeek: '',
    createdAt: Date.now(),
    savedAt: 0,
    pickedStarter: false,
    seenQuickGuide: true,
    avatarName: '기사단장',
    avatarTheme: 'teal',
    gold: 2500000,
    stones: 800,
    elixirs: 25,
    charmShards: 10,
    tickets: 20,
    ticketShards: 5,
    patronSpentKrw: 0,
    iapFirstBought: {},
    climbPassOwned: false,
    climbPassClaimed: {},
    blackMarket: { cycleKey: '', refreshCount: 0, adRefreshCount: 0, bought: {} },
    scrolls: 35,
    dungeonKeys: DAILY_DUNGEON_KEY_CAP,
    dungeonDailyFree: { scrolls: DAILY_DUNGEON_FREE_PER_ID, charm: DAILY_DUNGEON_FREE_PER_ID, gold: DAILY_DUNGEON_FREE_PER_ID },
    dailyResetDay: getLocalDayKey(),
    dailyRankerWins: 0,
    dailyRankClaimed: false,
    dungeonBestStage: { scrolls: 0, charm: 0, gold: 0 },
    dispatches: [],
    dispatchCountEver: 0,
    guideClaimed: {},
    dailyQuestProg: { dq_enhance: 0, dq_ranker: 0, dq_dungeon: 0, dq_dispatch: 0 },
    dailyQuestClaimed: {},
    dailyAllClearClaimed: false,
    claimedAchievements: {},
    dailyAdClaims: 0,
    dailyOffline2xAds: 0,
    dailyBmAdRefreshes: 0,
    adFreeOwned: true,
    adFree: true,
    purchasedPacks: [],
    pioneerTier: 'none',
    pioneerClaimed: false,
    accountLinkedRewardClaimed: false,
    claimedCoupons: [],
    lastSeenNoticeVer: MAJOR_UPDATE_ALERT.ver,
    lastSeenPatchVer: LAUNCH_PATCH_NOTES[0]?.ver || '',
    weapons: demoWeapons,
    equippedId: mainW.id,
    forgeTargetId: mainW.id,
    weaponMasteries: _makeDefaultWeaponMasteries(),
    simbeop: _makeDefaultSimbeop(),
    // 🎯 Auto-Hunt Compatibility Defaults
    armor: wMeta.defaultArmor || 'heavy',
    enchant: 'gale',
    unlockedEnchants: ['gale'],
    unlockedTalismans: [],
    offhandByCls: { hwando: 'shield', dagger: 'dual' },
    rules: { ...defPreset, board: [...(WEAPON_MARTIAL_TREES[safeCls]?.basics || BASIC_TOME_ORDER)] },
    maxEnhanceEver: 5,
    shatterCount: 0,
    // v10.2.0 MMORPG Character Leveling, 4 Free Stats & Blacksmith Tempering Mastery
    heroLv: 10,
    heroXp: 0,
    heroStatPts: 9,
    heroStats: { str: 0, agi: 0, vit: 0, int: 0 },
    temperLv: 3,
    temperXp: 0,
    temperHits: 20,
    pity: 0,
    ember: 0,
    hammerLv: 2,
    anvilLv: 2,
    forgeHeat: 0,
    divineGauge: 0,
    divineLeft: 0,
    sacrificeBuff: null,
    useElixir: false,
    dominatedFloor: 0,
    activeTower: 1,
    occupiedTower: 1,
    occupiedZoneFloor: 0,
    occupiedSinceAt: 0,
    ascensionTier: 0,
    tower1Cleared100: false,
    ascensionMind: 'mind_sword',
    hallOfFame: [],
    bestFloor: 10,
    selectedFloor: 10,
    floorRecords: {},
    activeHuntRegion: 1,
    bestFloor2: 0,
    selectedFloor2: 1,
    floorRecords2: {},
    huntFloorManual: false,
    autoClimbWallFloor: 0,
    bgClimbCarrySec: 0,
    lastBgClimbAt: Date.now(),
    passiveGoldCarry: 0,
    passiveStoneCarry: 0,
    passiveShardCarry: 0,
    passiveScrollCarry: 0,
    offlineBankGold: 0,
    offlineBankStones: 0,
    offlineBankShards: 0,
    offlineBankScrolls: 0,
    offlineBankMins: 0,
    lastIncomeClaimAt: Date.now(),
    // 👑 10F/20F Special Ruler Tax Throne & 30s New-User Onboarding (v4.0)
    lastTaxClaimAt: Date.now(),
    pendingTaxGold: 0,
    pendingTaxHunters: 0,
    totalTaxCollected: 0,
    onboard: { enhanced: false, hunted: false, dueled: false, claimed: false },
    // 🚨 Async Tower Defense & Revenge Meta (Phase 4 Supabase-ready!)
    defenseWins: 0,
    defenseStreak: 0,
    defenseLogs: [],
    revengeQueue: [],
    lastRaidCheckAt: Date.now(),
    duelWins: 0,
    duelLosses: 0,
    duelStreak: 0,
    beatenRivals: {},
    cfg: { sfxOn: true, bgmOn: true, sfxVol: 70, shake: true, turbo: 1, autoClimb: true, autoSkill: true },
  };
}

function normalizeState(parsed) {
  const base = createInitialState('hwando');
  const prevVersion = Number(parsed?.version || 0);
  const merged = Object.assign(base, parsed, {
    version: 8,
    cfg: Object.assign({ sfxOn: true, bgmOn: true, sfxVol: 70, shake: true, turbo: 1, autoClimb: true, autoSkill: true }, parsed.cfg || {}),
    beatenRivals: Object.assign({}, parsed.beatenRivals || {}),
    offhandByCls: Object.assign({ hwando: 'shield', dagger: 'dual' }, parsed.offhandByCls || {}),
  });

  if (!merged.avatarName || typeof merged.avatarName !== 'string') merged.avatarName = '기사단장';
  merged.avatarName = merged.avatarName.trim().slice(0, 12) || '기사단장';
  if (!AVATAR_THEMES.some(t => t.id === merged.avatarTheme)) merged.avatarTheme = 'teal';
  if (!merged.lastIncomeClaimAt || isNaN(merged.lastIncomeClaimAt)) merged.lastIncomeClaimAt = Date.now();
  merged.savedAt = Math.max(0, Number(parsed?.savedAt || 0));
  if (!merged.lastTaxClaimAt || isNaN(merged.lastTaxClaimAt)) merged.lastTaxClaimAt = merged.lastIncomeClaimAt;
  if (!merged.lastRaidCheckAt || isNaN(merged.lastRaidCheckAt)) merged.lastRaidCheckAt = Date.now();
  merged.huntFloorManual = !!merged.huntFloorManual;
  merged.autoClimbWallFloor = Math.max(0, Math.min(MAX_V1_FLOOR, Number(merged.autoClimbWallFloor || 0)));
  merged.bgClimbCarrySec = Number.isFinite(Number(merged.bgClimbCarrySec)) ? Math.max(0, Number(merged.bgClimbCarrySec)) : 0;
  merged.lastBgClimbAt = Number.isFinite(Number(merged.lastBgClimbAt)) && merged.lastBgClimbAt > 0 ? Number(merged.lastBgClimbAt) : Date.now();
  merged.useElixir = !!merged.useElixir;
  merged.passiveGoldCarry = Number.isFinite(Number(merged.passiveGoldCarry)) ? Math.max(0, Number(merged.passiveGoldCarry)) : 0;
  merged.passiveStoneCarry = Number.isFinite(Number(merged.passiveStoneCarry)) ? Math.max(0, Number(merged.passiveStoneCarry)) : 0;
  merged.passiveShardCarry = Number.isFinite(Number(merged.passiveShardCarry)) ? Math.max(0, Number(merged.passiveShardCarry)) : 0;
  merged.passiveScrollCarry = Number.isFinite(Number(merged.passiveScrollCarry)) ? Math.max(0, Number(merged.passiveScrollCarry)) : 0;
  merged.offlineBankGold = Number.isFinite(Number(merged.offlineBankGold)) ? Math.max(0, Number(merged.offlineBankGold)) : 0;
  merged.offlineBankStones = Number.isFinite(Number(merged.offlineBankStones)) ? Math.max(0, Number(merged.offlineBankStones)) : 0;
  merged.offlineBankShards = Number.isFinite(Number(merged.offlineBankShards)) ? Math.max(0, Number(merged.offlineBankShards)) : 0;
  merged.offlineBankScrolls = Number.isFinite(Number(merged.offlineBankScrolls)) ? Math.max(0, Number(merged.offlineBankScrolls)) : 0;
  merged.offlineBankMins = Number.isFinite(Number(merged.offlineBankMins)) ? Math.max(0, Number(merged.offlineBankMins)) : 0;
  // v9.32.0: Safe 1,000F -> 100F migration + floorRecords init + 5-tier Ascension clamp (every 20F!)
  const rawBestFl = Math.max(0, Math.floor(Number(merged.bestFloor || 0)));
  if (rawBestFl > MAX_V1_FLOOR) {
    merged.tower1Cleared100 = true;
    merged.bestFloor = MAX_V1_FLOOR;
  } else {
    merged.bestFloor = rawBestFl;
  }
  merged.floorRecords = (parsed?.floorRecords && typeof parsed.floorRecords === 'object') ? { ...parsed.floorRecords } : {};
  merged.selectedFloor = Math.max(1, Math.min(MAX_V1_FLOOR, Math.floor(Number(merged.selectedFloor || 1))));
  // v10.6.0 Region 2 Donghae Archipelago (1~100F) safe normalization (zero impact on Region 1!)
  merged.bestFloor2 = Math.max(0, Math.min(MAX_V1_FLOOR, Math.floor(Number(parsed?.bestFloor2 || 0))));
  merged.floorRecords2 = (parsed?.floorRecords2 && typeof parsed.floorRecords2 === 'object') ? { ...parsed.floorRecords2 } : {};
  merged.selectedFloor2 = Math.max(1, Math.min(MAX_V1_FLOOR, Math.floor(Number(parsed?.selectedFloor2 || (merged.bestFloor2 || 1)))));
  merged.activeHuntRegion = (Number(parsed?.activeHuntRegion) === 2 && merged.bestFloor >= MAX_V1_FLOOR) ? 2 : 1;
  // v10.2.0 Safe Hero Level / 4-Stat / Blacksmith Tempering normalization (zero loss for existing saves!)
  merged.heroLv = Math.max(1, Math.min(MAX_HERO_LV, Math.floor(Number(parsed?.heroLv || 1))));
  merged.heroXp = Math.max(0, Math.floor(Number(parsed?.heroXp || 0)));
  const rawHs = (parsed?.heroStats && typeof parsed.heroStats === 'object') ? parsed.heroStats : {};
  merged.heroStats = {
    str: Math.max(0, Math.floor(Number(rawHs.str || 0))),
    agi: Math.max(0, Math.floor(Number(rawHs.agi || 0))),
    vit: Math.max(0, Math.floor(Number(rawHs.vit || 0))),
    int: Math.max(0, Math.floor(Number(rawHs.int || 0))),
  };
  const totalEarnedPts = (merged.heroLv - 1) * STAT_POINTS_PER_LV;
  const totalSpentPts = merged.heroStats.str + merged.heroStats.agi + merged.heroStats.vit + merged.heroStats.int;
  if (totalSpentPts > totalEarnedPts) {
    // v10.5.2 Lossless proportional migration when STAT_POINTS_PER_LV scales down (preserves player's chosen build ratio!)
    const scaled = { str: 0, agi: 0, vit: 0, int: 0 };
    let used = 0;
    let topK = 'str';
    let topV = -1;
    for (const k of HERO_STAT_ORDER) {
      const v = merged.heroStats[k];
      if (v > topV) { topV = v; topK = k; }
      const s = Math.floor((v / totalSpentPts) * totalEarnedPts);
      scaled[k] = s;
      used += s;
    }
    const rem = totalEarnedPts - used;
    if (rem > 0 && topV > 0) scaled[topK] += rem;
    merged.heroStats = scaled;
    merged.heroStatPts = Math.max(0, totalEarnedPts - (scaled.str + scaled.agi + scaled.vit + scaled.int));
  } else {
    merged.heroStatPts = Math.max(0, totalEarnedPts - totalSpentPts);
  }
  merged.temperLv = Math.max(0, Math.min(MAX_TEMPER_LV, Math.floor(Number(parsed?.temperLv || 0))));
  merged.temperXp = Math.max(0, Math.floor(Number(parsed?.temperXp || 0)));
  merged.temperHits = Math.max(0, Math.floor(Number(parsed?.temperHits || 0)));
  // v10.3.0 24-Step Sequential Guide Quest Rail & Permanent Dispatch Counter (lossless migration!)
  merged.guideClaimed = (parsed?.guideClaimed && typeof parsed.guideClaimed === 'object') ? { ...parsed.guideClaimed } : {};
  merged.dispatchCountEver = Math.max(
    0,
    Math.floor(Number(parsed?.dispatchCountEver || 0)),
    Array.isArray(merged.dispatches) ? merged.dispatches.length : 0,
    Math.floor(Number(merged.dailyQuestProg?.dq_dispatch || 0)),
  );
  const maxAllowedAsc = Math.min(
    MAX_ASCENSION_TIER,
    Math.max(0, Math.floor(Math.max(Number(merged.bestFloor || 0), merged.tower1Cleared100 ? 100 : 0) / 20)),
  );
  merged.ascensionTier = Math.max(0, Math.min(maxAllowedAsc, Math.floor(Number(merged.ascensionTier || 0))));
  if (!merged.huntFloorManual || !merged.selectedFloor || merged.selectedFloor > Math.max(1, merged.bestFloor || 0)) {
    merged.selectedFloor = getDefaultHuntFloor(merged.bestFloor);
  }
  const isVeteran = (merged.maxEnhanceEver || 0) >= 1 && (merged.bestFloor || 0) >= 1 && ((merged.duelWins || 0) + (merged.duelLosses || 0)) >= 1;
  merged.onboard = Object.assign(
    { enhanced: isVeteran, hunted: isVeteran, dueled: isVeteran, claimed: isVeteran },
    parsed.onboard || {},
  );

  let migratedShield = false;
  if (Array.isArray(merged.weapons)) {
    merged.weapons = merged.weapons.map(w => {
      if (!w) return makeWeapon('hwando', 0, 0);
      const lv = Math.max(0, Number(w.lv || 0));
      const clampedPure = Math.max(0, Math.min(getUnlockedRawSlots(lv), Number(w.pureStars || 0)));
      const dg = Math.max(0, Math.min(9, Number(w.divineGauge || 0)));
      const dl = Math.max(0, Math.min(2, Number(w.divineLeft || 0)));
      const baseW = { ...w, pureStars: clampedPure, divineGauge: dg, divineLeft: dl };
      if (w.cls === 'shield') { migratedShield = true; return { ...baseW, cls: 'hwando' }; }
      if (!WEAPON_CLASSES[w.cls]) return { ...baseW, cls: 'sword' };
      return baseW;
    });
  } else {
    merged.weapons = [];
  }

  if (merged.weapons.length === 0) {
    const m = makeWeapon('hwando', 0, 0);
    merged.weapons = [m];
    merged.equippedId = m.id;
    merged.forgeTargetId = m.id;
  }

  // Seamless migration from v3.1 (v6 `decks.duel`) or earlier `stance` saves!
  const legacyDuelDeck = parsed.decks?.duel;
  if (legacyDuelDeck && merged.weapons.some(w => w.id === legacyDuelDeck.weaponId)) {
    merged.equippedId = legacyDuelDeck.weaponId;
  }
  if (!merged.weapons.some(w => w.id === merged.equippedId)) merged.equippedId = merged.weapons[0].id;
  if (!merged.forgeTargetId || !merged.weapons.some(w => w.id === merged.forgeTargetId)) {
    merged.forgeTargetId = merged.equippedId;
  }
  // v9.7.1: Seamless 1-time migration of legacy account-wide divineGauge/divineLeft onto active forge weapon!
  if ((merged.divineGauge > 0 || merged.divineLeft > 0) && !merged.weapons.some(w => (w.divineGauge || 0) > 0 || (w.divineLeft || 0) > 0)) {
    const fwMig = merged.weapons.find(w => w.id === merged.forgeTargetId) || merged.weapons[0];
    if (fwMig) {
      fwMig.divineGauge = Math.max(0, Math.min(9, Number(merged.divineGauge || 0)));
      fwMig.divineLeft = Math.max(0, Math.min(2, Number(merged.divineLeft || 0)));
    }
    merged.divineGauge = 0;
    merged.divineLeft = 0;
  }

  const eqW = merged.weapons.find(w => w.id === merged.equippedId) || merged.weapons[0];
  if (!parsed.armor) {
    const legacySt = migratedShield ? 'shield' : (legacyDuelDeck?.stance || parsed.stance);
    const mig = migrateLegacyStanceToArmorOffhand(eqW.cls, legacySt);
    merged.armor = mig.armor;
    if (eqW.cls === 'hwando' || eqW.cls === 'dagger') merged.offhandByCls[eqW.cls] = mig.offhand;
  }
  merged.armor = getValidArmor(merged.armor, eqW.cls).id;
  if (!Array.isArray(merged.unlockedEnchants)) merged.unlockedEnchants = ['gale'];
  const validUnlocks = new Set(['gale']);
  for (const id of merged.unlockedEnchants) {
    if (ARMOR_ENCHANTS[id]) validUnlocks.add(id);
  }
  merged.unlockedEnchants = [...validUnlocks];
  merged.enchant = validUnlocks.has(merged.enchant) ? merged.enchant : 'gale';
  merged.unlockedTalismans = prevVersion < 8
    ? getBossUnlockedTomes(merged.bestFloor || 0)
    : [...new Set([
        ...(Array.isArray(merged.unlockedTalismans) ? merged.unlockedTalismans.filter(id => !!TALISMANS[id]) : []),
        ...getBossUnlockedTomes(merged.bestFloor || 0),
      ])];
  merged.offhandByCls.hwando = getValidOffhand('hwando', merged.offhandByCls.hwando).id;
  merged.offhandByCls.dagger = getValidOffhand('dagger', merged.offhandByCls.dagger).id;
  const normR = normalizeRules(legacyDuelDeck?.rules || merged.rules);
  const maxSlots = getUnlockedMartialSlots(merged.bestFloor || 0);
  normR.board = normalizeBoard(normR.board, new Set(merged.unlockedTalismans), maxSlots);
  merged.rules = normR;

  let inferredDom = Number(merged.dominatedFloor || 0);
  for (const r of DUEL_RIVALS) {
    if ((merged.beatenRivals[r.id] || 0) > 0 && r.tower === 1 && r.floor > inferredDom) inferredDom = r.floor;
  }
  merged.dominatedFloor = Math.max(0, Math.min(MAX_TOWER_DOM_FLOOR, inferredDom));
  merged.ascensionTier = Math.max(0, Number(merged.ascensionTier || 0));
  merged.activeTower = (merged.ascensionTier >= 1 && Number(merged.activeTower || 1) === 2) ? 2 : 1;
  merged.occupiedTower = Number(merged.occupiedTower || 1) >= 2 && merged.ascensionTier >= 1 ? 2 : 1;
  if (!merged.occupiedZoneFloor && merged.dominatedFloor > 0) {
    merged.occupiedZoneFloor = Math.min(100, Math.max(10, Math.floor(merged.dominatedFloor / 10) * 10 || 10));
    merged.occupiedSinceAt = merged.occupiedSinceAt || merged.lastIncomeClaimAt || Date.now();
  }
  merged.occupiedZoneFloor = Math.max(0, Math.min(MAX_TOWER_DOM_FLOOR, Number(merged.occupiedZoneFloor || 0)));
  merged.occupiedSinceAt = Number(merged.occupiedSinceAt || 0);
  merged.tower1Cleared100 = !!(merged.tower1Cleared100 || merged.ascensionTier > 0 || (merged.beatenRivals?.t1_100 || 0) > 0);
  merged.ascensionMind = ASCENSION_MINDS[merged.ascensionMind] ? merged.ascensionMind : 'mind_sword';
  if (!Array.isArray(merged.hallOfFame)) merged.hallOfFame = [];

  // v8.0 Weapon Individual Masteries + Scrolls + Clean Legacy Revenge Queue
  merged.scrolls = Math.max(0, Number(parsed?.scrolls ?? 2));
  merged.charmShards = Math.max(0, Number(parsed?.charmShards ?? 0));
  merged.tickets = Math.max(0, Math.floor(Number(parsed?.tickets ?? BETA_TICKET_STARTER_GRANT)));
  merged.ticketShards = Math.max(0, Math.floor(Number(parsed?.ticketShards ?? 0)));
  merged.patronSpentKrw = Math.max(0, Math.floor(Number(parsed?.patronSpentKrw ?? 0)));
  merged.iapFirstBought = (parsed?.iapFirstBought && typeof parsed.iapFirstBought === 'object') ? { ...parsed.iapFirstBought } : {};
  merged.climbPassOwned = !!parsed?.climbPassOwned;
  merged.climbPassClaimed = (parsed?.climbPassClaimed && typeof parsed.climbPassClaimed === 'object') ? { ...parsed.climbPassClaimed } : {};
  const rawBm = (parsed?.blackMarket && typeof parsed.blackMarket === 'object') ? parsed.blackMarket : {};
  const maxBmRef = BLACK_MARKET_MAX_REFRESH + (getPatronBonus(merged.patronSpentKrw).freeBmRefresh || 0);
  merged.blackMarket = {
    cycleKey: typeof rawBm.cycleKey === 'string' ? rawBm.cycleKey : '',
    refreshCount: Math.max(0, Math.min(maxBmRef, Math.floor(Number(rawBm.refreshCount || 0)))),
    adRefreshCount: Math.max(0, Math.min(20, Math.floor(Number(rawBm.adRefreshCount || 0)))),
    bought: (rawBm.bought && typeof rawBm.bought === 'object') ? { ...rawBm.bought } : {},
  };
  merged.hammerLv = Math.max(1, Math.min(HAMMER_TIERS.length, Math.floor(Number(parsed?.hammerLv || 1))));
  merged.anvilLv = Math.max(1, Math.min(ANVIL_TIERS.length, Math.floor(Number(parsed?.anvilLv || 1))));
  merged.dungeonKeys = Math.max(0, Number(parsed?.dungeonKeys ?? DAILY_DUNGEON_KEY_CAP));
  const rawFree = parsed?.dungeonDailyFree;
  merged.dungeonDailyFree = {
    scrolls: Math.max(0, Math.min(DAILY_DUNGEON_FREE_PER_ID, Number(rawFree?.scrolls ?? DAILY_DUNGEON_FREE_PER_ID))),
    charm: Math.max(0, Math.min(DAILY_DUNGEON_FREE_PER_ID, Number(rawFree?.charm ?? DAILY_DUNGEON_FREE_PER_ID))),
    gold: Math.max(0, Math.min(DAILY_DUNGEON_FREE_PER_ID, Number(rawFree?.gold ?? DAILY_DUNGEON_FREE_PER_ID))),
  };
  merged.dailyResetDay = typeof parsed?.dailyResetDay === 'string' ? parsed.dailyResetDay : '';
  merged.dailyRankerWins = Math.max(0, Number(parsed?.dailyRankerWins ?? 0));
  merged.dailyRankClaimed = !!parsed?.dailyRankClaimed;
  const rawDbs = (parsed?.dungeonBestStage && typeof parsed.dungeonBestStage === 'object') ? parsed.dungeonBestStage : {};
  merged.dungeonBestStage = {
    scrolls: Math.max(0, Math.min(10, Number(rawDbs.scrolls || 0))),
    charm: Math.max(0, Math.min(10, Number(rawDbs.charm || 0))),
    gold: Math.max(0, Math.min(10, Number(rawDbs.gold || 0))),
  };
  const validWIds = new Set(merged.weapons.map(w => w.id));
  merged.dispatches = Array.isArray(parsed?.dispatches)
    ? parsed.dispatches.filter(d => d && d.id && validWIds.has(d.weaponId) && d.weaponId !== merged.equippedId && DISPATCH_TIERS[d.tierId]).slice(0, MAX_DISPATCH_SLOTS)
    : [];
  const rawDqp = (parsed?.dailyQuestProg && typeof parsed.dailyQuestProg === 'object') ? parsed.dailyQuestProg : {};
  merged.dailyQuestProg = {
    dq_enhance: Math.max(0, Number(rawDqp.dq_enhance || 0)),
    dq_ranker: Math.max(0, Number(rawDqp.dq_ranker || 0)),
    dq_dungeon: Math.max(0, Number(rawDqp.dq_dungeon || 0)),
    dq_dispatch: Math.max(0, Number(rawDqp.dq_dispatch || 0)),
  };
  merged.dailyQuestClaimed = (parsed?.dailyQuestClaimed && typeof parsed.dailyQuestClaimed === 'object') ? { ...parsed.dailyQuestClaimed } : {};
  merged.dailyAllClearClaimed = !!parsed?.dailyAllClearClaimed;
  merged.claimedAchievements = (parsed?.claimedAchievements && typeof parsed.claimedAchievements === 'object') ? { ...parsed.claimedAchievements } : {};
  merged.dailyAdClaims = Math.max(0, Number(parsed?.dailyAdClaims || 0));
  merged.dailyOffline2xAds = Math.max(0, Math.floor(Number(parsed?.dailyOffline2xAds || 0)));
  merged.dailyBmAdRefreshes = Math.max(0, Math.floor(Number(parsed?.dailyBmAdRefreshes || 0)));
  merged.purchasedPacks = Array.isArray(parsed?.purchasedPacks) ? [...new Set(parsed.purchasedPacks)] : [];
  merged.adFreeOwned = !!(parsed?.adFreeOwned || merged.purchasedPacks.includes('ticket_adfree_4') || merged.purchasedPacks.includes(FAIR_SUPPORT_PACK.id));
  merged.adFree = !!OPEN_BETA_FREE_AD || merged.adFreeOwned;
  if (merged.purchasedPacks.includes('ticket_climb_pass_7')) merged.climbPassOwned = true;
  merged.version = 10;
  merged.seasonId = CURRENT_SEASON_ID;
  merged.season1Record = (parsed?.season1Record && typeof parsed.season1Record === 'object') ? { ...parsed.season1Record } : null;
  merged.season2GiftClaimed = !!parsed?.season2GiftClaimed;
  merged.season2VeteranTopupDone = !!parsed?.season2VeteranTopupDone;
  merged.season2NoticeSeen = !!parsed?.season2NoticeSeen;
  merged.myRefCode = (typeof parsed?.myRefCode === 'string' && /^DAL-[A-Z0-9]{4,8}$/.test(parsed.myRefCode))
    ? parsed.myRefCode
    : _generateRefCode(`${parsed?.createdAt || Date.now()}_${parsed?.avatarName || 'hero'}`);
  merged.referredByCode = typeof parsed?.referredByCode === 'string' ? parsed.referredByCode.trim().toUpperCase().slice(0, 16) : '';
  merged.referralInvitesCount = Math.max(0, Math.min(REFERRAL_REWARDS.maxInvites, Math.floor(Number(parsed?.referralInvitesCount || 0))));
  const curWk = getKstWeekKey();
  merged.weeklyGovWeekKey = typeof parsed?.weeklyGovWeekKey === 'string' && parsed.weeklyGovWeekKey ? parsed.weeklyGovWeekKey : curWk;
  merged.weeklyGovHoldMins = Math.max(0, Number(parsed?.weeklyGovHoldMins || 0));
  merged.weeklyGovPeakTower = Math.max(1, Math.min(2, Number(parsed?.weeklyGovPeakTower || 1)));
  merged.weeklyGovPeakFloor = Math.max(0, Math.min(MAX_TOWER_DOM_FLOOR, Number(parsed?.weeklyGovPeakFloor || 0)));
  merged.weeklyGovClaimedWeek = typeof parsed?.weeklyGovClaimedWeek === 'string' ? parsed.weeklyGovClaimedWeek : '';

  merged.pioneerTier = typeof parsed?.pioneerTier === 'string' ? parsed.pioneerTier : 'none';
  merged.pioneerClaimed = !!parsed?.pioneerClaimed;
  merged.accountLinkedRewardClaimed = !!parsed?.accountLinkedRewardClaimed;
  merged.claimedCoupons = Array.isArray(parsed?.claimedCoupons)
    ? [...new Set(parsed.claimedCoupons.map(c => String(c || '').trim().toUpperCase()).filter(Boolean))].slice(-30)
    : [];
  merged.lastSeenNoticeVer = typeof parsed?.lastSeenNoticeVer === 'string' ? parsed.lastSeenNoticeVer : '';
  merged.lastSeenPatchVer = typeof parsed?.lastSeenPatchVer === 'string'
    ? parsed.lastSeenPatchVer
    : (parsed?.pickedStarter ? '' : (LAUNCH_PATCH_NOTES[0]?.ver || ''));
  merged.seenQuickGuide = parsed?.seenQuickGuide === true || (parsed?.seenQuickGuide === undefined && !!merged.pickedStarter);
  ensureDailyReset(merged);
  const rawM = (parsed?.weaponMasteries && typeof parsed.weaponMasteries === 'object') ? parsed.weaponMasteries : {};
  const nextM = {};
  for (const cls of WEAPON_ORDER) {
    const tree = WEAPON_MARTIAL_TREES[cls] || WEAPON_MARTIAL_TREES.hwando;
    const prev = rawM[cls] || {};
    const lv = Math.max(1, Math.min(MAX_WEAPON_MASTERY_LV, Number(prev.lv || 1)));
    const xp = Math.max(0, Number(prev.xp || 0));
    const hyeongStar = Math.max(1, Math.min(MAX_MARTIAL_STAR, Math.floor(Number(prev.hyeongStar || 1))));
    const order = normalizeBoardForWeapon(prev.order, cls);
    const ext = prev.extremeId && WEAPON_EXTREMES[prev.extremeId]?.weaponCls === cls ? prev.extremeId : null;
    nextM[cls] = { lv, xp, hyeongStar, order, extremeId: ext };
  }
  merged.weaponMasteries = nextM;

  if (!Array.isArray(merged.defenseLogs)) merged.defenseLogs = [];
  merged.defenseLogs = merged.defenseLogs.slice(0, 10);
  // v8.0 Legacy Cleanup: clear old tower raid/revenge alerts permanently
  merged.revengeQueue = [];

  merged.defenseWins = Math.max(0, Number(merged.defenseWins || 0));
  merged.defenseStreak = Math.max(0, Number(merged.defenseStreak || 0));

  // v9.23.0 Normalize Joseon Simbeop (心法) & Weapon Hyeong Stars (形 1★~5★)
  const rawSb = (parsed.simbeop && typeof parsed.simbeop === 'object') ? parsed.simbeop : {};
  const sbStars = {};
  for (const sid of SIMBEOP_ORDER) {
    sbStars[sid] = Math.max(1, Math.min(MAX_MARTIAL_STAR, Math.floor(Number(rawSb.stars?.[sid] || 1))));
  }
  merged.simbeop = {
    active: SIMBEOP_DEFS[rawSb.active] ? rawSb.active : 'yusu',
    stars: sbStars,
  };
  if (merged.cfg && typeof merged.cfg.duelAutoUlt !== 'boolean') {
    merged.cfg.duelAutoUlt = true;
  }

  // Remove deprecated fields cleanly
  delete merged.decks;
  delete merged.editingDeck;
  delete merged.stance;
  delete merged.stanceByCls;
  delete merged.subId;
  return merged;
}

function _migrateLegacyS1ToS2(parsed) {
  const prevWeapons = Array.isArray(parsed?.weapons) ? parsed.weapons : [];
  const topW = prevWeapons.reduce((m, w) => Math.max(m, Number(w?.lv || 0)), 0);
  const maxLv = Math.max(Number(parsed?.maxEnhanceEver || 0), topW);
  const bestFloor = Math.max(0, Number(parsed?.bestFloor || 0));
  const wasActive = !!(parsed?.pickedStarter || maxLv > 0 || bestFloor > 0);
  const fresh = createInitialState('hwando');
  if (typeof parsed?.avatarName === 'string' && parsed.avatarName.trim()) {
    fresh.avatarName = parsed.avatarName.trim().slice(0, 12);
  }
  if (typeof parsed?.avatarTheme === 'string' && parsed.avatarTheme) {
    fresh.avatarTheme = parsed.avatarTheme;
  }
  if (parsed?.cfg && typeof parsed.cfg === 'object') {
    fresh.cfg = { ...fresh.cfg, ...parsed.cfg };
  }
  fresh.adFreeOwned = !!parsed?.adFreeOwned;
  fresh.adFree = !!OPEN_BETA_FREE_AD || fresh.adFreeOwned;
  fresh.patronSpentKrw = Math.max(0, Math.floor(Number(parsed?.patronSpentKrw || 0)));
  fresh.accountLinkedRewardClaimed = !!parsed?.accountLinkedRewardClaimed;
  if (wasActive) {
    fresh.season1Record = {
      wasVeteran: true,
      nick: fresh.avatarName,
      maxLv,
      bestFloor,
      migratedAt: Date.now(),
    };
    fresh.pioneerTier = 'pioneer_s1';
  }
  fresh.savedAt = 0;
  return fresh;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.weapons) && parsed.weapons.length > 0) {
        return normalizeState(parsed);
      }
    }
    const legacyRaw = localStorage.getItem(LEGACY_S1_SAVE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (legacyParsed && Array.isArray(legacyParsed.weapons) && legacyParsed.weapons.length > 0) {
        const s2 = _migrateLegacyS1ToS2(legacyParsed);
        saveState(s2, true);
        return s2;
      }
    }
    return createInitialState('hwando');
  } catch {
    return createInitialState('hwando');
  }
}

let _saveLocked = false;

export function saveState(state, preserveSavedAt = false) {
  if (_saveLocked) return;
  try {
    if (!preserveSavedAt && state && typeof state === 'object') {
      state.savedAt = Date.now();
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* ignore quota */ }
}

export function clearLocalSave() {
  _saveLocked = true;
  try {
    localStorage.removeItem(SAVE_KEY);
    const killKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('moonlight_forge_') || k.startsWith('shard_tower_'))) killKeys.push(k);
    }
    for (const k of killKeys) localStorage.removeItem(k);
  } catch { /* ignore */ }
  try {
    sessionStorage.clear();
  } catch { /* ignore */ }
}

// =========================================================================
// UNIFIED SINGLE-AVATAR HELPERS (1:1 Tower · Auto-Hunt · Async Defense!)
// =========================================================================
export function getEquippedWeapon(state) {
  let w = state.weapons?.find(x => x.id === state.equippedId);
  if (!w && state.weapons?.length) {
    w = state.weapons[0];
    state.equippedId = w.id;
  }
  return w || null;
}

export function getForgeWeapon(state) {
  return state.weapons?.find(w => w.id === state.forgeTargetId) || getEquippedWeapon(state);
}

export function getActiveArmor(state, clsFallback = null) {
  const eq = getEquippedWeapon(state);
  return getValidArmor(state.armor, clsFallback || eq?.cls || 'hwando');
}

export function getActiveEnchant(state) {
  const unlocked = Array.isArray(state.unlockedEnchants) ? state.unlockedEnchants : ['gale'];
  const id = unlocked.includes(state.enchant) ? state.enchant : 'gale';
  return getValidEnchant(id);
}

export function isEnchantUnlocked(state, enchantId) {
  const enc = getValidEnchant(enchantId);
  if ((enc.unlockGold || 0) <= 0) return true;
  return Array.isArray(state.unlockedEnchants) && state.unlockedEnchants.includes(enc.id);
}

export function setAvatarEnchant(state, enchantId) {
  const enc = getValidEnchant(enchantId);
  if (!isEnchantUnlocked(state, enc.id)) return null;
  state.enchant = enc.id;
  return enc;
}

export function unlockAvatarEnchant(state, enchantId) {
  const enc = getValidEnchant(enchantId);
  if (isEnchantUnlocked(state, enc.id)) {
    state.enchant = enc.id;
    return { ok: true, already: true, enchant: enc };
  }
  const cost = enc.unlockGold || 0;
  if ((state.gold || 0) < cost) return { ok: false, reason: 'no_gold', need: cost, enchant: enc };
  state.gold -= cost;
  if (!Array.isArray(state.unlockedEnchants)) state.unlockedEnchants = ['gale'];
  if (!state.unlockedEnchants.includes(enc.id)) state.unlockedEnchants.push(enc.id);
  state.enchant = enc.id;
  return { ok: true, already: false, spent: cost, enchant: enc };
}

export function getActiveOffhand(state, cls = null) {
  const targetCls = cls || getEquippedWeapon(state)?.cls || 'hwando';
  const saved = state.offhandByCls?.[targetCls];
  return getValidOffhand(targetCls, saved);
}

export function syncBossUnlockedTomes(state) {
  const bf = Math.max(0, Number(state?.bestFloor || 0));
  const prevUnlocked = new Set(Array.isArray(state?.unlockedTalismans) ? state.unlockedTalismans : []);
  const prevBoardLen = Array.isArray(state?.rules?.board) ? state.rules.board.length : 1;
  const targetTomes = getBossUnlockedTomes(bf);
  const newlyUnlocked = targetTomes.filter(id => !prevUnlocked.has(id));
  const merged = new Set([...prevUnlocked].filter(id => !!TALISMANS[id]));
  for (const id of targetTomes) merged.add(id);
  state.unlockedTalismans = TALISMANS ? targetTomes.length ? [...merged] : [] : [];
  const cap = getUnlockedMartialSlots(bf);
  if (!state.rules) state.rules = normalizeRules();
  state.rules.board = normalizeBoard(state.rules.board, merged, cap);
  return { newlyUnlocked, newSlotCount: cap, slotExpanded: cap > prevBoardLen };
}

export function getWeaponMastery(state, cls = null) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  if (!state.weaponMasteries || typeof state.weaponMasteries !== 'object') {
    state.weaponMasteries = _makeDefaultWeaponMasteries();
  }
  const tree = WEAPON_MARTIAL_TREES[c] || WEAPON_MARTIAL_TREES.hwando;
  if (!state.weaponMasteries[c]) {
    state.weaponMasteries[c] = { lv: 1, xp: 0, hyeongStar: 1, order: [...tree.basics], extremeId: null };
  }
  const m = state.weaponMasteries[c];
  m.lv = Math.max(1, Math.min(MAX_WEAPON_MASTERY_LV, Number(m.lv || 1)));
  m.xp = Math.max(0, Number(m.xp || 0));
  if (m.hyeongStar == null || isNaN(Number(m.hyeongStar))) {
    // Seamless heritage credit for existing players who already trained weapon mastery
    m.hyeongStar = m.lv >= 20 ? 3 : (m.lv >= 10 ? 2 : 1);
  }
  m.hyeongStar = Math.max(1, Math.min(MAX_MARTIAL_STAR, Math.floor(Number(m.hyeongStar || 1))));
  m.order = normalizeBoardForWeapon(m.order, c);
  if (m.extremeId && WEAPON_EXTREMES[m.extremeId]?.weaponCls !== c) m.extremeId = null;
  return m;
}

export function getSimbeopState(state) {
  if (!state.simbeop || typeof state.simbeop !== 'object') {
    state.simbeop = _makeDefaultSimbeop();
  }
  if (!SIMBEOP_DEFS[state.simbeop.active]) state.simbeop.active = 'yusu';
  if (!state.simbeop.stars || typeof state.simbeop.stars !== 'object') {
    state.simbeop.stars = { yusu: 1, geumgang: 1, pokpung: 1 };
  }
  for (const sid of SIMBEOP_ORDER) {
    state.simbeop.stars[sid] = Math.max(1, Math.min(MAX_MARTIAL_STAR, Math.floor(Number(state.simbeop.stars[sid] || 1))));
  }
  const activeId = state.simbeop.active;
  return {
    activeId,
    activeStar: state.simbeop.stars[activeId] || 1,
    stars: state.simbeop.stars,
    info: getSimbeopStats(activeId, state.simbeop.stars[activeId] || 1),
  };
}

export function isSimbeopUnlocked(state, simbeopId) {
  const def = SIMBEOP_DEFS[simbeopId];
  if (!def) return false;
  const req = Number(SIMBEOP_UNLOCK_FLOORS[simbeopId] ?? def.reqFloor ?? 0);
  if (req <= 0) return true;
  if (Number(state?.bestFloor || 0) >= req) return true;
  if (Number(state?.simbeop?.stars?.[simbeopId] || 1) >= 2) return true;
  if (state?.simbeop?.active === simbeopId) return true;
  return false;
}

export function setActiveSimbeop(state, simbeopId) {
  if (!SIMBEOP_DEFS[simbeopId]) return { ok: false, reason: 'invalid' };
  if (!isSimbeopUnlocked(state, simbeopId)) {
    const reqFloor = Number(SIMBEOP_UNLOCK_FLOORS[simbeopId] ?? SIMBEOP_DEFS[simbeopId]?.reqFloor ?? 10);
    return { ok: false, reason: 'locked_floor', reqFloor };
  }
  const sb = getSimbeopState(state);
  const already = sb.activeId === simbeopId;
  state.simbeop.active = simbeopId;
  return { ok: true, already, info: getSimbeopStats(simbeopId, state.simbeop.stars[simbeopId] || 1) };
}

export function upgradeSimbeopStar(state, simbeopId = null) {
  const sb = getSimbeopState(state);
  const id = SIMBEOP_DEFS[simbeopId] ? simbeopId : sb.activeId;
  if (!isSimbeopUnlocked(state, id)) {
    const reqFloor = Number(SIMBEOP_UNLOCK_FLOORS[id] ?? SIMBEOP_DEFS[id]?.reqFloor ?? 10);
    return { ok: false, reason: 'locked_floor', reqFloor };
  }
  const cur = sb.stars[id] || 1;
  if (cur >= MAX_MARTIAL_STAR) return { ok: false, reason: 'max_star', star: cur };
  const cost = calcMartialStarUpgradeCost(cur);
  if (cost.reqFloor && Number(state?.bestFloor || 0) < cost.reqFloor) {
    return { ok: false, reason: 'locked_floor', reqFloor: cost.reqFloor, need: cost };
  }
  if ((state.scrolls || 0) < cost.scrolls) return { ok: false, reason: 'no_scrolls', need: cost };
  if ((state.gold || 0) < cost.gold) return { ok: false, reason: 'no_gold', need: cost };
  state.scrolls -= cost.scrolls;
  state.gold -= cost.gold;
  state.simbeop.stars[id] = cur + 1;
  state.simbeop.active = id;
  return { ok: true, id, newStar: cur + 1, spent: cost, info: getSimbeopStats(id, cur + 1) };
}

export function upgradeWeaponHyeongStar(state, cls = null) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  const m = getWeaponMastery(state, c);
  const cur = m.hyeongStar || 1;
  if (cur >= MAX_MARTIAL_STAR) return { ok: false, reason: 'max_star', star: cur };
  const cost = calcMartialStarUpgradeCost(cur);
  if (cost.reqFloor && Number(state?.bestFloor || 0) < cost.reqFloor) {
    return { ok: false, reason: 'locked_floor', reqFloor: cost.reqFloor, need: cost };
  }
  if ((state.scrolls || 0) < cost.scrolls) return { ok: false, reason: 'no_scrolls', need: cost };
  if ((state.gold || 0) < cost.gold) return { ok: false, reason: 'no_gold', need: cost };
  state.scrolls -= cost.scrolls;
  state.gold -= cost.gold;
  m.hyeongStar = cur + 1;
  return { ok: true, cls: c, newStar: m.hyeongStar, spent: cost, info: getHyeongStats(c, m.hyeongStar) };
}

export function grantWeaponMasteryXp(state, cls = null, xpGain = 0) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  const m = getWeaponMastery(state, c);
  const add = Math.max(0, Math.round(Number(xpGain || 0)));
  if (m.lv >= MAX_WEAPON_MASTERY_LV) { m.xp = 0; return { leveledUp: false, newLv: m.lv, xpGain: 0, cappedByFloor: 0 }; }
  const realm = getMasteryRealmCap(state?.bestFloor || 0);
  const capLv = Math.max(m.lv, realm.maxLv);
  if (add > 0) m.xp += add;
  let leveledUp = false;
  while (m.lv < capLv && m.lv < MAX_WEAPON_MASTERY_LV) {
    const need = calcMasteryXpNeeded(m.lv);
    if (m.xp < need) break;
    m.xp -= need;
    m.lv += 1;
    leveledUp = true;
  }
  let cappedByFloor = 0;
  if (m.lv >= MAX_WEAPON_MASTERY_LV) {
    m.xp = 0;
  } else if (m.lv >= capLv) {
    const capNeed = calcMasteryXpNeeded(m.lv);
    if (m.xp > capNeed) m.xp = capNeed;
    if (realm.nextReqFloor) cappedByFloor = realm.nextReqFloor;
  }
  return { leveledUp, newLv: m.lv, xpGain: add, cls: c, cappedByFloor };
}

export function upgradeWeaponMastery(state, cls = null) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  const m = getWeaponMastery(state, c);
  if (m.lv >= MAX_WEAPON_MASTERY_LV) return { ok: false, reason: 'max_level', newLv: m.lv };
  const realm = getMasteryRealmCap(state?.bestFloor || 0);
  const capLv = Math.max(m.lv, realm.maxLv);
  const needNow = calcMasteryXpNeeded(m.lv);
  if (m.lv >= capLv && m.xp >= needNow && realm.nextReqFloor) {
    return { ok: false, reason: 'locked_floor', reqFloor: realm.nextReqFloor, capLv };
  }
  const cost = calcMasteryUpgradeCost(m.lv);
  if ((state.scrolls || 0) < cost.scrolls) return { ok: false, reason: 'no_scrolls', need: cost };
  if (cost.gold > 0 && (state.gold || 0) < cost.gold) return { ok: false, reason: 'no_gold', need: cost };
  state.scrolls -= cost.scrolls;
  if (cost.gold > 0) state.gold -= cost.gold;
  const g = grantWeaponMasteryXp(state, c, cost.xpGain);
  return {
    ok: true,
    cls: c,
    newLv: m.lv,
    leveledUp: g.leveledUp,
    xpGain: cost.xpGain,
    xp: m.xp,
    needXp: calcMasteryXpNeeded(m.lv),
    cappedByFloor: g.cappedByFloor || 0,
    spent: cost,
  };
}

export function setWeaponExtreme(state, cls = null, extremeId = null) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  const m = getWeaponMastery(state, c);
  const ext = WEAPON_EXTREMES[extremeId];
  if (!ext || ext.weaponCls !== c) return { ok: false, reason: 'invalid_extreme' };
  if (!isExtremeUnlocked(m.lv, state?.bestFloor || 0)) return { ok: false, reason: 'locked' };
  if (m.extremeId === ext.id) return { ok: true, already: true, cost: 0, extreme: ext };
  const cost = m.extremeId ? EXTREME_SWITCH_GOLD : 0;
  if (cost > 0 && (state.gold || 0) < cost) return { ok: false, reason: 'no_gold', need: cost };
  if (cost > 0) state.gold -= cost;
  m.extremeId = ext.id;
  return { ok: true, already: false, cost, extreme: ext };
}

export function setWeaponSkillOrder(state, cls = null, newOrder = []) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  const m = getWeaponMastery(state, c);
  m.order = normalizeBoardForWeapon(newOrder, c);
  if (!state.rules) state.rules = normalizeRules();
  if ((getEquippedWeapon(state)?.cls || 'hwando') === c) {
    state.rules.board = [...m.order];
  }
  return m.order;
}

export function swapWeaponSkillSlots(state, cls = null, idxA = 0, idxB = 1) {
  const c = WEAPON_CLASSES[cls] ? cls : (getEquippedWeapon(state)?.cls || 'hwando');
  const m = getWeaponMastery(state, c);
  const b = [...m.order];
  if (idxA < 0 || idxA >= b.length || idxB < 0 || idxB >= b.length || idxA === idxB) return b;
  const tmp = b[idxA];
  b[idxA] = b[idxB];
  b[idxB] = tmp;
  return setWeaponSkillOrder(state, c, b);
}

export function getActiveBoard(state) {
  const c = getEquippedWeapon(state)?.cls || 'hwando';
  const order = getWeaponMastery(state, c).order;
  if (!state.rules) state.rules = normalizeRules();
  state.rules.board = [...order];
  return order;
}

export function isTalismanUnlocked(state, id) {
  const t = TALISMANS[id];
  if (!t) return false;
  if (BASIC_TOME_ORDER.includes(id) || t.isBasic) return true;
  if ((state?.bestFloor || 0) >= (t.bossFloor || 999)) return true;
  return Array.isArray(state?.unlockedTalismans) && state.unlockedTalismans.includes(t.id);
}

export function setOccupiedThrone(state, tower = 1, zoneFloor = 10, nowMs = Date.now()) {
  const tw = Number(tower || 1) >= 2 ? 2 : 1;
  const fl = Math.max(10, Math.min(MAX_TOWER_DOM_FLOOR, Math.ceil(Number(zoneFloor || 10) / 10) * 10));
  const changed = state.occupiedTower !== tw || state.occupiedZoneFloor !== fl;
  state.occupiedTower = tw;
  state.occupiedZoneFloor = fl;
  state.occupiedSinceAt = changed ? nowMs : (state.occupiedSinceAt || nowMs);
  if (tw === 1 && fl > (state.dominatedFloor || 0)) state.dominatedFloor = fl;
  if (tw === 1 && fl >= 100) state.tower1Cleared100 = true;
  return { tower: tw, zoneFloor: fl, changed };
}

export function getActiveHuntRegion(state) {
  return (Number(state?.activeHuntRegion) === 2 && Number(state?.bestFloor || 0) >= MAX_V1_FLOOR) ? 2 : 1;
}

export function getRegionBestFloor(state, region = 1) {
  return Number(region) === 2
    ? Math.max(0, Math.min(MAX_V1_FLOOR, Number(state?.bestFloor2 || 0)))
    : Math.max(0, Math.min(MAX_V1_FLOOR, Number(state?.bestFloor || 0)));
}

export function getRegionSelectedFloor(state, region = 1) {
  return Number(region) === 2
    ? Math.max(1, Math.min(MAX_V1_FLOOR, Number(state?.selectedFloor2 || 1)))
    : Math.max(1, Math.min(MAX_V1_FLOOR, Number(state?.selectedFloor || 1)));
}

export function setRegionFloorState(state, region = 1, { best = null, selected = null } = {}) {
  const r = Number(region) === 2 ? 2 : 1;
  if (best != null) {
    const bv = Math.max(0, Math.min(MAX_V1_FLOOR, Math.floor(Number(best))));
    if (r === 2) state.bestFloor2 = bv;
    else state.bestFloor = bv;
  }
  if (selected != null) {
    const sv = Math.max(1, Math.min(MAX_V1_FLOOR, Math.floor(Number(selected))));
    if (r === 2) state.selectedFloor2 = sv;
    else state.selectedFloor = sv;
  }
}

export function recordFloorClearTime(state, floor, elapsedSec = null, region = 1) {
  const fl = Math.max(1, Math.min(MAX_V1_FLOOR, Math.floor(Number(floor || 1))));
  const r = Number(region) === 2 ? 2 : 1;
  const recKey = r === 2 ? 'floorRecords2' : 'floorRecords';
  if (!state[recKey] || typeof state[recKey] !== 'object') state[recKey] = {};
  const prev = state[recKey][fl] && typeof state[recKey][fl] === 'object'
    ? state[recKey][fl]
    : null;
  const entry = prev ? { ...prev } : { bestSec: 0, claimed: false, firstAt: 0 };
  let isFirstClaim = false;
  let firstReward = null;
  if (!entry.claimed) {
    isFirstClaim = true;
    firstReward = calcFloorFirstRecordReward(fl, r);
    state.gold = (state.gold || 0) + (firstReward.gold || 0);
    state.stones = (state.stones || 0) + (firstReward.stones || 0);
    state.scrolls = (state.scrolls || 0) + (firstReward.scrolls || 0);
    state.charmShards = (state.charmShards || 0) + (firstReward.charmShards || 0);
    state.ticketShards = (state.ticketShards || 0) + (firstReward.ticketShards || 0);
    state.tickets = (state.tickets || 0) + (firstReward.tickets || 0);
    state.elixirs = (state.elixirs || 0) + (firstReward.elixirs || 0);
    entry.claimed = true;
    entry.firstAt = entry.firstAt || Date.now();
  }
  let sec = null;
  let isFirstTime = false;
  let isNewPb = false;
  let prevBestSec = 0;
  let pbGold = 0;
  if (elapsedSec != null && Number.isFinite(Number(elapsedSec)) && Number(elapsedSec) > 0) {
    sec = Math.max(0.1, Math.round(Number(elapsedSec) * 10) / 10);
    if (!entry.bestSec || entry.bestSec <= 0) {
      entry.bestSec = sec;
      isFirstTime = true;
    } else if (sec <= entry.bestSec - 0.3) {
      prevBestSec = entry.bestSec;
      entry.bestSec = sec;
      isNewPb = true;
      pbGold = Math.round(calcFloorClearGold(fl, 0, 0, r) * 0.15);
      state.stones = (state.stones || 0) + (r === 2 ? 2 : 1);
      state.gold = (state.gold || 0) + pbGold;
    }
  }
  state[recKey][fl] = entry;
  return {
    fl, region: r, sec, firstReward, isFirstClaim, isFirstTime, isNewPb,
    prevBestSec, pbGold, bestSec: entry.bestSec || 0,
  };
}

export function setAscensionMind(state, mindId) {
  const m = ASCENSION_MINDS[mindId] || ASCENSION_MINDS.mind_sword;
  state.ascensionMind = m.id;
  return m;
}

export function performSoftAscension(state, nowMs = Date.now()) {
  const curTier = Math.max(0, Math.floor(Number(state.ascensionTier || 0)));
  if (curTier >= MAX_ASCENSION_TIER) {
    return { ok: false, reason: 'max_ascension', reqFloor: 0 };
  }
  const reqFloor = getNextAscensionReqFloor(curTier);
  const canAscend = (Number(state.bestFloor || 0) >= reqFloor)
    || (curTier === 0 && !!(state.tower1Cleared100 || (state.occupiedTower === 1 && state.occupiedZoneFloor >= 100)));
  if (!canAscend) return { ok: false, reason: 'not_cleared_req', reqFloor };
  const w = getEquippedWeapon(state);
  const nextTier = curTier + 1;
  if (!Array.isArray(state.hallOfFame)) state.hallOfFame = [];
  state.hallOfFame.unshift({
    tier: nextTier,
    nick: state.avatarName || '기사단장',
    weaponName: w ? getWeaponDisplayName(w) : '성검',
    weaponCls: w?.cls || 'hwando',
    weaponLv: w?.lv || 0,
    board: [...getActiveBoard(state)],
    at: nowMs,
  });
  state.hallOfFame = state.hallOfFame.slice(0, 12);
  // Unlock next 100F Realm Ascension (+15% ATK/HP per 100F realm, max 10 tiers!)
  state.ascensionTier = nextTier;
  state.activeTower = 2;
  state.autoClimbWallFloor = 0;
  if (curTier === 0) {
    state.occupiedTower = 2;
    state.occupiedZoneFloor = 0;
    state.occupiedSinceAt = 0;
  }
  return { ok: true, tier: nextTier, bonusPct: nextTier * 15, nextReqFloor: getNextAscensionReqFloor(nextTier) };
}

export function unlockTalisman(state, id) {
  const t = TALISMANS[id];
  if (!t) return { ok: false, reason: 'invalid' };
  if (isTalismanUnlocked(state, t.id)) return { ok: true, already: true, talisman: t };
  return { ok: false, reason: 'boss_locked', bossFloor: t.bossFloor || 5, talisman: t };
}

export function setAvatarBoard(state, board) {
  const c = getEquippedWeapon(state)?.cls || 'hwando';
  return setWeaponSkillOrder(state, c, board);
}

export function swapBoardSlots(state, idxA, idxB) {
  const c = getEquippedWeapon(state)?.cls || 'hwando';
  return swapWeaponSkillSlots(state, c, idxA, idxB);
}

export function equipTalismanInSlot(state, slotIdx, talismanId) {
  if (!TALISMANS[talismanId] || !isTalismanUnlocked(state, talismanId)) return { ok: false, reason: 'locked' };
  const b = [...getActiveBoard(state)];
  if (b.length === 0) return { ok: false, reason: 'no_slots' };
  const targetIdx = Math.max(0, Math.min(b.length - 1, Number(slotIdx || 0)));
  const existingIdx = b.indexOf(talismanId);
  if (existingIdx >= 0) {
    if (existingIdx === targetIdx) return { ok: true, swapped: false, board: b, slotIdx: targetIdx };
    const prev = b[targetIdx];
    b[targetIdx] = talismanId;
    b[existingIdx] = prev;
    return { ok: true, swapped: true, board: setAvatarBoard(state, b), slotIdx: targetIdx };
  }
  b[targetIdx] = talismanId;
  return { ok: true, swapped: false, board: setAvatarBoard(state, b), slotIdx: targetIdx };
}

export function getAvatarLoadout(state) {
  const weapon = getEquippedWeapon(state);
  const cls = weapon?.cls || 'hwando';
  const armor = getActiveArmor(state, cls);
  const enchant = getActiveEnchant(state);
  const offhand = getActiveOffhand(state, cls);
  const mastery = getWeaponMastery(state, cls);
  const simbeop = getSimbeopState(state);
  const hyeong = getHyeongStats(cls, mastery.hyeongStar || 1);
  const rules = normalizeRules(state.rules);
  rules.board = [...mastery.order];
  state.armor = armor.id;
  state.enchant = enchant.id;
  state.rules = rules;
  return { weapon, armor, enchant, offhand, mastery, simbeop, hyeong, rules, board: rules.board };
}

export function equipWeapon(state, weaponId) {
  if (isWeaponDispatched(state, weaponId)) return null;
  const w = state.weapons?.find(x => x.id === weaponId);
  if (!w) return null;
  state.equippedId = w.id;
  state.forgeTargetId = w.id;
  return getAvatarLoadout(state);
}

export function setAvatarArmor(state, armorId) {
  const arm = getValidArmor(armorId);
  state.armor = arm.id;
  return arm;
}

export function setAvatarOffhand(state, offhandId, clsOverride = null) {
  const cls = clsOverride || getForgeWeapon(state)?.cls || getEquippedWeapon(state)?.cls || 'hwando';
  const valid = getValidOffhand(cls, offhandId);
  if (!state.offhandByCls) state.offhandByCls = { hwando: 'shield', dagger: 'dual' };
  if (cls === 'hwando' || cls === 'dagger') state.offhandByCls[cls] = valid.id;
  return valid;
}

export function setAvatarRules(state, newRules) {
  state.rules = normalizeRules(newRules);
  return state.rules;
}

export function isWeaponEquipped(state, weaponId) {
  return state.equippedId === weaponId;
}

export function getAvatarThemeColor(state) {
  const found = AVATAR_THEMES.find(t => t.id === state?.avatarTheme);
  return found ? found.col : '#2dd4bf';
}

export function getLiveBestWeapon(state, filterCls = null) {
  if (!state.weapons || state.weapons.length === 0) return null;
  const pool = filterCls ? state.weapons.filter(w => w.cls === filterCls) : state.weapons;
  if (!pool.length) return null;
  return [...pool].sort((a, b) => ((b.lv || 0) - (a.lv || 0)) || ((b.pureStars || 0) - (a.pureStars || 0)))[0];
}

export function getHeroKeyForWeapon(w, offhandId = null) {
  const cls = w?.cls || 'hwando';
  const lv = w?.lv || 0;
  if (cls === 'bow')    return 'hero_ranger';
  if (cls === 'dagger') return 'hero_sniper';
  if (cls === 'staff')  return lv >= 10 ? 'hero_star_emperor' : 'hero_sorcerer';
  if (cls === 'hwando') return offhandId === 'shield' ? 'hero_paladin' : (lv >= 10 ? 'hero_blade_dancer' : 'hero_base');
  return lv >= 10 ? 'hero_blade_dancer' : 'hero_berserker';
}

export function getActiveHeroKey(state) {
  const lo = getAvatarLoadout(state);
  return getHeroKeyForWeapon(lo.weapon, lo.offhand.id);
}

// =========================================================================
// v8.1 DAILY RESET · CHARM SYNTHESIS · SPARE WEAPON SOUL DISPATCH
// =========================================================================
export function getLocalDayKey(now = Date.now()) {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ensureDailyReset(state, now = Date.now()) {
  if (!state) return false;
  const today = getLocalDayKey(now);
  if (state.dailyResetDay === today) return false;
  state.dailyResetDay = today;
  state.dailyRankerWins = 0;
  state.dailyRankClaimed = false;
  state.dungeonKeys = Math.max(Number(state.dungeonKeys || 0), DAILY_DUNGEON_KEY_CAP);
  state.dungeonDailyFree = { scrolls: DAILY_DUNGEON_FREE_PER_ID, charm: DAILY_DUNGEON_FREE_PER_ID, gold: DAILY_DUNGEON_FREE_PER_ID };
  state.dailyQuestProg = { dq_enhance: 0, dq_ranker: 0, dq_dungeon: 0, dq_dispatch: 0 };
  state.dailyQuestClaimed = {};
  state.dailyAllClearClaimed = false;
  state.dailyAdClaims = 0;
  state.dailyOffline2xAds = 0;
  state.dailyBmAdRefreshes = 0;
  return true;
}

export function getDungeonFreeLeft(state, dungeonId) {
  const id = (dungeonId === 'charm' || dungeonId === 'gold') ? dungeonId : 'scrolls';
  if (!state) return 0;
  if (!state.dungeonDailyFree || typeof state.dungeonDailyFree !== 'object') {
    state.dungeonDailyFree = { scrolls: DAILY_DUNGEON_FREE_PER_ID, charm: DAILY_DUNGEON_FREE_PER_ID, gold: DAILY_DUNGEON_FREE_PER_ID };
  }
  return Math.max(0, Number(state.dungeonDailyFree[id] ?? 0));
}

export function consumeDungeonEntry(state, dungeonId) {
  const id = (dungeonId === 'charm' || dungeonId === 'gold') ? dungeonId : 'scrolls';
  const free = getDungeonFreeLeft(state, id);
  if (free >= 1) {
    state.dungeonDailyFree[id] = free - 1;
    return { ok: true, usedFree: true, freeLeft: state.dungeonDailyFree[id], keysLeft: Number(state.dungeonKeys || 0) };
  }
  const keys = Math.max(0, Number(state?.dungeonKeys || 0));
  if (keys >= 1) {
    state.dungeonKeys = keys - 1;
    return { ok: true, usedFree: false, freeLeft: 0, keysLeft: state.dungeonKeys };
  }
  return { ok: false, usedFree: false, freeLeft: 0, keysLeft: 0 };
}

export function craftCharmFromShards(state) {
  const have = Math.max(0, Number(state?.charmShards || 0));
  if (have < CHARM_SHARDS_PER_CHARM) {
    return { ok: false, reason: 'no_shards', need: CHARM_SHARDS_PER_CHARM, have };
  }
  state.charmShards = have - CHARM_SHARDS_PER_CHARM;
  state.elixirs = (state.elixirs || 0) + 1;
  return { ok: true, count: 1, elixirs: state.elixirs, charmShards: state.charmShards };
}

export function craftAllCharmsFromShards(state) {
  const have = Math.max(0, Number(state?.charmShards || 0));
  const count = Math.floor(have / CHARM_SHARDS_PER_CHARM);
  if (count < 1) {
    return { ok: false, reason: 'no_shards', need: CHARM_SHARDS_PER_CHARM, have, count: 0 };
  }
  state.charmShards = have - count * CHARM_SHARDS_PER_CHARM;
  state.elixirs = (state.elixirs || 0) + count;
  return { ok: true, count, elixirs: state.elixirs, charmShards: state.charmShards };
}

export function isWeaponDispatched(state, weaponId) {
  return Array.isArray(state?.dispatches) && state.dispatches.some(d => d.weaponId === weaponId);
}

export function startWeaponDispatch(state, weaponId, tierId = 'short', now = Date.now()) {
  const tier = DISPATCH_TIERS[tierId];
  if (!tier) return { ok: false, reason: 'invalid_tier' };
  if (!Array.isArray(state.dispatches)) state.dispatches = [];
  if (state.dispatches.length >= MAX_DISPATCH_SLOTS) return { ok: false, reason: 'slots_full' };
  if (state.equippedId === weaponId) return { ok: false, reason: 'equipped' };
  if (isWeaponDispatched(state, weaponId)) return { ok: false, reason: 'already_dispatched' };
  const w = state.weapons?.find(x => x.id === weaponId);
  if (!w) return { ok: false, reason: 'no_weapon' };
  const entry = {
    id: `disp_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    weaponId: w.id,
    weaponCls: w.cls,
    weaponLv: w.lv || 0,
    tierId: tier.id,
    startedAt: now,
    endsAt: now + tier.durSec * 1000,
  };
  state.dispatches.push(entry);
  state.dispatchCountEver = Math.max(Number(state.dispatchCountEver || 0), state.dispatches.length) + 1;
  if (state.forgeTargetId === w.id) state.forgeTargetId = state.equippedId;
  return { ok: true, dispatch: entry };
}

export function claimWeaponDispatch(state, dispatchId, now = Date.now()) {
  if (!Array.isArray(state.dispatches)) return { ok: false, reason: 'not_found' };
  const idx = state.dispatches.findIndex(d => d.id === dispatchId);
  if (idx < 0) return { ok: false, reason: 'not_found' };
  const d = state.dispatches[idx];
  if (now < d.endsAt) return { ok: false, reason: 'in_progress', remainMs: d.endsAt - now };
  state.dispatches.splice(idx, 1);
  const w = state.weapons?.find(x => x.id === d.weaponId);
  const cls = w?.cls || d.weaponCls || 'hwando';
  const lv = w ? (w.lv || 0) : (d.weaponLv || 0);
  const greatPct = calcDispatchGreatChance(d.tierId, lv);
  const isGreat = (Math.random() * 100) < greatPct;
  const reward = calcDispatchReward(d.tierId, lv, isGreat);
  state.gold = (state.gold || 0) + reward.gold;
  state.stones = (state.stones || 0) + reward.stones;
  state.scrolls = (state.scrolls || 0) + reward.scrolls;
  state.charmShards = (state.charmShards || 0) + reward.charmShards;
  if (reward.dungeonKeys > 0) state.dungeonKeys = (state.dungeonKeys || 0) + reward.dungeonKeys;
  const mRes = grantWeaponMasteryXp(state, cls, reward.masteryXp);
  return { ok: true, dispatch: d, cls, lv, reward, masteryRes: mRes };
}

// =========================================================================
// v8.2 DAILY QUESTS · ACHIEVEMENTS · FAIR REWARDED SUPPLY & 1,100 KRW AD-FREE
// =========================================================================
function _applyRewardBundle(state, rew) {
  if (!rew) return;
  if (rew.gold) state.gold = (state.gold || 0) + rew.gold;
  if (rew.stones) state.stones = (state.stones || 0) + rew.stones;
  if (rew.scrolls) state.scrolls = (state.scrolls || 0) + rew.scrolls;
  if (rew.charmShards) state.charmShards = (state.charmShards || 0) + rew.charmShards;
  if (rew.elixirs) state.elixirs = (state.elixirs || 0) + rew.elixirs;
  if (rew.dungeonKeys) state.dungeonKeys = (state.dungeonKeys || 0) + rew.dungeonKeys;
  if (rew.tickets) state.tickets = (state.tickets || 0) + rew.tickets;
  if (rew.ticketShards) state.ticketShards = (state.ticketShards || 0) + rew.ticketShards;
}

export function incrementDailyQuest(state, questId, delta = 1, now = Date.now()) {
  ensureDailyReset(state, now);
  if (!state.dailyQuestProg || typeof state.dailyQuestProg !== 'object') {
    state.dailyQuestProg = { dq_enhance: 0, dq_ranker: 0, dq_dungeon: 0, dq_dispatch: 0 };
  }
  state.dailyQuestProg[questId] = Math.max(0, Number(state.dailyQuestProg[questId] || 0) + Math.max(1, Number(delta || 1)));
  return state.dailyQuestProg[questId];
}

export function claimDailyQuest(state, questId, now = Date.now()) {
  ensureDailyReset(state, now);
  const q = DAILY_QUESTS.find(x => x.id === questId);
  if (!q) return { ok: false, reason: 'invalid' };
  if (!state.dailyQuestClaimed) state.dailyQuestClaimed = {};
  if (state.dailyQuestClaimed[q.id]) return { ok: false, reason: 'already_claimed' };
  const prog = Number(state.dailyQuestProg?.[q.id] || 0);
  if (prog < q.target) return { ok: false, reason: 'incomplete', prog, target: q.target };
  state.dailyQuestClaimed[q.id] = true;
  _applyRewardBundle(state, q.reward);
  return { ok: true, quest: q, reward: q.reward };
}

export function claimDailyAllClear(state, now = Date.now()) {
  ensureDailyReset(state, now);
  if (state.dailyAllClearClaimed) return { ok: false, reason: 'already_claimed' };
  const doneCount = DAILY_QUESTS.filter(q => Number(state.dailyQuestProg?.[q.id] || 0) >= q.target).length;
  if (doneCount < DAILY_QUESTS.length) return { ok: false, reason: 'incomplete', doneCount, total: DAILY_QUESTS.length };
  state.dailyAllClearClaimed = true;
  _applyRewardBundle(state, DAILY_ALL_CLEAR_REWARD);
  return { ok: true, reward: DAILY_ALL_CLEAR_REWARD };
}

export function getAchievementProgress(state, ach) {
  if (!state || !ach) return 0;
  if (ach.metric === 'maxEnhanceEver') {
    const maxW = (state.weapons || []).reduce((mx, w) => Math.max(mx, Number(w.lv || 0)), 0);
    return Math.max(Number(state.maxEnhanceEver || 0), maxW);
  }
  if (ach.metric === 'maxPureStars') {
    return (state.weapons || []).reduce((mx, w) => Math.max(mx, Number(w.pureStars || 0)), 0);
  }
  if (ach.metric === 'bestFloor') {
    return Math.max(0, Number(state.bestFloor || 0));
  }
  if (ach.metric === 'extremeCount') {
    const wm = state.weaponMasteries || {};
    return Object.values(wm).filter(m => !!(m && m.extremeId)).length;
  }
  return 0;
}

export function claimAchievement(state, achId) {
  const ach = ACHIEVEMENTS.find(x => x.id === achId);
  if (!ach) return { ok: false, reason: 'invalid' };
  if (!state.claimedAchievements) state.claimedAchievements = {};
  if (state.claimedAchievements[ach.id]) return { ok: false, reason: 'already_claimed' };
  const prog = getAchievementProgress(state, ach);
  if (prog < ach.target) return { ok: false, reason: 'incomplete', prog, target: ach.target };
  state.claimedAchievements[ach.id] = true;
  _applyRewardBundle(state, ach.reward);
  return { ok: true, ach, reward: ach.reward };
}

export function countClaimableQuestsAndAch(state, now = Date.now()) {
  ensureDailyReset(state, now);
  let count = 0;
  let dailyDone = 0;
  for (const q of DAILY_QUESTS) {
    const ok = Number(state.dailyQuestProg?.[q.id] || 0) >= q.target;
    if (ok) dailyDone += 1;
    if (ok && !state.dailyQuestClaimed?.[q.id]) count += 1;
  }
  if (dailyDone >= DAILY_QUESTS.length && !state.dailyAllClearClaimed) count += 1;
  for (const a of ACHIEVEMENTS) {
    if (!state.claimedAchievements?.[a.id] && getAchievementProgress(state, a) >= a.target) count += 1;
  }
  return count;
}

export function getOffline2xAdLeft(state, now = Date.now()) {
  ensureDailyReset(state, now);
  return Math.max(0, REWARDED_AD_OFFLINE_DAILY_CAP - Math.floor(Number(state?.dailyOffline2xAds || 0)));
}

export function recordOffline2xAdUse(state, now = Date.now()) {
  ensureDailyReset(state, now);
  const used = Math.floor(Number(state?.dailyOffline2xAds || 0));
  if (used >= REWARDED_AD_OFFLINE_DAILY_CAP) {
    return { ok: false, reason: 'cap_reached', used, cap: REWARDED_AD_OFFLINE_DAILY_CAP };
  }
  state.dailyOffline2xAds = used + 1;
  return {
    ok: true,
    used: state.dailyOffline2xAds,
    cap: REWARDED_AD_OFFLINE_DAILY_CAP,
    left: Math.max(0, REWARDED_AD_OFFLINE_DAILY_CAP - state.dailyOffline2xAds),
    instant: !!state.adFree,
  };
}

export function claimRewardedAdSupply(state, now = Date.now()) {
  ensureDailyReset(state, now);
  const used = Number(state.dailyAdClaims || 0);
  if (used >= REWARDED_AD_DAILY_CAP) return { ok: false, reason: 'cap_reached', used, cap: REWARDED_AD_DAILY_CAP };
  state.dailyAdClaims = used + 1;
  _applyRewardBundle(state, REWARDED_AD_REWARD);
  const fullBonus = (state.dailyAdClaims === REWARDED_AD_DAILY_CAP);
  if (fullBonus && REWARDED_AD_FULL_BONUS) {
    _applyRewardBundle(state, REWARDED_AD_FULL_BONUS);
  }
  return {
    ok: true,
    used: state.dailyAdClaims,
    cap: REWARDED_AD_DAILY_CAP,
    instant: !!state.adFree,
    reward: REWARDED_AD_REWARD,
    fullBonus,
    bonusReward: fullBonus ? REWARDED_AD_FULL_BONUS : null,
  };
}

export function upgradeForgeTool(state, kind) {
  const tiers = kind === 'hammer' ? HAMMER_TIERS : (kind === 'anvil' ? ANVIL_TIERS : null);
  if (!tiers || !state) return { ok: false, reason: 'invalid' };
  const key = kind === 'hammer' ? 'hammerLv' : 'anvilLv';
  const curLv = Math.max(1, Math.min(tiers.length, Math.floor(Number(state[key] || 1))));
  if (curLv >= tiers.length) return { ok: false, reason: 'max_level', curLv };
  const next = tiers[curLv]; // 0-indexed so tiers[curLv] is lv = curLv + 1
  const bestFl = Math.max(0, Number(state.bestFloor || 0));
  if (bestFl < next.reqFloor) return { ok: false, reason: 'floor_locked', reqFloor: next.reqFloor, bestFloor: bestFl, tier: next };
  if ((state.gold || 0) < next.gold) return { ok: false, reason: 'no_gold', needGold: next.gold, tier: next };
  if ((state.stones || 0) < next.stones) return { ok: false, reason: 'no_stones', needStones: next.stones, tier: next };
  state.gold -= next.gold;
  state.stones -= next.stones;
  state[key] = next.lv;
  return { ok: true, kind, prevLv: curLv, newLv: next.lv, tier: next };
}

export function craftGoldCatalystWeapon(state, recipeId, preferredCls = null) {
  const recipe = FORGE_CATALYST_RECIPES.find(r => r.id === recipeId);
  if (!recipe || !state) return { ok: false, reason: 'invalid' };
  if (!Array.isArray(state.weapons)) state.weapons = [];
  if (state.weapons.length >= 24) return { ok: false, reason: 'bag_full', cap: 24 };
  const bestFl = Math.max(0, Number(state.bestFloor || 0));
  if (bestFl < recipe.reqFloor) return { ok: false, reason: 'floor_locked', reqFloor: recipe.reqFloor, bestFloor: bestFl, recipe };
  if ((state.gold || 0) < recipe.gold) return { ok: false, reason: 'no_gold', needGold: recipe.gold, recipe };
  if ((state.stones || 0) < recipe.stones) return { ok: false, reason: 'no_stones', needStones: recipe.stones, recipe };
  state.gold -= recipe.gold;
  state.stones -= recipe.stones;
  const eqCls = getEquippedWeapon(state)?.cls || 'hwando';
  const cls = WEAPON_CLASSES[preferredCls] ? preferredCls : eqCls;
  const weapon = makeWeapon(cls, recipe.lv, 0);
  state.weapons.push(weapon);
  return { ok: true, recipe, weapon };
}

export function stokeForgeHearthWithGold(state) {
  if (!state) return { ok: false, reason: 'invalid' };
  const fw = getForgeWeapon(state);
  if (!fw || (fw.lv || 0) < 5) return { ok: false, reason: 'low_lv', reqLv: 5 };
  if ((state.forgeHeat || 0) >= 3) return { ok: false, reason: 'already_max' };
  const cost = calcRapidStokeCost(fw.lv, state.anvilLv || 1);
  if ((state.gold || 0) < cost) return { ok: false, reason: 'no_gold', need: cost, have: state.gold || 0 };
  state.gold -= cost;
  state.forgeHeat = 3;
  if (fw.lv >= 10 && (fw.divineLeft || 0) <= 0) {
    fw.divineGauge = Math.min(9, (fw.divineGauge || 0) + 2);
  }
  return { ok: true, cost, heat: 3, divineGauge: fw.divineGauge || 0 };
}

export function canUpgradeAnyForgeTool(state) {
  if (!state) return false;
  const bestFl = Math.max(0, Number(state.bestFloor || 0));
  const check = (tiers, cur) => {
    if (cur >= tiers.length) return false;
    const nxt = tiers[cur];
    return bestFl >= nxt.reqFloor && (state.gold || 0) >= nxt.gold && (state.stones || 0) >= nxt.stones;
  };
  return check(HAMMER_TIERS, Math.max(1, Number(state.hammerLv || 1)))
    || check(ANVIL_TIERS, Math.max(1, Number(state.anvilLv || 1)));
}

export function craftTicketFromShards(state) {
  const have = Math.max(0, Math.floor(Number(state?.ticketShards || 0)));
  if (have < TICKET_SHARDS_PER_TICKET) {
    return { ok: false, reason: 'not_enough_shards', have, need: TICKET_SHARDS_PER_TICKET };
  }
  state.ticketShards = have - TICKET_SHARDS_PER_TICKET;
  state.tickets = Math.max(0, Math.floor(Number(state.tickets || 0))) + 1;
  return { ok: true, tickets: state.tickets, ticketShards: state.ticketShards };
}

export function redeemTicketPack(state, packId) {
  const pack = BETA_TICKET_PACKS.find(p => p.id === packId);
  if (!pack) return { ok: false, reason: 'invalid' };
  if (!Array.isArray(state.purchasedPacks)) state.purchasedPacks = [];
  if (pack.oneTime) {
    if (pack.grantsAdFree && state.adFreeOwned) return { ok: false, reason: 'already_owned', pack };
    if (pack.grantsClimbPass && state.climbPassOwned) return { ok: false, reason: 'already_owned', pack };
    if (state.purchasedPacks.includes(pack.id)) return { ok: false, reason: 'already_owned', pack };
  }
  const have = Math.max(0, Math.floor(Number(state.tickets || 0)));
  if (have < pack.costTickets) return { ok: false, reason: 'no_tickets', need: pack.costTickets, have };
  state.tickets = have - pack.costTickets;
  if (pack.oneTime && !state.purchasedPacks.includes(pack.id)) state.purchasedPacks.push(pack.id);
  if (pack.grantsAdFree) {
    state.adFreeOwned = true;
    state.adFree = true;
  }
  if (pack.grantsClimbPass) {
    state.climbPassOwned = true;
  }
  _applyRewardBundle(state, pack.reward);
  return { ok: true, pack, reward: pack.reward, ticketsLeft: state.tickets };
}

export function applyVerifiedIapPurchase(state, tierId, serverRes) {
  if (!state || !serverRes?.ok) return { ok: false, reason: 'invalid_receipt' };
  const totalTickets = Math.max(0, Math.floor(Number(serverRes.total_tickets || 0)));
  const bonusTickets = Math.max(0, Math.floor(Number(serverRes.bonus_tickets || 0)));
  const priceKrw = Math.max(0, Math.floor(Number(serverRes.price_krw || 0)));
  const totalPatronKrw = Math.max(0, Math.floor(Number(serverRes.total_patron_krw || 0)));
  if (totalTickets <= 0) return { ok: false, reason: 'zero_tickets' };
  state.tickets = Math.max(0, Math.floor(Number(state.tickets || 0))) + totalTickets;
  state.patronSpentKrw = Math.max(Number(state.patronSpentKrw || 0) + priceKrw, totalPatronKrw);
  if (!state.iapFirstBought || typeof state.iapFirstBought !== 'object') state.iapFirstBought = {};
  const prodKey = serverRes.product_id || tierId;
  if (prodKey) state.iapFirstBought[prodKey] = true;
  return {
    ok: true,
    totalTickets,
    bonusTickets,
    isFirstPurchase: !!serverRes.is_first_purchase,
    ticketsNow: state.tickets,
    patronSpentKrw: state.patronSpentKrw,
  };
}

export function syncIapSummaryFromServer(state, summary) {
  if (!state || !summary?.ok) return false;
  let changed = false;
  const srvPatron = Math.max(0, Math.floor(Number(summary.total_patron_krw || 0)));
  if (srvPatron > Number(state.patronSpentKrw || 0)) {
    state.patronSpentKrw = srvPatron;
    changed = true;
  }
  if (Array.isArray(summary.bought_products) && summary.bought_products.length > 0) {
    if (!state.iapFirstBought || typeof state.iapFirstBought !== 'object') state.iapFirstBought = {};
    for (const pid of summary.bought_products) {
      if (pid && !state.iapFirstBought[pid]) {
        state.iapFirstBought[pid] = true;
        changed = true;
      }
    }
  }
  return changed;
}

export function claimClimbPassMilestone(state, floor) {
  if (!state || !state.climbPassOwned) return { ok: false, reason: 'not_owned' };
  const fl = Number(floor || 0);
  const m = CLIMB_PASS_MILESTONES.find(x => x.floor === fl);
  if (!m) return { ok: false, reason: 'invalid' };
  if (Number(state.bestFloor || 0) < m.floor) return { ok: false, reason: 'floor_locked', reqFloor: m.floor };
  if (!state.climbPassClaimed || typeof state.climbPassClaimed !== 'object') state.climbPassClaimed = {};
  if (state.climbPassClaimed[m.floor]) return { ok: false, reason: 'already_claimed' };
  state.climbPassClaimed[m.floor] = true;
  _applyRewardBundle(state, m.reward);
  return { ok: true, milestone: m, reward: m.reward };
}

export function countClaimableClimbPass(state) {
  if (!state || !state.climbPassOwned) return 0;
  const bf = Number(state.bestFloor || 0);
  return CLIMB_PASS_MILESTONES.filter(m => bf >= m.floor && !state.climbPassClaimed?.[m.floor]).length;
}

export function getBlackMarketView(state, now = Date.now()) {
  ensureDailyReset(state, now);
  const cyc = getBlackMarketCycleInfo(now);
  const patron = getPatronBonus(state?.patronSpentKrw || 0);
  if (!state.blackMarket || typeof state.blackMarket !== 'object') {
    state.blackMarket = { cycleKey: cyc.cycleKey, refreshCount: 0, adRefreshCount: 0, bought: {} };
  }
  if (state.blackMarket.cycleKey !== cyc.cycleKey) {
    state.blackMarket.cycleKey = cyc.cycleKey;
    state.blackMarket.refreshCount = 0;
    state.blackMarket.adRefreshCount = 0;
    state.blackMarket.bought = {};
  }
  const refCnt = Math.max(0, Math.floor(Number(state.blackMarket.refreshCount || 0)));
  const adRefCnt = Math.max(0, Math.floor(Number(state.blackMarket.adRefreshCount || 0)));
  const stock = buildBlackMarketStock(state.bestFloor || 1, cyc.cycleKey, refCnt + adRefCnt, patron.bmDiscPct || 0);
  const freeLeft = Math.max(0, (patron.freeBmRefresh || 0) - refCnt);
  const adUsedToday = Math.max(0, Math.floor(Number(state.dailyBmAdRefreshes || 0)));
  return {
    ...stock,
    remMs: cyc.remMs,
    refreshCount: refCnt,
    adRefreshCount: adRefCnt,
    adRefreshUsed: adUsedToday,
    adRefreshCap: REWARDED_AD_BM_DAILY_CAP,
    adRefreshLeft: Math.max(0, REWARDED_AD_BM_DAILY_CAP - adUsedToday),
    maxRefresh: BLACK_MARKET_MAX_REFRESH + (patron.freeBmRefresh || 0),
    effectiveRefreshCost: freeLeft > 0 ? 0 : stock.refreshGoldCost,
    bought: state.blackMarket.bought || {},
  };
}

export function buyBlackMarketItem(state, slotIdx, now = Date.now()) {
  const view = getBlackMarketView(state, now);
  const item = view.items.find(x => x.slot === Number(slotIdx));
  if (!item) return { ok: false, reason: 'invalid' };
  const buyKey = `${view.refreshIdx}_${item.slot}`;
  if (view.bought[buyKey]) return { ok: false, reason: 'sold_out', item };
  if ((state.gold || 0) < item.goldCost) return { ok: false, reason: 'no_gold', need: item.goldCost, have: state.gold || 0 };
  state.gold -= item.goldCost;
  state.blackMarket.bought[buyKey] = true;
  let craftedWeapon = null;
  if (item.kind === 'weapon') {
    craftedWeapon = makeWeapon(item.weaponCls, item.weaponLv, item.weaponPureStars || 0, null, 0, item.bmPerkId || null);
    if (!Array.isArray(state.weapons)) state.weapons = [];
    state.weapons.push(craftedWeapon);
  } else if (item.reward) {
    _applyRewardBundle(state, item.reward);
  }
  return { ok: true, item, craftedWeapon, reward: item.reward || null };
}

export function refreshBlackMarket(state, now = Date.now()) {
  const view = getBlackMarketView(state, now);
  if (view.refreshCount >= view.maxRefresh) {
    return { ok: false, reason: 'max_refresh', maxRefresh: view.maxRefresh };
  }
  const cost = view.effectiveRefreshCost;
  if ((state.gold || 0) < cost) {
    return { ok: false, reason: 'no_gold', need: cost, have: state.gold || 0 };
  }
  state.gold -= cost;
  state.blackMarket.refreshCount = view.refreshCount + 1;
  return { ok: true, refreshCount: state.blackMarket.refreshCount, cost };
}

export function refreshBlackMarketByAd(state, now = Date.now()) {
  ensureDailyReset(state, now);
  const view = getBlackMarketView(state, now);
  const used = Math.max(0, Math.floor(Number(state.dailyBmAdRefreshes || 0)));
  if (used >= REWARDED_AD_BM_DAILY_CAP) {
    return { ok: false, reason: 'cap_reached', used, cap: REWARDED_AD_BM_DAILY_CAP };
  }
  state.dailyBmAdRefreshes = used + 1;
  state.blackMarket.adRefreshCount = (view.adRefreshCount || 0) + 1;
  return {
    ok: true,
    used: state.dailyBmAdRefreshes,
    cap: REWARDED_AD_BM_DAILY_CAP,
    left: Math.max(0, REWARDED_AD_BM_DAILY_CAP - state.dailyBmAdRefreshes),
    adRefreshCount: state.blackMarket.adRefreshCount,
    instant: !!state.adFree,
  };
}

export function purchaseFairSupportPack(state) {
  if (!Array.isArray(state.purchasedPacks)) state.purchasedPacks = [];
  if (state.purchasedPacks.includes(FAIR_SUPPORT_PACK.id)) {
    state.adFree = true;
    return { ok: false, reason: 'already_owned', adFree: true };
  }
  state.purchasedPacks.push(FAIR_SUPPORT_PACK.id);
  state.adFree = true;
  _applyRewardBundle(state, FAIR_SUPPORT_PACK.reward);
  return { ok: true, adFree: true, pack: FAIR_SUPPORT_PACK, reward: FAIR_SUPPORT_PACK.reward };
}

// =========================================================================
// v9.3 🏅 PIONEER RANK REWARD · 🏆 DAILY RANK REWARD · ☁️ CLOUD BACKUP · 📋 MF83 SAVE CODE
// =========================================================================
export function claimPioneerReward(state) {
  if (!state) return { ok: false, reason: 'invalid' };
  const meta = getPioneerRewardMeta(state.pioneerTier);
  if (!meta) return { ok: false, reason: 'not_pioneer' };
  if (state.pioneerClaimed) return { ok: false, reason: 'already_claimed' };
  state.pioneerClaimed = true;
  _applyRewardBundle(state, meta.reward);
  return { ok: true, tier: meta.tier, title: meta.title, reward: meta.reward };
}

export function claimDailyRankReward(state, rank = 99, now = Date.now()) {
  if (!state) return { ok: false, reason: 'invalid' };
  ensureDailyReset(state, now);
  if (state.dailyRankClaimed) return { ok: false, reason: 'already_claimed' };
  const tier = getDailyRankReward(rank);
  state.dailyRankClaimed = true;
  _applyRewardBundle(state, tier.reward);
  return { ok: true, rank, tier, reward: tier.reward };
}

export function applyCouponReward(state, code, title, reward) {
  if (!state || !code || !reward || typeof reward !== 'object') return { ok: false, reason: 'invalid' };
  const normCode = String(code).trim().toUpperCase();
  if (!Array.isArray(state.claimedCoupons)) state.claimedCoupons = [];
  if (state.claimedCoupons.includes(normCode)) return { ok: false, reason: 'already_claimed' };
  state.claimedCoupons.push(normCode);
  _applyRewardBundle(state, reward);
  return { ok: true, code: normCode, title: title || '🎁 쿠폰 보상', reward };
}

function _fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function _toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function _fromBase64Url(b64u) {
  const pad = b64u.length % 4 === 0 ? '' : '='.repeat(4 - (b64u.length % 4));
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function claimAccountLinkReward(state) {
  if (!state || state.accountLinkedRewardClaimed) return { ok: false, reason: 'already_claimed' };
  state.accountLinkedRewardClaimed = true;
  state.charmShards = (state.charmShards || 0) + 3;
  state.scrolls = (state.scrolls || 0) + 2;
  return { ok: true, charmShards: 3, scrolls: 2 };
}

export function claimSeason2RebootGift(state, serverVeteran = false) {
  if (!state) return { ok: false, reason: 'no_state' };
  const isVet = !!(serverVeteran || state.season1Record?.wasVeteran || state.pioneerTier === 'pioneer_s1');
  if (isVet && !state.season1Record) {
    state.season1Record = { wasVeteran: true, nick: state.avatarName || '기사단장', maxLv: 0, bestFloor: 0 };
  }
  if (isVet && state.pioneerTier === 'none') state.pioneerTier = 'pioneer_s1';

  if (state.season2GiftClaimed) {
    // Allow late veteran top-up if server confirms Season 1 veteran after initial 12-ticket claim!
    if (isVet && !state.season2VeteranTopupDone) {
      const bonus = SEASON2_REBOOT_REWARD.veteranBonusTickets;
      state.tickets = (state.tickets || 0) + bonus;
      state.season2VeteranTopupDone = true;
      return { ok: true, topupOnly: true, isVeteran: true, tickets: bonus, scrolls: 0, elixirs: 0, stones: 0 };
    }
    return { ok: false, reason: 'already_claimed' };
  }

  const tickets = SEASON2_REBOOT_REWARD.allTickets + (isVet ? SEASON2_REBOOT_REWARD.veteranBonusTickets : 0);
  const scrolls = SEASON2_REBOOT_REWARD.allScrolls;
  const elixirs = SEASON2_REBOOT_REWARD.allElixirs;
  const stones = SEASON2_REBOOT_REWARD.allStones;
  state.tickets = (state.tickets || 0) + tickets;
  state.scrolls = (state.scrolls || 0) + scrolls;
  state.elixirs = (state.elixirs || 0) + elixirs;
  state.stones = (state.stones || 0) + stones;
  state.season2GiftClaimed = true;
  state.season2NoticeSeen = true;
  if (isVet) state.season2VeteranTopupDone = true;
  return { ok: true, topupOnly: false, isVeteran: isVet, tickets, scrolls, elixirs, stones };
}

export function accrueWeeklyGovernorMinutes(state, deltaMins = 0) {
  if (!state) return;
  const curWk = getKstWeekKey();
  if (state.weeklyGovWeekKey !== curWk) {
    // Roll into new week (keep pending claimable record if previous week wasn't claimed? No, keep clean weekly bucket & allow claiming active week once eligible!)
    state.weeklyGovWeekKey = curWk;
    state.weeklyGovHoldMins = 0;
    state.weeklyGovPeakTower = Number(state.occupiedTower || 1);
    state.weeklyGovPeakFloor = Number(state.occupiedZoneFloor || 0);
  }
  const occFl = Number(state.occupiedZoneFloor || 0);
  const occTw = Number(state.occupiedTower || 1);
  if (occFl > 0 && deltaMins > 0) {
    state.weeklyGovHoldMins = Math.min(10080, (Number(state.weeklyGovHoldMins || 0)) + deltaMins);
    const curRank = occTw * 1000 + occFl;
    const peakRank = (Number(state.weeklyGovPeakTower || 1)) * 1000 + Number(state.weeklyGovPeakFloor || 0);
    if (curRank > peakRank) {
      state.weeklyGovPeakTower = occTw;
      state.weeklyGovPeakFloor = occFl;
    }
  }
}

export function claimWeeklyGovernorSalary(state) {
  if (!state) return { ok: false, reason: 'no_state' };
  const curWk = getKstWeekKey();
  if (state.weeklyGovClaimedWeek === curWk) return { ok: false, reason: 'already_claimed' };
  const peakTw = Math.max(Number(state.weeklyGovPeakTower || 1), Number(state.occupiedTower || 1));
  const peakFl = Math.max(Number(state.weeklyGovPeakFloor || 0), Number(state.occupiedZoneFloor || 0));
  const rew = calcWeeklyGovernorReward(state.weeklyGovHoldMins || 0, peakTw, peakFl);
  if (!rew.eligible) return { ok: false, reason: 'not_eligible', reward: rew };
  state.weeklyGovClaimedWeek = curWk;
  state.ticketShards = (state.ticketShards || 0) + rew.ticketShards;
  state.charmShards = (state.charmShards || 0) + rew.charmShards;
  state.scrolls = (state.scrolls || 0) + rew.scrolls;
  state.gold = (state.gold || 0) + rew.gold;
  return { ok: true, weekKey: curWk, reward: rew };
}

export function canUpgradeAnyMartial(state) {
  if (!state) return false;
  const eqW = getEquippedWeapon(state);
  const cls = eqW?.cls || 'hwando';
  const wm = getWeaponMastery(state, cls);
  const bf = Number(state.bestFloor || 0);
  const realm = getMasteryRealmCap(bf);
  const capLv = Math.max(wm.lv, realm.maxLv);
  const xpNeed = calcMasteryXpNeeded(wm.lv);
  const xpCapLocked = wm.lv < MAX_WEAPON_MASTERY_LV && wm.lv >= capLv && wm.xp >= xpNeed && !!realm.nextReqFloor;
  const upCost = calcMasteryUpgradeCost(wm.lv);
  if (wm.lv < MAX_WEAPON_MASTERY_LV && !xpCapLocked && (state.scrolls || 0) >= upCost.scrolls) return true;
  const sb = getSimbeopState(state);
  const sbCost = calcMartialStarUpgradeCost(sb.info.star);
  if (!sbCost.max && bf >= (sbCost.reqFloor || 0) && (state.scrolls || 0) >= sbCost.scrolls && (state.gold || 0) >= sbCost.gold) return true;
  const hyCost = calcMartialStarUpgradeCost(wm.hyeongStar || 1);
  if (!hyCost.max && bf >= (hyCost.reqFloor || 0) && (state.scrolls || 0) >= hyCost.scrolls && (state.gold || 0) >= hyCost.gold) return true;
  if (isExtremeUnlocked(wm.lv, bf) && !wm.extremeId) return true;
  return false;
}

export function calcSyncProgressScore(s) {
  if (!s || typeof s !== 'object') return 0;
  const wList = Array.isArray(s.weapons) ? s.weapons : [];
  const maxW = wList.reduce((m, w) => Math.max(m, Number(w?.lv || 0)), 0);
  const bestFl = Math.max(0, Number(s.bestFloor || 0));
  const bestFl2 = Math.max(0, Number(s.bestFloor2 || 0));
  const rawMaxEnh = Math.max(0, Number(s.maxEnhanceEver || 0));
  const maxEnh = rawMaxEnh > 0 ? rawMaxEnh : maxW;
  const heroLv = Math.max(1, Number(s.heroLv || 1));
  const temperHits = Math.max(0, Number(s.temperHits || 0));
  const duelWins = Math.max(0, Number(s.duelWins || 0));
  const shatter = Math.max(0, Number(s.shatterCount || 0));
  const domFl = Math.max(0, Number(s.dominatedFloor || 0));
  const guideCnt = (s.guideClaimed && typeof s.guideClaimed === 'object') ? Object.keys(s.guideClaimed).length : 0;
  return (bestFl * 100) + (bestFl2 * 100) + (maxEnh * 50) + ((heroLv - 1) * 20) + (domFl * 40)
    + (duelWins * 30) + (shatter * 10) + (temperHits * 2) + (guideCnt * 15);
}

export function shouldPreferCloudBackup(localS, cloud) {
  if (!cloud || !Array.isArray(cloud.weapons) || cloud.weapons.length === 0) return false;
  const localStarted = !!localS?.pickedStarter;
  const cloudStarted = !!cloud.pickedStarter;
  const localScore = calcSyncProgressScore(localS);
  const cloudScore = calcSyncProgressScore(cloud);
  // 1. Local is an unstarted/empty shell while cloud has real play data
  if (!localStarted && (cloudStarted || cloudScore > 0)) return true;
  if (localScore === 0 && cloudScore > 0) return true;
  // 2. Cloud is strictly ahead on monotonic lifetime progression
  if (cloudScore > localScore) return true;
  // 3. Same monotonic progression: prefer strictly newer savedAt (e.g. coupon/gold/gear swap)
  const localTs = Math.max(0, Number(localS?.savedAt || 0));
  const cloudTs = Math.max(0, Number(cloud?.savedAt || 0));
  if (cloudScore === localScore && cloudTs > localTs + 1500) return true;
  return false;
}

export function buildCompactBackupPayload(state) {
  if (!state) return null;
  const effectiveSavedAt = state.pickedStarter
    ? (Math.max(0, Number(state.savedAt || 0)) || Date.now())
    : 0;
  return {
    v: 101,
    seasonId: CURRENT_SEASON_ID,
    season1Record: state.season1Record || null,
    season2GiftClaimed: !!state.season2GiftClaimed,
    season2VeteranTopupDone: !!state.season2VeteranTopupDone,
    season2NoticeSeen: !!state.season2NoticeSeen,
    myRefCode: state.myRefCode || '',
    referredByCode: state.referredByCode || '',
    referralInvitesCount: Math.max(0, Number(state.referralInvitesCount || 0)),
    weeklyGovWeekKey: state.weeklyGovWeekKey || getKstWeekKey(),
    weeklyGovHoldMins: Math.max(0, Number(state.weeklyGovHoldMins || 0)),
    weeklyGovPeakTower: Number(state.weeklyGovPeakTower || 1),
    weeklyGovPeakFloor: Math.max(0, Number(state.weeklyGovPeakFloor || 0)),
    weeklyGovClaimedWeek: state.weeklyGovClaimedWeek || '',
    savedAt: effectiveSavedAt,
    pickedStarter: !!state.pickedStarter,
    seenQuickGuide: !!state.seenQuickGuide,
    lastSeenNoticeVer: state.lastSeenNoticeVer || '',
    lastSeenPatchVer: state.lastSeenPatchVer || '',
    avatarName: state.avatarName || '기사단장',
    avatarTheme: state.avatarTheme || 'teal',
    armor: state.armor || 'heavy',
    enchant: state.enchant || 'gale',
    unlockedEnchants: Array.isArray(state.unlockedEnchants) ? [...state.unlockedEnchants] : ['gale'],
    offhandByCls: state.offhandByCls || { hwando: 'shield', dagger: 'dual' },
    rules: state.rules || null,
    unlockedTalismans: Array.isArray(state.unlockedTalismans) ? [...state.unlockedTalismans] : [],
    gold: Math.max(0, Math.round(Number(state.gold || 0))),
    stones: Math.max(0, Math.round(Number(state.stones || 0))),
    elixirs: Math.max(0, Math.round(Number(state.elixirs || 0))),
    charmShards: Math.max(0, Math.round(Number(state.charmShards || 0))),
    tickets: Math.max(0, Math.floor(Number(state.tickets || 0))),
    ticketShards: Math.max(0, Math.floor(Number(state.ticketShards || 0))),
    patronSpentKrw: Math.max(0, Math.floor(Number(state.patronSpentKrw || 0))),
    iapFirstBought: (state.iapFirstBought && typeof state.iapFirstBought === 'object') ? { ...state.iapFirstBought } : {},
    climbPassOwned: !!state.climbPassOwned,
    climbPassClaimed: state.climbPassClaimed || {},
    adFreeOwned: !!state.adFreeOwned,
    scrolls: Math.max(0, Math.round(Number(state.scrolls || 0))),
    dungeonKeys: Math.max(0, Math.round(Number(state.dungeonKeys || 0))),
    dungeonDailyFree: state.dungeonDailyFree || null,
    blackMarket: state.blackMarket || null,
    dailyResetDay: state.dailyResetDay || '',
    dailyRankerWins: Math.max(0, Number(state.dailyRankerWins || 0)),
    dailyAdClaims: Math.max(0, Number(state.dailyAdClaims || 0)),
    dailyOffline2xAds: Math.max(0, Math.floor(Number(state.dailyOffline2xAds || 0))),
    dailyBmAdRefreshes: Math.max(0, Math.floor(Number(state.dailyBmAdRefreshes || 0))),
    adFree: !!state.adFree,
    purchasedPacks: Array.isArray(state.purchasedPacks) ? [...state.purchasedPacks] : [],
    pioneerTier: state.pioneerTier || 'none',
    pioneerClaimed: !!state.pioneerClaimed,
    accountLinkedRewardClaimed: !!state.accountLinkedRewardClaimed,
    claimedCoupons: Array.isArray(state.claimedCoupons) ? [...state.claimedCoupons].slice(-30) : [],
    weapons: Array.isArray(state.weapons) ? state.weapons.slice(0, 40).map(w => ({
      id: w.id, cls: w.cls, lv: w.lv, pureStars: w.pureStars || 0, bmPerk: w.bmPerk || null, cracked: !!w.cracked,
      divineGauge: Math.max(0, Number(w.divineGauge || 0)), divineLeft: Math.max(0, Number(w.divineLeft || 0)),
    })) : [],
    equippedId: state.equippedId,
    forgeTargetId: state.forgeTargetId,
    weaponMasteries: state.weaponMasteries || {},
    simbeop: state.simbeop || _makeDefaultSimbeop(),
    bestFloor: Math.max(0, Number(state.bestFloor || 0)),
    selectedFloor: Math.max(1, Number(state.selectedFloor || 1)),
    huntFloorManual: !!state.huntFloorManual,
    floorRecords: (state.floorRecords && typeof state.floorRecords === 'object') ? { ...state.floorRecords } : {},
    activeHuntRegion: getActiveHuntRegion(state),
    bestFloor2: Math.max(0, Number(state.bestFloor2 || 0)),
    selectedFloor2: Math.max(1, Number(state.selectedFloor2 || 1)),
    floorRecords2: (state.floorRecords2 && typeof state.floorRecords2 === 'object') ? { ...state.floorRecords2 } : {},
    dominatedFloor: Math.max(0, Number(state.dominatedFloor || 0)),
    activeTower: Number(state.activeTower || 1),
    occupiedTower: Number(state.occupiedTower || 1),
    occupiedZoneFloor: Math.max(0, Number(state.occupiedZoneFloor || 0)),
    occupiedSinceAt: Number(state.occupiedSinceAt || 0),
    ascensionTier: Math.max(0, Number(state.ascensionTier || 0)),
    tower1Cleared100: !!state.tower1Cleared100,
    ascensionMind: state.ascensionMind || 'mind_sword',
    maxEnhanceEver: Math.max(0, Number(state.maxEnhanceEver || 0)),
    shatterCount: Math.max(0, Number(state.shatterCount || 0)),
    pity: Number(state.pity || 0),
    ember: Number(state.ember || 0),
    hammerLv: Math.max(1, Number(state.hammerLv || 1)),
    anvilLv: Math.max(1, Number(state.anvilLv || 1)),
    dungeonBestStage: state.dungeonBestStage || { scrolls: 0, charm: 0, gold: 0 },
    dispatches: Array.isArray(state.dispatches) ? state.dispatches.slice(0, MAX_DISPATCH_SLOTS) : [],
    dispatchCountEver: Math.max(0, Number(state.dispatchCountEver || 0)),
    guideClaimed: (state.guideClaimed && typeof state.guideClaimed === 'object') ? { ...state.guideClaimed } : {},
    dailyQuestProg: state.dailyQuestProg || {},
    dailyQuestClaimed: state.dailyQuestClaimed || {},
    dailyAllClearClaimed: !!state.dailyAllClearClaimed,
    claimedAchievements: state.claimedAchievements || {},
    duelWins: Number(state.duelWins || 0),
    duelLosses: Number(state.duelLosses || 0),
    beatenRivals: state.beatenRivals || {},
    heroLv: Number(state.heroLv || 1),
    heroXp: Number(state.heroXp || 0),
    heroStatPts: Number(state.heroStatPts || 0),
    heroStats: { str: Number(state.heroStats?.str || 0), agi: Number(state.heroStats?.agi || 0), vit: Number(state.heroStats?.vit || 0), int: Number(state.heroStats?.int || 0) },
    temperLv: Number(state.temperLv || 0),
    temperXp: Number(state.temperXp || 0),
    temperHits: Number(state.temperHits || 0),
    cfg: state.cfg || null,
    onboard: state.onboard || { enhanced: true, hunted: true, dueled: true, claimed: true },
  };
}

// =========================================================================
// v10.2.0 HERO LEVELING, FREE 4-STAT ALLOCATION & BLACKSMITH TEMPERING APIs
// =========================================================================
export function getHeroCombatBonus(state) {
  const heroLv = Math.max(1, Math.min(MAX_HERO_LV, Math.floor(Number(state?.heroLv || 1))));
  const heroXp = Math.max(0, Math.floor(Number(state?.heroXp || 0)));
  const heroXpNeed = calcHeroXpNeeded(heroLv);
  const heroStats = {
    str: Math.max(0, Math.floor(Number(state?.heroStats?.str || 0))),
    agi: Math.max(0, Math.floor(Number(state?.heroStats?.agi || 0))),
    vit: Math.max(0, Math.floor(Number(state?.heroStats?.vit || 0))),
    int: Math.max(0, Math.floor(Number(state?.heroStats?.int || 0))),
  };
  const totalEarned = (heroLv - 1) * STAT_POINTS_PER_LV;
  const totalSpent = heroStats.str + heroStats.agi + heroStats.vit + heroStats.int;
  const heroStatPts = Math.max(0, totalEarned - totalSpent);
  const statBon = calcHeroStatBonus(heroStats);
  const temperLv = Math.max(0, Math.min(MAX_TEMPER_LV, Math.floor(Number(state?.temperLv || 0))));
  const temperXp = Math.max(0, Math.floor(Number(state?.temperXp || 0)));
  const temperHits = Math.max(0, Math.floor(Number(state?.temperHits || 0)));
  const temperBon = calcTemperBonus(temperLv);
  return {
    heroLv, heroXp, heroXpNeed, heroStatPts, heroStats, statBon,
    temperLv, temperXp, temperHits, temperBon,
  };
}

export function grantHeroXp(state, rawXp = 0) {
  const xpGain = Math.max(0, Math.round(Number(rawXp || 0)));
  if (!state || xpGain <= 0) return { xpGain: 0, leveledUp: false, levelsGained: 0, newLv: state?.heroLv || 1, ptsGained: 0 };
  state.heroLv = Math.max(1, Math.min(MAX_HERO_LV, Math.floor(Number(state.heroLv || 1))));
  state.heroXp = Math.max(0, Math.floor(Number(state.heroXp || 0)));
  if (state.heroLv >= MAX_HERO_LV) {
    return { xpGain: 0, leveledUp: false, levelsGained: 0, newLv: MAX_HERO_LV, ptsGained: 0 };
  }
  state.heroXp += xpGain;
  let levelsGained = 0;
  while (state.heroLv < MAX_HERO_LV) {
    const need = calcHeroXpNeeded(state.heroLv);
    if (state.heroXp < need) break;
    state.heroXp -= need;
    state.heroLv += 1;
    levelsGained += 1;
  }
  if (state.heroLv >= MAX_HERO_LV) state.heroXp = 0;
  const ptsGained = levelsGained * STAT_POINTS_PER_LV;
  if (ptsGained > 0) {
    state.heroStatPts = Math.max(0, Number(state.heroStatPts || 0)) + ptsGained;
  }
  return { xpGain, leveledUp: levelsGained > 0, levelsGained, newLv: state.heroLv, ptsGained };
}

export function allocateHeroStat(state, statKey, count = 1) {
  if (!state || !HERO_STAT_ORDER.includes(statKey)) return { ok: false, reason: 'invalid_stat' };
  const hb = getHeroCombatBonus(state);
  const want = Math.max(1, Math.floor(Number(count || 1)));
  const spend = Math.min(hb.heroStatPts, want);
  if (spend <= 0) return { ok: false, reason: 'no_points' };
  if (!state.heroStats) state.heroStats = { str: 0, agi: 0, vit: 0, int: 0 };
  state.heroStats[statKey] = (Number(state.heroStats[statKey]) || 0) + spend;
  state.heroStatPts = Math.max(0, hb.heroStatPts - spend);
  return { ok: true, statKey, spent: spend, left: state.heroStatPts, newVal: state.heroStats[statKey] };
}

export function resetHeroStats(state) {
  if (!state) return { ok: false };
  const heroLv = Math.max(1, Math.min(MAX_HERO_LV, Math.floor(Number(state.heroLv || 1))));
  const totalEarned = (heroLv - 1) * STAT_POINTS_PER_LV;
  state.heroStats = { str: 0, agi: 0, vit: 0, int: 0 };
  state.heroStatPts = totalEarned;
  return { ok: true, refunded: totalEarned };
}

export function applyHeroStatPreset(state, presetId) {
  const preset = HERO_STAT_PRESETS.find(p => p.id === presetId);
  if (!state || !preset) return { ok: false, reason: 'invalid_preset' };
  const heroLv = Math.max(1, Math.min(MAX_HERO_LV, Math.floor(Number(state.heroLv || 1))));
  const total = (heroLv - 1) * STAT_POINTS_PER_LV;
  if (total <= 0) return { ok: false, reason: 'no_points' };
  const next = { str: 0, agi: 0, vit: 0, int: 0 };
  let rem = total;
  let primaryKey = 'str';
  let maxR = -1;
  for (const k of HERO_STAT_ORDER) {
    const r = Number(preset.ratios?.[k] || 0);
    if (r > maxR) { maxR = r; primaryKey = k; }
    const amt = Math.floor(total * r);
    next[k] = amt;
    rem -= amt;
  }
  if (rem > 0) next[primaryKey] += rem;
  state.heroStats = next;
  state.heroStatPts = 0;
  return { ok: true, preset, heroStats: next };
}

export function recordForgeTemperHit(state, outcomeKind = 'success') {
  if (!state) return { xpGain: 0, leveledUp: false, newLv: 0 };
  state.temperHits = Math.max(0, Math.floor(Number(state.temperHits || 0))) + 1;
  state.temperLv = Math.max(0, Math.min(MAX_TEMPER_LV, Math.floor(Number(state.temperLv || 0))));
  state.temperXp = Math.max(0, Math.floor(Number(state.temperXp || 0)));
  const xpGain = (outcomeKind === 'shatter' || outcomeKind === 'crack') ? 4
    : ((outcomeKind === 'fail' || outcomeKind === 'drop') ? 2 : 1);
  if (state.temperLv >= MAX_TEMPER_LV) {
    return { xpGain: 0, leveledUp: false, newLv: MAX_TEMPER_LV, temperHits: state.temperHits };
  }
  state.temperXp += xpGain;
  let levelsGained = 0;
  while (state.temperLv < MAX_TEMPER_LV) {
    const need = calcTemperXpNeeded(state.temperLv);
    if (state.temperXp < need) break;
    state.temperXp -= need;
    state.temperLv += 1;
    levelsGained += 1;
  }
  if (state.temperLv >= MAX_TEMPER_LV) state.temperXp = 0;
  return {
    xpGain,
    leveledUp: levelsGained > 0,
    levelsGained,
    newLv: state.temperLv,
    temperHits: state.temperHits,
    bon: calcTemperBonus(state.temperLv),
  };
}

// =========================================================================
// v10.3.0 24-STEP GUIDE QUEST RAIL · LIVE AI RECOMMENDER · NAV BADGES · PRESCRIPTIONS
// =========================================================================
function _totalSpentHeroStats(state) {
  const hs = state?.heroStats || {};
  return Math.max(0, Math.floor(Number(hs.str || 0)))
    + Math.max(0, Math.floor(Number(hs.agi || 0)))
    + Math.max(0, Math.floor(Number(hs.vit || 0)))
    + Math.max(0, Math.floor(Number(hs.int || 0)));
}

function _hasAnyMartialUpgraded(state) {
  const wms = state?.weaponMasteries || {};
  for (const m of Object.values(wms)) {
    if (!m) continue;
    if ((m.lv || 1) >= 2 || (m.hyeongStar || 1) >= 2 || !!m.extremeId) return true;
  }
  const sbStars = state?.simbeop?.stars || {};
  for (const v of Object.values(sbStars)) {
    if (Number(v || 1) >= 2) return true;
  }
  return false;
}

export function isGuideQuestDone(state, q) {
  if (!state || !q) return false;
  switch (q.cond) {
    case 'enh':      return Math.max(0, Number(state.maxEnhanceEver || 0)) >= q.target;
    case 'floor':    return Math.max(0, Number(state.bestFloor || 0)) >= q.target || (q.target === 100 && !!state.tower1Cleared100);
    case 'heroLv':   return Math.max(1, Number(state.heroLv || 1)) >= q.target;
    case 'statPts':  return _totalSpentHeroStats(state) >= q.target;
    case 'duelAny':  return (Number(state.duelWins || 0) + Number(state.duelLosses || 0)) >= q.target;
    case 'toolSum':  return (Math.max(1, Number(state.hammerLv || 1)) + Math.max(1, Number(state.anvilLv || 1))) >= q.target;
    case 'martial':  return _hasAnyMartialUpgraded(state);
    case 'throne':   return Math.max(Number(state.dominatedFloor || 0), Number(state.occupiedZoneFloor || 0)) >= q.target;
    case 'dungeon': {
      const db = state.dungeonBestStage || {};
      return ((Number(db.scrolls || 0) + Number(db.charm || 0) + Number(db.gold || 0)) >= q.target)
        || (Number(state.dailyQuestProg?.dq_dungeon || 0) >= q.target);
    }
    case 'weapons':  return (Array.isArray(state.weapons) ? state.weapons.length : 0) >= q.target
      || Number(state.dispatchCountEver || 0) >= 1
      || (Array.isArray(state.dispatches) && state.dispatches.length >= 1);
    case 'dispatch': return Math.max(
      Number(state.dispatchCountEver || 0),
      Array.isArray(state.dispatches) ? state.dispatches.length : 0,
      Number(state.dailyQuestProg?.dq_dispatch || 0),
    ) >= q.target;
    case 'asc':      return Math.max(0, Number(state.ascensionTier || 0)) >= q.target;
    default:         return false;
  }
}

export function getGuideQuestProgress(state) {
  const claimed = (state?.guideClaimed && typeof state.guideClaimed === 'object') ? state.guideClaimed : {};
  let claimedCount = 0;
  let firstIdx = -1;
  for (let i = 0; i < GUIDE_QUESTS.length; i++) {
    if (claimed[GUIDE_QUESTS[i].id]) {
      claimedCount++;
    } else if (firstIdx < 0) {
      firstIdx = i;
    }
  }
  const current = firstIdx >= 0 ? GUIDE_QUESTS[firstIdx] : null;
  const readyChain = [];
  const totalReadyReward = { gold: 0, stones: 0, scrolls: 0, charmShards: 0 };
  if (firstIdx >= 0) {
    for (let i = firstIdx; i < GUIDE_QUESTS.length; i++) {
      const q = GUIDE_QUESTS[i];
      if (claimed[q.id]) continue;
      if (!isGuideQuestDone(state, q)) break;
      readyChain.push(q);
      totalReadyReward.gold += Number(q.reward?.gold || 0);
      totalReadyReward.stones += Number(q.reward?.stones || 0);
      totalReadyReward.scrolls += Number(q.reward?.scrolls || 0);
      totalReadyReward.charmShards += Number(q.reward?.charmShards || 0);
    }
  }
  return {
    total: GUIDE_QUESTS.length,
    claimedCount,
    allDone: !current,
    current,
    currentDone: readyChain.length > 0,
    readyChain,
    readyCount: readyChain.length,
    totalReadyReward,
  };
}

function _grantGuideReward(state, rew) {
  if (!state || !rew) return;
  if (rew.gold) state.gold = (state.gold || 0) + rew.gold;
  if (rew.stones) state.stones = (state.stones || 0) + rew.stones;
  if (rew.scrolls) state.scrolls = (state.scrolls || 0) + rew.scrolls;
  if (rew.charmShards) state.charmShards = (state.charmShards || 0) + rew.charmShards;
}

export function claimGuideQuest(state, questId) {
  if (!state) return { ok: false, reason: 'no_state' };
  const q = GUIDE_QUESTS.find(x => x.id === questId);
  if (!q) return { ok: false, reason: 'not_found' };
  if (!state.guideClaimed || typeof state.guideClaimed !== 'object') state.guideClaimed = {};
  if (state.guideClaimed[q.id]) return { ok: false, reason: 'already_claimed' };
  if (!isGuideQuestDone(state, q)) return { ok: false, reason: 'not_done' };
  state.guideClaimed[q.id] = true;
  if (state.onboard && q.step >= 7) state.onboard.claimed = true;
  _grantGuideReward(state, q.reward);
  return { ok: true, quest: q, reward: { ...q.reward } };
}

export function claimAllReadyGuideQuests(state) {
  if (!state) return { ok: false, count: 0 };
  const prog = getGuideQuestProgress(state);
  if (prog.readyCount <= 0) return { ok: false, count: 0, reason: 'none_ready' };
  if (!state.guideClaimed || typeof state.guideClaimed !== 'object') state.guideClaimed = {};
  const sum = { gold: 0, stones: 0, scrolls: 0, charmShards: 0 };
  for (const q of prog.readyChain) {
    state.guideClaimed[q.id] = true;
    if (state.onboard && q.step >= 7) state.onboard.claimed = true;
    _grantGuideReward(state, q.reward);
    sum.gold += Number(q.reward?.gold || 0);
    sum.stones += Number(q.reward?.stones || 0);
    sum.scrolls += Number(q.reward?.scrolls || 0);
    sum.charmShards += Number(q.reward?.charmShards || 0);
  }
  return { ok: true, count: prog.readyChain.length, lastStep: prog.readyChain[prog.readyChain.length - 1].step, reward: sum };
}

function _findNextConquerableThrone(state, eqW) {
  const bf = Math.max(0, Number(state?.bestFloor || 0));
  const occFl = Math.max(Number(state?.occupiedZoneFloor || 0), Number(state?.dominatedFloor || 0));
  const curLv = Number(eqW?.lv || 0);
  for (const r of DUEL_RIVALS) {
    if ((r.tower || 1) !== 1) continue;
    if (r.floor <= occFl) continue;
    if (bf < r.floor) continue;
    const recLv = Number(r.weapon?.lv || 0);
    if (curLv >= Math.max(1, recLv - 1)) return r;
  }
  return null;
}

export function getSmartLiveAction(state, now = Date.now()) {
  if (!state) return null;
  const eqW = getEquippedWeapon(state);
  const fw = getForgeWeapon(state) || eqW;
  const bf = Math.max(0, Number(state.bestFloor || 0));
  const hb = getHeroCombatBonus(state);

  // 1. Finished weapon dispatch ready to claim
  const readyDisp = (state.dispatches || []).some(d => now >= Number(d.endsAt || 0));
  if (readyDisp) {
    return { icon: '🧭', text: '무기 탐험 보상 도착! 바로 수령하세요', cta: '수령', tone: 'ready', route: { view: 'tower', subtab: 'dispatch', pulseId: 'subTabDispatch' } };
  }
  // 2. Unspent Hero Stat points (>= 1pt)
  if (hb.heroStatPts >= 1) {
    return { icon: '📊', text: `미배분 자유 스탯 +${hb.heroStatPts}pt! 찍으면 바로 강해집니다`, cta: '스탯', tone: 'gold', route: { modal: 'heroStats', pulseId: 'btnForgeHeroStats' } };
  }
  // 3. Ascension ready
  const ascTier = Math.max(0, Number(state.ascensionTier || 0));
  const nextAscReq = getNextAscensionReqFloor(ascTier);
  if (nextAscReq > 0 && (bf >= nextAscReq || (ascTier === 0 && !!state.tower1Cleared100))) {
    return { icon: '🌌', text: `${ascTier + 1}차 승천 각성 가능! 영구 공·체 +15%`, cta: '승천', tone: 'gold', route: { view: 'duel', pulseId: 'duelLobby' } };
  }
  // 4. Forge Tool (Anvil / Hammer) upgrade ready
  if (canUpgradeAnyForgeTool(state)) {
    return { icon: '⚒️', text: '모루·망치 공방 승급 가능! 강화 성공률 영구 강화', cta: '공방', tone: 'teal', route: { view: 'forge', modal: 'forgeTools', pulseId: 'btnForgeTools' } };
  }
  // 5. Martial mastery / Simbeop / Hyeong upgrade ready
  if (canUpgradeAnyMartial(state)) {
    return { icon: '📜', text: '스킬 경지·각성·형(形) 수련 가능! 전투력 즉시 상승', cta: '스킬', tone: 'teal', route: { modal: 'avatarSetup', pulseId: 'btnForgeGearSetup' } };
  }
  // 6. Next 5F/10F Boss Gate ready (Region 1 or Region 2 Donghae!)
  if (bf >= MAX_V1_FLOOR && Number(state.bestFloor2 || 0) < MAX_V1_FLOOR) {
    const nextR2 = Number(state.bestFloor2 || 0) + 1;
    if (nextR2 === 1) {
      return { icon: '🌊', text: '1막 100F 정복 완료! 신규 2막 [동해 드래곤 대륙 1F] 원정 개시!', cta: '2막 원정', tone: 'gold', route: { view: 'tower', subtab: 'climb', region: 2, floor: 1, pulseId: 'btnHuntRegion2' } };
    }
    if (nextR2 % 5 === 0 && (eqW?.lv || 0) >= getHuntRecommendedLv(nextR2, 2)) {
      return { icon: '🌊', text: `2막 동해 ${nextR2}F 보스 관문 돌파 준비 완료! 첫 기록 보상`, cta: '2막 돌파', tone: 'gold', route: { view: 'tower', subtab: 'climb', region: 2, floor: nextR2, pulseId: 'btnHuntPushTop' } };
    }
  }
  const nextFl = bf + 1;
  if (nextFl <= MAX_V1_FLOOR && nextFl % 5 === 0 && (eqW?.lv || 0) >= getHuntRecommendedLv(nextFl, 1)) {
    return { icon: '🎯', text: `사냥 ${nextFl}F 보스 관문 돌파 준비 완료! 첫 기록 보상`, cta: '돌파', tone: 'gold', route: { view: 'tower', subtab: 'climb', floor: nextFl, pulseId: 'btnHuntPushTop' } };
  }
  // 7. Next conquerable 10F~100F Throne
  const throneTarget = _findNextConquerableThrone(state, eqW);
  if (throneTarget) {
    return { icon: '👑', text: `1:1 탑 ${throneTarget.floor}F 왕좌 점령 추천! 오프라인 수급↑`, cta: '도전', tone: 'gold', route: { view: 'duel', floor: throneTarget.floor, pulseId: 'duelLobby' } };
  }
  // 8. Free Secret Dungeon entry (once >=10F)
  const freeDung = bf >= 10 ? (getDungeonFreeLeft(state, 'scrolls') + getDungeonFreeLeft(state, 'charm') + getDungeonFreeLeft(state, 'gold')) : 0;
  if (freeDung > 0) {
    return { icon: '🗝️', text: `보스 던전 무료 입장 ${freeDung}회 남음! 스킬북·수호석 수급`, cta: '던전', tone: 'teal', route: { view: 'tower', subtab: 'dungeon', pulseId: 'subTabDungeon' } };
  }
  // 9. Gold shortage for next enhance -> hunt!
  const baseCost = calcEnhanceCost(fw?.lv || 0, state.anvilLv || 1);
  const pDisc = getPatronBonus(state.patronSpentKrw || 0).forgeGoldDisc || 0;
  const tDisc = calcTemperBonus(state.temperLv || 0).goldDiscPct / 100;
  const needGold = Math.max(10, Math.round(baseCost.gold * (1 - pDisc) * (1 - tDisc)));
  const missingStones = Math.max(0, baseCost.stones - (state.stones || 0));
  const totalNeed = needGold + missingStones * 24;
  if ((state.gold || 0) < totalNeed) {
    return { icon: '🪙', text: `강화 골드 ${Math.max(1, totalNeed - Math.floor(state.gold || 0))}G 부족 → 사냥터에서 수급!`, cta: '사냥', tone: 'teal', route: { view: 'tower', subtab: 'climb' } };
  }
  // 10. Default: Enhance + Blacksmith Tempering!
  return { icon: '🔥', text: `대장간 +${(fw?.lv || 0) + 1}강 도전! 망치 연단 영구 누적`, cta: '강화', tone: 'gold', route: { view: 'forge', pulseId: 'btnEnhance' } };
}

export function getNavBadgeState(state, now = Date.now(), pendingPassiveGold = 0) {
  if (!state) return { forge: false, duel: false, tower: false, bag: false };
  const eqW = getEquippedWeapon(state);
  const bf = Math.max(0, Number(state.bestFloor || 0));
  const hb = getHeroCombatBonus(state);

  // Forge: Tool upgrade ready OR meaningful passive gold waiting
  let forge = false;
  if (canUpgradeAnyForgeTool(state)) forge = 'UP';
  else if (pendingPassiveGold >= (bf >= 10 ? 1500 : 120)) forge = '🪙';

  // 1:1 Tower Domination: Ascension ready OR conquerable new 10F~100F Throne
  let duel = false;
  const ascTier = Math.max(0, Number(state.ascensionTier || 0));
  const nextAscReq = getNextAscensionReqFloor(ascTier);
  if (nextAscReq > 0 && (bf >= nextAscReq || (ascTier === 0 && !!state.tower1Cleared100))) {
    duel = 'UP';
  } else if (_findNextConquerableThrone(state, eqW)) {
    duel = '👑';
  }

  // Hunt & Adventure: Ready dispatch OR unspent stat points >=3 OR next 5F/10F boss gate ready OR free dungeon (>=10F)
  let tower = false;
  const readyDisp = (state.dispatches || []).some(d => now >= Number(d.endsAt || 0));
  const nextFl = bf + 1;
  const bossReady = nextFl <= MAX_V1_FLOOR && nextFl % 5 === 0 && (eqW?.lv || 0) >= getHuntRecommendedLv(nextFl);
  const freeDung = bf >= 10 ? (getDungeonFreeLeft(state, 'scrolls') + getDungeonFreeLeft(state, 'charm') + getDungeonFreeLeft(state, 'gold')) : 0;
  if (readyDisp) tower = '🎁';
  else if (hb.heroStatPts >= 1) tower = 'UP';
  else if (bf === 0 && (state.maxEnhanceEver || 0) >= 1) tower = '1F!';
  else if (bossReady) tower = '🔥';
  else if (freeDung > 0) tower = '•';

  // Weapon Vault & Shop: Craftable Charm (5 shards) OR claimable Climb Pass
  let bag = false;
  if (Number(state.charmShards || 0) >= CHARM_SHARDS_PER_CHARM) bag = '🧿';
  else if (countClaimableClimbPass(state) > 0) bag = '🎁';

  return { forge, duel, tower, bag };
}

export function getDefeatPrescriptions(state, ctx = {}) {
  if (!state) return [];
  const eqW = getEquippedWeapon(state);
  const hb = getHeroCombatBonus(state);
  const curLv = Number(eqW?.lv || 0);
  const recLv = Math.max(curLv + 1, Math.ceil(Number(ctx.recLv || (curLv + 1))));
  const out = [];

  if (hb.heroStatPts >= 1) {
    out.push({
      icon: '📊',
      title: `미배분 스탯 +${hb.heroStatPts}pt 즉시 찍기`,
      sub: '근력·신법·근골을 올리면 전투력이 바로 뜁니다',
      cta: '스탯 찍기',
      route: { modal: 'heroStats' },
    });
  }
  if (canUpgradeAnyForgeTool(state)) {
    out.push({
      icon: '⚒️',
      title: '공방 모루·망치 승급 가능',
      sub: '강화 성공률 상승 & 골드 비용 영구 절감',
      cta: '공방 승급',
      route: { view: 'forge', modal: 'forgeTools' },
    });
  }
  if (canUpgradeAnyMartial(state)) {
    out.push({
      icon: '📜',
      title: '스킬 경지·각성·형(形) 수련 가능',
      sub: '보유 스킬북로 내공·초식 위력을 즉시 강화',
      cta: '스킬 수련',
      route: { modal: 'avatarSetup' },
    });
  }
  if (out.length < 2) {
    out.push({
      icon: '🔥',
      title: `대장간 무기 +${curLv + 1}강 도전 (권장 +${recLv}강)`,
      sub: '무기 +1강 & 망치 연단 누적으로 화력 돌파',
      cta: '강화하기',
      route: { view: 'forge', pulseId: 'btnEnhance' },
    });
  }
  if (out.length < 2) {
    out.push({
      icon: '🗼',
      title: '사냥터 레벨업 & 골드·강화석 파밍',
      sub: '몬스터를 잡아 기사 스탯과 강화 재화를 모으세요',
      cta: '사냥 가기',
      route: { view: 'tower', subtab: 'climb' },
    });
  }
  return out.slice(0, 2);
}

export function exportSaveCode(state) {
  const payload = buildCompactBackupPayload(state);
  const json = JSON.stringify(payload);
  const b64u = _toBase64Url(json);
  const sum = _fnv1aHex(b64u);
  return `MF83:${sum}:${b64u}`;
}

export function decodeSaveCode(codeStr) {
  try {
    const clean = String(codeStr || '').trim().replace(/\s+/g, '');
    const parts = clean.split(':');
    if (parts.length !== 3 || parts[0] !== 'MF83') return { ok: false, reason: 'invalid_format' };
    const [, sum, b64u] = parts;
    if (_fnv1aHex(b64u) !== sum.toLowerCase()) return { ok: false, reason: 'checksum_mismatch' };
    const json = _fromBase64Url(b64u);
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.weapons) || parsed.weapons.length === 0) {
      return { ok: false, reason: 'invalid_payload' };
    }
    return { ok: true, payload: parsed };
  } catch {
    return { ok: false, reason: 'parse_error' };
  }
}

export function applyRestoredState(targetState, rawBackup) {
  if (!targetState || !rawBackup || !Array.isArray(rawBackup.weapons) || rawBackup.weapons.length === 0) {
    return { ok: false, reason: 'invalid_backup' };
  }
  const normalized = normalizeState({ ...rawBackup, version: 10 });
  normalized.savedAt = Math.max(0, Number(rawBackup.savedAt || Date.now()));
  for (const k of Object.keys(targetState)) delete targetState[k];
  Object.assign(targetState, normalized);
  saveState(targetState, true);
  return { ok: true, savedAt: targetState.savedAt, weaponCount: targetState.weapons.length };
}
