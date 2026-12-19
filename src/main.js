/**
 * main.js — 《포켓 나이츠 : 성검의 탑》 v3.4 Orchestrator (Pure-Trait Armors · 6 Functional Armor Enchants · Compact Lobby)
 * - Unified Single Avatar ("가상의 나"): Weapon + Weapon-Locked Offhand + Pure-Trait 3-Armor + Shared Armor Enchant + 3-Line Tactics
 * - ZERO Artificial Armor Rock-Paper-Scissors! Pure Albion-style Armor Traits + 6 Unlockable Enchants (1-time Gold Unlock -> Free Swap)
 * - Dedicated High-Readability Avatar Setup Sheet (#modalAvatarSetup) accessible from Sticky Lobby, Duel Result, and Auto-Hunt!
 */

import {
  WEAPON_CLASSES, WEAPON_ORDER, ARMORS, ARMOR_ENCHANTS, ARCHETYPE_META, HUNT_BUFFS, DUEL_RIVALS,
  RULE1_CONDS, RULE1_ACTS, RULE2_CONDS, RULE3_MOVES, TACTIC_PRESETS, AVATAR_THEMES, MAX_V1_FLOOR, MAX_TOWER_DOM_FLOOR,
  MAX_ASCENSION_TIER, TOWER_REALMS, TOWER_REALMS_R2, HUNT_REGIONS, getHuntRegionMeta, isHuntRegionUnlocked, getTowerRealms, getTowerRealm, getProvinceByFloor, getProvinceOfficeTitle, getNextAscensionReqFloor, getGrandGovernorBonus,
  ZONE_THRONE_FLOORS, MARTIAL_SCHOOLS, ASCENSION_MINDS, ASCENSION_MIND_ORDER,
  WEAPON_MARTIAL_TREES, WEAPON_EXTREMES, MAX_WEAPON_MASTERY_LV, EXTREME_UNLOCK_MASTERY_LV, EXTREME_UNLOCK_FLOOR, EXTREME_SWITCH_GOLD, HIDDEN_CLASS_PREVIEWS,
  MASTERY_REALMS, calcMasteryXpNeeded, calcMasteryUpgradeCost, calcMasteryBonus, isExtremeUnlocked,
  MAX_RAW_BONUS, RAW_STAT_PCT_PER, RAW_CRIT_PCT_PER, ELIXIR_SHOP_GOLD,
  CHARM_SHARDS_PER_CHARM, DAILY_RANKER_REWARD_CAP, DAILY_DUNGEON_KEY_CAP, DAILY_DUNGEON_FREE_PER_ID, MAX_DISPATCH_SLOTS,
  getRawPrestigeBadge, DUNGEON_ORDER, DUNGEON_DEFS, DUNGEON_STAGE_REQ_FLOORS, getDungeonStageReqFloor, getMaxUnlockedDungeonStage, getGovernorDungeonBonus, buildDungeonBossRival,
  DISPATCH_ORDER, DISPATCH_TIERS, calcDispatchGreatChance, calcDispatchReward,
  CATCHUP_MAX_FLOOR, CATCHUP_BONUS_PCT, getCatchupBonus,
  DAILY_QUESTS, DAILY_ALL_CLEAR_REWARD, ACHIEVEMENTS,
  IAP_LIVE_ENABLED, REWARDED_AD_DAILY_CAP, REWARDED_AD_OFFLINE_DAILY_CAP, REWARDED_AD_BM_DAILY_CAP, REWARDED_AD_REWARD, REWARDED_AD_FULL_BONUS, FAIR_SUPPORT_PACK, OPEN_BETA_FREE_AD,
  TICKET_SHARDS_PER_TICKET, VOUCHER_IAP_TIERS, CLIMB_PASS_MILESTONES,
  PATRON_TIERS, getPatronBonus, getBlackMarketPerk,
  BETA_TICKET_STARTER_GRANT, BETA_TICKET_PACKS,
  HAMMER_TIERS, ANVIL_TIERS, getHammerTier, getAnvilTier,
  PIONEER_REWARD, PIONEER_RANK_REWARDS, PIONEER_HALL_OF_FAME, LIVE_HALL_OF_FAME_FALLBACK, getPioneerRewardMeta,
  DAILY_RANK_REWARD_TIERS, getDailyRankReward, RANKER_SPARRING_NPCS, pickRankerMatchups,
  LAUNCH_PATCH_NOTES, MAJOR_UPDATE_ALERT, buildTransparentRateTable,
  DUEL_WEAPONS_V5, DUEL_V5_CONST, DUEL_ARMORS_V5, TALISMANS, BASIC_TOME_ORDER, TALISMAN_ORDER, ALL_MARTIAL_ORDER, TALISMAN_CAT_META, BOARD_PRESETS,
  getDefaultBoardForWeapon, normalizeBoard, calcDuelFighterStats, analyzeBoardSynergies, evaluateTimelineMatchup, getRivalCounterHint,
  getUnlockedMartialSlots, getNextBossTomeMilestone, getBossTomesAtFloor, getRivalRecommendedTomes,
  optimizeBoardOrder, calcThroneHoldBonus, calcZoneThroneIncome, calcAscensionBonus,
  getWeaponTierIndex, getWeaponTierVisual, getWeaponDisplayName,
  getUnlockedRawSlots, getNextRawSlotMilestone,
  getValidEnchant, calcLoadoutStats, getMoveRelation, getRulesSummary,
  normalizeRules, calcAccruedPassive, calcPassiveRates, generateTowerInvader, resolveAsyncDefenseCheck,
  calcEnhanceCost, calcElixirCost, calcEnhanceOdds, calcSacrificeBonus, calcSacrificeInheritance,
  calcEstimatedAuctionValue, calcWeaponSellGold, calcLiveWeaponRankScore,
  getForgeChronicle, fmtNum, TAX_THRONE_CONFIG, getDefaultHuntFloor, getThroneUnlockStatus,
  calcFloorClearGold, calcBgClimbCheck, getHuntRecommendedLv, calcFloorFirstRecordReward, summarizeFloorRecords,
  MAX_MARTIAL_STAR, MARTIAL_STAR_NAMES, SIMBEOP_ORDER, SIMBEOP_DEFS, SIMBEOP_UNLOCK_FLOORS, MARTIAL_STAR_REQ_FLOORS,
  WEAPON_HYEONG_DEFS, HYEONG_STAR_TIERS, getMasteryRealmCap,
  calcMartialStarUpgradeCost, getSimbeopStats, getHyeongStats, inferRivalMartialProfile,
  calcRapidStokeCost, FORGE_CATALYST_RECIPES, calcNextEnhancePreview, calcClimbPassRetroPreview,
  CURRENT_SEASON_ID, SEASON2_REBOOT_REWARD, REFERRAL_REWARDS,
  getSimbeopCounterTip, getKstWeekKey, calcWeeklyGovernorReward,
  getFloorMasterInfo, getZoneSuitability, calcCorridorActiveReward, findSafeComfortFloor,
  MAX_HERO_LV, STAT_POINTS_PER_LV, HERO_STAT_SOFTCAP, HERO_STAT_ORDER, HERO_STAT_DEFS, HERO_STAT_PRESETS,
  WEAPON_BUILD_IDENTITY,
  calcMobKillHeroXp, calcHeroStatBonus, MAX_TEMPER_LV, calcTemperBonus, GUIDE_QUESTS,
} from './balance.js?v=pk24';
import {
  loadState, saveState, clearLocalSave, getAvatarLoadout, getEquippedWeapon, getForgeWeapon,
  getActiveArmor, getActiveEnchant, isEnchantUnlocked, setAvatarEnchant, unlockAvatarEnchant,
  getActiveBoard, isTalismanUnlocked, unlockTalisman, setAvatarBoard, swapBoardSlots, equipTalismanInSlot,
  getWeaponMastery, grantWeaponMasteryXp, upgradeWeaponMastery, setWeaponExtreme, swapWeaponSkillSlots, setWeaponSkillOrder,
  setOccupiedThrone, setAscensionMind, performSoftAscension,
  syncBossUnlockedTomes, getActiveOffhand, equipWeapon, setAvatarArmor, setAvatarOffhand,
  setAvatarRules, isWeaponEquipped, getLiveBestWeapon, makeWeapon,
  getHeroKeyForWeapon, getAvatarThemeColor,
  ensureDailyReset, getDungeonFreeLeft, consumeDungeonEntry, craftCharmFromShards, craftAllCharmsFromShards, isWeaponDispatched, startWeaponDispatch, claimWeaponDispatch,
  incrementDailyQuest, claimDailyQuest, claimDailyAllClear,
  getAchievementProgress, claimAchievement, countClaimableQuestsAndAch,
  claimRewardedAdSupply, getOffline2xAdLeft, recordOffline2xAdUse, purchaseFairSupportPack, craftTicketFromShards, redeemTicketPack,
  applyVerifiedIapPurchase, syncIapSummaryFromServer,
  claimClimbPassMilestone, countClaimableClimbPass, getBlackMarketView, buyBlackMarketItem, refreshBlackMarket, refreshBlackMarketByAd,
  upgradeForgeTool, canUpgradeAnyForgeTool, stokeForgeHearthWithGold, craftGoldCatalystWeapon,
  claimPioneerReward, claimAccountLinkReward, claimDailyRankReward, applyCouponReward, exportSaveCode, decodeSaveCode, applyRestoredState,
  getSimbeopState, isSimbeopUnlocked, setActiveSimbeop, upgradeSimbeopStar, upgradeWeaponHyeongStar,
  getActiveHuntRegion, getRegionBestFloor, getRegionSelectedFloor, setRegionFloorState, recordFloorClearTime,
  claimSeason2RebootGift, accrueWeeklyGovernorMinutes, claimWeeklyGovernorSalary, canUpgradeAnyMartial,
  getHeroCombatBonus, grantHeroXp, allocateHeroStat, resetHeroStats, applyHeroStatPreset, recordForgeTemperHit,
  getGuideQuestProgress, claimGuideQuest, claimAllReadyGuideQuests,
  getSmartLiveAction, getNavBadgeState, getDefeatPrescriptions,
} from './state.js?v=pk24';
import { loadAllAssets, getChapterBgKey, sfx, bgm, isPreviewAudioGuarded, setForcePreviewAudio } from './assets.js?v=pk24';
import { ForgeController } from './forge.js?v=pk24';
import { DuelController } from './duel.js?v=pk24';
import { TowerController } from './tower.js?v=pk24';
import { recordEvent, recordOnce, getFunnelSummary, initAttribution, getAttribution } from './telemetry.js?v=pk24';
import {
  getMpStatus, initMultiplayer, setMultiplayerMode, refreshLiveWorld,
  getLiveTowerRivals, getLiveRankingsCache, getTaxVaultSummary, claimTaxThroneVault,
  recordHuntTaxTribute, syncAvatarSnapshot, reportTowerVictory, reportRevengeResolved,
  fetchCloudBackup, redeemCouponCode, clearAuthSessionForFreshStart, deleteMyAccountOnServer,
  verifyIapReceiptOnServer, fetchMyIapSummary,
  getAuthAccountInfo, linkGuestWithEmail, loginWithEmail, sendPasswordResetEmail,
  updateAccountPassword, consumeRecoveryHashFromUrl,
  setSeason2ServerCallbacks, getSeason1ArchiveHof, claimReferralCodeOnServer, pullCloudIfNewer,
} from './multiplayer.js?v=pk24';

// v9.27.0: Imperial Joseon Sangpyeong Tongbo Coin & Shard Icons
const CREST_IC = '<img class="ic-crest" src="./art/sprites/crest_moonlight.png?v=9270" alt="다이아" />';
const SHARD_IC = '<img class="ic-crest" src="./art/sprites/crest_shard.png?v=9270" alt="다이아 조각" />';
const CREST_SM = '<img class="ic-crest sm" src="./art/sprites/crest_moonlight.png?v=9270" alt="다이아" />';
const SHARD_SM = '<img class="ic-crest sm" src="./art/sprites/crest_shard.png?v=9270" alt="다이아 조각" />';

const S = loadState();
ensureDailyReset(S);
let activeView = 'forge';
let activeTowerSubtab = 'climb'; // 'climb' | 'dungeon' | 'dispatch'
let activeBagSubtab = 'vault'; // 'vault' | 'market' | 'crest'
// 0 = auto-select highest unlocked next challenge stage (bestStage + 1, capped at maxUnlocked)
const selectedDungeonStage = { scrolls: 0, charm: 0, gold: 0 };
let _nextDungeonChallenge = null;
let dispatchPickWeaponId = null;
let dispatchPickTierId = 'short';
let lastDuelReturnTarget = 'duel'; // 'duel' | 'dungeon' | 'rank'
let questsModalTab = 'daily'; // 'daily' | 'ach'
let ratesModalTab = 'enhance'; // 'enhance' | 'salvage' | 'dispatch'
let adPreviewRunning = false;
let rankFilter = 'all';
let activeTowerView = (S.activeTower === 2 && (S.ascensionTier || 0) >= 1) ? 2 : 1;
let selectedTowerFloor = S.occupiedZoneFloor
  ? Math.min(100, (S.occupiedTower === activeTowerView ? S.occupiedZoneFloor : 10))
  : 10;
let floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
let activeScoutRival = null;
let selectedBuffId = null;
let pausedTowerForSetup = false;

function _getHeldMinutes(now = Date.now()) {
  if (!S.occupiedZoneFloor || !S.occupiedSinceAt) return 0;
  return Math.max(0, (now - S.occupiedSinceAt) / 60000);
}

function _prestigeBadgeHtml(pureStars = 0) {
  const b = getRawPrestigeBadge(pureStars);
  if (!b) return '';
  return ` <span class="prestige-badge ${b.tier}">${b.label}</span>`;
}

function _fmtCountdown(ms) {
  const sec = Math.max(0, Math.ceil(Number(ms || 0) / 1000));
  if (sec <= 0) return '완료!';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}시간 ${String(m).padStart(2, '0')}분`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
let selectedBoardSlot = 0;
let setupModalTab = 'board';
let tomeFilterCat = 'all';
let pickedTomeId = null;
let pickedSlotMode = false;
let lastDragEndAt = 0;
let activeDragCleanup = null;

const $ = (id) => document.getElementById(id);

let toastT = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2050);
}

// =========================================================================
// 6-BOARD LIVE WEAPON RANKING & THRONE MAINTENANCE BONUS
// =========================================================================
function buildRankBoard(filterCls = 'all') {
  const rows = [];
  const seenKeys = new Set();
  for (const r of getLiveRankingsCache()) {
    if (r.isMe) continue;
    if (filterCls !== 'all' && r.cls !== filterCls) continue;
    const key = r.user_id ? `u:${r.user_id}` : `${r.nick}:${r.cls}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const pMeta = getPioneerRewardMeta(r.pioneer_tier);
    const pioneer = pMeta ? pMeta.badge : '';
    rows.push({
      me: false, isLiveUser: true, ownerKey: key,
      nick: `🌐${pioneer} ${r.nick}`,
      title: `🌐 실서버 랭커 (${r.dominated_floor || 0}F)`,
      rival: {
        id: `live_rank_${r.weapon_id}`,
        floor: Math.max(1, r.dominated_floor || 1),
        nick: r.nick,
        weapon: { cls: r.cls, lv: r.lv, pureStars: r.pureStars },
        armor: r.armor, enchant: r.enchant, offhand: r.offhand, rules: r.rules,
        masteryLv: r.masteryLv || 1,
        extremeId: r.extremeId || null,
        ascensionTier: r.ascensionTier ?? 0,
        ascensionMind: r.ascensionMind || 'mind_sword',
        simbeopId: r.simbeopId || null,
        simbeopStar: r.simbeopStar || null,
        hyeongStar: r.hyeongStar || null,
        heroLv: r.heroLv || 1,
        heroStats: r.heroStats || null,
        temperLv: r.temperLv || 0,
        bountyGold: Math.max(220, Math.round(calcEstimatedAuctionValue(r.lv, r.pureStars) * 0.25)),
        bountyStones: Math.max(2, Math.floor(r.lv / 2)),
      },
      cls: r.cls, lv: r.lv, pureStars: r.pureStars,
      armor: r.armor, enchant: r.enchant, offhand: r.offhand,
      score: Number(r.rank_score || calcLiveWeaponRankScore({ lv: r.lv, pureStars: r.pureStars })),
    });
  }
  for (const r of RANKER_SPARRING_NPCS) {
    if (filterCls !== 'all' && r.weapon.cls !== filterCls) continue;
    rows.push({
      me: false, isLiveUser: false, isSparringNpc: true, nick: r.nick, title: r.title, rival: r,
      cls: r.weapon.cls, lv: r.weapon.lv, pureStars: r.weapon.pureStars || 0,
      armor: r.armor, enchant: r.enchant || 'aegis', offhand: r.offhand,
      score: calcLiveWeaponRankScore(r.weapon),
    });
  }
  const myBest = getLiveBestWeapon(S, filterCls === 'all' ? null : filterCls);
  if (myBest) {
    const myArm = getActiveArmor(S, myBest.cls);
    const myEnc = getActiveEnchant(S);
    const myOh = getActiveOffhand(S, myBest.cls);
    const pMetaMe = getPioneerRewardMeta(S.pioneerTier);
    const pioneer = pMetaMe ? pMetaMe.badge : '';
    rows.push({
      me: true, nick: `${pioneer}${S.avatarName || '기사단장'} (나)`, title: myBest.makerMark || '성광 대장장이', rival: null,
      cls: myBest.cls, lv: myBest.lv, pureStars: myBest.pureStars || 0,
      armor: myArm.id, enchant: myEnc.id, offhand: myOh.id,
      score: calcLiveWeaponRankScore(myBest) + 1,
    });
  }
  rows.sort((a, b) => b.score - a.score);
  return rows;
}

function getMyRank(filterCls = 'all') {
  const rows = buildRankBoard(filterCls);
  const idx = rows.findIndex(r => r.me);
  return idx >= 0 ? (idx + 1) : rows.length + 1;
}

function getMyBestBoardRank() {
  let best = getMyRank('all');
  const seen = new Set(S.weapons.map(w => w.cls));
  for (const cls of seen) {
    const r = getMyRank(cls);
    if (r < best) best = r;
  }
  return best;
}

// =========================================================================
// REAL-TIME ONLINE AUTO-DEPOSIT + OFFLINE/TAX BANK CLAIM SEPARATION
// =========================================================================
let _lastPassiveSaveAt = Date.now();

function settleOfflinePassiveOnReturn(now = Date.now()) {
  const lastMs = Number(S.lastIncomeClaimAt || now);
  const elapsedSec = Math.max(0, (now - lastMs) / 1000);
  if (elapsedSec < 60) return false;
  const bestR = getMyBestBoardRank();
  const acc = calcAccruedPassive(S, now, bestR);
  if (acc.gold > 0 || acc.stones > 0 || acc.charmShards > 0 || acc.scrolls > 0) {
    S.offlineBankGold = (S.offlineBankGold || 0) + acc.gold;
    S.offlineBankStones = (S.offlineBankStones || 0) + acc.stones;
    S.offlineBankShards = (S.offlineBankShards || 0) + (acc.charmShards || 0);
    S.offlineBankScrolls = (S.offlineBankScrolls || 0) + (acc.scrolls || 0);
    S.offlineBankMins = Math.min(240, +((S.offlineBankMins || 0) + acc.mins).toFixed(1));
  }
  S.lastIncomeClaimAt = now;
  saveState(S);
  return acc.gold > 0 || acc.stones > 0 || acc.charmShards > 0 || acc.scrolls > 0;
}

function tickOnlineAutoIncome(now = Date.now()) {
  const lastMs = Number(S.lastIncomeClaimAt || now);
  const elapsedSec = Math.max(0, (now - lastMs) / 1000);
  if (elapsedSec >= 60) {
    settleOfflinePassiveOnReturn(now);
    return;
  }
  if (elapsedSec <= 0.05) return;
  const rates = calcPassiveRates(
    S.occupiedZoneFloor || S.dominatedFloor || 0,
    S.bestFloor || 0,
    getMyBestBoardRank(),
    S.defenseStreak || 0,
    false,
    S.occupiedTower || 1,
    _getHeldMinutes(now),
  );
  const inActiveHunt = (activeView === 'tower' && tower.active);
  const liveGoldPerMin = inActiveHunt
    ? Math.round(rates.towerGoldPerMin * rates.throneMult)
    : rates.totalGoldPerMin;
  const liveStonesPerMin = inActiveHunt
    ? +(rates.towerStonesPerMin * rates.throneMult).toFixed(2)
    : rates.totalStonesPerMin;

  S.lastIncomeClaimAt = now;
  const elapsedMin = elapsedSec / 60;
  accrueWeeklyGovernorMinutes(S, elapsedMin);
  if (liveGoldPerMin <= 0 && liveStonesPerMin <= 0 && (rates.shardsPerHour || 0) <= 0) return;

  const elapsedHr = elapsedSec / 3600;
  S.passiveGoldCarry = (S.passiveGoldCarry || 0) + liveGoldPerMin * elapsedMin;
  S.passiveStoneCarry = (S.passiveStoneCarry || 0) + liveStonesPerMin * elapsedMin;
  S.passiveShardCarry = (S.passiveShardCarry || 0) + (rates.shardsPerHour || 0) * elapsedHr;
  S.passiveScrollCarry = (S.passiveScrollCarry || 0) + (rates.scrollsPerHour || 0) * elapsedHr;
  const addG = Math.floor(S.passiveGoldCarry);
  const addS = Math.floor(S.passiveStoneCarry);
  const addSh = Math.floor(S.passiveShardCarry);
  const addSc = Math.floor(S.passiveScrollCarry);
  S.passiveGoldCarry -= addG;
  S.passiveStoneCarry -= addS;
  S.passiveShardCarry -= addSh;
  S.passiveScrollCarry -= addSc;

  if (addG > 0 || addS > 0 || addSh > 0 || addSc > 0) {
    S.gold += addG;
    S.stones += addS;
    if (addSh > 0) S.charmShards = (S.charmShards || 0) + addSh;
    if (addSc > 0) S.scrolls = (S.scrolls || 0) + addSc;
    if ($('hudGold')) $('hudGold').textContent = fmtNum(S.gold);
    if ($('hudStones')) $('hudStones').textContent = fmtNum(S.stones);
    if ($('hudCrests')) $('hudCrests').textContent = fmtNum(S.tickets || 0);
    if (addSh > 0 || addSc > 0) {
      showToast(`👑 챔피언 자동 징수!${addSh > 0 ? ` 🧿조각+${addSh}` : ''}${addSc > 0 ? ` · 📜스킬북+${addSc}` : ''}`);
    }
    if (now - _lastPassiveSaveAt >= 5000) {
      saveState(S);
      _lastPassiveSaveAt = now;
    }
  }
}

async function _executePassiveClaim(offlineMult = 1, viaAd2x = false) {
  const now = Date.now();
  const mult = offlineMult >= 2 ? 2 : 1;
  const offG = Math.floor(S.offlineBankGold || 0) * mult;
  const offS = Math.floor(S.offlineBankStones || 0) * mult;
  const offSh = Math.floor(S.offlineBankShards || 0) * mult;
  const offSc = Math.floor(S.offlineBankScrolls || 0) * mult;
  const tax = getTaxVaultSummary(S, now);
  const hasTax = tax.holdsAny && tax.totalGold > 0;
  if (offG <= 0 && offS <= 0 && offSh <= 0 && offSc <= 0 && !hasTax) {
    showToast('🟢 온라인 자동 수급 중입니다! (오프라인 복귀·왕좌 세금이 쌓이면 여기서 수령)');
    return false;
  }
  S.gold += offG;
  S.stones += offS;
  S.charmShards = (S.charmShards || 0) + offSh;
  S.scrolls = (S.scrolls || 0) + offSc;
  S.offlineBankGold = 0;
  S.offlineBankStones = 0;
  S.offlineBankShards = 0;
  S.offlineBankScrolls = 0;
  S.offlineBankMins = 0;
  let taxClaimed = 0;
  if (hasTax) {
    const tr = await claimTaxThroneVault(S, now);
    if (tr.ok) taxClaimed = tr.gold;
  }
  saveState(S);
  sfx.play(viaAd2x ? 'jackpot' : 'clear', viaAd2x ? 0.78 : 0.65, 1.08, 60);
  const totalG = offG + taxClaimed;
  const titlePrefix = viaAd2x
    ? (S.adFree ? '✨ 오프라인 2배 즉시 수령!' : '📺 오프라인 2배 수확 완료!')
    : (offG > 0 ? '🎁 오프라인·세금 수령!' : '💰 왕좌 세금 수령!');
  showToast(`${titlePrefix} 🪙+${fmtNum(totalG)}G${(offG > 0 && taxClaimed > 0) ? ` (💰세금 +${fmtNum(taxClaimed)}G)` : ''}${offS > 0 ? ` · 🪨+${offS}` : ''}${offSh > 0 ? ` · 🧿조각+${offSh}` : ''}${offSc > 0 ? ` · 📜+${offSc}` : ''}`);
  refreshAllUI();
  return true;
}

function openOfflineClaimModal() {
  const now = Date.now();
  const offG = Math.floor(S.offlineBankGold || 0);
  const offS = Math.floor(S.offlineBankStones || 0);
  const offSh = Math.floor(S.offlineBankShards || 0);
  const offSc = Math.floor(S.offlineBankScrolls || 0);
  const mins = Math.round(Number(S.offlineBankMins || 0));
  const tax = getTaxVaultSummary(S, now);
  const hasTax = tax.holdsAny && tax.totalGold > 0;
  const left2x = getOffline2xAdLeft(S, now);

  const modal = $('modalOfflineClaim');
  if (!modal) { _executePassiveClaim(1, false); return; }

  const sub = $('offlineClaimSub');
  if (sub) {
    sub.textContent = mins > 0
      ? `⏱ 약 ${mins}분 동안 쌓인 오프라인 수련 보상입니다!`
      : '자리 비운 사이 쌓인 오프라인 수련 보상입니다!';
  }
  const sumEl = $('offlineClaimSummary');
  if (sumEl) {
    const pills = [];
    if (offG > 0) pills.push(`<span style="color:#fde68a;">🪙 ${fmtNum(offG)}G <b style="color:#4ade80;">→ 2배 ${fmtNum(offG * 2)}G</b></span>`);
    if (offS > 0) pills.push(`<span style="color:#e2e8f0;">🪨 강화석 +${fmtNum(offS)} <b style="color:#4ade80;">→ +${fmtNum(offS * 2)}</b></span>`);
    if (offSh > 0) pills.push(`<span style="color:#5eead4;">🧿 수호석 조각 +${offSh} <b style="color:#4ade80;">→ +${offSh * 2}</b></span>`);
    if (offSc > 0) pills.push(`<span style="color:#fcd34d;">📜 스킬북 +${offSc} <b style="color:#4ade80;">→ +${offSc * 2}</b></span>`);
    if (hasTax) pills.push(`<span style="color:#f7e4b4;font-size:10.5px;">💰 왕좌 세금 +${fmtNum(tax.totalGold)}G (고정 1배 함께 수령)</span>`);
    sumEl.innerHTML = pills.map(p => `<div style="font-size:12px;font-weight:800;line-height:1.45;">${p}</div>`).join('');
  }
  const btn2x = $('btnOfflineClaim2x');
  if (btn2x) {
    btn2x.disabled = left2x <= 0;
    btn2x.textContent = left2x <= 0
      ? `✅ 오늘 2배 수령 완료 (0/${REWARDED_AD_OFFLINE_DAILY_CAP})`
      : (S.adFree
        ? `✨ 광고 제거권 · 2배 즉시 수령! (${left2x}/${REWARDED_AD_OFFLINE_DAILY_CAP})`
        : `📺 광고 보고 2배 수령! (남은 ${left2x}/${REWARDED_AD_OFFLINE_DAILY_CAP})`);
  }
  modal.classList.add('open');
}

async function claimPassiveIncome() {
  const now = Date.now();
  settleOfflinePassiveOnReturn(now);
  const offG = Math.floor(S.offlineBankGold || 0);
  const offS = Math.floor(S.offlineBankStones || 0);
  const offSh = Math.floor(S.offlineBankShards || 0);
  const offSc = Math.floor(S.offlineBankScrolls || 0);
  const hasOffline = (offG > 0 || offS > 0 || offSh > 0 || offSc > 0);
  const tax = getTaxVaultSummary(S, now);
  const hasTax = tax.holdsAny && tax.totalGold > 0;
  if (!hasOffline && !hasTax) {
    showToast('🟢 온라인 자동 수급 중입니다! (오프라인 복귀·왕좌 세금이 쌓이면 여기서 수령)');
    return;
  }
  if (hasOffline && getOffline2xAdLeft(S, now) > 0) {
    openOfflineClaimModal();
    return;
  }
  await _executePassiveClaim(1, false);
}

let _bgBossGateToastFl = 0;

function _getBgClimbStatus() {
  if (!S.pickedStarter || (S.bestFloor || 0) < 1 || S.cfg.autoClimb === false || (S.bestFloor || 0) >= MAX_V1_FLOOR) {
    return { active: false, walled: false, bossGate: false, nextFloor: Math.min(MAX_V1_FLOOR, (S.bestFloor || 0) + 1), remSec: 0, recLv: 0 };
  }
  const nextFloor = Math.min(MAX_V1_FLOOR, (S.bestFloor || 0) + 1);
  if (nextFloor % 5 === 0) {
    return { active: false, walled: false, bossGate: true, nextFloor, remSec: 0, recLv: getHuntRecommendedLv(nextFloor), chk: null };
  }
  const av = getAvatarLoadout(S);
  const lo = calcLoadoutStats(av.weapon, av.armor.id, av.offhand.id, 0, av.rules, av.enchant.id);
  const wm = getWeaponMastery(S, av.weapon?.cls || 'hwando');
  const chk = calcBgClimbCheck(lo, nextFloor, wm.lv, S.ascensionTier || 0, S.cfg?.turbo || 1, getHeroCombatBonus(S));
  if (S.autoClimbWallFloor === nextFloor || !chk.ok) {
    return { active: false, walled: true, bossGate: false, nextFloor, remSec: 0, recLv: chk.recLv, chk };
  }
  const remSec = Math.max(1, Math.ceil(chk.secPerFloor - (S.bgClimbCarrySec || 0)));
  return { active: true, walled: false, bossGate: false, nextFloor, remSec, recLv: chk.recLv, chk };
}

function tickBackgroundAutoClimb(now = Date.now()) {
  // v10.1.0 Active Corridor Breakthroughs Only:
  // Never silently skip unexplored floors behind the player's back while idling in Forge!
  // Safe passive gold & stones from already-conquered floors still accrue via calcAccruedPassive().
  S.lastBgClimbAt = now;
  S.bgClimbCarrySec = 0;
  return false;
}

function updateIncomeWidgets() {
  const bestR = getMyBestBoardRank();
  const now = Date.now();
  const rates = calcPassiveRates(
    S.occupiedZoneFloor || S.dominatedFloor || 0,
    S.bestFloor || 0,
    bestR,
    S.defenseStreak || 0,
    false,
    S.occupiedTower || 1,
    _getHeldMinutes(now),
  );
  const offG = Math.floor(S.offlineBankGold || 0);
  const offS = Math.floor(S.offlineBankStones || 0);
  const claimableGold = offG;
  const claimableStones = offS;
  const hasClaimable = (claimableGold > 0 || claimableStones > 0);
  const hasRate = rates.totalGoldPerMin > 0;
  const bg = _getBgClimbStatus();

  const fPill = $('forgeIncomePill');
  const fBtn = $('btnClaimForge');
  if (fPill) {
    if (hasClaimable) {
      fPill.style.display = 'flex';
      $('forgeIncomeTxt').textContent = `🎁 +${fmtNum(claimableGold)}G${claimableStones > 0 ? `·🪨${fmtNum(claimableStones)}` : ''}`;
      if (fBtn) { fBtn.style.display = 'inline-block'; fBtn.disabled = false; }
    } else if (bg.active) {
      fPill.style.display = 'flex';
      $('forgeIncomeTxt').textContent = `⚔️ ${bg.nextFloor}F 회랑 돌파 가능! [사냥]에서 직접 격파 →${hasRate ? ` (+${fmtNum(rates.totalGoldPerMin)}G/분)` : ''}`;
      if (fBtn) fBtn.style.display = 'none';
    } else if (bg.bossGate) {
      fPill.style.display = 'flex';
      $('forgeIncomeTxt').textContent = `👑 ${bg.nextFloor}F 보스 관문 대기! [사냥·회랑]에서 직접 돌파 →${hasRate ? ` (+${fmtNum(rates.totalGoldPerMin)}G/분)` : ''}`;
      if (fBtn) fBtn.style.display = 'none';
    } else if (bg.walled && hasRate) {
      fPill.style.display = 'flex';
      $('forgeIncomeTxt').textContent = `🧱 ${bg.nextFloor}F 벽(권장+${bg.recLv}) · ${S.bestFloor || 0}F 방치 (+${fmtNum(rates.totalGoldPerMin)}G/분)`;
      if (fBtn) fBtn.style.display = 'none';
    } else if (hasRate) {
      fPill.style.display = 'flex';
      const occTxt = S.occupiedZoneFloor
        ? `${S.occupiedTower === 2 ? '2탑 ' : ''}${S.occupiedZoneFloor}F 왕좌`
        : '무소유';
      $('forgeIncomeTxt').textContent = `🟢 자동수급 · ${occTxt} · 사냥 ${S.bestFloor || 0}F (+${fmtNum(rates.totalGoldPerMin)}G/분)`;
      if (fBtn) fBtn.style.display = 'none';
    } else if (S.pickedStarter) {
      fPill.style.display = 'flex';
      const hb0 = getHeroCombatBonus(S);
      $('forgeIncomeTxt').textContent = `🌟 기사 Lv.${hb0.heroLv} · 🔨연단 Lv.${hb0.temperLv} (+${hb0.temperBon.statPct}%)`;
      if (fBtn) fBtn.style.display = 'none';
    } else {
      fPill.style.display = 'none';
    }
    const fStatBtn = $('btnForgeHeroStats');
    if (fStatBtn) {
      const hb = getHeroCombatBonus(S);
      fStatBtn.textContent = hb.heroStatPts > 0
        ? `📊 스탯 +${hb.heroStatPts}!`
        : (hb.temperLv > 0 ? `📊 스탯 Lv.${hb.heroLv}·🔨${hb.temperLv}` : `📊 스탯 Lv.${hb.heroLv}`);
      fStatBtn.classList.toggle('stat-pts-pulse', hb.heroStatPts > 0);
    }
  }
  renderNavBadges(claimableGold);

  const dTxt = $('duelIncomeTxt');
  const dBtn = $('btnClaimDuel');
  if (dTxt && dBtn) {
    if (hasClaimable) {
      dTxt.textContent = `🪙 +${fmtNum(claimableGold)}${claimableStones > 0 ? ` · 🪨+${claimableStones}` : ''}`;
      dBtn.style.display = 'inline-block';
      dBtn.disabled = false;
    } else if (hasRate) {
      dTxt.textContent = `🟢 ${fmtNum(rates.totalGoldPerMin)}G/분 자동`;
      dBtn.style.display = 'none';
    } else {
      dTxt.textContent = '10F 점령 시 자동수급';
      dBtn.style.display = 'none';
    }
  }
}

// =========================================================================
// v9.25.0 5-HERO PERSONALITIES & LIVE NON-BLOCKING EXPRESSION CUT-INS
// =========================================================================
const PORTRAIT_V = 'v=9250';
const HERO_PERSONA = {
  hwando: {
    name: '리온', title: '왕국 성기사', col: '#60a5fa',
    quotes: {
      win: '성광이 깃들었군요. 완벽한 벼림입니다!',
      ult: '성광 아래, 빈틈은 없다 — 일섬!!',
      crack: '어, 어라… 칼날에 금이?! 쇳물이 너무 뜨거웠나…!',
      shatter: '앗…! 내 성검가 산산조각…! 다시 벼려야 해!',
      lose: '아직 이대로 물러설 순 없어요. 한 번 더 벼립시다!',
    },
  },
  sword: {
    name: '아레스', title: '불굴의 장수', col: '#fb923c',
    quotes: {
      win: '하하하! 이 묵직한 타격감, 제대로 터졌구나!',
      ult: '모두 비켜라! 대검 폭쇄 일격이다!!',
      crack: '으악?! 잠깐, 내 대검가 금갔잖아!!',
      shatter: '말도 안 돼!! 산도 가르던 내 대검가…!',
      lose: '크윽… 분하지만 화끈한 승부였다! 다음엔 부순다!',
    },
  },
  dagger: {
    name: '카인', title: '삿갓 창기 낭인', col: '#2dd4bf',
    quotes: {
      win: '…좋군. 이 창끝, 더 예리해졌어.',
      ult: '보이지 않는 일격… 번개처럼 꿰뚫는다!',
      crack: '…! 이럴 수가, 창대에 금이 가다니…!',
      shatter: '제길…! 공들여 벼린 성창이 부서지다니…!',
      lose: '방심했다… 다음 번엔 그림자조차 남기지 않겠다.',
    },
  },
  bow: {
    name: '셀레나', title: '천재 한량 궁수', col: '#fbbf24',
    quotes: {
      win: '훗, 역시 내 손끝이 닿으면 안 될 게 없지~!',
      ult: '바람을 읽어볼까? 백발백중, 한 발로 끝내주지!',
      crack: '어라라?! 잠깐만, 활시위 쪽에 금 간 거 맞지?!',
      shatter: '이건 사기야!! 아끼던 명궁이 통째로 날아갔어…!',
      lose: '에이, 바람 탓이네 바람 탓! 다시 한 판 붙어!',
    },
  },
  staff: {
    name: '아리아', title: '여우불 도사', col: '#c084fc',
    quotes: {
      win: '후후♪ 여우불이 반짝이는 걸 보니 대길(大吉)이에요!',
      ult: '천지신명께 고하노니 — 여우불 천벌 낙뢰!!',
      crack: '어머나?! 스태프에 금이 쩍 갔어요! 큰일이다아~!',
      shatter: '으앙…! 여우불 구슬까지 깨져버렸잖아요…!',
      lose: '이건 잠깐 점괘가 어긋난 것뿐이에요. 다시 도전해요!',
    },
  },
};

const _preloadedHeroExprs = new Set();
function preloadHeroExprs(cls) {
  const c = HERO_PERSONA[cls] ? cls : 'hwando';
  if (_preloadedHeroExprs.has(c)) return;
  _preloadedHeroExprs.add(c);
  for (const m of ['idle', 'ult', 'win', 'shock']) {
    const im = new Image();
    im.src = `./art/portraits/expr_${c}_${m}.png?${PORTRAIT_V}`;
  }
}

let _cutinHideTimer = null;
let _cutinLastShownAt = 0;
function showHeroCutin(cls, mood, headline, quote, opts = {}) {
  const el = $('heroCutin');
  if (!el) return;
  const now = Date.now();
  const cd = opts.cooldownMs || 0;
  if (cd > 0 && now - _cutinLastShownAt < cd) return;
  _cutinLastShownAt = now;

  const c = HERO_PERSONA[cls] ? cls : 'hwando';
  const persona = HERO_PERSONA[c];
  const m = (mood === 'win' || mood === 'ult' || mood === 'shock') ? mood : 'idle';
  preloadHeroExprs(c);

  const img = $('heroCutinImg');
  const nm = $('heroCutinName');
  const hd = $('heroCutinHead');
  const qt = $('heroCutinQuote');
  if (img) img.src = `./art/portraits/expr_${c}_${m}.png?${PORTRAIT_V}`;
  if (nm) nm.textContent = persona.name;
  if (hd) hd.textContent = headline || persona.title;
  if (qt) qt.textContent = quote || persona.quotes[m] || '';

  el.style.setProperty('--cut-col', persona.col);
  el.classList.remove('mood-win', 'mood-ult', 'mood-shock', 'show');
  void el.offsetWidth; // Force CSS reflow so repeated strikes animate cleanly
  el.classList.add(`mood-${m}`, 'show');

  clearTimeout(_cutinHideTimer);
  _cutinHideTimer = setTimeout(() => {
    el.classList.remove('show');
  }, opts.durMs || 1550);
}

let _forgeMoodTimer = null;
function flashForgeHeroMood(cls, mood, durMs = 1800) {
  const fAva = $('fHeroAva');
  if (!fAva) return;
  const c = HERO_PERSONA[cls] ? cls : 'hwando';
  const m = (mood === 'win' || mood === 'ult' || mood === 'shock') ? mood : 'idle';
  preloadHeroExprs(c);
  fAva.dataset.cls = c;
  fAva.dataset.moodUntil = String(Date.now() + durMs);
  fAva.src = `./art/portraits/expr_${c}_${m}.png?${PORTRAIT_V}`;
  clearTimeout(_forgeMoodTimer);
  _forgeMoodTimer = setTimeout(() => {
    const curAva = $('fHeroAva');
    if (!curAva) return;
    curAva.dataset.moodUntil = '0';
    const curCls = WEAPON_CLASSES[getForgeWeapon(S)?.cls] ? getForgeWeapon(S).cls : c;
    curAva.dataset.cls = curCls;
    curAva.src = `./art/portraits/cls_${curCls}.png?${PORTRAIT_V}`;
  }, durMs);
}

// =========================================================================
// CONTROLLERS (FORGE, 100% AUTO AVATAR 1:1 DUEL, 100% AUTO-HUNT TOWER)
// =========================================================================
let _lastSharePayload = null;
const forge = new ForgeController($('forgeCanvas'), () => S, (out) => {
  if (out && out.kind !== 'anim_done') {
    incrementDailyQuest(S, 'dq_enhance', 1);
    const tRes = recordForgeTemperHit(S, out.kind);
    if (tRes.leveledUp) {
      showToast(`🔨 대장장이 연단 Lv.${tRes.newLv} (${tRes.bon.title})! 영구 공·체 +${tRes.bon.statPct}%${tRes.bon.goldDiscPct > 0 ? ` · 강화비 -${tRes.bon.goldDiscPct}%` : ''}`);
    }
    if (S.onboard && !S.onboard.enhanced && (S.maxEnhanceEver || 0) >= 1) S.onboard.enhanced = true;
    if (out.kind === 'success' || out.kind === 'great' || out.kind === 'pure') {
      S.autoClimbWallFloor = 0; // Weapon upgraded -> resume background auto-climb!
      if (S.huntFloorManual && (S.selectedFloor || 1) < Math.max(1, (S.bestFloor || 0) - 2)) {
        S.huntFloorManual = false; // Auto-lift out of low farm floor once weapon is upgraded!
      }
    }
    const rCls = WEAPON_CLASSES[out.cls] ? out.cls : (getForgeWeapon(S)?.cls || 'hwando');
    const per = HERO_PERSONA[rCls] || HERO_PERSONA.hwando;
    const resLv = out.newLv ?? getForgeWeapon(S)?.lv ?? 0;
    const fwNow = getForgeWeapon(S);
    if (out.kind === 'great') {
      flashForgeHeroMood(rCls, 'win', 2200);
      showHeroCutin(rCls, 'win', `🌟 +${resLv}강 대성공!!`, per.quotes.win, { durMs: 1750, cooldownMs: 600 });
      if (resLv >= 8) {
        _lastSharePayload = {
          kind: 'enhance', cls: rCls, lv: resLv, weaponName: getWeaponDisplayName(fwNow || { cls: rCls, lv: resLv }),
          seal: '大吉', headline: `🌟 +${resLv}강 깡강화 대성공!!`,
          subline: `${S.avatarName || '기사단장'} · ${per.name}(${WEAPON_CLASSES[rCls]?.label || ''}) · 2단 점프 신화!`,
          shareText: `🔥 [모루의 탑: 성검 강화] ${S.avatarName || '기사단장'}님 +${resLv}강 대성공!! 2강 한방 점프 성공했습니다ㅋㅋ 아르카디아 왕국 한양 노립니다!`,
        };
      }
    } else if (out.kind === 'success' || out.kind === 'pure') {
      flashForgeHeroMood(rCls, 'win', 1350);
      if (resLv >= 10 || out.kind === 'pure') {
        showHeroCutin(rCls, 'win', `✨ +${resLv}강 강화 성공!`, per.quotes.win, { durMs: 1400, cooldownMs: 2800 });
        _lastSharePayload = {
          kind: 'enhance', cls: rCls, lv: resLv, weaponName: getWeaponDisplayName(fwNow || { cls: rCls, lv: resLv }),
          seal: '大吉', headline: `🔥 +${resLv}강 깡강화 돌파!`,
          subline: `${S.avatarName || '기사단장'} · ${per.name}(${WEAPON_CLASSES[rCls]?.label || ''})${fwNow?.pureStars ? ` · 깡강 ${fwNow.pureStars}성` : ''}`,
          shareText: `🔥 [모루의 탑: 성검 강화] ${S.avatarName || '기사단장'}님 +${resLv}강 강화 성공! 무과금 왕국 깡강화 한 판 하실 분?`,
        };
      }
    } else if (out.kind === 'crack') {
      flashForgeHeroMood(rCls, 'shock', 2600);
      showHeroCutin(rCls, 'shock', '⚠️ 무기 첫 금감 생존!!', per.quotes.crack, { durMs: 2100, cooldownMs: 300 });
    } else if (out.kind === 'shatter') {
      flashForgeHeroMood(rCls, 'shock', 2800);
      showHeroCutin(rCls, 'shock', `💥 +${out.oldLv}강 파괴!!`, per.quotes.shatter, { durMs: 2200, cooldownMs: 300 });
      if ((out.oldLv || 0) >= 8) {
        _lastSharePayload = {
          kind: 'shatter', cls: rCls, lv: out.oldLv || 0, weaponName: `+${out.oldLv || 0} ${WEAPON_CLASSES[rCls]?.label || '무기'}`,
          seal: '碎劍', headline: `💀 +${out.oldLv || 0}강 장렬한 파괴...`,
          subline: `${S.avatarName || '기사단장'} · 원혼 불씨를 남기고 산산조각 났습니다`,
          shareText: `💀 [모루의 탑: 성검 강화] +${out.oldLv || 0}강 깡강화 지르다 산산조각 났습니다ㅋㅋㅋ 명복을 빌어주세요...`,
        };
      }
    } else if (out.kind === 'downgrade') {
      flashForgeHeroMood(rCls, 'shock', 2000);
    }
    recordEvent('enhance', { kind: out.kind, oldLv: out.oldLv });
    recordOnce('first_enhance', { kind: out.kind, oldLv: out.oldLv });
    saveState(S);
    syncAvatarSnapshot(S, getEquippedWeapon(S));
  }
  refreshAllUI();
});

function syncLiveBoardEl(el, ft) {
  if (!el || !ft || !Array.isArray(ft.slots)) return;
  if (ft.slots.length === 0) {
    if (el.dataset.sig !== 'empty') {
      el.dataset.sig = 'empty';
      el.innerHTML = `<div class="duel-empty-board">${ft.weaponInfo?.icon || '⚔️'} 순수 무기 + 기본 3초식 준비</div>`;
    }
    return;
  }
  const sig = ft.slots.map(s => `${s.id}:${s.idx}`).join('|');
  if (el.dataset.sig !== sig || el.children.length !== ft.slots.length) {
    el.dataset.sig = sig;
    el.innerHTML = ft.slots.map(s => {
      const startAt = (DUEL_V5_CONST.slotStartTimes[s.idx] ?? 1.0).toFixed(1);
      return `
        <div class="b-card">
          <div class="b-cd-fill"></div>
          <span class="b-idx">${s.idx + 1}번·${startAt}s</span>
          <span class="b-badge"></span>
          <div class="b-ic">${s.icon}</div>
          <div class="b-name">${s.label}</div>
          <div class="b-cd-txt">${s.baseCd.toFixed(1)}s</div>
        </div>
      `;
    }).join('');
  }
  const cards = el.children;
  for (let i = 0; i < ft.slots.length; i++) {
    const s = ft.slots[i];
    const c = cards[i];
    if (!c) continue;
    const pct = Math.max(0, Math.min(100, (s.prog / Math.max(0.1, s.baseCd)) * 100));
    const fill = c.firstElementChild;
    const badge = c.children[2];
    const cdTxt = c.children[5];
    if (fill) fill.style.height = `${pct.toFixed(0)}%`;
    c.classList.toggle('frozen', s.freezeT > 0);
    c.classList.toggle('firing', s.flashT > 0.14);
    if (badge) {
      badge.textContent = s.freezeT > 0 ? '❄️' : (s.flashT > 0.14 ? '⚡' : '');
    }
    if (cdTxt) {
      const rem = Math.max(0, s.baseCd - s.prog);
      cdTxt.textContent = s.freezeT > 0 ? `❄️${s.freezeT.toFixed(1)}` : `${rem.toFixed(1)}s`;
    }
  }
}

function renderStatusPillsHtml(ft) {
  const arr = [];
  if (ft.weaponInfo) {
    const remW = Math.max(0, ft.weaponInfo.cd - ft.weaponInfo.prog);
    arr.push(`<span class="dsp wp">${ft.weaponInfo.icon}${remW.toFixed(1)}s</span>`);
  }
  if (ft.atkBuff) arr.push('<span class="dsp" style="color:#5eead4;border-color:#2dd4bf;">🍃질풍↑</span>');
  if (ft.defBuff) arr.push('<span class="dsp def">🛡️방어↑</span>');
  if (ft.evaBuff) arr.push('<span class="dsp eva">💨회피↑</span>');
  if (ft.shred) arr.push('<span class="dsp shred">💔파갑</span>');
  if (ft.shield > 0) arr.push(`<span class="dsp sh">🛡️${fmtNum(ft.shield)}</span>`);
  if (ft.burn > 0) arr.push(`<span class="dsp br">🔥${ft.burn}</span>`);
  if (ft.poison > 0) arr.push(`<span class="dsp po">🩸${ft.poison}</span>`);
  if (ft.thorns) arr.push(`<span class="dsp th">🌵가시</span>`);
  return arr.join('');
}

function _render8StatGridHtml(st, statMult = 1) {
  const atk = Math.round((st.atk || 0) * statMult);
  const hp = Math.round((st.maxHp || 0) * statMult);
  const critPct = Math.round((st.crit || 0) * 100);
  const comboPct = Math.round((st.combo || 0) * 100);
  const penPct = Math.round((st.pen || 0) * 100);
  const defVal = Math.round(st.defense || 0);
  const drPct = Math.round(st.defDrPct || 0);
  const dodgePct = Math.round((st.dodge || 0) * 100);
  const counterPct = Math.round((st.counter || 0) * 100);
  return `
    <div class="stat-8grid">
      <div class="s8-cell" title="기본 공격력 (마스터리 반영)"><span class="s8-k">⚔️공격</span><span class="s8-v">${fmtNum(atk)}</span></div>
      <div class="s8-cell" title="최대 체력 (마스터리 반영)"><span class="s8-k">❤️체력</span><span class="s8-v">${fmtNum(hp)}</span></div>
      <div class="s8-cell off" title="치명타 확률 (×1.65배 · 상한 60%)"><span class="s8-k">💥치명</span><span class="s8-v">${critPct}%</span></div>
      <div class="s8-cell off" title="평타 추가 연격 확률 (상한 45%)"><span class="s8-k">⚡연격</span><span class="s8-v">${comboPct}%</span></div>
      <div class="s8-cell off" title="상대 방어 무시 + 회피 반감 (상한 60%)"><span class="s8-k">🎯관통</span><span class="s8-v">${penPct}%</span></div>
      <div class="s8-cell def" title="방어 수치 (피해 경감 = 방어/(방어+100))"><span class="s8-k">🛡️방어</span><span class="s8-v">${defVal}(${drPct}%)</span></div>
      <div class="s8-cell def" title="물리 회피 확률 (상한 30% · 필중/마법 관통)"><span class="s8-k">💨회피</span><span class="s8-v">${dodgePct}%</span></div>
      <div class="s8-cell def" title="피격·회피 시 즉시 반격 (상한 45% · 1.15s 쿨)"><span class="s8-k">🔄반격</span><span class="s8-v">${counterPct}%</span></div>
    </div>
  `;
}

const duel = new DuelController($('duelCanvas'), () => S, {
  onHud: (h) => {
    if (!h) return;
    $('dMeName').textContent = `${h.me.nick} (+${h.me.weapon.lv})`;
    $('dFoeName').textContent = `${h.foe.nick} (+${h.foe.weapon.lv})`;
    const meCls = WEAPON_CLASSES[h.me.weapon?.cls] ? h.me.weapon.cls : 'hwando';
    const foeCls = WEAPON_CLASSES[h.foe.weapon?.cls] ? h.foe.weapon.cls : 'hwando';
    const meAva = $('dMeAva');
    if (meAva && meAva.dataset.cls !== meCls) { meAva.dataset.cls = meCls; meAva.src = `./art/portraits/cls_${meCls}.png?v=9250`; }
    const foeAva = $('dFoeAva');
    if (foeAva && foeAva.dataset.cls !== foeCls) { foeAva.dataset.cls = foeCls; foeAva.src = `./art/portraits/cls_${foeCls}.png?v=9250`; }
    $('dMeHp').style.width = `${Math.max(0, Math.min(100, (h.me.hp / Math.max(1, h.me.maxHp)) * 100))}%`;
    $('dMeHpTxt').textContent = `${Math.ceil(h.me.hp)}/${h.me.maxHp}`;
    $('dFoeHp').style.width = `${Math.max(0, Math.min(100, (h.foe.hp / Math.max(1, h.foe.maxHp)) * 100))}%`;
    $('dFoeHpTxt').textContent = `${Math.ceil(h.foe.hp)}/${h.foe.maxHp}`;
    $('dMeStatus').innerHTML = renderStatusPillsHtml(h.me);
    $('dFoeStatus').innerHTML = renderStatusPillsHtml(h.foe);
    const fmtMStrip = (ft) => {
      const sb = ft.simbeop;
      const hy = ft.hyeong;
      const sbTxt = sb ? `<span style="color:${sb.col};">${sb.icon}${sb.label} ${'★'.repeat(sb.star)}</span>` : '';
      const hyTxt = hy ? `<span style="color:${hy.col};">${hy.icon}${hy.name} ${'★'.repeat(hy.star)}</span>` : '';
      const qiTxt = `<span style="color:${(ft.qi || 0) >= 100 ? '#fde047' : '#cbd5e1'};">🔥기력 ${Math.min(100, ft.qi || 0)}%</span>`;
      return `${sbTxt}<span>·</span>${hyTxt}<span style="margin-left:auto;">${qiTxt}</span>`;
    };
    if ($('dFoeMartial')) $('dFoeMartial').innerHTML = fmtMStrip(h.foe);
    if ($('dMeMartial')) $('dMeMartial').innerHTML = fmtMStrip(h.me);

    const ultBtn = $('btnDuelUlt');
    if (ultBtn) {
      const qi = Math.min(100, h.me.qi || 0);
      const ready = qi >= 100;
      ultBtn.classList.toggle('ready', ready);
      ultBtn.disabled = !ready;
      ultBtn.textContent = ready ? '⚡ 궁극기 발동! (+10%)' : `🔥 기력 ${qi}%`;
    }
    const autoBtn = $('btnDuelAutoUlt');
    if (autoBtn) {
      const isAuto = S.cfg.duelAutoUlt !== false;
      autoBtn.classList.toggle('on', isAuto);
      autoBtn.textContent = isAuto ? '🤖 자동' : '✋ 수동';
    }

    const tm = $('dTimer');
    tm.textContent = h.suddenDeath ? `🌑 월식 ${h.elapsed.toFixed(1)}s` : `⏱ ${h.elapsed.toFixed(1)}s`;
    tm.classList.toggle('blood', h.suddenDeath);
    $('dLiveNote').textContent = h.liveNote || '☯️ 왕국 각성 × 스킬 형 AI 격돌 중…';
  },
  onUlt: (ev) => {
    if (!ev?.isMe) return;
    const c = WEAPON_CLASSES[ev.cls] ? ev.cls : 'hwando';
    const per = HERO_PERSONA[c] || HERO_PERSONA.hwando;
    showHeroCutin(c, 'ult', `⚡ ${ev.label || '초절정 궁극기'}!!`, per.quotes.ult, { durMs: 1450, cooldownMs: 4000 });
  },
  onFinish: (res) => {
    ensureDailyReset(S);
    const r = res.rival;
    const prevWins = S.beatenRivals[r.id] || 0;
    const prevDom = S.dominatedFloor || 0;
    let gainGold = 0, gainStones = 0;
    let gainScrolls = 0, gainShards = 0, gainCharm = 0;
    let newDomUnlock = false;
    let xpGain = res.won ? 35 : 15;
    let rankerDailyGranted = false;

    const eqW = getEquippedWeapon(S);
    const eqCls = eqW?.cls || 'hwando';

    if (r.isDungeon) {
      // 🏯 1인 보스 던전 보스 토벌전 (왕좌 변동 없음 · 패배 시 열쇠 미차감 · v10.0 던전 관리자 +20% 특혜!)
      const rew = r.reward || { gold: r.bountyGold || 500, stones: r.bountyStones || 2, scrolls: 1, charmShards: 0, masteryXp: 40 };
      const govBon = getGovernorDungeonBonus(S.occupiedTower || 1, S.occupiedZoneFloor || 0, r.stage || 1);
      if (res.won) {
        S.duelWins = (S.duelWins || 0) + 1;
        consumeDungeonEntry(S, r.dungeonId);
        if (!S.dungeonBestStage) S.dungeonBestStage = { scrolls: 0, charm: 0, gold: 0 };
        if (r.stage > (S.dungeonBestStage[r.dungeonId] || 0)) {
          S.dungeonBestStage[r.dungeonId] = r.stage;
        }
        // v10.5.7 Auto-advance selected stage to the next unlocked stage immediately on clear!
        const dMaxFloorSt = getMaxUnlockedDungeonStage(S.bestFloor || 0);
        const dNextStage = Math.min(10, Math.max(1, Math.min(dMaxFloorSt, (S.dungeonBestStage[r.dungeonId] || 0) + 1)));
        selectedDungeonStage[r.dungeonId] = dNextStage;
        const m = govBon.active ? govBon.mult : 1.0;
        gainGold = Math.round((rew.gold || 0) * m);
        gainStones = Math.round((rew.stones || 0) * m);
        gainScrolls = Math.round((rew.scrolls || 0) * m);
        gainShards = (rew.charmShards || 0) + (govBon.active ? govBon.extraShard : 0);
        xpGain = Math.round((rew.masteryXp || 45) * m);
        S.gold += gainGold;
        S.stones += gainStones;
        S.scrolls = (S.scrolls || 0) + gainScrolls;
        S.charmShards = (S.charmShards || 0) + gainShards;
        incrementDailyQuest(S, 'dq_dungeon', 1);
        showToast(`🏯 ${r.dungeonName} ${r.stage}단 토벌 완료!${govBon.active ? ' (👑관리자 +20%!)' : ' (소탕 해금!)'}`);
      } else {
        S.duelLosses = (S.duelLosses || 0) + 1;
        xpGain = 15;
        gainGold = Math.max(40, Math.round((rew.gold || 200) * 0.12));
        S.gold += gainGold;
      }
    } else if (r.isMirrorSelf) {
      // 🪞 100F 정복 특전: 심연 환영 비무 (왕좌 변동 0% · 빌드 실전 검증 & 최단 기록 도전!)
      if (res.won) {
        S.duelWins = (S.duelWins || 0) + 1;
        S.duelStreak = (S.duelStreak || 0) + 1;
        xpGain = 35;
        gainGold = 320;
        gainStones = 2;
        const prevBest = Number(S.mirrorBestWinSec || 0);
        const isNewPb = !prevBest || res.elapsed < prevBest;
        if (isNewPb) S.mirrorBestWinSec = res.elapsed;
        S.gold += gainGold;
        S.stones += gainStones;
        showToast(`🪞 심연의 나를 넘어섰다!! (${res.elapsed}초${isNewPb ? ' · 최단 기록 갱신!' : ''})`);
      } else {
        S.duelLosses = (S.duelLosses || 0) + 1;
        xpGain = 15;
        gainGold = 90;
        gainStones = 1;
        S.gold += gainGold;
        S.stones += gainStones;
      }
    } else if (r.isRankerMatch) {
      // 🏆 1:1 랭커전 (왕좌 변동 없음 · 일일 10회 🧿수호석 조각 +1 · 📜스킬북 +1! 10회 이후에도 무제한 도전 & 골드/XP 획득)
      if (res.won) {
        S.duelWins = (S.duelWins || 0) + 1;
        S.duelStreak = (S.duelStreak || 0) + 1;
        gainGold = Math.max(180, Math.round((r.bountyGold || 400) * 0.35));
        gainStones = Math.max(1, Math.round((r.bountyStones || 2) * 0.5));
        if ((S.dailyRankerWins || 0) < DAILY_RANKER_REWARD_CAP) {
          S.dailyRankerWins = (S.dailyRankerWins || 0) + 1;
          gainShards = 1;
          gainScrolls = 1;
          rankerDailyGranted = true;
          showToast(`🏆 1:1 랭커전 승리 (${S.dailyRankerWins}/${DAILY_RANKER_REWARD_CAP})! 🧿수호석 조각 +1 · 📜스킬북 +1!`);
        } else {
          xpGain = 20;
          showToast(`🏆 1:1 랭커전 승리! (오늘 일일 보상 ${DAILY_RANKER_REWARD_CAP}/${DAILY_RANKER_REWARD_CAP} 완료 · 골드·수련 XP 획득)`);
        }
        S.gold += gainGold;
        S.stones += gainStones;
        S.scrolls = (S.scrolls || 0) + gainScrolls;
        S.charmShards = (S.charmShards || 0) + gainShards;
        incrementDailyQuest(S, 'dq_ranker', 1);
      } else {
        S.duelLosses = (S.duelLosses || 0) + 1;
        S.duelStreak = 0;
        gainGold = Math.max(45, Math.round((r.bountyGold || 300) * 0.12));
        gainStones = 1;
        S.gold += gainGold;
        S.stones += gainStones;
      }
    } else if (res.won) {
      // 👑 1:1 구역 왕좌 점령전
      S.duelWins = (S.duelWins || 0) + 1;
      S.duelStreak = (S.duelStreak || 0) + 1;
      S.beatenRivals[r.id] = prevWins + 1;
      const rTower = r.tower || 1;
      const rZoneFl = r.floor || 10;
      const moveRes = setOccupiedThrone(S, rTower, rZoneFl, Date.now());
      if (prevDom === 0 && (S.bestFloor || 0) === 0) S.lastIncomeClaimAt = Date.now();
      if (rTower === 1 && rZoneFl === 100) {
        activeTowerView = 2;
        selectedTowerFloor = 10;
        floorMapPage = 0;
      } else {
        activeTowerView = rTower;
        selectedTowerFloor = Math.min(100, rZoneFl === 100 ? 100 : rZoneFl + 10);
        floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
      }
      newDomUnlock = moveRes.moved || (rZoneFl > prevDom);
      const zoneRange = r.zoneRange || `${Math.max(1, rZoneFl - 9)}~${rZoneFl}F`;
      const prevTxt = moveRes.prevFloor ? ` (기존 ${moveRes.prevTower === 2 ? '2탑 ' : ''}${moveRes.prevFloor}F 자동 반납)` : '';
      showToast(`👑 ${rTower === 2 ? '2탑 ' : ''}${rZoneFl}F (${zoneRange}) 단독 점령!${prevTxt}`);
      if (rTower === 1 && rZoneFl === 100) {
        setTimeout(() => showToast('🌌 1차 탑 100F 정복! [2차 탑 승천]이 열렸습니다!'), 450);
      }
      const firstMult = prevWins === 0 ? 1.0 : 0.45;
      gainGold = Math.round(r.bountyGold * firstMult);
      gainStones = Math.max(1, Math.round(r.bountyStones * firstMult));
      gainScrolls = 1;
      if (prevWins === 0 && r.weapon.lv >= 10) {
        gainCharm = 1;
        S.elixirs = (S.elixirs || 0) + 1;
      }
      S.gold += gainGold;
      S.stones += gainStones;
      S.scrolls = (S.scrolls || 0) + gainScrolls;
    } else {
      S.duelLosses = (S.duelLosses || 0) + 1;
      S.duelStreak = 0;
      gainGold = Math.max(45, Math.round(r.bountyGold * 0.14));
      gainStones = 1;
      S.gold += gainGold;
      S.stones += gainStones;
    }
    const xpWithCatchup = Math.round(xpGain * getCatchupBonus(S.bestFloor || 0).xpMult);
    const mRes = grantWeaponMasteryXp(S, eqCls, xpWithCatchup);
    if (mRes.leveledUp) {
      setTimeout(() => showToast(`⚔️ [${WEAPON_CLASSES[eqCls]?.label}] 마스터리 Lv.${mRes.newLv} 달성!!`), 600);
    }
    if (S.onboard && !S.onboard.dueled) S.onboard.dueled = true;
    saveState(S);
    if (res.won && !r.isDungeon && !r.isMirrorSelf && !r.isRankerMatch && !String(r.id || '').startsWith('live_rank_')) {
      reportTowerVictory(S, r.serverSlot || r.floor, Number(res.elapsed || 2.0), eqW, { dmg: res.totalDmg || 0 });
    }
    syncAvatarSnapshot(S, eqW);
    recordEvent('duel_finish', { rival: r.id, tower: r.tower || 1, floor: r.floor, won: res.won, mode: r.isDungeon ? 'dungeon' : (r.isMirrorSelf ? 'mirror' : (r.isRankerMatch ? 'ranker' : 'throne')) });
    recordOnce('first_duel', { won: res.won, floor: r.floor });

    const zoneTag = r.isDungeon
      ? `${r.dungeonIcon} ${r.dungeonName} ${r.stage}단`
      : (r.isMirrorSelf ? '🪞 심연 환영' : (r.isRankerMatch ? `🏆 랭커` : `${(r.tower || 1) === 2 ? '2탑 ' : ''}${r.floor}F`));
    $('duelResTitle').textContent = res.won
      ? (r.isDungeon
        ? `🏯 ${r.dungeonName} ${r.stage}단 토벌 성공!!`
        : (r.isMirrorSelf
          ? '🪞 심연의 나를 넘어섰다!!'
          : (r.isRankerMatch
            ? `🏆 1:1 랭커전 ${r.nick} 격파!!`
            : (newDomUnlock ? `👑 ${zoneTag} 구역 왕좌 단독 점령!!` : `🏆 ${zoneTag} ${r.nick} 격파 성공!!`))))
      : (r.isMirrorSelf ? '🪞 심연의 나에게 아쉽게 패배…' : `💥 ${zoneTag} ${r.nick}에게 아쉽게 패배…`);
    $('duelResSub').innerHTML = res.won
      ? (r.isDungeon
        ? `교전 ${res.elapsed}초 · 잔여 체력 ${res.remainHpPct}% · <b>⚡ ${r.stage}단 즉시 소탕 해금!</b> · 숙련 +${xpGain}XP`
        : (r.isMirrorSelf
          ? `교전 ${res.elapsed}초 · 잔여 체력 ${res.remainHpPct}% · 최단 승리 기록 <b>${S.mirrorBestWinSec || res.elapsed}초</b> · 숙련 +${xpGain}XP`
          : (r.isRankerMatch
            ? `교전 ${res.elapsed}초 · 일일 랭커전 보상 <b>${S.dailyRankerWins}/${DAILY_RANKER_REWARD_CAP}회</b>${rankerDailyGranted ? ' (🧿조각+1 · 📜+1 지급!)' : ''} · 숙련 +${xpGain}XP`
            : `${newDomUnlock ? `🔥 <b>${zoneTag} (${r.zoneRange || zoneTag}) 단독 점령!</b> 1인 1왕좌 수금 개시! ` : ''}교전 ${res.elapsed}초 · 잔여 체력 ${res.remainHpPct}% · 📜스킬북 +${gainScrolls} · 숙련 +${xpGain}XP`)))
      : (r.isMirrorSelf
        ? `동일 스펙 거울과 ${res.elapsed}초 접전! 잔여 체력 <b>${res.foeHpPct}%</b> · 숙련 +${xpGain}XP · 3초식/각성 조합으로 돌파하세요!`
        : `${r.isDungeon ? '🔑 <b>열쇠는 차감되지 않았습니다!</b> ' : ''}상대 잔여 체력 <b>${res.foeHpPct}%</b> · 숙련 +${xpGain}XP 획득! 스킬 순서·궁극기 분기를 조정해 재도전하세요.`);

    const slotRowsHtml = (res.myBoardStats || []).map(s => {
      const detailParts = [`${s.fires}회`];
      if (s.dmg > 0) detailParts.push(`⚔️${fmtNum(s.dmg)}`);
      if (s.shield > 0) detailParts.push(`🛡️${fmtNum(s.shield)}`);
      if (s.heal > 0) detailParts.push(`💚${fmtNum(s.heal)}`);
      if (s.dot > 0) detailParts.push(`🔥${s.dot}`);
      if (s.controlSec > 0) detailParts.push(`❄️${s.controlSec}s`);
      return `
        <div class="contrib-row">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.icon} ${s.label}</span>
          <div class="contrib-track"><div class="contrib-fill" style="width:${s.barPct}%;background:${s.col};"></div></div>
          <span style="font-size:10px;color:#cbd5e1;white-space:nowrap;">${detailParts.slice(0, 2).join(' ')} (${s.sharePct}%)</span>
        </div>
      `;
    }).join('');

    const rewParts = [];
    if (gainGold > 0) rewParts.push(`🪙 +${fmtNum(gainGold)}G`);
    if (gainStones > 0) rewParts.push(`🪨 +${gainStones}`);
    if (gainScrolls > 0) rewParts.push(`📜 +${gainScrolls}`);
    if (gainShards > 0) rewParts.push(`🧿 조각 +${gainShards}`);
    if (gainCharm > 0) rewParts.push(`🧿 희귀 수호석 +${gainCharm}!`);
    const rewTitle = r.isDungeon
      ? (res.won ? '🏯 보스 던전 토벌 보상' : '🛡️ 던전 수련 보상 (열쇠 보존)')
      : (r.isMirrorSelf ? '🪞 심연 환영 비무 수련 보상' : (r.isRankerMatch ? (res.won ? '🏆 1:1 랭커전 보상' : '🛡️ 랭커전 수련 보상') : (res.won ? '🎁 점령·수련 보상' : '🛡️ 격투 수련 보상')));

    $('btnDuelToLobby').textContent = r.isDungeon ? '🏯 던전 복귀' : (r.isRankerMatch ? '🏆 랭킹 복귀' : '🗼 왕국 복귀');
    const nextDngBtn = $('btnDuelNextDungeon');
    _nextDungeonChallenge = null;
    if (nextDngBtn) {
      const nextSt = r.isDungeon ? (Number(r.stage || 1) + 1) : 0;
      const maxUnlSt = r.isDungeon ? getMaxUnlockedDungeonStage(S.bestFloor || 0) : 0;
      const canNextDng = !!(res.won && r.isDungeon && nextSt <= 10 && nextSt <= maxUnlSt
        && (getDungeonFreeLeft(S, r.dungeonId) >= 1 || (S.dungeonKeys || 0) >= 1));
      if (canNextDng) {
        _nextDungeonChallenge = { dungeonId: r.dungeonId, stage: nextSt };
        nextDngBtn.textContent = `⚔️ ${nextSt}단 바로 도전!`;
        nextDngBtn.style.display = '';
      } else {
        nextDngBtn.style.display = 'none';
      }
    }
    const shareBtn = $('btnDuelShareCard');
    if (shareBtn) {
      const canShareWin = res.won && !r.isDungeon && (!r.isRankerMatch || r.isMirrorSelf);
      shareBtn.style.display = canShareWin ? '' : 'none';
      if (canShareWin) {
        const office = r.isMirrorSelf ? '100F 심연 환영 격파' : getProvinceOfficeTitle(r.tower || 1, r.floor || 10);
        const prov = getProvinceByFloor(r.floor || 10);
        const eqCur = getEquippedWeapon(S);
        const curCls = eqCur?.cls || eqCls;
        _lastSharePayload = {
          kind: 'throne', cls: curCls, lv: eqCur?.lv || 0,
          weaponName: getWeaponDisplayName(eqCur || { cls: curCls, lv: 0 }),
          seal: '王座',
          headline: r.isMirrorSelf ? `🪞 심연 환영 격파 (${res.elapsed}초)!` : `👑 ${office} 등극!!`,
          subline: `${S.avatarName || '기사단장'} · ${r.isMirrorSelf ? '한양 100F 정복자' : `${prov.name} (${r.floor}F) 점령`} · +${eqCur?.lv || 0}강`,
          shareText: r.isMirrorSelf
            ? `🪞 [모루의 탑: 성검 강화] ${S.avatarName || '기사단장'}님 한양 100F 심연 환영을 ${res.elapsed}초 만에 격파!`
            : `👑 [모루의 탑: 성검 강화] ${S.avatarName || '기사단장'}님 「${office}」(${r.floor}F) 왕좌 등극! 뺏어갈 사람 도전하세요ㅋㅋ`,
        };
      }
    }

    const mc = res.meCombat || {};
    const sr = res.simbeopReport || null;
    const combatBarHtml = `
      <div class="combat-stat-bar">
        <span style="color:#67e8f9;">💨회피 ${mc.dodges || 0}회</span>
        <span style="color:#fbbf24;">🔄반격 ${mc.counters || 0}회</span>
        <span style="color:#fef08a;">⚡연격 ${mc.combos || 0}회</span>
        <span style="color:#93c5fd;">🛡️방어경감 ${fmtNum(mc.mitigated || 0)}</span>
      </div>
    `;
    const simbeopHighlightHtml = sr ? (() => {
      const detail = sr.id === 'yusu'
        ? `잔상 회피·역습 <b>${sr.procs}회</b> · 역습 피해 <b>${fmtNum(sr.dmg)}</b>`
        : (sr.id === 'geumgang'
          ? `합(合) 쳐내기 <b>${sr.procs}회</b> · 방패 <b>${fmtNum(sr.shield)}</b> · 반격 <b>${fmtNum(sr.dmg)}</b>`
          : `광폭 연격 <b>${mc.combos || 0}회</b> · 혈전 증폭 <b>${sr.procs}회</b> (+${fmtNum(sr.dmg)})`);
      return `
        <div style="margin:6px 0 8px;padding:6px 9px;border-radius:6px;background:rgba(20,15,11,0.92);border:1px solid rgba(230,180,80,0.36);font-size:11px;color:#f7e4b4;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>${sr.icon} <b>${sr.label} ${sr.star}★</b> 실전 기여</span>
          <span style="color:#fde68a;">${detail}</span>
        </div>
      `;
    })() : '';

    const eqPersona = HERO_PERSONA[eqCls] || HERO_PERSONA.hwando;
    const resHeroHtml = `
      <div class="duel-res-hero ${res.won ? 'win' : 'lose'}">
        <img src="./art/portraits/expr_${eqCls}_${res.won ? 'win' : 'shock'}.png?v=9250" alt="${eqPersona.name}" />
        <div style="min-width:0;flex:1;">
          <div style="font-size:11.5px;font-weight:900;color:${res.won ? '#fde047' : '#fda4af'};margin-bottom:2px;">
            ${eqPersona.name} · ${eqPersona.title}
          </div>
          <div style="font-size:12px;font-weight:800;color:#f8fafc;line-height:1.35;word-break:keep-all;">
            "${res.won ? eqPersona.quotes.win : eqPersona.quotes.lose}"
          </div>
        </div>
      </div>
    `;

    const defeatRxList = !res.won ? getDefeatPrescriptions(S, { recLv: Number(r.weapon?.lv || 1) }) : [];
    const defeatRxHtml = defeatRxList.length > 0 ? `
      <div class="defeat-rx-box">
        <div style="font-size:11.5px;font-weight:900;color:#5eead4;">🩺 패배 극복 · 지금 가장 빨리 세지는 방법</div>
        ${defeatRxList.map((rx, idx) => `
          <div class="defeat-rx-row">
            <div style="min-width:0;flex:1;">
              <div style="font-size:11.5px;font-weight:900;color:#f7e4b4;">${rx.icon} ${rx.title}</div>
              <div style="font-size:10px;color:#cbd5e1;margin-top:1px;">${rx.sub}</div>
            </div>
            <button type="button" class="mini-btn teal" data-defeat-rx="${idx}" style="padding:5px 9px;font-size:10.5px;flex-shrink:0;white-space:nowrap;">${rx.cta} →</button>
          </div>
        `).join('')}
      </div>
    ` : '';

    $('duelResBody').innerHTML = `
      ${resHeroHtml}
      <div class="sec-card gold" style="text-align:center;">
        <div style="font-size:13.5px;font-weight:900;color:var(--gold-lt);">
          ${rewTitle}: ${rewParts.join(' · ')}
        </div>
      </div>
      ${defeatRxHtml}
      <div class="sec-card">
        <div style="font-size:12.5px;font-weight:900;color:#5eead4;margin-bottom:6px;">
          📊 무기 · 3초식 기여도 리포트 <span style="font-size:10.5px;color:#cbd5e1;font-weight:700;">(딜 ${fmtNum(res.totalDmg)} · 방패 ${fmtNum(res.totalShield)} · 힐 ${fmtNum(res.totalHeal)})</span>
        </div>
        ${combatBarHtml}
        ${simbeopHighlightHtml}
        <div style="display:flex;flex-direction:column;gap:5px;">${slotRowsHtml}</div>
        <div style="margin-top:7px;padding:7px 8px;border-radius:7px;background:rgba(16,12,9,0.88);border:1px solid rgba(184,139,74,0.28);font-size:11px;color:#fef3c7;line-height:1.45;">
          💡 ${res.insight}
        </div>
      </div>
    `;
    if ($('duelResBody')) {
      $('duelResBody').querySelectorAll('[data-defeat-rx]').forEach((b) => {
        b.addEventListener('click', () => {
          const rx = defeatRxList[Number(b.dataset.defeatRx)];
          if (!rx) return;
          sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40);
          $('modalDuelResult')?.classList.remove('open');
          $('duelArena').style.display = 'none';
          $('duelLobby').style.display = 'flex';
          navigateGuideRoute(rx.route);
        });
      });
    }
    $('modalDuelResult').classList.add('open');
    refreshAllUI();
  },
});

const _tHudPrev = {};
const setTextIf = (id, key, val) => {
  if (_tHudPrev[key] === val) return;
  _tHudPrev[key] = val;
  const el = $(id);
  if (el) el.textContent = val;
};
const setStyleIf = (id, prop, key, val) => {
  if (_tHudPrev[key] === val) return;
  _tHudPrev[key] = val;
  const el = $(id);
  if (el) el.style[prop] = val;
};

const tower = new TowerController($('towerCanvas'), () => S, {
  onMobKill: (ev) => {
    const reg = Number(ev.region) === 2 ? 2 : 1;
    const xp = calcMobKillHeroXp(ev.floor, ev.kind, getRegionBestFloor(S, reg), reg);
    const res = grantHeroXp(S, xp);
    if (res.leveledUp) {
      saveState(S);
      if (res.newLv === 2) {
        showToast(`🌟 첫 레벨 업! 기사 Lv.2 달성 · 우측 하단 [📊 스탯]에서 자유 스탯을 분배하세요!`);
      }
    }
    return res;
  },
  onHud: (h) => {
    const av = getAvatarLoadout(S);
    const reg = Number(h.region) === 2 ? 2 : 1;
    const isBoss = (h.floor % 5 === 0);
    const realm = getTowerRealm(h.floor, reg);
    const regPrefix = reg === 2 ? '2막 ' : '';
    setTextIf('tFloor', 'floor', h.isBreakthrough
      ? `${realm.icon} ${regPrefix}${h.floor}F ${realm.shortProv} ${isBoss ? '👑관문' : '돌파'}`
      : `${realm.icon} ${regPrefix}${h.floor}F ${realm.shortProv} 수련`);
    const tSec = Number(h.floorElapsed || 0).toFixed(1);
    setStyleIf('tCorridorFill', 'width', 'corrW', `${h.progressPct || 0}%`);
    setTextIf('tCorridorStage', 'corrSt', `${h.corridorStageLabel || '1구간 · 선봉'}${h.streak > 0 ? ` · 🔥연속+${Math.min(45, h.streak * 9)}%` : ''}`);
    const streakEl = $('tStreak');
    if (h.isTimeAttack) {
      const taLeft = Math.max(0, Number(h.timeAttackLeft || 0));
      setTextIf('tStreak', 'streak', `⏱ ${taLeft.toFixed(1)}s · ${h.corridorMeters || 0}/300보`);
      if (streakEl) streakEl.classList.toggle('time-attack-urgent', taLeft <= 10.0);
    } else {
      setTextIf('tStreak', 'streak', `${h.corridorMeters || 0}/300보 · ⏱${tSec}s`);
      if (streakEl) streakEl.classList.toggle('time-attack-urgent', false);
    }
    // v10.5.0 Live 3+1 Active Martial Skill Bar Update (zero DOM churn!)
    if (Array.isArray(h.skills)) {
      for (let si = 0; si < 3; si++) {
        const sk = h.skills[si];
        const b = $(`btnHuntSk${si}`);
        if (!sk || !b) continue;
        setTextIf(`skLbl${si}`, `skL${si}`, `${sk.icon}${sk.short}`);
        setTextIf(`skCd${si}`, `skC${si}`, sk.ready ? 'READY' : `${sk.cd.toFixed(1)}s`);
        const cdPct = sk.ready ? 0 : Math.min(100, Math.round((sk.cd / Math.max(0.1, sk.maxCd)) * 100));
        setStyleIf(`skCurtain${si}`, 'height', `skH${si}`, `${cdPct}%`);
        b.classList.toggle('ready', !!sk.ready);
      }
    }
    const ultBtn = $('btnHuntUltNow');
    if (ultBtn) {
      const uPct = Math.max(0, Math.min(100, Math.floor(h.ult || 0)));
      const uReady = uPct >= 100;
      setTextIf('skUltLbl', 'uLbl', uReady ? '🔥 필살!!' : '🔥 필살');
      setTextIf('skUltPct', 'uPct', uReady ? 'TAP!' : `${uPct}%`);
      setStyleIf('skUltFill', 'height', 'uFill', `${uPct}%`);
      ultBtn.classList.toggle('ult-ready', uReady);
    }
    const skAutoBtn = $('btnHuntAutoSkill');
    if (skAutoBtn) {
      const skAutoOn = h.autoSkill !== false;
      setTextIf('skAutoLbl', 'skAuto', skAutoOn ? '🤖 자동' : '✋ 수동');
      skAutoBtn.classList.toggle('auto-on', skAutoOn);
    }
    const hpPct = `${Math.round(Math.max(0, Math.min(100, (h.hp / Math.max(1, h.maxHp)) * 1000)) / 10)}%`;
    setStyleIf('tHpBar', 'width', 'hpW', hpPct);
    setTextIf('tHpTxt', 'hpTxt', `❤️ ${Math.ceil(h.hp)} / ${h.maxHp} · 💥필살기 ${h.ult}%`);
    const expNeed = Math.max(1, Number(h.heroXpNeed || 55));
    const expPct = h.heroLv >= MAX_HERO_LV ? 100 : Math.min(100, Math.floor((Number(h.heroXp || 0) / expNeed) * 100));
    setTextIf('tExpLv', 'expLv', `Lv.${h.heroLv || 1}`);
    setStyleIf('tExpFill', 'width', 'expW', `${expPct}%`);
    setTextIf('tExpTxt', 'expTxt', h.heroLv >= MAX_HERO_LV
      ? `MAX Lv.${MAX_HERO_LV}`
      : `EXP ${fmtNum(h.heroXp || 0)} / ${fmtNum(expNeed)} (${expPct}%)`);
    const hStatBtn = $('btnHuntHeroStats');
    if (hStatBtn) {
      const pts = Number(h.heroStatPts || 0);
      setTextIf('btnHuntHeroStats', 'hStatTxt', pts > 0 ? `📊 스탯 +${pts}!` : '📊 스탯');
      hStatBtn.classList.toggle('stat-pts-pulse', pts > 0);
    }
    setTextIf('tVault', 'vault', `${fmtNum(h.vaultGold)}G`);
    setTextIf('btnHuntSpeed', 'spd', `⏩ ×${S.cfg.turbo || 1}`);
    const autoOn = (S.cfg.autoClimb !== false);
    setTextIf('btnHuntAutoClimb', 'autoTxt', autoOn ? '🔁 자동등반' : '✋ 수동');
    const autoBtn = $('btnHuntAutoClimb');
    if (autoBtn) autoBtn.classList.toggle('auto-on', autoOn);
    const dodgeBtn = $('btnHuntDodge');
    if (dodgeBtn) {
      if (h.justWindow) {
        setTextIf('btnHuntDodge', 'dodgeTxt', '⚡ 반격!!');
        dodgeBtn.classList.toggle('just-ready', true);
        dodgeBtn.style.opacity = '1';
      } else if (!h.dashReady) {
        setTextIf('btnHuntDodge', 'dodgeTxt', `⏳ ${Number(h.dashCd || 0).toFixed(1)}s`);
        dodgeBtn.classList.toggle('just-ready', false);
        dodgeBtn.style.opacity = '0.72';
      } else {
        setTextIf('btnHuntDodge', 'dodgeTxt', '⚡ 회피');
        dodgeBtn.classList.toggle('just-ready', false);
        dodgeBtn.style.opacity = '1';
      }
    }
    const eqCls = av.weapon?.cls || 'hwando';
    const tAva = $('tHeroAva');
    if (tAva && tAva.dataset.cls !== eqCls) {
      tAva.dataset.cls = eqCls;
      tAva.src = `./art/portraits/cls_${WEAPON_CLASSES[eqCls] ? eqCls : 'hwando'}.png?v=9250`;
      preloadHeroExprs(eqCls);
    }
    const wm = getWeaponMastery(S, eqCls);
    const wMeta = WEAPON_CLASSES[eqCls] || WEAPON_CLASSES.hwando;
    const wLabel = wMeta?.label || '성기사';
    const wLv = Number(av.weapon?.lv || 0);
    setTextIf('btnHuntEditTactic', 'tag', `📜 스킬 Lv.${wm.lv}`);
    const showPush = (!h.isBreakthrough && h.nextBreakFloor <= MAX_V1_FLOOR && h.nextBreakFloor > h.floor);
    setStyleIf('btnHuntPushTop', 'display', 'pushD', showPush ? 'inline-block' : 'none');
    if (showPush) setTextIf('btnHuntPushTop', 'pushTxt', `🔥 ${regPrefix}${h.nextBreakFloor}F 돌파전`);
    if (h.bossHp > 0) {
      setStyleIf('tBossWrap', 'display', 'bossD', 'block');
      const bPct = `${Math.round(Math.max(0, Math.min(100, (h.bossHp / Math.max(1, h.bossMaxHp)) * 1000)) / 10)}%`;
      setStyleIf('tBossBar', 'width', 'bossW', bPct);
      setTextIf('tBossTxt', 'bossTxt', `${h.bossName || `👑 ${h.floor}F 보스`} · ${fmtNum(h.bossHp)} / ${fmtNum(h.bossMaxHp)}`);
    } else {
      setStyleIf('tBossWrap', 'display', 'bossD', 'none');
    }
    const synKey = h.synergies && h.synergies.length > 0 ? h.synergies.map(s => s.id).join(',') : '';
    if (_tHudPrev.synKey !== synKey) {
      _tHudPrev.synKey = synKey;
      const synRow = $('tSynRow');
      if (synKey) {
        synRow.style.display = 'flex';
        synRow.innerHTML = h.synergies.map(s => `<span class="syn-pill">${s.icon} ${s.name}</span>`).join('');
      } else {
        synRow.style.display = 'none';
      }
    }
    // v9.4.5: Always separate Equipped Weapon (+N강) from Martial Mastery (스킬 Lv.N) so players never confuse them!
    if (!synKey) {
      setStyleIf('tEquipPill', 'display', 'eqPillD', 'inline-block');
      setTextIf('tEquipPill', 'eqPillTxt', `${wMeta?.icon || '⚔️'} +${wLv} ${wLabel}`);
    } else {
      setStyleIf('tEquipPill', 'display', 'eqPillD', 'none');
    }
    if (!synKey && !showPush) {
      const spTag = realm.specialty?.tag || '';
      setStyleIf('tNextTomePill', 'display', 'ntD', 'inline-block');
      setTextIf('tNextTomePill', 'ntTxt', `${spTag} · 스킬 Lv.${wm.lv}`);
    } else {
      setStyleIf('tNextTomePill', 'display', 'ntD', 'none');
    }
  },
  onFarmWave: (info) => {
    const reg = Number(info.region) === 2 ? 2 : 1;
    const regTag = reg === 2 ? '2막 ' : '';
    S.gold += info.clearGold;
    S.stones += info.addStones;
    if (info.addElixir) S.elixirs += info.addElixir;
    if (info.addScrolls) S.scrolls = (S.scrolls || 0) + info.addScrolls;
    if (info.addCharmShards) S.charmShards = (S.charmShards || 0) + info.addCharmShards;
    if (S.onboard && !S.onboard.hunted) S.onboard.hunted = true;
    recordOnce('first_floor_clear', { floor: info.floor, region: reg });
    const rec = recordFloorClearTime(S, info.floor, info.elapsedSec, reg);
    const eqCls = getEquippedWeapon(S)?.cls || 'hwando';
    const mRes = grantWeaponMasteryXp(S, eqCls, info.addMasteryXp || 28);
    saveState(S);
    if (rec.isFirstClaim && rec.firstReward) {
      showToast(`🎉 ${regTag}${rec.fl}F 첫 기록(${rec.bestSec.toFixed(1)}s) 달성! ${_fmtRewardInline(rec.firstReward)}`);
    } else if (mRes.leveledUp) {
      showToast(`⚡ 실전 회랑 수련 돌파! [${WEAPON_CLASSES[eqCls]?.label}] 스킬 Lv.${mRes.newLv} 달성!!`);
    } else if (info.addCharmShards) {
      showToast(`🧿 ${regTag}${info.floor}F 구역 특산! 수호석 조각 +${info.addCharmShards} · ⚡+${mRes.xpGain}XP`);
    } else if (rec.isNewPb) {
      showToast(`⚡ ${regTag}${rec.fl}F 최단 기록 단축! (${rec.prevBestSec.toFixed(1)}s → ${rec.sec.toFixed(1)}s · 🪨+${reg === 2 ? 2 : 1} · +${fmtNum(rec.pbGold)}G)`);
    }
    $('hudGold').textContent = fmtNum(S.gold);
    $('hudStones').textContent = fmtNum(S.stones);
    if ($('hudCrests')) $('hudCrests').textContent = fmtNum(S.tickets || 0);
  },
  onFloorClear: (info) => {
    const reg = Number(info.region) === 2 ? 2 : 1;
    const regTag = reg === 2 ? '2막 ' : '';
    if (reg === 1 && info.floor === 1 && (S.dominatedFloor || 0) === 0 && (S.bestFloor || 0) <= 1) {
      S.lastIncomeClaimAt = Date.now();
      S.lastBgClimbAt = Date.now();
      S.bgClimbCarrySec = 0;
    }
    if (S.onboard && !S.onboard.hunted) S.onboard.hunted = true;
    recordOnce('first_floor_clear', { floor: info.floor, region: reg });
    if (reg === 1 && info.floor >= 100) S.tower1Cleared100 = true;
    S.autoClimbWallFloor = 0;
    const eqCls = getEquippedWeapon(S)?.cls || 'hwando';
    const scrollGain = info.addScrolls || (info.isBoss ? 2 : 1);
    S.scrolls = (S.scrolls || 0) + scrollGain;
    if (info.addCharmShards) S.charmShards = (S.charmShards || 0) + info.addCharmShards;
    const mRes = grantWeaponMasteryXp(S, eqCls, info.addMasteryXp || (info.isBoss ? 52 : 30));
    const rec = recordFloorClearTime(S, info.floor, info.elapsedSec, reg);

    if (info.autoContinue) {
      S.gold += info.clearGold;
      S.stones += info.addStones;
      if (info.addElixir) S.elixirs += info.addElixir;
      saveState(S);
      syncAvatarSnapshot(S, getEquippedWeapon(S));
      syncHuntRegionBar();
      $('hudGold').textContent = fmtNum(S.gold);
      $('hudStones').textContent = fmtNum(S.stones);
      if ($('hudCrests')) $('hudCrests').textContent = fmtNum(S.tickets || 0);
      const timeTag = rec.sec ? ` (${rec.sec.toFixed(1)}s)` : '';
      const firstTag = (rec.isFirstClaim && rec.firstReward) ? ` · 🎁첫기록 ${_fmtRewardInline(rec.firstReward)}` : '';
      const simTag = reg === 1 && rec.isFirstClaim && info.floor === 10
        ? ' · 🛡️ 금강각성 스킬서 개안!'
        : (reg === 1 && rec.isFirstClaim && info.floor === 20 ? ' · 🔥 폭풍각성 스킬서 개안!' : '');
      if (info.floor >= 10 && info.floor % 10 === 0) {
        const curRm = getTowerRealm(info.floor, reg);
        const nxtRm = info.floor < 100 ? getTowerRealm(info.floor + 1, reg) : null;
        const gradTxt = nxtRm
          ? ` → [${nxtRm.idx}구역 ${nxtRm.name}] 개방(${nxtRm.specialty?.tag})!`
          : (reg === 2 ? ' → 🌊 동해 드래곤 대륙 완전 정복!!' : ' → 🌊 신규 2막 [동해 드래곤 대륙 1~100F] 개방!!');
        showToast(`👑 ${regTag}${curRm.province} ${info.floor}F 정복${timeTag}!${gradTxt}${simTag}${firstTag}`);
      } else if (rec.isFirstClaim && rec.firstReward) {
        showToast(`⛩️ ${regTag}${info.floor}F 수문장 격파${timeTag}! ⚡+${mRes.xpGain}XP · ${_fmtRewardInline(rec.firstReward)}`);
      } else if (mRes.leveledUp) {
        showToast(`⚔️ [${WEAPON_CLASSES[eqCls]?.label}] 스킬 Lv.${mRes.newLv} 달성!!`);
      }
      return;
    }

    saveState(S);
    syncHuntRegionBar();
    selectedBuffId = null;
    $('clearTitle').textContent = info.isBoss ? `👑 ${regTag}${info.floor}F 보스 돌파 성공!` : `🔥 ${regTag}${info.floor}F 돌파 성공!`;
    const dropBox = $('clearTomeDrop');
    if (dropBox) {
      const wLabel = WEAPON_CLASSES[eqCls]?.label || '성기사';
      const simUnlockBanner = rec.isFirstClaim && info.floor === 10
        ? `<div style="margin-top:4px;color:#fde047;">☯️ <b>신규 스킬서 개안: [🛡️ 금강각성] 해금!</b></div>`
        : (rec.isFirstClaim && info.floor === 20
          ? `<div style="margin-top:4px;color:#fb7185;">☯️ <b>신규 스킬서 개안: [🔥 폭풍각성] 해금!</b></div>`
          : '');
      dropBox.innerHTML = `<div class="tome-drop-banner"><b style="color:var(--gold-lt);">📜 [${wLabel}] 스킬북 +${scrollGain} · 마스터리 +${mRes.xpGain}XP${mRes.leveledUp ? ` (🎉 Lv.${mRes.newLv} 달성!)` : ''}</b>${simUnlockBanner}</div>`;
      if (mRes.leveledUp) sfx.play('clear', 0.80, 1.1, 60);
    }
    const clearTimeHtml = rec.sec ? ` · ⏱ <b>${rec.sec.toFixed(1)}초</b>` : '';
    const speedClearHtml = info.speedClear?.achieved
      ? `<br/>⚡ <b style="color:#fde047;">S랭크 속공 보너스 (15초 이내)! +${fmtNum(info.speedClear.bonusGold)}G · 🪨+${info.speedClear.bonusStones}</b>`
      : '';
    const firstRecHtml = (rec.isFirstClaim && rec.firstReward)
      ? `<br/>🎁 첫 기록 보상: <b style="color:#5eead4;">${_fmtRewardInline(rec.firstReward)}</b>`
      : (rec.isNewPb ? `<br/>⚡ 최단 기록 단축! (${rec.prevBestSec.toFixed(1)}s → ${rec.sec.toFixed(1)}s · 🪨+1 · +${fmtNum(rec.pbGold)}G)` : '');
    const retroPass = (info.floor % 10 === 0 && !S.climbPassOwned) ? calcClimbPassRetroPreview(Math.max(S.bestFloor || 0, info.floor)) : null;
    const climbTeaserHtml = retroPass && retroPass.count > 0
      ? `<div style="margin-top:6px;padding:5px 8px;border-radius:5px;background:rgba(13,108,98,0.22);border:1px solid rgba(56,168,157,0.48);display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10.5px;color:#ccfbf1;"><span>🏯 등반 패스 누적 해금: <b>🧿${retroPass.elixirs}·📜${retroPass.scrolls}·🪨${fmtNum(retroPass.stones)}</b></span><button type="button" class="mini-btn teal" id="btnClearViewPass" style="padding:3px 7px;font-size:10px;flex-shrink:0;">확인 →</button></div>`
      : '';
    $('clearSub').innerHTML = `첫 돌파(+50%) <b>+${fmtNum(info.clearGold)}G · 🪨+${info.addStones}${info.addElixir ? ' · 🧿입문 수호석 +1!' : ''}</b>${clearTimeHtml}${speedClearHtml}${firstRecHtml}<br/>누적 전리품 <b>🪙 ${fmtNum(info.vaultGold)}G</b> · 사냥 수급 단가 영구 상승!${climbTeaserHtml}`;
    $('btnClearViewPass')?.addEventListener('click', () => {
      $('modalClear').classList.remove('open');
      activeBagSubtab = 'crest';
      switchView('bag');
    });
    const picks = [...HUNT_BUFFS].sort(() => Math.random() - 0.5).slice(0, 3);
    const box = $('clearBuffs');
    box.innerHTML = '';
    picks.forEach((b, i) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `<span style="font-size:24px;">${b.icon}</span><div><b>${b.name}</b><div style="font-size:11.5px;color:#e2dce8;">${b.desc}</div></div>`;
      btn.onclick = () => {
        selectedBuffId = b.id;
        [...box.children].forEach(c => c.style.borderColor = '');
        btn.style.borderColor = '#fbbf24';
      };
      if (i === 0) { selectedBuffId = b.id; btn.style.borderColor = '#fbbf24'; }
      box.appendChild(btn);
    });
    $('modalClear').classList.add('open');
    refreshAllUI();
  },
  onUlt: (ev) => {
    const c = WEAPON_CLASSES[ev?.cls] ? ev.cls : 'hwando';
    const per = HERO_PERSONA[c] || HERO_PERSONA.hwando;
    showHeroCutin(c, 'ult', `🔥 ${ev?.label || '필살기'}!!`, per.quotes.ult, { durMs: 1450, cooldownMs: 4500 });
  },
  onDefeat: (info) => {
    const reg = Number(info.region) === 2 ? 2 : 1;
    const regTag = reg === 2 ? '2막 ' : '';
    S.gold += info.rescuedGold;
    S.stones += info.vaultStones;
    S.elixirs += info.vaultElixirs;
    const av = getAvatarLoadout(S);
    const wm = getWeaponMastery(S, av.weapon?.cls || 'hwando');
    const hb = getHeroCombatBonus(S);
    const lo = calcLoadoutStats(av.weapon, av.armor?.id, av.offhand?.id, 0, av.rules, av.enchant?.id);
    const regBest = getRegionBestFloor(S, reg);
    const maxSearchFl = Math.max(1, Math.min(regBest || 1, Math.max(1, (info.floor || 1) - 1)));
    const safeFloor = findSafeComfortFloor(lo, maxSearchFl, wm.lv, S.ascensionTier || 0, hb, {
      minScore: 1.08,
      excludeFloor: info.floor || 0,
      region: reg,
    });
    if (info.floor > regBest) {
      S.autoClimbWallFloor = info.floor;
    }
    setRegionFloorState(S, reg, { selected: safeFloor });
    S.huntFloorManual = false;
    saveState(S);

    const recLv = Math.ceil(getHuntRecommendedLv(info.floor, reg));
    const steppedDown = safeFloor < (info.floor || 1);
    const lootTxt = info.rescuedGold > 0 ? ` (+${fmtNum(info.rescuedGold)}G 회수)` : '';
    const failPrefix = info.timeout ? `⏱️ ${regTag}${info.floor}F 제한시간 초과` : `🛡️ ${regTag}${info.floor}F 벽 도달`;
    showToast(steppedDown
      ? `${failPrefix} → ${regTag}${safeFloor}F 안전 사냥 자동 이동${lootTxt}`
      : `${failPrefix} (권장 +${recLv}강) · 잠시 후 재정비${lootTxt}`);
    showHuntWallPrescription(info.floor, recLv, steppedDown ? safeFloor : 0);
    refreshAllUI();

    if (_huntDefeatRespawnTimer) clearTimeout(_huntDefeatRespawnTimer);
    const delayMs = steppedDown ? 650 : 1150;
    _huntDefeatRespawnTimer = setTimeout(() => {
      _huntDefeatRespawnTimer = null;
      if (activeView === 'tower' && activeTowerSubtab === 'climb') {
        const curReg = getActiveHuntRegion(S);
        tower.startExpedition(getRegionSelectedFloor(S, curReg) || safeFloor || 1, curReg);
      }
    }, delayMs);
  },
});

let _huntDefeatRespawnTimer = null;

if (typeof window !== 'undefined' && location.hostname === '127.0.0.1' && location.port === '8798') {
  window.__qaHooks = { duel, tower, forge, getState: () => S, switchView, saveState, refreshAllUI, showHuntWallPrescription, navigateGuideRoute };
}

// =========================================================================
// VIEW ROUTER
// =========================================================================
function _stopTowerIfRunning() {
  if (_huntDefeatRespawnTimer) {
    clearTimeout(_huntDefeatRespawnTimer);
    _huntDefeatRespawnTimer = null;
  }
  if (!tower.active) return;
  const loot = tower.cashoutAndStop();
  if (loot.gold > 0 || loot.stones > 0 || loot.elixirs > 0) {
    S.gold += loot.gold; S.stones += loot.stones; S.elixirs += loot.elixirs;
    saveState(S);
    showToast(`🔥 탑 등반 익절 귀환! 🪙+${fmtNum(loot.gold)}G · 🪨+${loot.stones}`);
  }
}

function syncHuntRegionBar() {
  const b1 = $('btnHuntRegion1');
  const b2 = $('btnHuntRegion2');
  const reg = getActiveHuntRegion(S);
  const bf1 = Number(S.bestFloor || 0);
  const bf2 = Number(S.bestFloor2 || 0);
  const r2Open = isHuntRegionUnlocked(2, bf1);
  if (b1) {
    b1.textContent = `🗺️ 1막 아르카디아 왕국 (${bf1}/100F)`;
    b1.classList.toggle('on', reg === 1);
  }
  if (b2) {
    b2.textContent = r2Open
      ? `🌊 2막 드래곤 대륙 (${bf2}/100F)`
      : `🌊 2막 드래곤 대륙 🔒100F`;
    b2.classList.toggle('on', reg === 2);
    b2.classList.toggle('locked', !r2Open);
    b2.classList.toggle('ready-pulse', r2Open && bf2 === 0 && reg === 1);
  }
}

function switchHuntRegion(nextReg = 1) {
  const r = Number(nextReg) === 2 ? 2 : 1;
  if (r === 2 && !isHuntRegionUnlocked(2, S.bestFloor || 0)) {
    sfx.play('fail', 0.45, 0.92, 50);
    showToast(`🔒 1막 아르카디아 왕국 100F 정복 후 [🌊 2막 동해 드래곤 대륙]가 개방됩니다! (현재 ${S.bestFloor || 0}/100F)`);
    return false;
  }
  S.activeHuntRegion = r;
  S.huntFloorManual = false;
  S.autoClimbWallFloor = 0;
  saveState(S);
  syncHuntRegionBar();
  sfx.play('ui', 0.52, r === 2 ? 1.15 : 1.0, 40);
  if (activeView === 'tower' && activeTowerSubtab === 'climb') {
    switchTowerSubtab('climb');
  }
  return true;
}

function switchTowerSubtab(tab = 'climb') {
  if (activeTowerSubtab === 'climb' && tab !== 'climb') _stopTowerIfRunning();
  activeTowerSubtab = tab;
  $('subTabClimb')?.classList.toggle('on', tab === 'climb');
  $('subTabDungeon')?.classList.toggle('on', tab === 'dungeon');
  $('subTabDispatch')?.classList.toggle('on', tab === 'dispatch');
  if ($('towerStageWrap')) $('towerStageWrap').style.display = tab === 'climb' ? 'flex' : 'none';
  if ($('towerDungeonPanel')) $('towerDungeonPanel').style.display = tab === 'dungeon' ? 'flex' : 'none';
  if ($('towerDispatchPanel')) $('towerDispatchPanel').style.display = tab === 'dispatch' ? 'flex' : 'none';

  if (tab === 'climb') {
    const reg = getActiveHuntRegion(S);
    syncHuntRegionBar();
    const av = getAvatarLoadout(S);
    const wm = getWeaponMastery(S, av.weapon?.cls || 'hwando');
    const hb = getHeroCombatBonus(S);
    const lo = calcLoadoutStats(av.weapon, av.armor?.id, av.offhand?.id, 0, av.rules, av.enchant?.id);
    const bestFl = getRegionBestFloor(S, reg);
    let selFl = getRegionSelectedFloor(S, reg);
    const nextBreak = Math.min(MAX_V1_FLOOR, bestFl + 1);
    const nextChk = calcBgClimbCheck(lo, nextBreak, wm.lv, S.ascensionTier || 0, 1, hb, reg);
    const shouldPushBreak = (S.cfg.autoClimb !== false) && !S.huntFloorManual
      && bestFl < MAX_V1_FLOOR && S.autoClimbWallFloor !== nextBreak && (bestFl === 0 || nextChk.score >= 0.85);
    let autoSteppedNote = null;
    if (shouldPushBreak) {
      selFl = nextBreak;
    } else if (!S.huntFloorManual || selFl > Math.max(1, bestFl)) {
      const defFl = getDefaultHuntFloor(bestFl);
      const defChk = calcBgClimbCheck(lo, defFl, wm.lv, S.ascensionTier || 0, 1, hb, reg);
      if (defChk.score >= 0.90) {
        selFl = defFl;
      } else {
        const comfortFl = findSafeComfortFloor(lo, Math.max(1, bestFl), wm.lv, S.ascensionTier || 0, hb, { minScore: 0.94, region: reg });
        selFl = comfortFl;
        if (bestFl > comfortFl) {
          autoSteppedNote = { curLv: Number(av.weapon?.lv || 0), comfortFl, bestFl };
        }
      }
    }
    setRegionFloorState(S, reg, { selected: selFl });
    S.lastBgClimbAt = Date.now();
    tower.resize();
    tower.startExpedition(selFl, reg);
    if (autoSteppedNote) {
      const recLv = Math.ceil(getHuntRecommendedLv(autoSteppedNote.bestFl, reg));
      showHuntWallPrescription(autoSteppedNote.bestFl, recLv, autoSteppedNote.comfortFl);
    }
    recordOnce('first_hunt_enter', { floor: selFl, region: reg });
  } else if (tab === 'dungeon') {
    renderDungeonPanel();
  } else if (tab === 'dispatch') {
    renderDispatchPanel();
  }
}

function switchView(v) {
  if (_cutinHideTimer) { clearTimeout(_cutinHideTimer); _cutinHideTimer = null; }
  $('heroCutin')?.classList.remove('show');
  if (activeView === 'tower' && v !== 'tower') {
    _stopTowerIfRunning();
  }
  if (activeView === 'duel' && v !== 'duel') {
    duel.stop();
    $('duelArena').style.display = 'none';
    $('duelLobby').style.display = 'flex';
  }
  activeView = v;
  ['Forge', 'Duel', 'Tower', 'Bag'].forEach(n => {
    const low = n.toLowerCase();
    $('view' + n).classList.toggle('active', low === v);
  });
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.remove('active-forge', 'active-duel', 'active-tower', 'active-sub');
    if (b.dataset.view === v) {
      b.classList.add(v === 'forge' ? 'active-forge' : (v === 'duel' ? 'active-duel' : (v === 'tower' ? 'active-tower' : 'active-sub')));
    }
  });
  if (v === 'forge') { forge.resize(); bgm.setMood('forge'); }
  else if (v === 'duel') {
    bgm.setMood('forge');
    renderDuelLobby();
    refreshLiveWorld(S).then(() => {
      if (activeView === 'duel' && $('duelLobby').style.display !== 'none') renderDuelLobby();
    });
  }
  else if (v === 'tower') {
    bgm.setMood(activeTowerSubtab === 'climb' ? 'battle' : 'forge');
    switchTowerSubtab(activeTowerSubtab || 'climb');
  }
  else if (v === 'bag') { bgm.setMood('forge'); renderBag(); }
  refreshAllUI();
}

function isMirrorDuelUnlocked(state = S) {
  return (state.bestFloor || 0) >= 100
    || !!state.tower1Cleared100
    || ((state.occupiedTower || 1) === 1 && (state.occupiedZoneFloor || 0) >= 100)
    || (state.occupiedTower || 1) >= 2;
}

function buildMirrorShadowRival(state = S) {
  const eqW = getEquippedWeapon(state);
  const av = getAvatarLoadout(state, eqW);
  const myNick = String(state.nickname || '성광대장장이').trim() || '성광대장장이';
  return {
    id: 'mirror_self_100',
    isMirrorSelf: true,
    tower: state.occupiedTower || 1,
    floor: 100,
    displayTag: '🪞심연',
    zoneRange: '100F 심연 거울',
    nick: `심연의 ${myNick}`,
    weapon: { ...eqW },
    offhand: av.offhand?.id || 'talisman',
    rules: { board: [...(av.board || [])] },
    masteryLv: av.mastery?.lv || 1,
    extremeId: av.mastery?.extremeId || null,
    simbeopId: av.simbeop?.activeId || 'yusu',
    simbeopStar: av.simbeop?.activeStar || 1,
    hyeongStar: av.hyeong?.star || 1,
    ascensionTier: state.ascensionTier || 0,
    ascensionMind: state.ascensionMind || 'mind_sword',
    bountyGold: 600,
    bountyStones: 2,
  };
}

function getSmartNextGoalHint(state = S, fw = null, eqW = null) {
  const nextFl = (state.bestFloor || 0) + 1;
  const checkW = eqW || fw || getEquippedWeapon(state);
  if (nextFl <= MAX_V1_FLOOR && nextFl % 5 === 0 && (checkW?.lv || 0) >= getHuntRecommendedLv(nextFl)) {
    return `🎯 다음 목표: [사냥 ${nextFl}F 보스 관문] 돌파 준비 완료! 첫 기록 보상을 챙기세요.`;
  }
  const ascTier = state.ascensionTier || 0;
  const nextAscReq = getNextAscensionReqFloor(ascTier);
  if (nextAscReq > 0 && ((state.bestFloor || 0) >= nextAscReq || (ascTier === 0 && !!state.tower1Cleared100))) {
    return `🌌 다음 목표: [1:1 비무 → ${ascTier + 1}차 승천] 가능! 영구 공·체 +15%를 각성하세요.`;
  }
  if (canUpgradeAnyForgeTool(state)) {
    return '🔨 다음 목표: 망치·모루 승급 재료 충족! 상단 공방 버튼에서 성공률을 영구 강화하세요.';
  }
  if ((state.scrolls || 0) >= 2) {
    return `📜 다음 목표: 스킬북 ${state.scrolls}권 보유 중! [스킬]에서 내공·각성·형(形) 경지를 높이세요.`;
  }
  return getForgeChronicle(fw || checkW, state.shatterCount || 0);
}

function isSelfDuelTarget(r) {
  if (!r || r.isDungeon || r.isMirrorSelf) return false;
  if (r.isMe) return true;
  // v10.5.7 Live Throne Theft Guard: if another real player holds this throne on server,
  // it is NOT mine — allow immediate recapture challenge without having to vacate elsewhere first!
  if (r.isLiveUser && !r.isMe) return false;
  if (!r.isRankerMatch) {
    const rTw = Number(r.tower || 1);
    const rFl = Number(r.floor || 0);
    if (S.occupiedZoneFloor > 0 && (S.occupiedTower || 1) === rTw && S.occupiedZoneFloor === rFl) return true;
  }
  return false;
}

function _guideAwayFromOwnedThrone(rival) {
  const rTw = Number(rival?.tower || 1);
  const rFl = Number(rival?.floor || 0);
  if (rTw === 1 && rFl === 100) {
    activeTowerView = 2;
    selectedTowerFloor = 10;
    floorMapPage = 0;
    if (activeView === 'duel') renderDuelLobby();
    showToast('👑 100F은 이미 내 왕좌입니다! 다음 목표 [👑 초월 챔피언(2탑)]로 이동합니다.');
    return;
  }
  if (rFl > 0 && rFl < 100) {
    activeTowerView = rTw;
    selectedTowerFloor = Math.min(100, rFl + 10);
    floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
    if (activeView === 'duel') renderDuelLobby();
    showToast(`👑 ${rTw === 2 ? '2탑 ' : ''}${rFl}F은 이미 내가 점령 중입니다! 다음 층으로 이동합니다.`);
    return;
  }
  showToast('👑 이미 내가 점령 중인 최정상 왕좌입니다! [🏆 랭커전]에서 다른 고수와 겨뤄 보세요.');
}

function launchDuelAgainst(rival) {
  if (isSelfDuelTarget(rival)) {
    sfx.play('ui', 0.45, 0.96, 45);
    _guideAwayFromOwnedThrone(rival);
    return false;
  }
  const lock = rival.isMirrorSelf ? { unlocked: true } : getThroneUnlockStatus(rival, S);
  if (!lock.unlocked) {
    sfx.play('fail', 0.48, 0.90, 50);
    showToast(`🔒 ${lock.reason}`);
    if (lock.lockType === 'throne' && lock.reqPrevFloor > 0) {
      if (lock.reqPrevTower) activeTowerView = lock.reqPrevTower;
      selectedTowerFloor = lock.reqPrevFloor;
      floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
      if (activeView === 'duel') renderDuelLobby();
    } else if (lock.reqHuntFloor > 0) {
      activeTowerSubtab = 'climb';
      switchView('tower');
    }
    return false;
  }
  if (activeView !== 'duel') switchView('duel');
  $('modalRank').classList.remove('open');
  $('modalDuelResult').classList.remove('open');
  $('modalScoutRival')?.classList.remove('open');
  $('duelLobby').style.display = 'none';
  $('duelArena').style.display = 'flex';
  bgm.setMood('battle');
  duel.startDuel(rival);
  duel.resize();
  requestAnimationFrame(() => duel.resize());
  return true;
}

// =========================================================================
// UI RENDERERS
// =========================================================================
function refreshAllUI() {
  const fw = getForgeWeapon(S);
  const eqW = getEquippedWeapon(S);

  $('hudGold').textContent = fmtNum(S.gold);
  $('hudStones').textContent = fmtNum(S.stones);
  if ($('hudCrests')) $('hudCrests').textContent = fmtNum(S.tickets || 0);

  if (fw) {
    const fMeta = WEAPON_CLASSES[fw.cls] || WEAPON_CLASSES.hwando;
    const arm = getActiveArmor(S, fw.cls);
    const enc = getActiveEnchant(S);
    const oh = getActiveOffhand(S, fw.cls);
    const lo = calcLoadoutStats(fw, arm.id, oh.id, 0, S.rules, enc.id);
    const spareTag = (fw.id === eqW?.id) ? '' : ' [여분]';

    $('wTitle').innerHTML = `${getWeaponDisplayName(fw)}${_prestigeBadgeHtml(fw.pureStars)}${spareTag}`;
    const fAva = $('fHeroAva');
    if (fAva) {
      const fCls = WEAPON_CLASSES[fw.cls] ? fw.cls : 'hwando';
      preloadHeroExprs(fCls);
      const clsChanged = fAva.dataset.cls !== fCls;
      if (clsChanged || Number(fAva.dataset.moodUntil || 0) <= Date.now()) {
        fAva.dataset.cls = fCls;
        fAva.dataset.moodUntil = '0';
        fAva.src = `./art/portraits/cls_${fCls}.png?v=9250`;
      }
      if (!fAva.dataset.bound) {
        fAva.dataset.bound = '1';
        fAva.onclick = () => { sfx.unlock(); sfx.play('ui', 0.48, 1.06, 40); openAvatarSetup('status'); };
      }
    }
    const atkEl = $('wAtkLine');
    if (atkEl && !atkEl.dataset.bound) {
      atkEl.dataset.bound = '1';
      atkEl.onclick = () => { sfx.unlock(); sfx.play('ui', 0.48, 1.06, 40); openAvatarSetup('status'); };
    }
    const unlockedSlots = getUnlockedRawSlots(fw.lv);
    const nextM = getNextRawSlotMilestone(fw.lv);
    const rawCnt = Math.min(unlockedSlots, fw.pureStars || 0);
    if (unlockedSlots > 0) {
      $('wPure').style.display = 'inline-block';
      $('wPure').textContent = `🔥깡강 ${rawCnt}/${unlockedSlots} (+${rawCnt * RAW_STAT_PCT_PER}%)`;
    } else {
      $('wPure').style.display = 'none';
    }
    $('wCrack').style.display = fw.cracked ? 'inline-block' : 'none';
    const fwM = getWeaponMastery(S, fw.cls);
    const fwMBon = calcMasteryBonus(fwM.lv);
    const fwExt = fwM.extremeId ? WEAPON_EXTREMES[fwM.extremeId] : null;
    const effOv = calcEffectiveHeroOverview(S, null, fw);
    if (fw.id === eqW?.id) {
      $('wSub').textContent = `⚔️ 공 ${fmtNum(effOv.atk)} · ❤️ ${fmtNum(effOv.maxHp)}`;
    } else {
      const eqLabel = WEAPON_CLASSES[eqW?.cls]?.label || '';
      $('wSub').innerHTML = `🔨 보조 작업 중 · <button class="mini-btn teal" id="btnRestoreMainToForge" style="padding:1px 6px;font-size:9.5px;vertical-align:middle;">본무기(+${eqW?.lv || 0} ${eqLabel}) 복귀</button>`;
      if ($('btnRestoreMainToForge')) {
        $('btnRestoreMainToForge').onclick = () => {
          S.forgeTargetId = eqW.id;
          saveState(S);
          sfx.play('ui', 0.45, 1.05, 35);
          refreshAllUI();
        };
      }
    }
    if ($('btnForgeGearSetup')) {
      const hasMartialUp = ((S.maxEnhanceEver || 0) >= 1 && (S.bestFloor || 0) >= 1) && canUpgradeAnyMartial(S);
      $('btnForgeGearSetup').innerHTML = `📜 스킬 Lv.${fwM.lv}${fwExt ? `·${fwExt.short}` : ''}${hasMartialUp ? '<span class="up-dot-badge">UP</span>' : ' ⚙️'}`;
    }
    $('wAtkLine').textContent = `⚡ 전투력 ${fmtNum(effOv.cp)}`;

    const overallR = getMyRank('all');
    const clsR = getMyRank(fw.cls);
    $('btnLiveRankChip').textContent = `🏆 전체 #${overallR} · ${fMeta.label} #${clsR}`;
    const chronEl = $('forgeChronicle');
    const hasShareChip = !!(_lastSharePayload && (_lastSharePayload.kind === 'enhance' || _lastSharePayload.kind === 'shatter'));
    const showChron = !!(forge.lastNarrative || fw.cracked || hasShareChip);
    if (chronEl) {
      if (!showChron) {
        chronEl.style.display = 'none';
      } else {
        chronEl.style.display = 'flex';
        chronEl.style.alignItems = 'center';
        chronEl.style.justifyContent = 'center';
        const chronTxt = forge.lastNarrative || (fw.cracked
          ? '⚠️ [금감 경고] 1회 파괴 유예 사용됨! 다음 성공 시 균열 봉합 · 파괴 시 소멸!'
          : '');
        if (hasShareChip) {
          chronEl.innerHTML = `<span style="flex:1;min-width:0;">${chronTxt}</span> <button type="button" class="mini-btn gold" id="btnForgeShareInline" style="padding:2px 6px;font-size:9.5px;margin-left:5px;flex-shrink:0;pointer-events:auto;">📸 자랑</button>`;
          $('btnForgeShareInline')?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            openShareCardModal(_lastSharePayload);
          });
        } else {
          chronEl.textContent = chronTxt;
        }
      }
    }

    const snap = forge.hammer.active ? forge.strikeSnapshot : null;
    const hLv = S.hammerLv || 1;
    const aLv = S.anvilLv || 1;
    const elixirNeed = snap ? snap.elixirNeed : calcElixirCost(fw.lv, aLv);
    const elixirShortage = !snap && forge.useElixir && fw.lv >= 10 && S.elixirs < elixirNeed;
    const usingElixir = snap ? snap.usingElixir : (forge.useElixir && fw.lv >= 10 && S.elixirs >= elixirNeed);
    const isDivine = snap ? snap.isDivine : ((fw.divineLeft || 0) > 0);
    const sac = snap ? snap.sac : ((S.sacrificeBuff && S.sacrificeBuff.left > 0) ? S.sacrificeBuff : null);
    const odds = snap ? snap.odds : calcEnhanceOdds({
      lv: fw.lv, pity: S.pity, ember: S.ember, heat: S.forgeHeat || 0,
      useElixir: usingElixir, divineActive: isDivine, sacrifice: sac,
      hammerLv: hLv, anvilLv: aLv,
    });
    const baseCost = calcEnhanceCost(fw.lv, aLv);
    const pDisc = getPatronBonus(S.patronSpentKrw || 0).forgeGoldDisc || 0;
    const tDisc = calcTemperBonus(S.temperLv || 0).goldDiscPct / 100;
    const cost = (pDisc > 0 || tDisc > 0) ? { ...baseCost, gold: Math.max(10, Math.round(baseCost.gold * (1 - pDisc) * (1 - tDisc))) } : baseCost;
    const ftBtn = $('btnForgeTools');
    if (ftBtn) {
      const canUp = canUpgradeAnyForgeTool(S);
      ftBtn.textContent = canUp ? `⚒️ 공방 UP!` : `⚒️ 공방 ${aLv}/${hLv}`;
      ftBtn.style.borderColor = canUp ? '#fbbf24' : '';
      ftBtn.style.color = canUp ? '#fef08a' : '';
    }
    const missingStones = Math.max(0, cost.stones - S.stones);
    const totalGold = cost.gold + missingStones * 24;

    const sacEl = $('sacBanner');
    if (elixirShortage) {
      sacEl.style.display = 'block';
      sacEl.className = 'sac-pill mode-raw';
      sacEl.innerHTML = `🔒 수호석 부족 (${S.elixirs}/${elixirNeed}) · <button type="button" class="mini-btn teal" id="btnRescueMarket" style="padding:1px 6px;font-size:9.5px;">🏮암시장(${S.charmShards || 0}/5)</button> <button type="button" class="mini-btn" id="btnRescueCrest" style="padding:1px 6px;font-size:9.5px;border-color:#fde047;color:#fef08a;">✦수호팩</button>`;
    } else if (odds.mode === 'elixir') {
      sacEl.style.display = 'block';
      sacEl.className = 'sac-pill mode-elixir';
      sacEl.textContent = `🧿 수호석 보호 (×${elixirNeed}) · 파괴 0% · ${odds.safeLine ? '안전선 하락 없음' : '실패 시 -1강 (안전선 +10/+15/+20/+30/+40)'}`;
    } else if (odds.mode === 'sacrifice') {
      sacEl.style.display = 'block';
      sacEl.className = 'sac-pill';
      const scaleTag = (odds.sacScale && odds.sacScale < 1) ? ` · 고강보정 ${Math.round(odds.sacScale * 100)}%` : '';
      sacEl.textContent = `🔥 [${sac.label}] 제물 돌파 (${sac.left}타 남음${scaleTag}) · +2강·각인 제외`;
    } else if (odds.mode === 'raw') {
      sacEl.style.display = 'block';
      sacEl.className = 'sac-pill mode-raw';
      if (fw.cracked) {
        sacEl.innerHTML = `⚠️ 금감 위기(파괴 시 소멸!) · <button type="button" class="mini-btn teal" id="btnRescueMarket" style="padding:1px 6px;font-size:9.5px;">🏮조각(${S.charmShards || 0}/5)</button> <button type="button" class="mini-btn" id="btnRescueCrest" style="padding:1px 6px;font-size:9.5px;border-color:#fde047;color:#fef08a;">✦수호석 수호팩</button>`;
      } else if (rawCnt >= MAX_RAW_BONUS) {
        sacEl.textContent = `⚡ 신작 깡강화 · 🌟+2강 가능 · 영구각인 MAX(6/6) · 실패 시 금감/파괴`;
      } else if (rawCnt >= unlockedSlots && nextM) {
        sacEl.textContent = `✅ 구간 각인 ${rawCnt}/${unlockedSlots} 완료 · 🧿수호석 안전 등반 또는 🌟+2강 도전 (+${nextM.nextLv}강 해금)`;
      } else {
        sacEl.textContent = `🔥 깡강화 (${rawCnt}/${unlockedSlots}) · 🌟+2강 & 영구 +${RAW_STAT_PCT_PER}% 각인 · 실패 시 금감/파괴`;
      }
    } else {
      sacEl.style.display = 'none';
    }
    $('btnRescueMarket')?.addEventListener('click', () => {
      sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40);
      activeBagSubtab = 'market'; switchView('bag');
    });
    $('btnRescueCrest')?.addEventListener('click', () => {
      sfx.unlock(); sfx.play('ui', 0.45, 1.08, 40);
      activeBagSubtab = 'crest'; switchView('bag');
    });

    const isFirstHammerPending = !!(S.pickedStarter && (S.maxEnhanceEver || 0) === 0);
    const prevEl = $('enhPreviewStrip');
    if (prevEl) {
      if (isFirstHammerPending) {
        prevEl.innerHTML = `👇 <b style="color:#fef08a;">아래 버튼을 탭해 첫 +1강을 두드려 보세요!</b> <span style="color:#4ade80;">(성공 92% · 파괴 0%)</span>`;
      } else {
        const pv = calcNextEnhancePreview(fw, arm.id, oh.id, S.rules, enc.id);
        const breakTxt = pv.nextFloorCap > pv.curFloorCap
          ? ` · 🗼<b style="color:#fde047;">${pv.nextFloorCap}F 돌파권!</b>`
          : (pv.nextMile ? ` · <span style="color:#ffd56b;">${pv.nextMile.tag} (${pv.nextMile.lv - pv.lv}강 전)</span>` : '');
        prevEl.innerHTML = `⚔️ <b>+${pv.nextLv}강 시</b> 공 ${fmtNum(pv.curAtk)}→<b style="color:#4ade80;">${fmtNum(pv.nextAtk)}(+${pv.atkGainPct}%)</b> · 비무 <b style="color:#5eead4;">+${pv.duelGainPct}%</b>${breakTxt}`;
      }
    }
    $('btnEnhance')?.classList.toggle('first-strike-pulse', isFirstHammerPending);

    // v9.13.2 Intuitive parentheses bonus breakdown: e.g. ✨성공 62%(+22%) / ⚠️금감 18%(-20%)!
    const refNoSac = sac
      ? calcEnhanceOdds({
        lv: fw.lv, pity: S.pity, ember: S.ember, heat: S.forgeHeat || 0,
        useElixir: usingElixir, divineActive: isDivine, sacrifice: null,
        hammerLv: hLv, anvilLv: aLv,
      })
      : calcEnhanceOdds({
        lv: fw.lv, pity: 0, ember: 0, heat: 0,
        useElixir: false, divineActive: false, sacrifice: null,
        hammerLv: 1, anvilLv: 1,
      });
    const fmtDelta = (v) => {
      const r = Math.round(v * 10) / 10;
      return Number.isInteger(r) ? `${r}` : r.toFixed(1);
    };
    const succDiff = +(odds.success - refNoSac.success).toFixed(1);
    const totalDiff = +(odds.totalSuccess - refNoSac.totalSuccess).toFixed(1);
    const showSuccDelta = odds.mode === 'sacrifice' ? totalDiff : (isDivine || S.ember > 0 || hLv > 1 || odds.heatBon > 0 ? totalDiff : 0);
    const destCut = +(refNoSac.destroy - odds.destroy).toFixed(1);

    $('oddGreat').textContent = `🌟+2강 ${odds.great}%`;
    $('oddSucc').innerHTML = showSuccDelta > 0.05
      ? `✨성공 ${odds.success}%<span class="odd-delta">(+${fmtDelta(showSuccDelta)}%)</span>`
      : `✨성공 ${odds.success}%`;
    $('oddHold').textContent = `🛡️유지 ${odds.fail}%`;
    const destEl = $('oddDest');
    if (odds.mode === 'elixir') {
      destEl.style.color = odds.safeLine ? '#5eead4' : '#fdba74';
      destEl.textContent = odds.safeLine ? '🛡️안전선 0%' : `📉하락(-1) ${odds.drop}%`;
    } else {
      destEl.style.color = '#fb7185';
      const baseDestLbl = fw.cracked ? `💥파괴 ${odds.destroy}%` : (odds.isDanger ? `⚠️금감 ${odds.destroy}%` : `💥파괴 0%`);
      destEl.innerHTML = (odds.isDanger && destCut > 0.05)
        ? `${baseDestLbl}<span class="odd-delta cut">(-${fmtDelta(destCut)}%)</span>`
        : baseDestLbl;
    }

    const fwDivG = fw.divineGauge || 0;
    const fwDivL = fw.divineLeft || 0;
    const divPct = isDivine ? 100 : Math.min(100, (fwDivG / 10) * 100);
    $('divFill').style.width = `${divPct}%`;
    $('divTxt').textContent = isDivine
      ? `⚡ 신들림 활성! (남은 ${fwDivL}타)`
      : (fw.lv >= 5 && (S.forgeHeat || 0) < 3
        ? `⚡ 신들림 ${fwDivG}/10 · 🔥가열(+6% · ${fmtNum(calcRapidStokeCost(fw.lv, aLv))}G)`
        : `⚡ 신들림 ${fwDivG}/10${odds.heatBon > 0 ? ` · 🔥+${odds.heatBon}%` : ''}`);

    const gf = $('gaugeFill');
    if (odds.isDanger) {
      gf.className = 'bar-fill ember';
      gf.style.width = `${Math.min(100, (S.ember / 20) * 100)}%`;
      $('gaugeTxt').textContent = odds.mode === 'elixir'
        ? `👻 원혼 +${S.ember}% (깡강·제물 전용)`
        : `👻 원혼 +${S.ember}%`;
    } else {
      gf.className = 'bar-fill pity';
      gf.style.width = `${Math.min(100, S.pity)}%`;
      $('gaugeTxt').textContent = `🛡️ 기운 ${S.pity}%`;
    }

    const eb = $('btnElixir');
    if (fw.lv >= 10) {
      eb.style.display = 'inline-block';
      eb.classList.toggle('on', forge.useElixir);
      eb.classList.toggle('shortage', elixirShortage);
      eb.classList.toggle('empty', !forge.useElixir && S.elixirs < elixirNeed);
      eb.textContent = elixirShortage
        ? `🔒수호석 ${S.elixirs}/${elixirNeed}`
        : (forge.useElixir ? `🧿ON ×${elixirNeed} (${S.elixirs})` : `🧿OFF ×${elixirNeed} (${S.elixirs})`);
    } else {
      eb.style.display = 'none';
    }

    const goldShortage = !elixirShortage && S.gold < totalGold;
    const shortBar = $('forgeShortageBar');
    if (shortBar) {
      if (goldShortage) {
        const deficit = Math.max(1, Math.ceil(totalGold - Number(S.gold || 0)));
        const hasBank = Math.floor(Number(S.offlineBankGold || 0)) > 0;
        shortBar.style.display = 'flex';
        shortBar.innerHTML = `
          <span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🪙 강화 골드 <b>${fmtNum(deficit)}G</b> 부족!</span>
          <div style="display:flex;gap:4px;flex-shrink:0;">
            ${hasBank ? `<button type="button" class="mini-btn" id="btnShortClaim" style="padding:2px 7px;font-size:10px;">🪙 수급</button>` : ''}
            <button type="button" class="mini-btn teal" id="btnShortHunt" style="padding:2px 7px;font-size:10px;">🗼 사냥으로 벌기 →</button>
          </div>
        `;
        $('btnShortClaim')?.addEventListener('click', () => { sfx.unlock(); claimPassiveIncome(); });
        $('btnShortHunt')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40); navigateGuideRoute({ view: 'tower', subtab: 'climb' }); });
      } else {
        shortBar.style.display = 'none';
      }
    }

    const btn = $('btnEnhance');
    btn.classList.toggle('divine', isDivine && !goldShortage);
    btn.classList.toggle('elixir-mode', !isDivine && odds.mode === 'elixir' && !elixirShortage && !goldShortage);
    btn.classList.toggle('danger', !isDivine && odds.mode === 'raw' && !elixirShortage && !goldShortage);
    btn.classList.toggle('shortage', goldShortage);
    btn.disabled = forge.hammer.active;
    $('enhLabel').textContent = elixirShortage
      ? '🔒 수호석 부족 (보호 잠금)'
      : (goldShortage
        ? '🪙 골드 부족 · 사냥터로 벌러 가기'
        : (odds.mode === 'elixir'
          ? `🧿 +${fw.lv + 1} 수호석 보호`
          : (odds.mode === 'sacrifice'
            ? `🔥 +${fw.lv + 1} 제물 돌파`
            : (odds.mode === 'raw'
              ? (isDivine ? `⚡ +${fw.lv + 1}~${fw.lv + 2} 깡강 신들림` : `🔥 +${fw.lv + 1}~${fw.lv + 2} 깡강화`)
              : (isDivine ? `⚡ +${fw.lv + 1}~${fw.lv + 2} 신들림` : `🔨 +${fw.lv + 1} 강화`)))));
    $('enhCost').textContent = goldShortage
      ? `필요 ${fmtNum(totalGold)}G (부족 ${fmtNum(Math.max(1, Math.ceil(totalGold - Number(S.gold || 0))))}G)`
      : (missingStones > 0
        ? `${fmtNum(totalGold)}G (석 자동보충)`
        : `${fmtNum(cost.gold)}G · 🪨${cost.stones}`);
  }

  $('togSfx').textContent = S.cfg.sfxOn ? 'ON' : 'OFF';
  if ($('togBgm')) $('togBgm').textContent = S.cfg.bgmOn !== false ? 'ON' : 'OFF';
  $('togShake').textContent = S.cfg.shake ? 'ON' : 'OFF (0px)';
  $('togTurbo').textContent = `×${S.cfg.turbo || 1}`;
  if ($('togAutoClimb')) $('togAutoClimb').textContent = S.cfg.autoClimb !== false ? 'ON' : 'OFF';
  if ($('btnHuntAutoClimb')) {
    const autoOn = S.cfg.autoClimb !== false;
    $('btnHuntAutoClimb').textContent = autoOn ? '🔁 자동등반' : '✋ 수동';
    $('btnHuntAutoClimb').classList.toggle('auto-on', autoOn);
  }
  if ($('togMpMode')) {
    const mp = getMpStatus();
    $('togMpMode').textContent = mp.mode === 'online' ? (mp.connected ? '☁️ ON' : '🔄 대기') : '📡 OFF';
  }
  if ($('inpAvatarName')) $('inpAvatarName').value = S.avatarName || '기사단장';

  if (activeView === 'duel' && $('duelLobby').style.display !== 'none') renderDuelLobby();
  if (activeView === 'tower' && activeTowerSubtab === 'dungeon') renderDungeonPanel();
  if (activeView === 'tower' && activeTowerSubtab === 'dispatch') renderDispatchPanel();
  if (activeView === 'bag') renderBag();
  if ($('modalAvatarSetup')?.classList.contains('open')) renderAvatarSetupModal();
  if ($('modalScoutRival')?.classList.contains('open') && activeScoutRival) renderScoutModal();
  if ($('modalQuests')?.classList.contains('open')) renderQuestsModal();
  const qBadge = $('questBadge');
  if (qBadge) {
    const claimable = countClaimableQuestsAndAch(S);
    qBadge.style.display = claimable > 0 ? 'inline-flex' : 'none';
    qBadge.textContent = String(claimable);
  }
  const rBadge = $('rankBadge');
  if (rBadge) {
    const rankReady = !S.dailyRankClaimed;
    const rankerLeft = Math.max(0, DAILY_RANKER_REWARD_CAP - Number(S.dailyRankerWins || 0));
    rBadge.style.display = (rankReady || rankerLeft > 0) ? 'inline-flex' : 'none';
    rBadge.textContent = rankReady ? '🎁' : String(rankerLeft);
  }
  const pBadge = $('pioneerBadge');
  if (pBadge) {
    const mpP = getMpStatus().pioneerTier;
    const effP = getPioneerRewardMeta(S.pioneerTier) ? S.pioneerTier : mpP;
    const hasUnclaimedPioneer = !!getPioneerRewardMeta(effP) && !S.pioneerClaimed;
    const latestPatchVer = LAUNCH_PATCH_NOTES[0]?.ver || '';
    const hasUnreadPatch = !!latestPatchVer && S.lastSeenPatchVer !== latestPatchVer;
    pBadge.style.display = (hasUnclaimedPioneer || hasUnreadPatch) ? 'inline-flex' : 'none';
    pBadge.textContent = hasUnclaimedPioneer ? '🎁' : 'N';
  }
  const nBtn = $('btnOpenNotice');
  if (nBtn) {
    const latestPatchVer = LAUNCH_PATCH_NOTES[0]?.ver || '';
    const hasUnreadPatch = !!latestPatchVer && S.lastSeenPatchVer !== latestPatchVer;
    nBtn.textContent = hasUnreadPatch ? `📢 공지 · NEW (${latestPatchVer})` : '📢 공지 · 개척자 보상';
  }
  renderOnboardStrip();
  updateIncomeWidgets();
}

let _guidePulseTimer = null;
function pulseGuideElement(elId) {
  if (!elId) return;
  document.querySelectorAll('.guide-pulse-ring').forEach(el => el.classList.remove('guide-pulse-ring'));
  const target = $(elId);
  if (!target) return;
  void target.offsetWidth;
  target.classList.add('guide-pulse-ring');
  if (_guidePulseTimer) clearTimeout(_guidePulseTimer);
  _guidePulseTimer = setTimeout(() => {
    target.classList.remove('guide-pulse-ring');
  }, 3400);
}

function navigateGuideRoute(route) {
  if (!route) return;
  ['modalDuelResult', 'modalClear', 'modalHuntZones', 'modalQuickGuide', 'modalSettings', 'modalQuests'].forEach(id => {
    $(id)?.classList.remove('open');
  });
  if (route.view === 'forge') {
    switchView('forge');
  } else if (route.view === 'tower') {
    const sub = route.subtab || 'climb';
    if (sub === 'climb' && route.region === 2 && isHuntRegionUnlocked(2, S.bestFloor || 0)) {
      S.activeHuntRegion = 2;
    } else if (sub === 'climb' && route.region === 1) {
      S.activeHuntRegion = 1;
    }
    const targetReg = getActiveHuntRegion(S);
    const regBest = getRegionBestFloor(S, targetReg);
    if (sub === 'climb' && route.floor) {
      const targetFl = Math.min(Math.max(1, regBest + 1), Number(route.floor));
      setRegionFloorState(S, targetReg, { selected: targetFl });
      S.huntFloorManual = targetFl <= regBest;
      saveState(S);
    }
    switchView('tower');
    switchTowerSubtab(sub);
    if (sub === 'climb' && route.floor && activeView === 'tower') {
      const curTarget = Math.min(Math.max(1, regBest + 1), Number(route.floor));
      if (!tower.active || tower.region !== targetReg || tower.floor !== curTarget) {
        tower.startExpedition(curTarget, targetReg);
      }
    }
  } else if (route.view === 'duel') {
    if (route.floor) {
      selectedTowerFloor = Math.max(10, Math.min(100, Number(route.floor)));
      floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
    }
    switchView('duel');
  } else if (route.view === 'bag') {
    if (route.subtab) activeBagSubtab = route.subtab;
    switchView('bag');
  }

  if (route.modal === 'heroStats') {
    openHeroStatsModal();
  } else if (route.modal === 'forgeTools') {
    renderForgeToolsModal();
    $('modalForgeTools')?.classList.add('open');
  } else if (route.modal === 'avatarSetup') {
    openAvatarSetup('board');
  } else if (route.modal === 'rank') {
    openRankModal('all');
  }

  if (route.pulseId) {
    setTimeout(() => pulseGuideElement(route.pulseId), 80);
  }
}

function _fmtGuideRewardShort(rew) {
  if (!rew) return '';
  const parts = [];
  if (rew.gold) parts.push(`🪙+${fmtNum(rew.gold)}G`);
  if (rew.stones) parts.push(`🪨+${rew.stones}`);
  if (rew.scrolls) parts.push(`📜+${rew.scrolls}`);
  if (rew.charmShards) parts.push(`🧿조각+${rew.charmShards}`);
  return parts.join('·');
}

function renderNavBadges(pendingPassiveGold = Math.floor(Number(S.offlineBankGold || 0))) {
  const badges = getNavBadgeState(S, Date.now(), pendingPassiveGold);
  const map = [
    ['navDotForge', badges.forge, badges.forge === 'UP' ? 'gold' : 'gold'],
    ['navDotDuel',  badges.duel,  badges.duel === 'UP' ? 'gold' : 'gold'],
    ['navDotTower', badges.tower, badges.tower === 'UP' ? 'teal' : ((badges.tower === '🎁' || badges.tower === '1F!') ? 'gold' : '')],
    ['navDotBag',   badges.bag,   'teal'],
  ];
  for (const [id, val, tone] of map) {
    const el = $(id);
    if (!el) continue;
    if (!val) {
      el.style.display = 'none';
      el.textContent = '';
    } else {
      el.style.display = 'inline-flex';
      el.className = `nav-dot${tone ? ` ${tone}` : ''}`;
      el.textContent = val;
    }
  }
}

let _huntWallHideTimer = null;
function showHuntWallPrescription(wallFloor, recLv, safeFloor = 0) {
  const bar = $('huntWallBar');
  if (!bar) return;
  const rx = getDefeatPrescriptions(S, { recLv })[0];
  const prefix = safeFloor > 0 && safeFloor < wallFloor
    ? `🛡️ ${wallFloor}F 벽(권장+${recLv}) → ${safeFloor}F 안전 파밍`
    : `🧱 ${wallFloor}F 벽(권장 +${recLv}강)`;
  bar.style.display = 'flex';
  bar.innerHTML = `
    <span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${prefix} · ${rx ? rx.icon + ' ' + rx.title : '강화 필요'}</span>
    <div style="display:flex;gap:4px;flex-shrink:0;">
      ${rx ? `<button type="button" class="mini-btn teal" id="btnWallRxGo" style="padding:2px 7px;font-size:10px;">${rx.cta} →</button>` : ''}
      <button type="button" class="mini-btn" id="btnWallRxClose" style="padding:2px 5px;font-size:10px;">✕</button>
    </div>
  `;
  $('btnWallRxGo')?.addEventListener('click', () => {
    bar.style.display = 'none';
    sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40);
    if (rx?.route) navigateGuideRoute(rx.route);
  });
  $('btnWallRxClose')?.addEventListener('click', () => { bar.style.display = 'none'; });
  if (_huntWallHideTimer) clearTimeout(_huntWallHideTimer);
  _huntWallHideTimer = setTimeout(() => { bar.style.display = 'none'; }, 14000);
}

let onboardPreviewMode = false;
function renderOnboardStrip() {
  const strip = $('onboardStrip');
  if (!strip) return;
  const txt = $('onboardTxt');
  const btn = $('btnOnboardGo');
  if (!txt || !btn) return;
  if (!S.pickedStarter) {
    strip.style.display = 'none';
    return;
  }
  strip.style.display = 'flex';

  const prog = getGuideQuestProgress(S);

  // Case 1: 1+ consecutive Guide Quests completed & ready to claim!
  if (!prog.allDone && prog.readyCount > 0) {
    strip.className = 'onboard-strip ready';
    const cur = prog.current;
    const last = prog.readyChain[prog.readyChain.length - 1];
    const rewTxt = _fmtGuideRewardShort(prog.totalReadyReward);
    if (prog.readyCount >= 2) {
      txt.innerHTML = `<span class="guide-step-pill">🎁 ${prog.readyCount}단계 완료</span>${cur.step}~${last.step}단계 보상 <span class="guide-rew-tag">${rewTxt}</span>`;
      btn.textContent = `🎁 ${prog.readyCount}개 수령!`;
    } else {
      txt.innerHTML = `<span class="guide-step-pill">🎁 ${cur.step}/${prog.total} 완료</span>${cur.title} <span class="guide-rew-tag">${rewTxt}</span>`;
      btn.textContent = '🎁 수령!';
    }
    const doClaim = (ev) => {
      if (ev) ev.stopPropagation();
      sfx.unlock();
      const res = prog.readyCount >= 2 ? claimAllReadyGuideQuests(S) : claimGuideQuest(S, cur.id);
      if (res.ok) {
        saveState(S);
        sfx.play('jackpot', 0.72, 1.08, 60);
        const label = prog.readyCount >= 2
          ? `🎁 길잡이 ${res.count}단계 일괄 수령! (${_fmtGuideRewardShort(res.reward)})`
          : `🎁 [${cur.step}/${prog.total}] 완료 보상 수령! (${_fmtGuideRewardShort(res.reward)})`;
        showToast(label);
        refreshAllUI();
        forge.resize();
      }
    };
    btn.onclick = doClaim;
    strip.onclick = doClaim;
    return;
  }

  // Case 2: Active Guide Quest (Step 1..24) in progress
  if (!prog.allDone && prog.current) {
    strip.className = 'onboard-strip';
    const cur = prog.current;
    const rewTxt = _fmtGuideRewardShort(cur.reward);
    txt.innerHTML = `<span class="guide-step-pill">🧭 ${cur.step}/${prog.total}</span>${cur.icon} ${cur.title}<span class="guide-rew-tag"> (${rewTxt})</span>`;
    btn.textContent = `${cur.cta} →`;
    const doGo = (ev) => {
      if (ev) ev.stopPropagation();
      sfx.unlock();
      sfx.play('ui', 0.48, 1.08, 40);
      navigateGuideRoute(cur.route);
    };
    btn.onclick = doGo;
    strip.onclick = doGo;
    return;
  }

  // Case 3: All 24 Guide Quests completed -> Permanent Live AI Next-Action Coach!
  const rec = getSmartLiveAction(S, Date.now());
  if (!rec) {
    strip.style.display = 'none';
    return;
  }
  strip.className = 'onboard-strip ai-live';
  txt.innerHTML = `<span class="guide-step-pill">🧭 추천</span>${rec.icon} ${rec.text}`;
  btn.textContent = `${rec.cta} →`;
  const doRec = (ev) => {
    if (ev) ev.stopPropagation();
    sfx.unlock();
    sfx.play('ui', 0.48, 1.08, 40);
    navigateGuideRoute(rec.route);
  };
  btn.onclick = doRec;
  strip.onclick = doRec;
}

// =========================================================================
// DEDICATED POLISHED AVATAR SETUP SHEET (#modalAvatarSetup)
// =========================================================================
function _getCurrentTargetRival() {
  const ordered = getLiveTowerRivals(S.occupiedTower || 1, S.occupiedZoneFloor || 0)
    .filter(r => (r.tower || 1) === activeTowerView)
    .sort((a, b) => a.floor - b.floor);
  return ordered.find(r => r.floor === selectedTowerFloor)
    || ordered[0]
    || DUEL_RIVALS[0];
}

function _renderVisualChainRowHtml(boardArr, weaponCls, _tIdx, _maxUnlockedSlots, selectedIdx = -1, interactive = false, syn = null, uiState = null) {
  const sData = syn || analyzeBoardSynergies(boardArr, weaponCls);
  const parts = [];
  const pickTome = interactive && uiState?.pickedTomeId;
  const pickSlot = interactive && !pickTome && uiState?.pickedSlotMode;
  const startTimes = DUEL_V5_CONST.slotStartTimes || [1.0, 2.5, 4.0];
  const slotNames = DUEL_V5_CONST.slotLabels || ['1번 선공', '2번 주력', '3번 결전'];

  for (let idx = 0; idx < 3; idx++) {
    if (idx > 0) {
      const conn = (idx - 1 < sData.connectors.length && idx < boardArr.length)
        ? sData.connectors[idx - 1]
        : { active: false, icon: '→', label: '순차 발동', col: '#64748b' };
      const rawIc = String(conn.icon || '→');
      const m = rawIc.match(/^(.*?)(×[\d.]+)(→?)$/);
      const connHtml = m
        ? `<span>${m[1] || '⚡'}${m[3] || '→'}</span><span style="font-size:7.5px;">${m[2]}</span>`
        : rawIc;
      parts.push(`<div class="bb-conn${conn.active ? ' on' : ''}" style="color:${conn.col};" title="${conn.label}">${connHtml}</div>`);
    }
    if (idx < boardArr.length) {
      const id = boardArr[idx];
      const meta = TALISMANS[id];
      const isSel = interactive && idx === selectedIdx;
      const isPickedSlot = pickSlot && idx === selectedIdx;
      const isDropReady = !!pickTome || (pickSlot && idx !== selectedIdx);
      const dropPill = pickTome
        ? '<span class="bb-drop-pill">⬇️ 넣기</span>'
        : (isPickedSlot
          ? '<span class="bb-drop-pill" style="background:#854d0e;border-color:#fde047;color:#fef08a;">✋ 선택됨</span>'
          : (isDropReady ? '<span class="bb-drop-pill">⇄ 바꿈</span>' : ''));
      const warnTxt = sData.slotWarnings?.[idx] || '';
      const slotCls = `bb-slot${isSel && !isPickedSlot ? ' selected' : ''}${isPickedSlot ? ' picked' : ''}${isDropReady ? ' drop-ready' : ''}`;
      parts.push(`
        <${interactive ? 'button' : 'div'} class="${slotCls}"${interactive ? ` data-bslot="${idx}"` : ' style="cursor:default;"'}>
          ${dropPill}
          <span class="bb-num">${slotNames[idx] || `${idx + 1}번`}</span>
          ${warnTxt ? `<span class="bb-warn-tag">${warnTxt}</span>` : ''}
          <span style="font-size:21px;line-height:1.1;margin-top:6px;pointer-events:none;">${meta.icon}</span>
          <span style="font-size:11px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;pointer-events:none;">${meta.short || meta.label}</span>
          <span class="bb-cd" style="pointer-events:none;">${(startTimes[idx] ?? 1.0).toFixed(1)}s 발동</span>
          <span class="bb-role" style="pointer-events:none;">${meta.shortDesc}</span>
        </${interactive ? 'button' : 'div'}>
      `);
    } else if (interactive) {
      const lockFl = idx === 0 ? 5 : (idx === 1 ? 10 : 15);
      parts.push(`
        <div class="bb-slot locked" title="오토 사냥 ${lockFl}F 보스 격파 시 해금">
          <span class="bb-num">${slotNames[idx] || `${idx + 1}번`}</span>
          <span style="font-size:16px;">🔒</span>
          <span style="font-size:9.5px;font-weight:900;color:#fde68a;">${lockFl}F 보스</span>
        </div>
      `);
    }
  }
  return `<div class="bb-chain-row">${parts.join('')}</div>`;
}

function _spawnDragGhost(iconHtml, label, x, y) {
  const ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.innerHTML = `${iconHtml}<span style="font-size:10px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">${label}</span>`;
  ghost.style.left = `${x}px`;
  ghost.style.top = `${y}px`;
  document.body.appendChild(ghost);
  return ghost;
}

function _bindBoardDragHandlers(body, board) {
  if (activeDragCleanup) {
    activeDragCleanup();
    activeDragCleanup = null;
  }
  let dragState = null;

  const clearHover = () => {
    body.querySelectorAll('.bb-slot.drop-hover').forEach(el => el.classList.remove('drop-hover'));
  };

  const cleanup = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    clearHover();
    if (dragState?.ghost) dragState.ghost.remove();
    dragState = null;
  };

  const getDropSlotAt = (x, y) => {
    const hit = document.elementFromPoint(x, y);
    const slotEl = hit?.closest ? hit.closest('[data-bslot]') : null;
    if (!slotEl || !body.contains(slotEl)) return null;
    const toIdx = Number(slotEl.dataset.bslot);
    return Number.isFinite(toIdx) ? { el: slotEl, idx: toIdx } : null;
  };

  const onMove = (ev) => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    const dist = Math.hypot(ev.clientX - dragState.startX, ev.clientY - dragState.startY);
    if (!dragState.active) {
      if (dist < 8) return;
      dragState.active = true;
      dragState.ghost = _spawnDragGhost(dragState.iconHtml, dragState.label, ev.clientX, ev.clientY);
    }
    if (dragState.ghost) {
      dragState.ghost.style.left = `${ev.clientX}px`;
      dragState.ghost.style.top = `${ev.clientY}px`;
    }
    clearHover();
    const target = getDropSlotAt(ev.clientX, ev.clientY);
    if (!target) return;
    if (dragState.kind === 'slot' && target.idx !== dragState.fromIdx) {
      target.el.classList.add('drop-hover');
    } else if (dragState.kind === 'tome') {
      target.el.classList.add('drop-hover');
    }
  };

  const onUp = (ev) => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    const st = dragState;
    const wasActive = st.active;
    const target = wasActive ? getDropSlotAt(ev.clientX, ev.clientY) : null;
    cleanup();
    if (!wasActive) return;

    lastDragEndAt = performance.now();
    if (!target) return;

    if (st.kind === 'slot' && target.idx !== st.fromIdx) {
      swapBoardSlots(S, st.fromIdx, target.idx);
      selectedBoardSlot = target.idx;
      pickedSlotMode = false;
      pickedTomeId = null;
      saveState(S);
      sfx.play('ui', 0.52, 1.08, 40);
      showToast(`⇄ ${st.fromIdx + 1}번 ↔ ${target.idx + 1}번 초식 교환!`);
      syncAvatarSnapshot(S, getEquippedWeapon(S));
      refreshAllUI();
    } else if (st.kind === 'tome') {
      const eq = equipTalismanInSlot(S, target.idx, st.tomeId);
      if (eq.ok) {
        const t = TALISMANS[st.tomeId];
        selectedBoardSlot = typeof eq.slotIdx === 'number' ? eq.slotIdx : target.idx;
        pickedTomeId = null;
        pickedSlotMode = false;
        saveState(S);
        sfx.play('ui', 0.52, 1.08, 40);
        showToast(`${t.icon} [${t.label}] ${selectedBoardSlot + 1}번 초식 장착!`);
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      }
    }
  };

  const onCancel = (ev) => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    if (dragState.active) lastDragEndAt = performance.now();
    cleanup();
  };

  if (board.length >= 2) {
    body.querySelectorAll('[data-bslot]').forEach(slotEl => {
      slotEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const fromIdx = Number(slotEl.dataset.bslot);
        const tok = board[fromIdx];
        const meta = TALISMANS[tok];
        if (!meta) return;
        cleanup();
        dragState = {
          kind: 'slot', fromIdx, pointerId: e.pointerId,
          startX: e.clientX, startY: e.clientY, active: false, ghost: null,
          iconHtml: `<span style="font-size:20px;line-height:1.1;">${meta.icon}</span>`,
          label: meta.short || meta.label,
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
      });
    });
  }

  if (board.length >= 1) {
    body.querySelectorAll('[data-talisman]').forEach(cardEl => {
      cardEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        const tomeId = cardEl.dataset.talisman;
        if (!tomeId || !isTalismanUnlocked(S, tomeId)) return;
        const t = TALISMANS[tomeId];
        cleanup();
        dragState = {
          kind: 'tome', tomeId, pointerId: e.pointerId,
          startX: e.clientX, startY: e.clientY, active: false, ghost: null,
          iconHtml: `<span style="font-size:20px;line-height:1.1;">${t.icon}</span>`,
          label: t.short || t.label,
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
      });
    });
  }

  activeDragCleanup = cleanup;
}

function openAvatarSetup(tabOverride = null) {
  if (tabOverride === 'gear') tabOverride = 'status';
  if (tabOverride === 'status' || tabOverride === 'board' || tabOverride === 'profile') setupModalTab = tabOverride;
  pickedTomeId = null;
  pickedSlotMode = false;
  if (activeDragCleanup) { activeDragCleanup(); activeDragCleanup = null; }
  if (activeView === 'tower' && tower.active && !tower.paused) {
    tower.paused = true;
    pausedTowerForSetup = true;
  }
  renderAvatarSetupModal();
  $('modalAvatarSetup').classList.add('open');
  const body = $('avatarSetupBody');
  if (body) body.scrollTop = 0;
}

function closeAvatarSetup() {
  const m = $('modalAvatarSetup');
  pickedTomeId = null;
  pickedSlotMode = false;
  if (activeDragCleanup) { activeDragCleanup(); activeDragCleanup = null; }
  if (!m || !m.classList.contains('open')) return;
  m.classList.remove('open');
  if (pausedTowerForSetup) {
    tower.paused = false;
    pausedTowerForSetup = false;
  }
  refreshAllUI();
}

function renderAvatarSetupModal() {
  if (activeDragCleanup) { activeDragCleanup(); activeDragCleanup = null; }
  const body = $('avatarSetupBody');
  if (!body) return;
  const prevScroll = body.scrollTop;

  const av = getAvatarLoadout(S);
  const w = av.weapon;
  const cls = w?.cls || 'hwando';
  const wClass = WEAPON_CLASSES[cls] || WEAPON_CLASSES.hwando;
  const wV5 = DUEL_WEAPONS_V5[cls] || DUEL_WEAPONS_V5.hwando;
  const mastery = getWeaponMastery(S, cls);
  const heroBon = getHeroCombatBonus(S);
  const duelStats = calcDuelFighterStats(w, 'none', mastery.extremeId, mastery.lv, heroBon);
  const mBon = calcMasteryBonus(mastery.lv);
  const xpNeed = calcMasteryXpNeeded(mastery.lv);
  const upCost = calcMasteryUpgradeCost(mastery.lv);
  const board = mastery.order;
  const maxSlots = 3;
  if (selectedBoardSlot < 0 || selectedBoardSlot >= board.length) selectedBoardSlot = 0;
  pickedTomeId = null;
  if (board.length <= 1) pickedSlotMode = false;

  const syn = analyzeBoardSynergies(board, cls);
  const overallR = getMyRank('all');
  const avName = S.avatarName || '기사단장';
  const auraCol = getAvatarThemeColor(S);
  const heroKey = getHeroKeyForWeapon(w, av.offhand.id);
  const tIdx = getWeaponTierIndex(w?.lv || 0);

  const targetRival = _getCurrentTargetRival();
  const rCls = WEAPON_CLASSES[targetRival.weapon.cls] ? targetRival.weapon.cls : 'hwando';
  const rW5 = DUEL_WEAPONS_V5[rCls] || DUEL_WEAPONS_V5.hwando;
  const rBoard = Array.isArray(targetRival.rules?.board)
    ? targetRival.rules.board.filter(x => x !== 'weapon' && TALISMANS[x])
    : [];
  const rCounterHint = getRivalCounterHint(rBoard, rCls);

  if ($('tabSetupStatus')) $('tabSetupStatus').classList.toggle('on', setupModalTab === 'status');
  if ($('tabSetupBoard')) $('tabSetupBoard').classList.toggle('on', setupModalTab === 'board');
  if ($('tabSetupProfile')) $('tabSetupProfile').classList.toggle('on', setupModalTab === 'profile');
  if ($('btnSetupQuickChallenge')) {
    const tLock = getThroneUnlockStatus(targetRival, S);
    const tOwned = isSelfDuelTarget(targetRival);
    $('btnSetupQuickChallenge').textContent = tOwned
      ? ((targetRival.tower || 1) === 1 && targetRival.floor === 100 ? '👑 챔피언 탑 이동 →' : '👑 점령중 · 다음 층 이동')
      : (tLock.unlocked
        ? `⚔️ ${targetRival.displayTag || `${targetRival.floor}F`} 바로 도전!`
        : `🔒 사냥 ${tLock.reqHuntFloor || targetRival.floor}F 돌파 필요`);
  }

  if (setupModalTab === 'status') {
    const lo = calcLoadoutStats(w, av.armor.id, av.offhand.id, 0, av.rules, av.enchant.id);
    const sbState = getSimbeopState(S);
    const sbCur = sbState.info;
    const hyCur = getHyeongStats(cls, mastery.hyeongStar || 1);
    const activeExt = mastery.extremeId && WEAPON_EXTREMES[mastery.extremeId] ? WEAPON_EXTREMES[mastery.extremeId] : null;
    const extUnlocked = isExtremeUnlocked(mastery.lv, S.bestFloor || 0);
    const ascTier = S.ascensionTier || 0;
    const ascBon = calcAscensionBonus(ascTier);
    const activeMind = S.ascensionMind || 'mind_sword';
    const curHammer = getHammerTier(S.hammerLv || 1);
    const curAnvil = getAnvilTier(S.anvilLv || 1);
    const bmPerk = w?.bmPerk ? getBlackMarketPerk(w.bmPerk) : null;
    const rawStars = Number(w?.pureStars || 0);
    const throneTxt = (S.occupiedZoneFloor || 0) > 0
      ? `${S.occupiedTower || 1}탑 ${S.occupiedZoneFloor}F 점령`
      : '미점령';
    const statusWeaponOpts = S.weapons
      .map(item => `<option value="${item.id}"${item.id === w?.id ? ' selected' : ''}>${WEAPON_CLASSES[item.cls].icon} ${getWeaponDisplayName(item)}${item.pureStars ? ` 🔥깡강+${item.pureStars}` : ''}</option>`)
      .join('');

    body.innerHTML = `
      <div class="hero-showcase">
        <div class="hero-portrait" style="border-color:${auraCol};box-shadow:0 0 14px ${auraCol}55;">
          <img class="hero-img" src="./art/portraits/cls_${cls}.png?v=9250" alt="${avName}" />
          <img class="weap-mini" src="./art/sprites/${w.cls}_t${tIdx}.png?v=900" alt="${wV5.label}" />
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <b style="font-family:var(--font-serif);font-size:15px;color:#fffaf0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${avName}</b>
            <span class="setup-sec-badge" style="color:#f7e4b4;border-color:#d99b43;">🏆 전체 #${overallR}위</span>
          </div>
          <div style="font-size:11.5px;color:#f3c178;font-weight:900;margin-top:2px;">
            ⚡ 종합 전투력 ${fmtNum(lo.cp)} · 🗼 1막 ${S.bestFloor || 0}F${S.bestFloor2 ? ` · 🌊 2막 ${S.bestFloor2}F` : ''} · 👑 ${throneTxt}
          </div>
          <div class="stat-chips">
            <span class="stat-chip">⚔️ 사냥 ${fmtNum(lo.atk)}</span>
            <span class="stat-chip">❤️ ${fmtNum(lo.maxHp)}</span>
            <span class="stat-chip cp">📜 스킬북 ${S.scrolls || 0}권</span>
          </div>
        </div>
      </div>

      <div class="setup-sec">
        <div class="setup-sec-hd">
          <span>📊 최종 1:1 결투 8대 전투 스탯</span>
          <span class="setup-sec-badge">강화·내공·스킬 합산</span>
        </div>
        ${_render8StatGridHtml(duelStats, mBon.statMult)}
      </div>

      <div class="setup-sec">
        <div class="setup-sec-hd">
          <span>⚔️ 칼 강화 · 스킬 · 공방 종합 내역</span>
          <span class="setup-sec-badge">${wClass.label} 기준</span>
        </div>
        <div class="status-breakdown">
          <div class="sb-row">
            <span class="sb-k">🗡️ 무기 강화</span>
            <span class="sb-v">
              ${getWeaponDisplayName(w)}${w?.cracked ? ' ⚠️금감' : ''}${bmPerk ? ` · 🏮${bmPerk.short}` : ''}
              <span class="sb-sub">사냥 공 ${fmtNum(lo.atk)} · 체 ${fmtNum(lo.maxHp)} · 결투 공 ${fmtNum(duelStats.atk)}${rawStars > 0 ? ` · 🔥깡강 +${rawStars} (+${rawStars * RAW_STAT_PCT_PER}% 영구)` : ''}</span>
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">☯️ 왕국 각성</span>
            <span class="sb-v">
              ${sbCur.icon} ${sbCur.label} ${sbCur.star}★ (${MARTIAL_STAR_NAMES[sbCur.star]})
              <span class="sb-sub">${sbCur.tier.desc}</span>
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">${hyCur.icon} 무기 형(形)</span>
            <span class="sb-v">
              ${hyCur.name} ${hyCur.star}★ (${MARTIAL_STAR_NAMES[hyCur.star]})
              <span class="sb-sub">초식 ×${hyCur.tier.dmgMult.toFixed(2)} · 오의 「${hyCur.ultName}」 ×${hyCur.tier.ultMult.toFixed(2)}</span>
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">🔥 궁극기 분기</span>
            <span class="sb-v">
              ${activeExt ? `${activeExt.icon} ${activeExt.label} (${activeExt.roleTag})` : (extUnlocked ? '미선택 (스킬 탭에서 무료 선택!)' : `잠금 (Lv.${EXTREME_UNLOCK_MASTERY_LV} 또는 ${EXTREME_UNLOCK_FLOOR}F)`)}
              <span class="sb-sub">${activeExt ? activeExt.desc : '해금 시 전용 패시브·상성 특성 활성화'}</span>
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">📘 기초 내공</span>
            <span class="sb-v">
              ${wClass.label} Lv.${mastery.lv}/${MAX_WEAPON_MASTERY_LV}
              <span class="sb-sub">공·체 +${mBon.statPct}% · 초식 위력 +${mBon.skillPct}%</span>
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">🔮 승천 각성</span>
            <span class="sb-v">
              ${ascTier >= 1 ? `${ascTier}차 승천 (공·체 +${ascBon.pct}% · ${ASCENSION_MINDS[activeMind]?.label || ''})` : '미승천 (20F 돌파 시 1차 해금)'}
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">🌟 기사·연단</span>
            <span class="sb-v">
              Lv.${heroBon.heroLv} (근${heroBon.heroStats.str}·신${heroBon.heroStats.agi}·골${heroBon.heroStats.vit}·내${heroBon.heroStats.int}) · 🔨연단 Lv.${heroBon.temperLv}
              <span class="sb-sub">자유스탯 공+${heroBon.statBon.atkPct}%·체+${heroBon.statBon.hpPct}%·초식+${heroBon.statBon.skillPct}% · 연단 공·체 +${heroBon.temperBon.statPct}%${heroBon.heroStatPts > 0 ? ` · ✨미배분 +${heroBon.heroStatPts}` : ''}</span>
            </span>
          </div>
          <div class="sb-row">
            <span class="sb-k">⚒️ 대장간 공방</span>
            <span class="sb-v">
              🔨 ${curHammer.name} Lv.${curHammer.lv} · ⚒️ ${curAnvil.name} Lv.${curAnvil.lv}
              <span class="sb-sub">성공 +${curHammer.succBon}%p · 파괴 -${curAnvil.destCut}%p · 강화비 -${Math.round((curAnvil.costDisc || 0) * 100)}%</span>
            </span>
          </div>
          ${(() => {
            const recSum = summarizeFloorRecords(S.floorRecords);
            const recSum2 = summarizeFloorRecords(S.floorRecords2);
            return `<div class="sb-row">
              <span class="sb-k">⏱ 탑 기록 도감</span>
              <span class="sb-v">
                1막 ${recSum.clearedCount}/${MAX_V1_FLOOR}층${S.bestFloor >= 100 || recSum2.clearedCount > 0 ? ` · 🌊 2막 ${recSum2.clearedCount}/${MAX_V1_FLOOR}층` : ''}
                <span class="sb-sub">${recSum.timedCount > 0 ? `1막 평균 ${recSum.avgSec}s · 최단 ${recSum.fastestFloor}F (${recSum.fastestSec}s)` : '사냥·모험 돌파 시 층별 기록 측정'}</span>
              </span>
            </div>`;
          })()}
        </div>
        <div style="display:flex;gap:6px;margin-top:2px;">
          <button class="mini-btn" id="btnStatusToHeroStats" style="flex:1;padding:7px 6px;">🌟 자유 스탯${heroBon.heroStatPts > 0 ? ` +${heroBon.heroStatPts}!` : ''}</button>
          <button class="mini-btn teal" id="btnStatusToBoard" style="flex:1;padding:7px 6px;">📜 스킬·각성</button>
          <button class="mini-btn" id="btnStatusToTools" style="flex:1;padding:7px 6px;">⚒️ 모루·망치</button>
        </div>
      </div>

      <div class="setup-sec">
        <div class="setup-sec-hd">
          <span>🔄 장착 주무기 빠른 교체</span>
          <span class="setup-sec-badge">보유 ${S.weapons.length}자루</span>
        </div>
        <select class="tactic-sel" id="selAvatarWeapon" style="font-size:12.5px;padding:7px 9px;">${statusWeaponOpts}</select>
      </div>
    `;

    $('btnStatusToHeroStats')?.addEventListener('click', () => {
      sfx.play('ui', 0.46, 1.08, 35);
      closeAvatarSetup();
      openHeroStatsModal();
    });
    $('btnStatusToBoard')?.addEventListener('click', () => {
      setupModalTab = 'board';
      sfx.play('ui', 0.46, 1.06, 35);
      renderAvatarSetupModal();
    });
    $('btnStatusToTools')?.addEventListener('click', () => {
      sfx.play('ui', 0.46, 1.06, 35);
      closeAvatarSetup();
      renderForgeToolsModal();
      $('modalForgeTools')?.classList.add('open');
    });
    $('selAvatarWeapon')?.addEventListener('change', (e) => {
      equipWeapon(S, e.target.value);
      saveState(S); sfx.play('ui', 0.48, 1.04, 40);
      syncAvatarSnapshot(S, getEquippedWeapon(S));
      refreshAllUI();
    });
    body.scrollTop = prevScroll;
    return;
  }

  if (setupModalTab === 'board') {
    const selToken = board[selectedBoardSlot] || null;
    const selMeta = selToken ? TALISMANS[selToken] : null;
    const chainHtml = _renderVisualChainRowHtml(board, cls, tIdx, maxSlots, selectedBoardSlot, true, syn, { pickedTomeId: null, pickedSlotMode });
    const startTimes = DUEL_V5_CONST.slotStartTimes || [1.0, 2.5, 4.0];
    const slotNames = DUEL_V5_CONST.slotLabels || ['1번 선공', '2번 주력', '3번 결전'];
    const matchups = evaluateTimelineMatchup(board, rBoard);

    const h2hRivalCards = [0, 1, 2].map(idx => {
      const tok = rBoard[idx];
      if (!tok || !TALISMANS[tok]) {
        return `<div class="h2h-rival-card empty"><span style="font-size:9px;font-weight:900;">${slotNames[idx]}</span><span>⚔️ 평타만</span></div>`;
      }
      const rt = TALISMANS[tok];
      return `
        <div class="h2h-rival-card" title="${rt.plainDesc}">
          <span style="font-size:8.5px;color:#fda4af;font-weight:900;">${slotNames[idx]} · ${startTimes[idx].toFixed(1)}s</span>
          <span style="font-size:15px;line-height:1.1;">${rt.icon} <b>${rt.short}</b></span>
          <span style="font-size:8.5px;color:#fecdd3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">${rt.shortDesc}</span>
        </div>
      `;
    }).join('');

    const h2hVsPills = matchups.map(m => `<div class="h2h-vs-pill ${m.state}" title="${m.reason || ''}">${m.badge}</div>`).join('');

    const realm = getMasteryRealmCap(S.bestFloor || 0);
    const capLv = Math.max(mastery.lv, realm.maxLv);
    const xpCapLocked = mastery.lv < MAX_WEAPON_MASTERY_LV && mastery.lv >= capLv && mastery.xp >= xpNeed && !!realm.nextReqFloor;
    const xpPct = mastery.lv >= MAX_WEAPON_MASTERY_LV ? 100 : Math.min(100, Math.round((mastery.xp / Math.max(1, xpNeed)) * 100));
    const canPayUp = mastery.lv < MAX_WEAPON_MASTERY_LV && !xpCapLocked && (S.scrolls || 0) >= upCost.scrolls && (S.gold || 0) >= upCost.gold;
    const activeExt = mastery.extremeId && WEAPON_EXTREMES[mastery.extremeId] ? WEAPON_EXTREMES[mastery.extremeId] : null;
    const extUnlocked = isExtremeUnlocked(mastery.lv, S.bestFloor || 0);
    const tree = WEAPON_MARTIAL_TREES[cls] || WEAPON_MARTIAL_TREES.hwando;

    const extCardsHtml = (tree.extremes || []).map(eid => {
      const ex = WEAPON_EXTREMES[eid];
      const isOn = mastery.extremeId === eid;
      const clsCard = `extreme-card${isOn ? ' on' : (!extUnlocked ? ' locked' : '')}`;
      const costHint = isOn
        ? '✅ 현재 장착 중'
        : (!extUnlocked
          ? `🔒 Lv.${EXTREME_UNLOCK_MASTERY_LV} & ${EXTREME_UNLOCK_FLOOR}F (또는 40F)`
          : (mastery.extremeId ? `🔄 ${fmtNum(EXTREME_SWITCH_GOLD)}G 전환` : '✨ 무료 해금 선택'));
      return `
        <button class="${clsCard}" data-extreme="${eid}">
          <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:4px;">
            <b style="font-size:12px;color:${ex.col};">${ex.icon} ${ex.label}</b>
            <span style="font-size:9px;font-weight:900;color:#cbd5e1;">${ex.roleTag}</span>
          </div>
          <span style="font-size:10px;color:#fef08a;font-weight:800;">🎯 ${ex.counterTag}</span>
          <span style="font-size:9.5px;color:#cbd5e1;line-height:1.35;">${ex.desc}</span>
          <span style="font-size:9.5px;font-weight:900;color:${isOn ? '#4ade80' : '#5eead4'};margin-top:2px;">${costHint}</span>
        </button>
      `;
    }).join('');

    const detailBarHtml = `
      <div class="bb-detail-bar"${pickedSlotMode ? ' style="border-color:#fde047;"' : ''}>
        <button class="bb-nudge" id="btnSlotLeft" ${selectedBoardSlot <= 0 ? 'disabled' : ''} aria-label="왼쪽 이동">◀</button>
        <div style="flex:1;min-width:0;font-size:10.5px;line-height:1.3;">
          <b style="color:${pickedSlotMode ? '#fde047' : (selMeta?.col || '#5eead4')};">${pickedSlotMode ? `⇄ ${slotNames[selectedBoardSlot]} ${selMeta?.icon} ${selMeta?.label} 선택됨` : `${slotNames[selectedBoardSlot]} · ${selMeta?.icon} ${selMeta?.label}`}</b>
          <div style="color:#e2dce8;">${pickedSlotMode ? '맞바꿀 다른 초식 칸을 누르거나 끌어 놓으세요!' : (selMeta?.plainDesc || '')}</div>
          ${!pickedSlotMode ? '<div style="font-size:9.5px;color:#5eead4;margin-top:2px;">💡 내 무기 고유 3초식을 끌어다 순서를 바꿔 상성 카운터를 맞추세요!</div>' : ''}
        </div>
        <button class="bb-nudge" id="btnSlotRight" ${selectedBoardSlot >= board.length - 1 ? 'disabled' : ''} aria-label="오른쪽 이동">▶</button>
      </div>
    `;

    const ascTier = S.ascensionTier || 0;
    const ascBon = calcAscensionBonus(ascTier);
    const activeMind = S.ascensionMind || 'mind_sword';
    const mindSectionHtml = ascTier >= 1
      ? `
        <div class="mind-section">
          <div class="setup-sec-hd">
            <span style="color:#f7e4b4;">🔮 4번째 칸 · 승천 각성 (${ascTier}차 승천 · +${ascBon.pct}% 공·체)</span>
            <span class="setup-sec-badge">영구 적용</span>
          </div>
          <div class="mind-grid">
            ${ASCENSION_MIND_ORDER.map(mid => {
              const m = ASCENSION_MINDS[mid];
              return `
                <button class="mind-card${activeMind === mid ? ' on' : ''}" data-mind="${mid}">
                  <b style="font-size:11px;color:${m.col};">${m.icon} ${m.label}</b>
                  <span style="font-size:9.5px;color:#cbd5e1;line-height:1.3;">${m.desc}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `
      : `
        <div class="mind-section" style="opacity:0.86;">
          <div class="setup-sec-hd">
            <span style="color:#e6b450;">🔮 4번째 칸 · 승천 각성 (20F 돌파 시 1차 해금)</span>
            <span class="setup-sec-badge">🔒 사냥 20F</span>
          </div>
          <div style="font-size:10px;color:#cbd5e1;line-height:1.35;">사냥 20F 정복 후 [1차 승천] 시 전 능력치 +15%(최대 +75%) & 검심/철심/질풍/흡혼 4종 승천 각성이 열립니다.</div>
        </div>
      `;

    const totalAtkDisplay = Math.round(duelStats.atk * mBon.statMult);
    const totalHpDisplay = Math.round(duelStats.maxHp * mBon.statMult);

    // v9.33.0 Joseon Simbeop (心法 · Floor-Gated 1★~5★) & Hyeong (形 · Visual Evolution 1★~5★)
    const sbState = getSimbeopState(S);
    const sbCur = sbState.info;
    const sbCost = calcMartialStarUpgradeCost(sbCur.star);
    const sbFloorLocked = !sbCost.max && (S.bestFloor || 0) < (sbCost.reqFloor || 0);
    const sbCanUp = !sbCost.max && !sbFloorLocked && (S.scrolls || 0) >= sbCost.scrolls && (S.gold || 0) >= sbCost.gold;
    const sbNext = sbCur.star < MAX_MARTIAL_STAR ? sbCur.stars[sbCur.star + 1] : null;

    const hyCur = getHyeongStats(cls, mastery.hyeongStar || 1);
    const hyCost = calcMartialStarUpgradeCost(hyCur.star);
    const hyFloorLocked = !hyCost.max && (S.bestFloor || 0) < (hyCost.reqFloor || 0);
    const hyCanUp = !hyCost.max && !hyFloorLocked && (S.scrolls || 0) >= hyCost.scrolls && (S.gold || 0) >= hyCost.gold;

    const simbeopCardsHtml = SIMBEOP_ORDER.map(sid => {
      const def = SIMBEOP_DEFS[sid];
      const st = sbState.stars[sid] || 1;
      const isOn = sbState.activeId === sid;
      const unlocked = isSimbeopUnlocked(S, sid);
      const reqF = Number(SIMBEOP_UNLOCK_FLOORS[sid] ?? def.reqFloor ?? 0);
      return `
        <button class="simbeop-card${isOn ? ' on' : ''}" data-simbeop="${sid}" style="${unlocked ? '' : 'opacity:0.56;border-style:dashed;'}">
          <span style="font-size:17px;line-height:1;">${unlocked ? def.icon : '🔒'}</span>
          <b style="font-size:11.5px;color:${unlocked ? def.col : '#a89a87'};">${def.label}</b>
          <span class="star-strip">${unlocked ? `${'★'.repeat(st)}${'☆'.repeat(MAX_MARTIAL_STAR - st)}` : `${reqF}F 보스`}</span>
          <span style="font-size:9px;color:#cbd5e1;line-height:1.25;">${def.roleTag}</span>
          <span style="font-size:9px;font-weight:900;color:${isOn ? '#4ade80' : (unlocked ? '#94a3b8' : '#fca5a5')};">${isOn ? '✅ 장착 중' : (unlocked ? '무료 교체' : `🔒 ${reqF}F 보스 해금`)}</span>
        </button>
      `;
    }).join('');

    const hyeongStepsHtml = [1, 2, 3, 4, 5].map(st => {
      const t = HYEONG_STAR_TIERS[st];
      const reqF = MARTIAL_STAR_REQ_FLOORS[st] || 0;
      const clsStep = st === hyCur.star ? 'hyeong-step cur' : (st < hyCur.star ? 'hyeong-step on' : 'hyeong-step');
      const gateTag = st > hyCur.star && reqF > 0 && (S.bestFloor || 0) < reqF ? ` <span style="color:#fca5a5;">(🔒${reqF}F)</span>` : '';
      return `<div class="${clsStep}"><span style="color:#fde047;font-weight:900;flex-shrink:0;">${st}★ ${MARTIAL_STAR_NAMES[st]}${gateTag}</span><span style="flex:1;min-width:0;">${t.actionUnlock}</span><span style="font-weight:900;color:#5eead4;flex-shrink:0;">×${t.dmgMult.toFixed(2)}</span></div>`;
    }).join('');

    body.innerHTML = `
      <!-- 1. EQUIPPED WEAPON SUMMARY -->
      <div class="weapon-hero-strip">
        <img src="./art/portraits/cls_${cls}.png?v=9250" alt="${wV5.label}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;">
            <b style="font-size:12px;color:#fef08a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${wV5.icon} ${getWeaponDisplayName(w)}</b>
            <span style="font-size:10px;color:#cbd5e1;font-weight:900;white-space:nowrap;">⚔️${fmtNum(totalAtkDisplay)} · ❤️${fmtNum(totalHpDisplay)}</span>
          </div>
          <div style="font-size:10px;color:#e2dce8;margin-top:2px;">${sbCur.icon}${sbCur.label} ${sbCur.star}★ · ${hyCur.icon}${hyCur.name} ${hyCur.star}★ · 📜스킬북 <b>${S.scrolls || 0}권</b></div>
        </div>
        <button class="mini-btn" id="btnSwitchWeaponTab" style="font-size:10px;padding:5px 8px;">5무기</button>
      </div>
      ${_render8StatGridHtml(duelStats, mBon.statMult)}

      <!-- 2. JOSEON SIMBEOP (心法 · AI COMBAT MIND 1★~5★) -->
      <div class="setup-sec" style="border-color:rgba(45,212,191,0.58);padding:9px 10px;gap:6px;">
        <div class="setup-sec-hd">
          <span style="color:#5eead4;">☯️ 왕국 각성 (AI 전투 지능 · 1~5성)</span>
          <span class="setup-sec-badge">${sbCur.icon} ${sbCur.label} ${sbCur.star}★ ${MARTIAL_STAR_NAMES[sbCur.star]}</span>
        </div>
        <div class="simbeop-grid">${simbeopCardsHtml}</div>
        <div style="font-size:10px;color:#ede2d0;line-height:1.38;background:rgba(14,10,9,0.72);padding:6px 8px;border-radius:5px;border:1px solid rgba(184,139,74,0.28);">
          <div><b style="color:${sbCur.col};">[현재 ${sbCur.star}★]</b> ${sbCur.tier.desc}</div>
          ${sbNext ? `<div style="color:#99f6e4;margin-top:2px;"><b>[다음 ${sbCur.star + 1}★]</b> ${sbNext.desc}</div>` : '<div style="color:#fde047;margin-top:2px;"><b>👑 최고 경지(5성 천명) 달성!</b></div>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <span style="font-size:10px;color:#fde68a;font-weight:800;">📜 보유 스킬북: <b>${S.scrolls || 0}권</b></span>
          <button class="mini-btn" id="btnUpgradeSimbeop" ${sbCost.max || sbFloorLocked ? 'disabled' : ''} style="padding:5px 10px;font-size:10.5px;${sbCanUp ? 'background:linear-gradient(180deg,#15803d,#166534);border-color:#4ade80;color:#ffffff;' : ''}">
            ${sbCost.max ? '👑 5성 천명 MAX' : (sbFloorLocked ? `🔒 ${sbCost.reqFloor}F 돌파 시 ${sbCur.star + 1}★ 개방` : `⬆️ ${sbCur.label} ${sbCur.star + 1}★ 개안 (📜${sbCost.scrolls} · 🪙${fmtNum(sbCost.gold)})`)}
          </button>
        </div>
      </div>

      <!-- 3. WEAPON HYEONG (形 · VISUAL ACTION EVOLUTION 1★~5★) -->
      <div class="setup-sec" style="border-color:rgba(251,191,36,0.58);padding:9px 10px;gap:6px;">
        <div class="setup-sec-hd">
          <span style="color:#fde047;">${hyCur.icon} [${wClass.label}] ${hyCur.name} (${hyCur.hanja})</span>
          <span class="setup-sec-badge">${'★'.repeat(hyCur.star)}${'☆'.repeat(MAX_MARTIAL_STAR - hyCur.star)} ${MARTIAL_STAR_NAMES[hyCur.star]}</span>
        </div>
        <div style="font-size:10px;color:#fef3c7;line-height:1.35;">${hyCur.flavor} · <b>오의: 「${hyCur.ultName}」 (×${hyCur.tier.ultMult.toFixed(2)})</b></div>
        <div class="hyeong-steps">${hyeongStepsHtml}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px;">
          <span style="font-size:10px;color:#cbd5e1;">탑 돌파로 경지를 열수록 1:1 액션·오의 진화!</span>
          <button class="mini-btn" id="btnUpgradeHyeong" ${hyCost.max || hyFloorLocked ? 'disabled' : ''} style="padding:5px 10px;font-size:10.5px;${hyCanUp ? 'background:linear-gradient(180deg,#b45309,#92400e);border-color:#fde047;color:#fffbeb;' : ''}">
            ${hyCost.max ? '👑 5성 천명 MAX' : (hyFloorLocked ? `🔒 ${hyCost.reqFloor}F 돌파 시 ${hyCur.star + 1}★ 개방` : `⬆️ ${hyCur.name} ${hyCur.star + 1}★ 개안 (📜${hyCost.scrolls} · 🪙${fmtNum(hyCost.gold)})`)}
          </button>
        </div>
      </div>

      <!-- 4. EXTREME BRANCH CHOICE & WEAPON MASTERY -->
      <div class="setup-sec" style="border-color:rgba(230,180,80,0.48);padding:9px 10px;gap:7px;">
        <div class="setup-sec-hd">
          <span>🔥 [${wClass.label}] 궁극기 분기 (2갈래 특성)</span>
          <span class="setup-sec-badge">${extUnlocked ? (activeExt ? `선택: ${activeExt.short}` : '✨ 선택 가능!') : `🔒 Lv.${EXTREME_UNLOCK_MASTERY_LV} & ${EXTREME_UNLOCK_FLOOR}F`}</span>
        </div>
        <div class="extreme-grid">${extCardsHtml}</div>
      </div>

      <div class="mastery-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <b style="font-size:11.5px;color:${mBon.realm.col};">📘 [${wClass.label}] ${mBon.realm.title} Lv.${mastery.lv}/${MAX_WEAPON_MASTERY_LV}</b>
          <span style="font-size:10px;color:#5eead4;font-weight:900;">공·체 +${mBon.statPct}% · 초식 +${mBon.skillPct}%</span>
        </div>
        <div style="font-size:9.8px;color:#fef3c7;line-height:1.35;">
          ✦ 현재 경지: <b style="color:${mBon.realm.col};">${mBon.realm.perk}</b>${mBon.cdReduceSec > 0 ? ` · 쿨-${mBon.cdReduceSec.toFixed(2)}s` : ''}
        </div>
        <div class="realm-track">
          ${MASTERY_REALMS.slice(1).map(mr => {
            const reached = mastery.lv >= mr.minLv;
            const isCur = mBon.realm.id === mr.id;
            return `<div class="realm-chip${isCur ? ' cur' : (reached ? ' on' : '')}" title="Lv.${mr.minLv} ${mr.title}: ${mr.perk}"><span>${mr.badge}</span><span style="font-size:7.8px;opacity:0.86;">Lv.${mr.minLv}</span></div>`;
          }).join('')}
        </div>
        <div style="font-size:9.5px;color:#e2d4be;">
          ${mBon.nextRealm ? `🎯 다음 각성 <b>Lv.${mBon.nextRealm.minLv} ${mBon.nextRealm.title}</b>: ${mBon.nextRealm.perk}` : '👑 최고 경지 「천명 종사」 달성!'} · 상한 Lv.${capLv}${realm.nextReqFloor ? ` (${realm.nextReqFloor}F 돌파)` : ''}
        </div>
        <div class="mastery-xp-bar">
          <div class="mastery-xp-fill" style="width:${xpPct}%;"></div>
          <div class="mastery-xp-txt">${mastery.lv >= MAX_WEAPON_MASTERY_LV ? 'MAX (천명 종사)' : `수련 XP ${mastery.xp} / ${xpNeed} · 레벨업 시 공·체+5% · 초식+8%!`}</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <span style="font-size:9.8px;color:#cbd5e1;">사냥·결투 실전 XP + 스킬북 정독 (골드 0G)</span>
          <button class="mini-btn" id="btnUpgradeMastery" ${mastery.lv >= MAX_WEAPON_MASTERY_LV || xpCapLocked ? 'disabled' : ''} style="padding:4px 9px;font-size:10px;${canPayUp ? 'background:linear-gradient(180deg,#15803d,#166534);border-color:#4ade80;color:#ffffff;' : ''}">
            ${mastery.lv >= MAX_WEAPON_MASTERY_LV ? 'MAX' : (xpCapLocked ? `🔒 ${realm.nextReqFloor}F 돌파 시 경지 개방` : `📜 스킬북 정독 (+${upCost.xpGain}XP · 📜1 · 0G)`)}
          </button>
        </div>
      </div>

      ${mindSectionHtml}
    `;

    body.querySelectorAll('[data-simbeop]').forEach(btn => {
      btn.onclick = () => {
        sfx.unlock();
        const sid = btn.dataset.simbeop;
        const r = setActiveSimbeop(S, sid);
        if (!r.ok) {
          sfx.play('fail', 0.45, 0.92, 50);
          const def = SIMBEOP_DEFS[sid];
          showToast(`🔒 사냥 ${r.reqFloor || 10}F 보스 격파 시 [${def?.label || sid}] 스킬서이 개안됩니다!`);
          return;
        }
        saveState(S);
        sfx.play(r.already ? 'ui' : 'clear', 0.62, 1.08, 45);
        showToast(r.already
          ? `${r.info.icon} [${r.info.label} ${r.info.star}★] 이미 장착 중입니다.`
          : `${r.info.icon} [${r.info.label} ${r.info.star}★] 장착! (${r.info.roleTag})`);
        refreshAllUI();
      };
    });

    if ($('btnUpgradeSimbeop')) {
      $('btnUpgradeSimbeop').onclick = () => {
        sfx.unlock();
        const r = upgradeSimbeopStar(S, sbState.activeId);
        if (!r.ok) {
          sfx.play('fail', 0.45, 0.92, 50);
          showToast(r.reason === 'locked_floor'
            ? `🔒 사냥 ${r.reqFloor || 15}F 돌파 시 다음 경지가 개방됩니다!`
            : (r.reason === 'no_scrolls'
              ? `📜 스킬북 ${r.need.scrolls}권 필요! (보스 던전·사냥·랭커전 획득)`
              : (r.reason === 'no_gold' ? `🪙 ${fmtNum(r.need.gold)}G가 부족합니다!` : '이미 5성 천명 경지입니다!')));
          return;
        }
        saveState(S);
        sfx.play('jackpot', 0.78, 1.10, 50);
        showToast(`☯️ [${r.info.label}] ${r.newStar}성 ${MARTIAL_STAR_NAMES[r.newStar]} 개안!! AI 전투력 대폭 진화!`);
        refreshAllUI();
      };
    }

    if ($('btnUpgradeHyeong')) {
      $('btnUpgradeHyeong').onclick = () => {
        sfx.unlock();
        const r = upgradeWeaponHyeongStar(S, cls);
        if (!r.ok) {
          sfx.play('fail', 0.45, 0.92, 50);
          showToast(r.reason === 'locked_floor'
            ? `🔒 사냥 ${r.reqFloor || 15}F 돌파 시 다음 경지가 개방됩니다!`
            : (r.reason === 'no_scrolls'
              ? `📜 스킬북 ${r.need.scrolls}권 필요! (보스 던전·사냥·랭커전 획득)`
              : (r.reason === 'no_gold' ? `🪙 ${fmtNum(r.need.gold)}G가 부족합니다!` : '이미 5성 천명 경지입니다!')));
          return;
        }
        saveState(S);
        sfx.play('jackpot', 0.82, 1.12, 50);
        showToast(`${r.info.icon} [${r.info.name}] ${r.newStar}성 ${MARTIAL_STAR_NAMES[r.newStar]} 개안!! ${r.info.tier.actionUnlock}`);
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      };
    }

    if ($('btnSwitchWeaponTab')) {
      $('btnSwitchWeaponTab').onclick = () => {
        setupModalTab = 'profile';
        pickedSlotMode = false;
        sfx.play('ui', 0.42, 1.04, 35);
        renderAvatarSetupModal();
      };
    }

    if ($('btnUpgradeMastery')) {
      $('btnUpgradeMastery').onclick = () => {
        sfx.unlock();
        const res = upgradeWeaponMastery(S, cls);
        if (!res.ok) {
          sfx.play('fail', 0.45, 0.92, 50);
          showToast(res.reason === 'locked_floor'
            ? `🔒 사냥 ${res.reqFloor}F 돌파 시 Lv.${res.capLv} 이상 경지가 개방됩니다!`
            : (res.reason === 'no_scrolls'
              ? `📜 스킬북 ${res.need.scrolls}권 필요! (사냥 보스·탑 결투·보스 던전 획득)`
              : '이미 최고 경지입니다!'));
          return;
        }
        saveState(S);
        if (res.leveledUp) {
          const newBon = calcMasteryBonus(res.newLv);
          const isRealmBreak = [5, 10, 15, 20, 25, 30].includes(res.newLv);
          sfx.play('jackpot', isRealmBreak ? 0.85 : 0.72, isRealmBreak ? 1.14 : 1.1, 60);
          if (isRealmBreak) {
            showHeroCutin(cls, 'win', `⚡ [${newBon.realm.title}] 경지 돌파!!`, `Lv.${res.newLv} 개안 · ${newBon.realm.perk}`, { durMs: 2200, cooldownMs: 200 });
            showToast(`⚡ [${wClass.label}] ${newBon.realm.title}(Lv.${res.newLv}) 경지 각성!! ${newBon.realm.perk}`);
          } else {
            showToast(`📘 [${wClass.label}] 내공 Lv.${res.newLv} 돌파! (공·체 +${newBon.statPct}% · 초식 +${newBon.skillPct}%)`);
          }
        } else {
          sfx.play('ok', 0.62, 1.08, 45);
          showToast(`📜 스킬북 정독! 수련 XP +${res.xpGain} (${res.xp}/${res.needXp})`);
        }
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      };
    }

    body.querySelectorAll('[data-extreme]').forEach(btn => {
      btn.onclick = () => {
        sfx.unlock();
        const eid = btn.dataset.extreme;
        const r = setWeaponExtreme(S, cls, eid);
        if (!r.ok) {
          sfx.play('fail', 0.45, 0.92, 50);
          showToast(r.reason === 'locked'
            ? `🔒 [${wClass.label}] 내공 Lv.${EXTREME_UNLOCK_MASTERY_LV} & 사냥 ${EXTREME_UNLOCK_FLOOR}F (또는 40F) 달성 시 해금!`
            : `🪙 궁극기 전환에는 ${fmtNum(EXTREME_SWITCH_GOLD)}G가 필요합니다!`);
          return;
        }
        saveState(S);
        sfx.play(r.already ? 'ui' : 'clear', 0.70, 1.08, 60);
        showToast(r.already
          ? `${r.extreme.icon} [${r.extreme.label}] 이미 장착 중입니다.`
          : `${r.extreme.icon} [${r.extreme.label}] 궁극기 각성! (${r.extreme.counterTag})`);
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      };
    });

    if ($('btnAutoOptBoard')) {
      $('btnAutoOptBoard').onclick = () => {
        sfx.unlock();
        const opt = optimizeBoardOrder(board, cls, rBoard);
        const same = opt.length === board.length && opt.every((x, i) => x === board[i]);
        pickedSlotMode = false;
        if (same) {
          sfx.play('ui', 0.48, 1.06, 40);
          showToast('✨ 이미 상대 맞춤 최적 순서입니다!');
          renderAvatarSetupModal();
          return;
        }
        setWeaponSkillOrder(S, cls, opt);
        selectedBoardSlot = 0;
        saveState(S);
        sfx.play('jackpot', 0.55, 1.12, 50);
        showToast('✨ 상대 초식에 맞춰 자동 정렬 완료!');
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      };
    }

    body.querySelectorAll('[data-bslot]').forEach(btn => {
      btn.onclick = () => {
        if (performance.now() - lastDragEndAt < 180) return;
        sfx.unlock();
        const idx = Number(btn.dataset.bslot);
        if (pickedSlotMode) {
          if (idx === selectedBoardSlot) {
            pickedSlotMode = false;
            sfx.play('ui', 0.40, 0.96, 35);
            renderAvatarSetupModal();
            return;
          }
          swapBoardSlots(S, selectedBoardSlot, idx);
          selectedBoardSlot = idx;
          pickedSlotMode = false;
          saveState(S);
          sfx.play('ui', 0.52, 1.08, 40);
          showToast(`⇄ ${idx + 1}번 초식과 자리 교환!`);
          syncAvatarSnapshot(S, getEquippedWeapon(S));
          refreshAllUI();
          return;
        }
        selectedBoardSlot = idx;
        pickedSlotMode = board.length >= 2;
        sfx.play('ui', 0.42, 1.04, 35);
        renderAvatarSetupModal();
      };
    });

    if ($('btnSlotLeft')) {
      $('btnSlotLeft').onclick = () => {
        if (selectedBoardSlot <= 0) return;
        swapBoardSlots(S, selectedBoardSlot, selectedBoardSlot - 1);
        selectedBoardSlot -= 1;
        pickedSlotMode = false;
        saveState(S); sfx.play('ui', 0.48, 1.08, 40);
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      };
    }
    if ($('btnSlotRight')) {
      $('btnSlotRight').onclick = () => {
        if (selectedBoardSlot >= board.length - 1) return;
        swapBoardSlots(S, selectedBoardSlot, selectedBoardSlot + 1);
        selectedBoardSlot += 1;
        pickedSlotMode = false;
        saveState(S); sfx.play('ui', 0.48, 1.08, 40);
        syncAvatarSnapshot(S, getEquippedWeapon(S));
        refreshAllUI();
      };
    }

    body.querySelectorAll('[data-mind]').forEach(btn => {
      btn.onclick = () => {
        const mid = btn.dataset.mind;
        const r = setAscensionMind(S, mid);
        if (r.ok) {
          saveState(S); sfx.play('ui', 0.50, 1.1, 40);
          const m = ASCENSION_MINDS[mid];
          showToast(`${m.icon} [${m.label}] 승천 각성 장착!`);
          renderAvatarSetupModal();
        }
      };
    });

    _bindBoardDragHandlers(body, board);
    body.scrollTop = prevScroll;
    return;
  }

  // TAB 2: EQUIPPED WEAPON · AURA THEME · 5 JOSEON WEAPON MASTERIES + HIDDEN PREVIEWS
  const weaponOptsHtml = S.weapons
    .map(item => `<option value="${item.id}"${item.id === w?.id ? ' selected' : ''}>${WEAPON_CLASSES[item.cls].icon} ${getWeaponDisplayName(item)}${item.pureStars ? ` 🔥깡강+${item.pureStars}` : ''}</option>`)
    .join('');

  const masteryListHtml = WEAPON_ORDER.map(cid => {
    const cm = WEAPON_CLASSES[cid];
    const wm = getWeaponMastery(S, cid);
    const wEx = wm.extremeId && WEAPON_EXTREMES[wm.extremeId] ? WEAPON_EXTREMES[wm.extremeId] : null;
    const ownedBest = getLiveBestWeapon(S, cid);
    const isEq = cls === cid;
    return `
      <div class="mastery-row${isEq ? ' active' : ''}">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
          <img class="cls-thumb" src="./art/portraits/cls_${cid}.png?v=9250" alt="${cm.label}" />
          <div style="min-width:0;flex:1;">
            <div style="font-size:12px;font-weight:900;color:#fff;">${cm.icon} ${cm.label} <span style="color:#fde047;">Lv.${wm.lv}</span> ${wEx ? `<span style="font-size:10px;color:${wEx.col};">${wEx.icon}${wEx.short}</span>` : ''}</div>
            <div style="font-size:10px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ownedBest ? `보유 최고 ${getWeaponDisplayName(ownedBest)}` : '미보유 (무기함·상점 제작)'}</div>
          </div>
        </div>
        ${isEq ? `<span class="setup-sec-badge">장착중</span>` : (ownedBest ? `<button class="mini-btn" data-equip-cls="${ownedBest.id}" style="padding:4px 8px;font-size:10.5px;">장착</button>` : `<span style="font-size:10px;color:#64748b;">미보유</span>`)}
      </div>
    `;
  }).join('');

  const hiddenHtml = HIDDEN_CLASS_PREVIEWS.map(hc => {
    const mA = getWeaponMastery(S, hc.reqA).lv;
    const mB = getWeaponMastery(S, hc.reqB).lv;
    const nA = WEAPON_CLASSES[hc.reqA]?.label;
    const nB = WEAPON_CLASSES[hc.reqB]?.label;
    return `
      <div class="hidden-class-row">
        <div>
          <b style="color:#f7e4b4;">${hc.icon} ${hc.label}</b>
          <div style="font-size:9.5px;color:#94a3b8;">${nA} Lv.${mA}/${hc.lvA} · ${nB} Lv.${mB}/${hc.lvB}</div>
        </div>
        <span style="font-size:9.5px;color:#e6b450;font-weight:900;">🔒 v1.1 업데이트 예정</span>
      </div>
    `;
  }).join('');

  body.innerHTML = `
    <div class="hero-showcase">
      <div class="hero-portrait" style="border-color:${auraCol};box-shadow:0 0 14px ${auraCol}55;">
        <img class="hero-img" src="./art/portraits/cls_${cls}.png?v=9250" alt="${avName}" />
        <img class="weap-mini" src="./art/sprites/${w.cls}_t${tIdx}.png?v=900" alt="${wV5.label}" />
      </div>
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <b style="font-size:14.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${avName}</b>
          <div class="theme-dots" id="setupThemeDots"></div>
        </div>
        <div style="font-size:11px;color:#5eead4;font-weight:900;margin-top:2px;">
          🏆 전체 #${overallR}위 · ${S.duelWins || 0}승 ${S.duelLosses || 0}패
        </div>
        <div class="stat-chips">
          <span class="stat-chip">⚔️ ${fmtNum(Math.round(duelStats.atk * mBon.statMult))}</span>
          <span class="stat-chip">❤️ ${fmtNum(Math.round(duelStats.maxHp * mBon.statMult))}</span>
          <span class="stat-chip cp">📜 스킬북 ${S.scrolls || 0}권</span>
        </div>
      </div>
    </div>

    <div class="setup-sec">
      <div class="setup-sec-hd">
        <span>📊 내 결투 8대 핵심 스탯</span>
        <span class="setup-sec-badge">공3 · 방3 대칭</span>
      </div>
      ${_render8StatGridHtml(duelStats, mBon.statMult)}
    </div>

    <div class="setup-sec">
      <div class="setup-sec-hd">
        <span>🗡️ 장착 주무기 선택</span>
        <span class="setup-sec-badge">${wClass.label} Lv.${mastery.lv}</span>
      </div>
      <select class="tactic-sel" id="selAvatarWeapon" style="font-size:12.5px;padding:7px 9px;">${weaponOptsHtml}</select>
    </div>

    <div class="setup-sec">
      <div class="setup-sec-hd">
        <span>📘 정통 기사단 5대 무기 개별 마스터리</span>
        <span class="setup-sec-badge">로드나인식</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;">${masteryListHtml}</div>
    </div>

    <div class="setup-sec" style="border-color:rgba(230,180,80,0.45);">
      <div class="setup-sec-hd">
        <span style="color:#f7e4b4;">🌟 미래 히든 직업 조합 복선</span>
        <span class="setup-sec-badge">숙련도 목표</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;">${hiddenHtml}</div>
    </div>
  `;

  const td = $('setupThemeDots');
  for (const th of AVATAR_THEMES) {
    const dot = document.createElement('button');
    dot.className = `theme-dot${S.avatarTheme === th.id ? ' on' : ''}`;
    dot.style.background = th.col;
    dot.title = `${th.icon} ${th.label}`;
    dot.onclick = () => {
      S.avatarTheme = th.id; saveState(S); sfx.play('ui', 0.45, 1.05, 40);
      showToast(`${th.icon} 영웅 기운 색상: ${th.label}!`);
      refreshAllUI();
    };
    td.appendChild(dot);
  }

  $('selAvatarWeapon').onchange = (e) => {
    equipWeapon(S, e.target.value);
    saveState(S); sfx.play('ui', 0.48, 1.04, 40);
    syncAvatarSnapshot(S, getEquippedWeapon(S));
    refreshAllUI();
  };

  body.querySelectorAll('[data-equip-cls]').forEach(btn => {
    btn.onclick = () => {
      equipWeapon(S, btn.dataset.equipCls);
      saveState(S); sfx.play('ui', 0.48, 1.06, 40);
      syncAvatarSnapshot(S, getEquippedWeapon(S));
      refreshAllUI();
    };
  });

  body.scrollTop = prevScroll;
}

// =========================================================================
// ON-DEMAND RIVAL SCOUT MODAL (#modalScoutRival)
// =========================================================================
function openScoutModal(rival) {
  if (!rival) return;
  activeScoutRival = rival;
  renderScoutModal();
  $('modalScoutRival').classList.add('open');
  const b = $('scoutModalBody');
  if (b) b.scrollTop = 0;
}

function closeScoutModal() {
  $('modalScoutRival')?.classList.remove('open');
}

function renderScoutModal() {
  const r = activeScoutRival;
  const body = $('scoutModalBody');
  if (!r || !body) return;

  const rCls = WEAPON_CLASSES[r.weapon.cls] ? r.weapon.cls : 'hwando';
  const rW5 = DUEL_WEAPONS_V5[rCls] || DUEL_WEAPONS_V5.hwando;
  const rDuel = calcDuelFighterStats(r.weapon, 'none', r.extremeId, r.masteryLv || 1);
  const rMBon = calcMasteryBonus(r.masteryLv || 1);
  const rExt = r.extremeId && WEAPON_EXTREMES[r.extremeId] ? WEAPON_EXTREMES[r.extremeId] : null;
  const rBoard = Array.isArray(r.rules?.board) ? r.rules.board.filter(x => x !== 'weapon' && TALISMANS[x]) : [];
  const rSyn = analyzeBoardSynergies(rBoard, rCls);
  const counterHint = getRivalCounterHint(rBoard, rCls);
  const rHeroKey = getHeroKeyForWeapon(r.weapon, r.offhand);
  const rTIdx = getWeaponTierIndex(r.weapon.lv);
  const isOwned = isSelfDuelTarget(r);
  const wonCnt = S.beatenRivals[r.id] || 0;
  const goldOut = wonCnt ? Math.round(r.bountyGold * 0.45) : r.bountyGold;
  const towerTag = (r.tower || 1) === 2 ? '2탑 ' : '';

  const rLock = getThroneUnlockStatus(r, S);
  $('scoutModalTitle').textContent = `🔎 ${towerTag}${r.displayTag || `${r.floor}F`} (${r.zoneRange || `${r.floor}F`}) ${r.nick} 정찰`;
  $('btnScoutChallenge').textContent = isOwned
    ? '👑 내 점령 왕좌 (도전 불가)'
    : (!rLock.unlocked
      ? `🔒 ${rLock.shortLabel || `사냥 ${rLock.reqHuntFloor || r.floor}F 돌파 필요`}`
      : `⚔️ ${towerTag}${r.displayTag || `${r.floor}F`} 구역 왕좌 도전!`);
  $('btnScoutChallenge').disabled = isOwned;

  const rivalChainHtml = _renderVisualChainRowHtml(rBoard, rCls, rTIdx, 3, -1, false, rSyn);

  body.innerHTML = `
    <div class="hero-showcase" style="border-color:rgba(251,113,133,0.55);">
      <div class="hero-portrait" style="border-color:#fb7185;box-shadow:0 0 12px rgba(251,113,133,0.4);">
        <img class="hero-img" src="./art/portraits/cls_${rCls}.png?v=9250" alt="${r.nick}" style="transform:scaleX(-1);" />
        <img class="weap-mini" src="./art/sprites/${rCls}_t${rTIdx}.png?v=900" alt="${rW5.label}" style="border-color:#fb7185;" />
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:14px;font-weight:900;color:#fff;">${r.nick} <span style="font-size:11px;color:#fde68a;">${rW5.icon}${rW5.label}+${r.weapon.lv}${r.weapon.pureStars ? ` 🔥+${r.weapon.pureStars}` : ''}</span></div>
        <div style="font-size:11px;color:#fda4af;font-weight:800;margin-top:2px;">Lv.${r.masteryLv || 1}${rExt ? ` · ${rExt.icon}${rExt.label}` : ''} · 🪙${fmtNum(goldOut)}G</div>
        <div class="stat-chips">
          <span class="stat-chip">⏱ 평타 ${rW5.cd.toFixed(1)}s</span>
          <span class="stat-chip cp">⚡ 전투력 ${fmtNum(rDuel.cp)}</span>
        </div>
      </div>
    </div>

    ${_render8StatGridHtml(rDuel, rMBon.statMult)}

    ${rExt ? `<div class="scout-line" style="border-color:${rExt.col};color:#fef08a;">${rExt.icon} <b>상대 궁극기: [${rExt.label}]</b> — ${rExt.desc}</div>` : ''}

    <div class="setup-sec">
      <div class="setup-sec-hd"><span>🧩 상대 ${rW5.label} 3초식</span><span class="setup-sec-badge">100% 공개 정찰</span></div>
      ${rivalChainHtml}
    </div>

    <div class="setup-sec" style="border-color:rgba(45,212,191,0.6);">
      <div class="setup-sec-hd"><span>🎯 AI 카운터 공략 힌트</span><span class="setup-sec-badge">두뇌 역전</span></div>
      <div class="scout-line" style="border-color:#2dd4bf;color:#ccfbf1;font-weight:900;">${counterHint}</div>
      <div class="scout-line"><b style="color:var(--gold-lt);">${rW5.icon} ${rW5.label}</b> — ${rW5.boardDesc}</div>
    </div>
  `;
}

// =========================================================================
// VISUAL 1-SCREEN TOWER LOBBY (TOP BAR + MOONLIGHT VS STAGE + 5x2 FLOOR MAP!)
// =========================================================================
function renderDuelLobby() {
  const av = getAvatarLoadout(S);
  const w = av.weapon;
  const cls = w?.cls || 'hwando';
  const wm = getWeaponMastery(S, cls);
  const myExt = wm.extremeId && WEAPON_EXTREMES[wm.extremeId] ? WEAPON_EXTREMES[wm.extremeId] : null;
  const lo = calcLoadoutStats(w, av.armor.id, av.offhand.id, 0, av.rules, av.enchant.id);
  const avName = S.avatarName || '기사단장';
  const myHeroKey = getHeroKeyForWeapon(w, av.offhand.id);
  const myTIdx = getWeaponTierIndex(w?.lv || 0);
  const box = $('duelLobby');

  const ordered = getLiveTowerRivals(S.occupiedTower || 1, S.occupiedZoneFloor || 0)
    .filter(r => (r.tower || 1) === activeTowerView)
    .sort((a, b) => a.floor - b.floor);

  if (!ordered.some(r => r.floor === selectedTowerFloor)) {
    const myOccInView = (S.occupiedTower || 1) === activeTowerView ? (S.occupiedZoneFloor || 0) : 0;
    selectedTowerFloor = myOccInView || 10;
    floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
  }
  const rival = ordered.find(r => r.floor === selectedTowerFloor) || ordered[0];
  if (floorMapPage !== 0 && floorMapPage !== 1) floorMapPage = rival.floor > 50 ? 1 : 0;
  const rCls = WEAPON_CLASSES[rival.weapon.cls] ? rival.weapon.cls : 'hwando';
  const rW5 = DUEL_WEAPONS_V5[rCls] || DUEL_WEAPONS_V5.hwando;
  const rExt = rival.extremeId && WEAPON_EXTREMES[rival.extremeId] ? WEAPON_EXTREMES[rival.extremeId] : null;
  const rHeroKey = getHeroKeyForWeapon(rival.weapon, rival.offhand);
  const rTIdx = getWeaponTierIndex(rival.weapon.lv);
  const myBoard = wm.order;
  const rBoard = Array.isArray(rival.rules?.board) ? rival.rules.board.filter(x => x !== 'weapon' && TALISMANS[x]) : [];
  const miniStrip = (bArr, clsId) => {
    const wMeta = DUEL_WEAPONS_V5[clsId] || DUEL_WEAPONS_V5.hwando;
    if (!bArr.length) return `<div class="mini-board-strip"><span class="mbs-chip w" title="${wMeta.boardDesc}">${wMeta.icon}</span></div>`;
    return `<div class="mini-board-strip">${bArr.map((tok, i) => `<span class="mbs-chip" title="${i + 1}번 ${TALISMANS[tok].label}">${TALISMANS[tok].icon}</span>`).join('')}</div>`;
  };

  const isMyThrone = (r) => isSelfDuelTarget(r);
  const occFl = S.occupiedZoneFloor || 0;
  const occTower = S.occupiedTower || 1;
  const holdBon = calcThroneHoldBonus(_getHeldMinutes());
  const nextTargetFl = occFl > 0 && occTower === activeTowerView ? Math.min(100, occFl + 10) : 10;
  const isOwned = isMyThrone(rival);
  const isSpecial = !!rival.isSpecialRuler;
  const wonCnt = S.beatenRivals[rival.id] || 0;
  const rewardGold = wonCnt ? Math.round(rival.bountyGold * 0.45) : rival.bountyGold;
  const ascTier = S.ascensionTier || 0;
  const nextAscReq = getNextAscensionReqFloor(ascTier);
  const canAscendNow = nextAscReq > 0 && ((S.bestFloor || 0) >= nextAscReq || (ascTier === 0 && !!S.tower1Cleared100));
  const occGrand = getGrandGovernorBonus(occTower, occFl);

  const crownText = occFl > 0
    ? (occGrand.isGrand
      ? `👑 ${getProvinceOfficeTitle(occTower, occFl)}${holdBon.incomeBonusPct > 0 ? ` (+${holdBon.incomeBonusPct}%)` : ''}`
      : `👑 ${getProvinceOfficeTitle(occTower, occFl)} (${occFl}F)${holdBon.incomeBonusPct > 0 ? ` (+${holdBon.incomeBonusPct}%)` : ''}`)
    : '👑 무소유 (왕국 1작위)';

  // v10.0.0 Interactive Joseon Paldo 10-Province Map Card (shown cleanly in Tower 1!)
  const curProv = getProvinceByFloor(rival.floor || 10);
  const wkKey = getKstWeekKey();
  const wkClaimed = S.weeklyGovClaimedWeek === wkKey;
  const wkPeakTw = Math.max(Number(S.weeklyGovPeakTower || 1), occTower);
  const wkPeakFl = Math.max(Number(S.weeklyGovPeakFloor || 0), occFl);
  const wkRew = calcWeeklyGovernorReward(S.weeklyGovHoldMins || 0, wkPeakTw, wkPeakFl);
  const paldoMapHtml = activeTowerView === 1 ? (() => {
    const pinsSvg = TOWER_REALMS.map(rm => {
      const fl = rm.maxF;
      const rMatch = ordered.find(x => x.floor === fl);
      const liberated = (S.bestFloor || 0) >= fl;
      const isSel = fl === rival.floor;
      const isMine = !!(rMatch && isMyThrone(rMatch));
      const fillCol = isMine ? '#4ade80' : (isSel ? '#fde047' : (liberated ? '#e6b450' : '#4a3d33'));
      const strokeCol = isSel ? '#fffaf0' : (isMine ? '#bbf7d0' : '#18120e');
      const rSize = isSel ? 9 : (isMine ? 8 : 6.5);
      return `
        <g class="paldo-pin" data-map-floor="${fl}">
          ${isSel ? `<circle cx="${rm.mapX}" cy="${rm.mapY}" r="14" fill="rgba(253,224,71,0.24)" stroke="#fde047" stroke-width="1.4"/>` : ''}
          <circle cx="${rm.mapX}" cy="${rm.mapY}" r="${rSize}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.8"/>
          <text x="${rm.mapX}" y="${rm.mapY - 10}" text-anchor="middle" font-size="9.5" font-weight="900" fill="${isSel ? '#fef08a' : (liberated ? '#f7e4b4' : '#9c8c78')}" stroke="#0c0908" stroke-width="2.2" paint-order="stroke">${isMine ? '👑' : ''}${rm.shortProv}</text>
        </g>
      `;
    }).join('');
    const wkBtnTxt = wkClaimed
      ? '✅ 이번 주 보상 수령됨'
      : (wkRew.eligible ? `🎁 주간 보상 받기 (◈+${wkRew.ticketShards})` : `⏳ 주간 보상 (${Math.floor(S.weeklyGovHoldMins || 0)}/10분)`);
    return `
      <div class="paldo-map-card">
        <div class="paldo-svg-wrap" title="아르카디아 왕국 10대 마탑 지도 · 지역 핀 클릭!">
          <svg viewBox="0 0 220 270" aria-label="아르카디아 왕국 10대 마탑 지도">
            <path d="M115,16 L168,28 L184,56 L164,88 L156,112 L168,146 L176,188 L162,216 L124,226 L78,220 L54,202 L60,168 L52,138 L66,116 L46,96 L64,70 L56,48 L88,28 Z" fill="rgba(184,139,74,0.16)" stroke="rgba(230,180,80,0.48)" stroke-width="2.2" stroke-linejoin="round"/>
            <ellipse cx="68" cy="248" rx="22" ry="10" fill="rgba(184,139,74,0.18)" stroke="rgba(230,180,80,0.48)" stroke-width="2"/>
            ${pinsSvg}
          </svg>
        </div>
        <div class="paldo-info-col">
          <div>
            <div class="paldo-prov-hd">
              <span>${curProv.icon} ${curProv.name}</span>
              <span class="setup-sec-badge" style="color:${curProv.col};border-color:${curProv.col}88;">${curProv.office}</span>
            </div>
            <div class="paldo-prov-story">${curProv.story}</div>
          </div>
          <div style="font-size:10px;color:#e6d5bc;">
            깃발 주인: <b style="color:${isOwned ? '#4ade80' : '#fef08a'};">${rival.nick}</b>${rival.isLiveUser ? ' 🌐실유저' : ''} · 점령 시 <b>던전 보상 +20%</b>!
          </div>
          <div class="paldo-gov-strip">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${wkRew.eligible ? `◈+${wkRew.ticketShards} · 🧿+${wkRew.charmShards} · 📜+${wkRew.scrolls}` : '작위 점령 시 매주 보상 정산'}</span>
            <button class="mini-btn gold" id="btnClaimWeeklyGov" style="padding:3px 7px;font-size:9.5px;white-space:nowrap;" ${(!wkRew.eligible || wkClaimed) ? 'disabled' : ''}>${wkBtnTxt}</button>
          </div>
        </div>
      </div>
    `;
  })() : '';

  const ascendBannerHtml = canAscendNow
    ? `<div class="ascend-banner" id="btnOpenAscendBanner"><span style="font-size:11px;font-weight:900;color:#fef08a;">🌌 ${nextAscReq}F 정복! [${ascTier + 1}차 승천 (+15%)] 해금 가능!</span><span class="setup-sec-badge">승천하기 →</span></div>`
    : (ascTier >= 1
      ? `<div class="ascend-banner" id="btnOpenAscendBanner" style="border-color:rgba(230,180,80,0.75);"><span style="font-size:10.5px;font-weight:900;color:#f7e4b4;">🌌 ${ascTier}차 승천 (공·체 +${ascTier * 15}%${nextAscReq ? ` · 다음 ${nextAscReq}F` : ' · MAX 75%'})</span><span class="setup-sec-badge">전당</span></div>`
      : '');

  const mirrorBannerHtml = isMirrorDuelUnlocked(S)
    ? `<div class="ascend-banner" id="btnMirrorSelfDuel" style="border-color:rgba(94,234,212,0.58);background:linear-gradient(90deg,rgba(14,26,28,0.92),rgba(20,15,11,0.92));margin-top:4px;"><span style="font-size:10.5px;font-weight:900;color:#ccfbf1;">🪞 100F 정복 특전 · <b>심연 환영 비무 (나 자신에게 도전)</b>${S.mirrorBestWinSec ? ` · 최단 ${S.mirrorBestWinSec}초` : ''}</span><span class="setup-sec-badge" style="border-color:rgba(94,234,212,0.55);color:#5eead4;">비무 개시 →</span></div>`
    : '';

  const pageRivals = ordered.slice(floorMapPage * 5, floorMapPage * 5 + 5);
  const rivalLock = getThroneUnlockStatus(rival, S);
  const rivalDispLabel = rival.displayTag || `${rival.floor}F`;
  const floorTilesHtml = pageRivals.map(r => {
    const tOwned = isMyThrone(r);
    const tLock = getThroneUnlockStatus(r, S);
    const tNext = !tOwned && tLock.unlocked && r.floor === nextTargetFl;
    const tSpec = !!r.isSpecialRuler || !!r.isGrandGovernor;
    const tSel = r.floor === rival.floor;
    const dispTag = r.displayTag || `${r.floor}F`;
    const clsTile = `floor-tile${tOwned ? ' owned' : (tNext ? ' next' : '')}${tSpec ? ' special' : ''}${!tLock.unlocked ? ' locked' : ''}${tSel ? ' selected' : ''}`;
    const flBadge = !tLock.unlocked ? `🔒${dispTag}` : (tOwned ? `👑${dispTag}` : (r.isLiveUser ? `🌐${dispTag}` : (r.isGrandGovernor ? `👑${dispTag.replace('👑', '')}` : (tSpec ? `🏯${dispTag}` : dispTag))));
    const tIdx = getWeaponTierIndex(r.weapon.lv);
    return `
      <button class="${clsTile}" data-floor="${r.floor}" title="${!tLock.unlocked ? tLock.reason : `${dispTag} (${r.zoneRange}) ${r.nick} +${r.weapon.lv}`}">
        <span class="ft-fl">${flBadge}</span>
        <span class="ft-nick">${r.nick}</span>
        <span class="ft-weap-row">
          <img class="ft-img" src="./art/sprites/${r.weapon.cls}_t${tIdx}.png?v=900" alt="${dispTag}" />
          <span class="ft-lv">+${r.weapon.lv}</span>
        </span>
      </button>
    `;
  }).join('');

  const _buildVsRigHtml = (heroKey, wCls, wLv, altName, weapLabel) => {
    const tVis = getWeaponTierVisual(wLv || 0);
    const tIdx = tVis.idx;
    const glow = tIdx >= 2 ? tVis.col : 'rgba(254,240,138,0.38)';
    const poseMap = {
      bow:    { src: './art/entities/hero_ranger_atk0.png?v=9260', cls: 'bow-pose' },
      sword:  { src: './art/entities/hero_sword_idle.png?v=9260',  cls: 'sword-pose' },
      hwando: { src: './art/entities/hero_hwando_idle.png?v=9260', cls: 'full-pose' },
      dagger: { src: './art/entities/hero_spear_idle.png?v=9260',  cls: 'full-pose' },
      staff:  { src: './art/entities/hero_staff_idle.png?v=9260',  cls: 'full-pose' },
    };
    const poseInfo = poseMap[wCls];
    if (poseInfo) {
      return `
        <div class="vs-rig">
          <div class="vs-rig-inner">
            <img class="vs-hero ${poseInfo.cls}" src="${poseInfo.src}" alt="${altName}" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,0.84)) drop-shadow(0 0 ${tIdx >= 2 ? 7 : 3}px ${glow});" />
          </div>
        </div>
      `;
    }
    const handShift = heroKey === 'hero_base' ? 'margin-left:-5px;' : (heroKey === 'hero_star_emperor' ? 'margin-bottom:4px;' : '');
    return `
      <div class="vs-rig">
        <div class="vs-rig-inner">
          <img class="vs-hero full-pose" src="./art/portraits/cls_${WEAPON_CLASSES[wCls] ? wCls : 'hwando'}.png?v=9250" alt="${altName}" style="border-radius:12px;" />
        </div>
      </div>
    `;
  };

  box.innerHTML = `
    <!-- 1. SLIM TOP BAR (SINGLE-THRONE DOMINION INCOME + WEAPON MASTERY) -->
    <div class="tower-top-bar">
      <div class="ttb-income">
        <span class="ttb-crown">${crownText}</span>
        <span class="ttb-val" id="duelIncomeTxt">🪙 +0</span>
        <button class="mini-btn" id="btnClaimDuel" style="padding:4px 7px;font-size:10.5px;">수령</button>
      </div>
      <div class="ttb-actions">
        <span style="font-size:10px;font-weight:900;color:#5eead4;padding:4px 6px;border-radius:4px;background:rgba(14,10,9,0.85);border:1px solid rgba(56,168,157,0.42);white-space:nowrap;">🗼사냥 ${S.bestFloor || 0}F</span>
        <button class="btn-setup-sm" id="btnOpenAvatarSetup">☯️ 각성·형 ${av.hyeong?.star || 1}★</button>
      </div>
    </div>
    ${ascendBannerHtml}
    ${mirrorBannerHtml}
    ${paldoMapHtml}

    <!-- 2. CENTER MOONLIGHT HANOK VS CONFRONTATION STAGE -->
    <div class="vs-stage vs-bg-${getChapterBgKey(rival.floor || 10, true, activeTowerView)}${isSpecial ? ' special-stage' : ''}${activeTowerView === 2 ? ' constellation-stage' : ''}">
      <div class="vs-top-row">
        <span class="vs-floor-pill${isOwned ? ' owned' : (isSpecial ? ' special' : '')}">
          ${isOwned ? `👑 ${rivalDispLabel} 내 단독 왕좌` : (rival.isLiveUser ? `🌐 ${rivalDispLabel} 유저 왕좌` : `${rival.isGrandGovernor ? '👑' : '🏯'} ${rivalDispLabel} (${rival.zoneRange})`)} · ${rival.nick}
        </span>
        <span class="vs-reward-pill">🪙${fmtNum(rewardGold)} · 🪨${rival.bountyStones} · 📜1</span>
      </div>
      ${(() => {
        const govB = getGrandGovernorBonus(rival.tower || 1, rival.floor || 10);
        const scrollTag = (govB.scrollsPerHour || 0) > 0 ? ` · <b>📜스킬북 +${govB.scrollsPerHour}/h</b>` : '';
        const shardTag = (govB.shardsPerHour || 0) > 0 ? ` · <b>🧿조각 +${govB.shardsPerHour}/h</b>` : '';
        if (rival.isGrandGovernor) {
          return `<div class="tax-throne-banner" style="border-color:rgba(250,204,21,0.78);color:#fef08a;">👑 <b>챔피언 특전</b>: +${fmtNum(rival.zoneGoldPerMin)}G/분${shardTag}${scrollTag}</div>`;
        }
        if (rival.zoneGoldPerMin) {
          return `<div class="tax-throne-banner">🏯 ${rival.zoneRange} 관할 수금 <b>+${fmtNum(rival.zoneGoldPerMin)}G/분</b>${scrollTag} (1인 1왕좌)</div>`;
        }
        return '';
      })()}

      <div class="vs-duelists">
        <div class="vs-fighter me" id="btnHeroStageSetup" style="cursor:pointer;">
          <div class="vs-avatar-wrap">
            <div class="vs-pedestal"></div>
            ${_buildVsRigHtml(myHeroKey, w.cls, w.lv, avName, lo.wMeta.label)}
          </div>
          <div class="vs-name">${avName}</div>
          <div class="vs-tags">${WEAPON_CLASSES[w.cls].icon}+${w.lv}${_prestigeBadgeHtml(w.pureStars)} · ${av.simbeop?.info?.icon || '🌙'}${av.simbeop?.info?.label || '유수'}${av.simbeop?.activeStar || 1}★</div>
          <div class="mini-board-strip"><span class="mbs-chip w" style="width:auto;padding:0 6px;font-size:9.5px;color:${av.hyeong?.col || '#5eead4'};">${av.hyeong?.icon || '⚔️'}${av.hyeong?.name || '스킬형'} ${'★'.repeat(av.hyeong?.star || 1)}</span></div>
        </div>

        <div class="vs-mid">
          <div class="vs-emblem">${isOwned ? '👑' : 'VS'}</div>
          ${(() => {
            const lvDiff = (w.lv || 0) - (rival.weapon.lv || 0);
            const diffBadge = isOwned
              ? '내 왕좌 방어중'
              : (lvDiff > 0 ? `🔥 +${lvDiff}강 체급 우위` : (lvDiff < 0 ? `⚠️ ${lvDiff}강 열세 (+1강↑)` : `⚖️ +${w.lv} 동급 승부`));
            const extTxt = rExt ? `${rExt.icon}${rExt.short}` : `${rW5.label} ${rival.hyeongStar || inferRivalMartialProfile(rival).hyeongStar}★`;
            return `<span class="rel-tag even" style="font-size:9px;white-space:nowrap;${lvDiff < 0 && !isOwned ? 'color:#fda4af;border-color:rgba(251,113,133,0.45);' : (lvDiff > 0 && !isOwned ? 'color:#fde047;border-color:rgba(253,224,71,0.45);' : '')}">${diffBadge}</span><span style="font-size:8.5px;color:#c2b39f;margin-top:2px;white-space:nowrap;">${extTxt}</span>`;
          })()}
        </div>

        <div class="vs-fighter foe" id="btnRivalStageScout" style="cursor:pointer;">
          <div class="vs-avatar-wrap">
            <div class="vs-pedestal"></div>
            ${_buildVsRigHtml(rHeroKey, rCls, rival.weapon.lv, rival.nick, rW5.label)}
          </div>
          <div class="vs-name">${rival.nick}</div>
          ${(() => {
            const rInf = inferRivalMartialProfile(rival);
            const rSbId = rival.simbeopId || rInf.simbeopId;
            const rSbStar = rival.simbeopStar || rInf.simbeopStar;
            const rHyStar = rival.hyeongStar || rInf.hyeongStar;
            const rSb = getSimbeopStats(rSbId, rSbStar);
            const rHy = getHyeongStats(rCls, rHyStar);
            return `
              <div class="vs-tags">${rW5.icon}+${rival.weapon.lv}${_prestigeBadgeHtml(rival.weapon.pureStars)} · ${rSb.icon}${rSb.label}${rSbStar}★</div>
              <div class="mini-board-strip"><span class="mbs-chip" style="width:auto;padding:0 6px;font-size:9.5px;color:#fda4af;">${rHy.icon}${rHy.name} ${'★'.repeat(rHyStar)}</span></div>
            `;
          })()}
        </div>
      </div>

      ${(() => {
        const rProf = inferRivalMartialProfile(rival);
        const cTip = getSimbeopCounterTip(rival.simbeopId || rProf.simbeopId);
        const mySb = av.simbeop?.activeId || 'yusu';
        const matchedCounter = mySb === cTip.recId;
        return `<div style="margin:2px 0 4px;padding:3px 7px;border-radius:4px;background:rgba(12,9,8,0.78);border:1px solid ${matchedCounter ? 'rgba(74,222,128,0.48)' : 'rgba(230,180,80,0.34)'};font-size:9.5px;color:${matchedCounter ? '#86efac' : '#f7e4b4'};display:flex;align-items:center;justify-content:space-between;gap:6px;"><span>${matchedCounter ? '✅ 카운터 각성 적중!' : `🎯 ${cTip.reason}`}</span>${matchedCounter ? '' : '<button type="button" class="mini-btn" id="btnQuickCounterSetup" style="padding:1px 6px;font-size:9px;flex-shrink:0;">교체</button>'}</div>`;
      })()}
      <div class="vs-cta-row">
        <button class="btn-scout" id="btnScoutRival">🔎 정찰</button>
        <button class="btn-ranker-cta" id="btnDuelOpenRanker">🏆 랭커전 ${Number(S.dailyRankerWins || 0)}/${DAILY_RANKER_REWARD_CAP}</button>
        <button class="btn-challenge${!rivalLock.unlocked ? ' locked' : (isOwned ? ' owned' : '')}" id="btnChallengeFloor">
          ${isOwned
            ? ((rival.tower || 1) === 1 && rival.floor === 100
              ? '👑 챔피언 탑 →'
              : (rival.floor < 100 ? `👑 ${rivalDispLabel} 점령중` : '👑 옥좌 점령중'))
            : (!rivalLock.unlocked ? `🔒 ${rivalLock.shortLabel || `사냥 ${rivalLock.reqHuntFloor || rival.floor}F 필요`}` : `⚔️ ${rivalDispLabel} 도전!`)}
        </button>
      </div>
    </div>

    <!-- 3. BOTTOM 1-ROW 5-FLOOR RULER-ID CAROUSEL (좌우 넘김 · 점령자 아이디 중심!) -->
    <div class="floor-map-panel">
      <div class="floor-map-hdr">
        <div class="fm-tower-pills">
          <button class="fm-pill${activeTowerView === 1 ? ' on' : ''}" id="btnTower1">🗺️ 아르카디아 왕국</button>
          <button class="fm-pill${activeTowerView === 2 ? ' on' : ''}" id="btnTower2">👑 챔피언</button>
        </div>
        <div class="fm-page-pills">
          <button class="fm-pill page${floorMapPage === 0 ? ' on' : ''}" id="btnFloorPage0">${activeTowerView === 2 ? '◀ 초월1~5' : '◀ 제주~강원'}</button>
          <button class="fm-pill page${floorMapPage === 1 ? ' on' : ''}" id="btnFloorPage1">${activeTowerView === 2 ? '초월6~옥좌 ▶' : '황해~한양 ▶'}</button>
        </div>
      </div>
      <div class="floor-grid" id="duelFloorGrid">${floorTilesHtml}</div>
    </div>
  `;

  const triggerSetup = () => { sfx.unlock(); sfx.play('ui', 0.48, 1.06, 40); openAvatarSetup('board'); };
  $('btnOpenAvatarSetup').onclick = triggerSetup;
  $('btnHeroStageSetup').onclick = triggerSetup;
  if ($('btnQuickCounterSetup')) $('btnQuickCounterSetup').onclick = triggerSetup;
  box.querySelectorAll('[data-map-floor]').forEach(pin => {
    pin.onclick = () => {
      const fl = Number(pin.dataset.mapFloor || 10);
      selectedTowerFloor = fl;
      floorMapPage = fl > 50 ? 1 : 0;
      sfx.play('ui', 0.42, 1.08, 30);
      renderDuelLobby();
    };
  });
  if ($('btnClaimWeeklyGov')) {
    $('btnClaimWeeklyGov').onclick = () => {
      sfx.unlock();
      const res = claimWeeklyGovernorSalary(S);
      if (!res.ok) {
        showToast(res.reason === 'already_claimed' ? '✅ 이번 주 작위 보상을 이미 수령했습니다!' : '⏳ 아르카디아 왕국 작위을 10분 이상 점령하면 주간 보상을 받을 수 있습니다!');
        return;
      }
      saveState(S);
      sfx.play('jackpot', 0.8, 1.12, 50);
      showToast(`👑 ${res.reward.office} 주간 보상 수령! ◈통보조각+${res.reward.ticketShards} · 🧿조각+${res.reward.charmShards} · 📜+${res.reward.scrolls} · 🪙+${fmtNum(res.reward.gold)}G!`);
      refreshAllUI();
    };
  }
  $('btnClaimDuel').onclick = () => claimPassiveIncome();
  if ($('btnOpenAscendBanner')) $('btnOpenAscendBanner').onclick = () => { sfx.unlock(); openAscensionModal(); };
  if ($('btnMirrorSelfDuel')) $('btnMirrorSelfDuel').onclick = () => {
    lastDuelReturnTarget = 'duel';
    sfx.unlock();
    launchDuelAgainst(buildMirrorShadowRival(S));
  };

  const triggerScout = () => { sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40); openScoutModal(rival); };
  $('btnScoutRival').onclick = triggerScout;
  $('btnRivalStageScout').onclick = triggerScout;
  $('btnDuelOpenRanker')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40); openRankModal('all'); });
  $('btnChallengeFloor').onclick = () => { lastDuelReturnTarget = 'duel'; sfx.unlock(); launchDuelAgainst(rival); };

  $('btnTower1').onclick = () => {
    activeTowerView = 1;
    selectedTowerFloor = (S.occupiedTower === 1 && S.occupiedZoneFloor) ? S.occupiedZoneFloor : 10;
    floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
    sfx.play('ui', 0.45, 1.0, 40);
    renderDuelLobby();
  };
  $('btnTower2').onclick = () => {
    sfx.unlock();
    activeTowerView = 2;
    selectedTowerFloor = (S.occupiedTower === 2 && S.occupiedZoneFloor) ? S.occupiedZoneFloor : 10;
    floorMapPage = selectedTowerFloor > 50 ? 1 : 0;
    sfx.play('ui', 0.45, 1.08, 40);
    renderDuelLobby();
  };

  $('btnFloorPage0').onclick = () => {
    if (floorMapPage === 0) return;
    floorMapPage = 0;
    sfx.play('ui', 0.42, 1.02, 35);
    renderDuelLobby();
  };
  $('btnFloorPage1').onclick = () => {
    if (floorMapPage === 1) return;
    floorMapPage = 1;
    sfx.play('ui', 0.42, 1.08, 35);
    renderDuelLobby();
  };

  const fgEl = $('duelFloorGrid');
  if (fgEl) {
    let swipeStartX = null;
    fgEl.addEventListener('pointerdown', (e) => { swipeStartX = e.clientX; });
    fgEl.addEventListener('pointerup', (e) => {
      if (swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      swipeStartX = null;
      if (dx <= -36 && floorMapPage === 0) {
        floorMapPage = 1; sfx.play('ui', 0.42, 1.08, 35); renderDuelLobby();
      } else if (dx >= 36 && floorMapPage === 1) {
        floorMapPage = 0; sfx.play('ui', 0.42, 1.02, 35); renderDuelLobby();
      }
    });
  }

  box.querySelectorAll('[data-floor]').forEach(btn => {
    btn.onclick = () => {
      const fl = Number(btn.dataset.floor);
      if (fl === selectedTowerFloor) return;
      selectedTowerFloor = fl;
      sfx.play('ui', 0.42, 1.05, 35);
      renderDuelLobby();
    };
  });

  updateIncomeWidgets();
}

function renderAscensionModal() {
  const body = $('ascendBody');
  const btnGo = $('btnConfirmAscension');
  if (!body || !btnGo) return;
  const ascTier = Math.max(0, Math.min(MAX_ASCENSION_TIER, S.ascensionTier || 0));
  const reqFloor = getNextAscensionReqFloor(ascTier);
  const canAscend = reqFloor > 0 && ((S.bestFloor || 0) >= reqFloor || (ascTier === 0 && !!S.tower1Cleared100));
  const hof = S.hallOfFame || [];
  const nextTier = ascTier + 1;

  body.innerHTML = `
    <div class="setup-sec" style="border-color:rgba(251,113,133,0.55);">
      <div class="setup-sec-hd"><span style="color:#fda4af;">🏛️ 20층 계단 승천 규칙 (최대 5차 · +75%)</span><span class="setup-sec-badge">100F 압축</span></div>
      <div style="font-size:11px;color:#fecdd3;line-height:1.45;">
        • 사냥 탑 <b>20F · 40F · 60F · 80F · 100F</b>를 돌파할 때마다 승천 1회(최대 5차)가 해금됩니다.<br/>
        • 현재 사냥 최고층: <b style="color:#fde047;">${S.bestFloor || 0}F</b>${reqFloor ? ` · 다음 승천 조건: <b style="color:#5eead4;">${reqFloor}F 돌파</b>` : ' · <b>5차 최종 승천 달성!</b>'}
      </div>
    </div>
    <div class="setup-sec" style="border-color:rgba(45,212,191,0.55);">
      <div class="setup-sec-hd"><span style="color:#5eead4;">🎒 100% 보존 + 🌌 각성 보너스 (${Math.min(MAX_ASCENSION_TIER, nextTier)}차)</span><span class="setup-sec-badge">소프트 승천</span></div>
      <div style="font-size:11px;color:#e2e8f0;line-height:1.5;">
        ✅ <b>100% 유지</b>: 무기(+강·깡강)·무기별 마스터리·골드·강화석·🧿수호석 전부 유지!<br/>
        🔥 <b>영구 스탯</b>: 전 캐릭터 공격력·체력 <b style="color:#fde047;">+${Math.min(MAX_ASCENSION_TIER, nextTier) * 15}%</b> (20층마다 +15%, 최대 +75%)<br/>
        🔮 <b>승천 각성 4종</b>: 검심·철심·질풍·흡혼 상시 발동<br/>
        👑 <b>초월 챔피언 왕좌 (2탑)</b>: <b>100F 정복+승천 후</b> 도전 시 <b>🧿수호석 조각 +1~6개 · 📜스킬북 +2~8권</b> 자동 징수!
      </div>
    </div>
    <div class="setup-sec">
      <div class="setup-sec-hd"><span>🏆 명예의 전당 각인 기록 (${hof.length}회)</span><span class="setup-sec-badge">${ascTier}/${MAX_ASCENSION_TIER}차</span></div>
      ${hof.length === 0
        ? `<div style="font-size:10.5px;color:#94a3b8;">아직 각인된 승천 기록이 없습니다. 20F 정복 후 첫 전설을 새겨보세요!</div>`
        : hof.slice(0, 5).map(e => `<div class="hof-row"><span>🌌 ${e.tier}차 승천 · ${e.nick}</span><span style="color:#fde047;">${e.weaponName || e.weapon || ''}</span></div>`).join('')}
    </div>
  `;

  btnGo.disabled = !canAscend;
  btnGo.textContent = reqFloor === 0
    ? '✨ 5차 최종 승천 완료!'
    : (canAscend ? `🌌 ${nextTier}차 승천하기! (+15%)` : `🔒 사냥 ${reqFloor}F 돌파 시 개방`);
}

function openAscensionModal() {
  renderAscensionModal();
  $('modalAscension')?.classList.add('open');
}

function renderDungeonPanel() {
  const box = $('towerDungeonPanel');
  if (!box) return;
  ensureDailyReset(S);
  const eqW = getEquippedWeapon(S);
  const eqCls = eqW?.cls || 'hwando';
  const keys = Number(S.dungeonKeys || 0);
  const shards = Number(S.charmShards || 0);
  const canCraft = shards >= CHARM_SHARDS_PER_CHARM;

  const bf = Number(S.bestFloor || 0);
  const maxFloorStage = getMaxUnlockedDungeonStage(bf);
  const occFlNow = Number(S.occupiedZoneFloor || 0);
  const occTwNow = Number(S.occupiedTower || 1);
  const cardsHtml = DUNGEON_ORDER.map(dId => {
    const def = DUNGEON_DEFS[dId];
    const best = Math.max(0, Number(S.dungeonBestStage?.[dId] || 0));
    const maxSel = Math.min(10, Math.max(1, Math.min(maxFloorStage, best + 1)));
    selectedDungeonStage[dId] = Math.max(1, Math.min(maxSel, Number(selectedDungeonStage[dId] || maxSel)));
    const st = selectedDungeonStage[dId];
    const nextStageReq = st < 10 ? getDungeonStageReqFloor(st + 1) : 0;
    const boss = buildDungeonBossRival(dId, st);
    const govBon = getGovernorDungeonBonus(occTwNow, occFlNow, st);
    const m = govBon.active ? govBon.mult : 1.0;
    const rew = {
      scrolls: Math.round((boss.reward.scrolls || 0) * m),
      charmShards: (boss.reward.charmShards || 0) + (govBon.active ? govBon.extraShard : 0),
      gold: Math.round((boss.reward.gold || 0) * m),
      stones: Math.round((boss.reward.stones || 0) * m),
      masteryXp: Math.round((boss.reward.masteryXp || 0) * m),
    };
    const freeLeft = getDungeonFreeLeft(S, dId);
    const canEnter = freeLeft >= 1 || keys >= 1;
    const canSweep = st <= best && canEnter;
    const costLabel = freeLeft >= 1 ? `무료 ${freeLeft}/${DAILY_DUNGEON_FREE_PER_ID}` : `🔑1`;
    const rewLine = [
      rew.scrolls > 0 ? `📜스킬북+${rew.scrolls}` : '',
      rew.charmShards > 0 ? `🧿조각+${rew.charmShards}` : '',
      `🪙${fmtNum(rew.gold)}G`,
      `🪨+${rew.stones}`,
      `⚔️+${rew.masteryXp}XP`,
    ].filter(Boolean).join(' · ');

    return `
      <div class="dungeon-card accent-${dId}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:900;color:${def.col};">${def.icon} ${def.name}</div>
            <div style="font-size:10.5px;color:#cbd5e1;">${def.subtitle}</div>
          </div>
          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
            <span class="setup-sec-badge" style="${freeLeft > 0 ? 'border-color:rgba(94,234,212,0.55);color:#5eead4;' : 'color:#94a3b8;'}">무료 ${freeLeft}/${DAILY_DUNGEON_FREE_PER_ID}</span>
            <span class="setup-sec-badge">개방 ${maxFloorStage}/10단</span>
          </div>
        </div>
        <div class="stage-picker-row">
          <div style="display:flex;align-items:center;gap:6px;">
            <button class="chip-btn" data-dprev="${dId}" style="padding:2px 7px;font-size:11px;" ${st <= 1 ? 'disabled' : ''}>◀</button>
            <span style="font-size:12px;font-weight:900;color:#fff;">${st}단(${boss.provinceName || ''}) · ${boss.nick.split(' (')[0]} (+${boss.weapon.lv})</span>
            <button class="chip-btn" data-dnext="${dId}" style="padding:2px 7px;font-size:11px;" ${st >= maxSel ? 'disabled' : ''}>▶</button>
          </div>
          <span style="font-size:10px;color:#fde68a;font-weight:900;">${st <= best ? '✅ 소탕 가능' : '🔥 첫 돌파'}</span>
        </div>
        ${govBon.active ? `<div style="font-size:9.8px;color:#86efac;font-weight:900;">${govBon.label}</div>` : ''}
        <div style="font-size:10.5px;color:#fef3c7;line-height:1.35;">🎁 ${rewLine}</div>
        ${st === maxFloorStage && nextStageReq > bf ? `<div style="font-size:9.5px;color:#fda4af;">🔒 다음 ${st + 1}단은 아르카디아 왕국 사냥 <b>${nextStageReq}F</b> 해방 시 개방!</div>` : ''}
        <div style="display:flex;gap:6px;">
          <button class="mini-btn" data-dchallenge="${dId}" style="flex:1.25;padding:7px 8px;font-size:11.5px;" ${!canEnter ? 'disabled' : ''}>⚔️ ${st}단 토벌 (${costLabel})</button>
          <button class="mini-btn teal" data-dsweep="${dId}" style="flex:0.85;padding:7px 8px;font-size:11.5px;" ${!canSweep ? 'disabled' : ''}>⚡ 즉시 소탕</button>
        </div>
      </div>
    `;
  }).join('');

  const topGovLabel = occFlNow > 0
    ? `👑 현재 <b>${getProvinceOfficeTitle(occTwNow, occFlNow)}</b> 재임 중 · 관할 단계 이하 던전 보상 <b>+20%</b>!`
    : `🗺️ 아르카디아 왕국 작위(10~100F 왕좌) 점령 시 던전 관리자로 <b>보상 +20%</b> 추가 특혜!`;

  box.innerHTML = `
    <div class="sec-card gold">
      <div class="sec-title">
        <span>🏯 왕국 보스 던전 · 20층 해방 관문 (매일 무료 ${DAILY_DUNGEON_FREE_PER_ID}회)</span>
        <span class="setup-sec-badge">🔑 열쇠 ${keys}</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;font-size:11px;color:#e2dce8;flex-wrap:wrap;">
        <span>🧿 수호석 <b>${S.elixirs || 0}장</b> (조각 ${shards}/${CHARM_SHARDS_PER_CHARM}) · 📜 스킬북 <b>${S.scrolls || 0}</b></span>
        <div style="display:flex;gap:4px;flex-shrink:0;">
          <button class="mini-btn teal" id="btnDungeonCraftCharm" style="padding:4px 7px;font-size:10.5px;" ${canCraft ? '' : 'disabled'}>🧿 1장</button>
          <button class="mini-btn amber" id="btnDungeonCraftCharmAll" style="padding:4px 7px;font-size:10.5px;" ${canCraft ? '' : 'disabled'}>✨ 일괄 (${Math.floor(shards / CHARM_SHARDS_PER_CHARM)}장)</button>
        </div>
      </div>
      <div style="font-size:10px;color:#fde68a;margin-top:4px;">${topGovLabel}</div>
      <div style="font-size:9.5px;color:#94a3b8;margin-top:2px;">1단 입문(0F) · 2단(10F 제주) · 3~4단(20F 전라) · 5~6단(40F 충청) · 7~8단(60F 황해) · 9단(80F 함경) · 10단(100F 한양)</div>
    </div>
    ${cardsHtml}
  `;

  $('btnDungeonCraftCharm')?.addEventListener('click', () => {
    const res = craftCharmFromShards(S);
    if (!res.ok) { showToast(`🧿 수호석 조각 ${CHARM_SHARDS_PER_CHARM}개가 필요합니다! (현재 ${res.have}개)`); return; }
    saveState(S); sfx.play('ok', 0.68, 1.08, 40);
    showToast(`🧿 수호석 1장 합성 완료! (보유 ${res.elixirs}장)`);
    refreshAllUI();
  });
  $('btnDungeonCraftCharmAll')?.addEventListener('click', () => {
    const res = craftAllCharmsFromShards(S);
    if (!res.ok) { showToast(`🧿 수호석 조각 ${CHARM_SHARDS_PER_CHARM}개가 필요합니다! (현재 ${res.have}개)`); return; }
    saveState(S); sfx.play('clear', 0.72, 1.12, 40);
    showToast(`✨ 수호석 ${res.count}장 일괄 합성 완료! (보유 ${res.elixirs}장 · 잔여 조각 ${res.charmShards})`);
    refreshAllUI();
  });

  box.querySelectorAll('[data-dprev]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dprev;
      selectedDungeonStage[id] = Math.max(1, (selectedDungeonStage[id] || 1) - 1);
      renderDungeonPanel();
    };
  });
  box.querySelectorAll('[data-dnext]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dnext;
      const best = Number(S.dungeonBestStage?.[id] || 0);
      const maxCap = Math.min(10, Math.max(1, Math.min(getMaxUnlockedDungeonStage(S.bestFloor || 0), best + 1)));
      selectedDungeonStage[id] = Math.min(maxCap, (selectedDungeonStage[id] || 1) + 1);
      renderDungeonPanel();
    };
  });
  box.querySelectorAll('[data-dchallenge]').forEach(btn => {
    btn.onclick = () => {
      ensureDailyReset(S);
      const id = btn.dataset.dchallenge;
      const st = selectedDungeonStage[id] || 1;
      const reqF = getDungeonStageReqFloor(st);
      if ((S.bestFloor || 0) < reqF) {
        showToast(`🔒 ${st}단은 아르카디아 왕국 사냥 ${reqF}F 해방 후 도전할 수 있습니다!`);
        return;
      }
      if (getDungeonFreeLeft(S, id) < 1 && (S.dungeonKeys || 0) < 1) {
        showToast('🔑 이 던전의 무료 횟수와 만능 열쇠를 모두 사용했습니다! (자정 충전 · 4시간 원정 대성공 획득)');
        return;
      }
      const rival = buildDungeonBossRival(id, st);
      lastDuelReturnTarget = 'dungeon';
      sfx.unlock(); sfx.play('ui', 0.52, 1.06, 40);
      launchDuelAgainst(rival);
    };
  });
  box.querySelectorAll('[data-dsweep]').forEach(btn => {
    btn.onclick = () => {
      ensureDailyReset(S);
      const id = btn.dataset.dsweep;
      const st = selectedDungeonStage[id] || 1;
      const best = Number(S.dungeonBestStage?.[id] || 0);
      if (st > best) { showToast('⚠️ 먼저 해당 단계를 1회 토벌해야 소탕할 수 있습니다!'); return; }
      const entry = consumeDungeonEntry(S, id);
      if (!entry.ok) { showToast('🔑 무료 횟수와 만능 열쇠가 모두 부족합니다!'); return; }
      const boss = buildDungeonBossRival(id, st);
      const govBon = getGovernorDungeonBonus(S.occupiedTower || 1, S.occupiedZoneFloor || 0, st);
      const m = govBon.active ? govBon.mult : 1.0;
      const rew = {
        gold: Math.round((boss.reward.gold || 0) * m),
        stones: Math.round((boss.reward.stones || 0) * m),
        scrolls: Math.round((boss.reward.scrolls || 0) * m),
        charmShards: (boss.reward.charmShards || 0) + (govBon.active ? govBon.extraShard : 0),
        masteryXp: Math.round((boss.reward.masteryXp || 30) * m),
      };
      S.gold += rew.gold;
      S.stones += rew.stones;
      S.scrolls = (S.scrolls || 0) + (rew.scrolls || 0);
      S.charmShards = (S.charmShards || 0) + (rew.charmShards || 0);
      const mRes = grantWeaponMasteryXp(S, eqCls, Math.round((rew.masteryXp || 30) * getCatchupBonus(S.bestFloor || 0).xpMult));
      incrementDailyQuest(S, 'dq_dungeon', 1);
      saveState(S);
      sfx.play('clear', 0.65, 1.06, 50);
      const parts = [
        rew.scrolls ? `📜+${rew.scrolls}` : '',
        rew.charmShards ? `🧿조각+${rew.charmShards}` : '',
        `🪙+${fmtNum(rew.gold)}G`,
        `🪨+${rew.stones}`,
        `⚔️+${rew.masteryXp}XP`,
      ].filter(Boolean).join(' · ');
      showToast(`⚡ ${boss.dungeonName} ${st}단 즉시 소탕!${govBon.active ? ' (👑관리자 +20%!)' : ''} ${parts}${mRes.leveledUp ? ` · 🎉Lv.${mRes.newLv}!` : ''}`);
      refreshAllUI();
    };
  });
}

function renderDispatchPanel() {
  const box = $('towerDispatchPanel');
  if (!box) return;
  const now = Date.now();
  const activeList = Array.isArray(S.dispatches) ? S.dispatches : [];
  const spareWeapons = (S.weapons || []).filter(w => !isWeaponEquipped(S, w.id) && !isWeaponDispatched(S, w.id));
  if (!spareWeapons.some(w => w.id === dispatchPickWeaponId)) {
    dispatchPickWeaponId = spareWeapons[0]?.id || null;
  }

  const activeCardsHtml = activeList.length === 0
    ? `<div style="font-size:11.5px;color:#94a3b8;text-align:center;padding:8px 4px;">현재 탐험 중인 여분 무기가 없습니다. 아래에서 여분 무기를 파견해 다른 계열 마스터리 XP를 미리 쌓아보세요!</div>`
    : activeList.map(d => {
      const tier = DISPATCH_TIERS[d.tierId] || DISPATCH_TIERS.short;
      const w = S.weapons.find(x => x.id === d.weaponId) || { cls: d.weaponCls, lv: d.weaponLv, pureStars: 0 };
      const m = WEAPON_CLASSES[w.cls] || WEAPON_CLASSES.hwando;
      const remainMs = Math.max(0, d.endsAt - now);
      const ready = remainMs <= 0;
      const greatPct = calcDispatchGreatChance(d.tierId, w.lv);
      return `
        <div class="dispatch-card${ready ? ' ready' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:7px;">
            <div style="display:flex;align-items:center;gap:7px;min-width:0;">
              <img src="./art/sprites/${w.cls}_t${getWeaponTierIndex(w.lv)}.png?v=900" style="width:34px;height:34px;image-rendering:pixelated;flex-shrink:0;" />
              <div style="min-width:0;">
                <div style="font-size:12px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${getWeaponDisplayName(w)}${_prestigeBadgeHtml(w.pureStars)}
                </div>
                <div style="font-size:10.5px;color:#cbd5e1;">
                  ${tier.icon} ${tier.label} · ${m.icon}${m.label} 마스터리 수련 · 대성공 ${greatPct}%
                </div>
              </div>
            </div>
            ${ready
              ? `<button class="mini-btn" data-dclaim="${d.id}" style="padding:6px 10px;border-color:#4ade80;background:linear-gradient(180deg,#15803d,#166534);color:#fff;">🎁 귀환 수령</button>`
              : `<span class="setup-sec-badge" data-dtimer="${d.id}" style="font-size:11px;color:#5eead4;">⏱ ${_fmtCountdown(remainMs)}</span>`}
          </div>
        </div>
      `;
    }).join('');

  let composerHtml = '';
  if (activeList.length < MAX_DISPATCH_SLOTS) {
    if (spareWeapons.length === 0) {
      composerHtml = `
        <div class="sec-card">
          <div class="sec-title"><span>🧭 무기 원정 보내기</span><span class="setup-sec-badge">파괴 0% · 가방 무기 활용</span></div>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.45;margin-bottom:7px;">
            지금 장착하지 않은 <b>가방 속 여분 무기</b>가 없습니다! <b>무기함·상점</b>에서 60G짜리 무기를 만들어 두면, 본무기는 사냥·강화에 쓰면서 여분 무기를 원정 보내 <b>파괴 0%로 🧿수호석 조각·📜스킬북·스킬 XP</b>를 자동으로 벌어옵니다.
          </div>
          <button class="mini-btn" id="btnDispatchGoBag" style="width:100%;padding:8px;">🏪 무기함에서 원정용 무기 만들기 →</button>
        </div>
      `;
    } else {
      // v9.8.1: Sort highest enhancement first & deduplicate identical (cls, lv) spares so 50+ bag weapons stay super clean!
      const sortedSpares = [...spareWeapons].sort((a, b) => (b.lv || 0) - (a.lv || 0) || (b.pureStars || 0) - (a.pureStars || 0));
      const grouped = [];
      const seenKey = new Map();
      for (const w of sortedSpares) {
        const key = `${w.cls}_${w.lv || 0}`;
        if (!seenKey.has(key)) {
          const entry = { rep: w, count: 1, ids: [w.id] };
          seenKey.set(key, entry);
          grouped.push(entry);
        } else {
          const entry = seenKey.get(key);
          entry.count += 1;
          entry.ids.push(w.id);
        }
      }
      const pickedW = sortedSpares.find(w => w.id === dispatchPickWeaponId) || grouped[0].rep;
      dispatchPickWeaponId = pickedW.id;
      const pickedM = WEAPON_CLASSES[pickedW.cls] || WEAPON_CLASSES.hwando;
      const greatPct = calcDispatchGreatChance(dispatchPickTierId, pickedW.lv);
      const previewRew = calcDispatchReward(dispatchPickTierId, pickedW.lv, false);
      const weaponOptsHtml = grouped.slice(0, 12).map(g => {
        const w = g.rep;
        const wm = WEAPON_CLASSES[w.cls] || WEAPON_CLASSES.hwando;
        const on = g.ids.includes(pickedW.id);
        const cntTag = g.count > 1 ? ` ×${g.count}` : '';
        return `<button class="chip-btn${on ? ' on' : ''}" data-dpickw="${w.id}" style="padding:5px 8px;font-size:10.5px;">${wm.icon}+${w.lv} ${wm.label}${cntTag}</button>`;
      }).join('');
      const hiddenTypes = Math.max(0, grouped.length - 12);
      const tierBtnsHtml = DISPATCH_ORDER.map(tid => {
        const t = DISPATCH_TIERS[tid];
        const on = tid === dispatchPickTierId;
        const gPct = calcDispatchGreatChance(tid, pickedW.lv);
        return `
          <button class="disp-tier-btn${on ? ' on' : ''}" data-dpickt="${tid}">
            <div>${t.icon} ${t.label}</div>
            <div style="font-size:9.5px;opacity:0.9;">대성공 ${gPct}%</div>
          </button>
        `;
      }).join('');

      composerHtml = `
        <div class="sec-card">
          <div class="sec-title"><span>🧭 무기 원정 보내기</span><span class="setup-sec-badge">고강 우선 · 파괴 0%</span></div>
          <div style="font-size:10.5px;color:#cbd5e1;margin-bottom:5px;">1) 안 끼는 가방 무기 선택 <span style="color:#fde047;">(강화 높을수록 대성공 +2%p/강 · 동일 무기 자동 묶음)</span>:</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;max-height:92px;overflow-y:auto;">${weaponOptsHtml}${hiddenTypes > 0 ? `<span style="font-size:10px;color:#94a3b8;align-self:center;">외 저강 ${hiddenTypes}종</span>` : ''}</div>
          <div style="font-size:10.5px;color:#cbd5e1;margin-bottom:5px;">2) 원정 기간 선택:</div>
          <div class="disp-tier-grid" style="margin-bottom:8px;">${tierBtnsHtml}</div>
          <div style="font-size:10.5px;color:#fef3c7;background:rgba(10,8,20,0.68);border-radius:7px;padding:6px 8px;margin-bottom:8px;line-height:1.4;">
            🎁 기본 예상 (${pickedM.icon}${pickedM.label} +${pickedW.lv}): <b>${pickedM.label} 숙련 +${previewRew.masteryXp}XP</b> · 📜+${previewRew.scrolls}${previewRew.charmShards > 0 ? ` · 🧿조각+${previewRew.charmShards}` : ''} · 🪙${fmtNum(previewRew.gold)}G<br/>
            <span style="color:#5eead4;">✨ 대성공(${greatPct}%) 시 보상 ×1.6배 + 보너스 조각${dispatchPickTierId === 'long' ? ' + 🔑열쇠+1!' : '!'}</span>
          </div>
          <button class="btn-enh" id="btnStartDispatch" style="width:100%;padding:9px;font-size:12.5px;">🧭 ${pickedM.icon}+${pickedW.lv} ${pickedM.label} 원정 출발! (파괴 0%)</button>
        </div>
      `;
    }
  }

  box.innerHTML = `
    <div class="sec-card gold">
      <div class="sec-title">
        <span>🧭 무기 영혼 원정 (부업 파밍)</span>
        <span class="setup-sec-badge">슬롯 ${activeList.length} / ${MAX_DISPATCH_SLOTS}</span>
      </div>
      <div style="font-size:10.5px;color:#e2dce8;line-height:1.38;">
        장착하지 않은 <b>가방 속 남는 무기</b>를 원정 보내면 <b>파괴 0%</b>로 돌아오며, 해당 무기 숙련도 XP · 🧿수호석 조각 · 📜스킬북를 벌어옵니다! (강화 높을수록 대성공↑)
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;">${activeCardsHtml}</div>
    ${composerHtml}
  `;

  $('btnDispatchGoBag')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.0, 40); activeBagSubtab = 'vault'; switchView('bag'); });
  box.querySelectorAll('[data-dpickw]').forEach(btn => {
    btn.onclick = () => { dispatchPickWeaponId = btn.dataset.dpickw; renderDispatchPanel(); };
  });
  box.querySelectorAll('[data-dpickt]').forEach(btn => {
    btn.onclick = () => { dispatchPickTierId = btn.dataset.dpickt; renderDispatchPanel(); };
  });
  $('btnStartDispatch')?.addEventListener('click', () => {
    const res = startWeaponDispatch(S, dispatchPickWeaponId, dispatchPickTierId, Date.now());
    if (!res.ok) { showToast('⚠️ 파견 시작에 실패했습니다! (슬롯 또는 장착 상태 확인)'); return; }
    incrementDailyQuest(S, 'dq_dispatch', 1);
    saveState(S); sfx.play('ok', 0.65, 1.05, 40);
    const tier = DISPATCH_TIERS[dispatchPickTierId];
    showToast(`🧭 여분 무기 ${tier.label} 파견 출발! (파괴 0%)`);
    refreshAllUI();
  });
  box.querySelectorAll('[data-dclaim]').forEach(btn => {
    btn.onclick = () => {
      const res = claimWeaponDispatch(S, btn.dataset.dclaim, Date.now());
      if (!res.ok) { showToast('⏱ 아직 탐험이 진행 중입니다!'); return; }
      saveState(S);
      sfx.play(res.reward.isGreat ? 'jackpot' : 'clear', 0.72, 1.04, 40);
      const m = WEAPON_CLASSES[res.cls] || WEAPON_CLASSES.hwando;
      const rw = res.reward;
      const parts = [
        `${m.label} +${rw.masteryXp}XP`,
        `📜+${rw.scrolls}`,
        rw.charmShards > 0 ? `🧿조각+${rw.charmShards}` : '',
        rw.dungeonKeys > 0 ? `🔑열쇠+${rw.dungeonKeys}` : '',
        `🪙+${fmtNum(rw.gold)}G`,
      ].filter(Boolean).join(' · ');
      showToast(`${rw.isGreat ? '🌟 탐험 대성공!!' : '🎁 탐험 귀환!'} ${parts}${res.masteryRes?.leveledUp ? ` · 🎉Lv.${res.masteryRes.newLv}!` : ''}`);
      refreshAllUI();
    };
  });
}

function _fmtRewardInline(rew) {
  if (!rew) return '';
  const parts = [];
  if (rew.tickets) parts.push(`✦통보+${rew.tickets}`);
  if (rew.ticketShards) parts.push(`◈통보조각+${rew.ticketShards}`);
  if (rew.charmShards) parts.push(`🧿조각+${rew.charmShards}`);
  if (rew.elixirs) parts.push(`🧿수호석+${rew.elixirs}`);
  if (rew.scrolls) parts.push(`📜+${rew.scrolls}`);
  if (rew.dungeonKeys) parts.push(`🔑열쇠+${rew.dungeonKeys}`);
  if (rew.stones) parts.push(`🪨+${rew.stones}`);
  if (rew.gold) parts.push(`🪙+${fmtNum(rew.gold)}G`);
  return parts.join(' · ');
}

function _fmtRewardHtml(rew) {
  if (!rew) return '';
  const parts = [];
  if (rew.tickets) parts.push(`${CREST_SM}다이아+${rew.tickets}`);
  if (rew.ticketShards) parts.push(`${SHARD_SM}통보조각+${rew.ticketShards}`);
  if (rew.charmShards) parts.push(`🧿조각+${rew.charmShards}`);
  if (rew.elixirs) parts.push(`🧿수호석+${rew.elixirs}`);
  if (rew.scrolls) parts.push(`📜+${rew.scrolls}`);
  if (rew.dungeonKeys) parts.push(`🔑열쇠+${rew.dungeonKeys}`);
  if (rew.stones) parts.push(`🪨+${rew.stones}`);
  if (rew.gold) parts.push(`🪙+${fmtNum(rew.gold)}G`);
  return parts.join(' · ');
}

async function runOptInRewardedAd(slot, previewMeta, onRewarded) {
  if (S.adFree) {
    await onRewarded({ instant: true });
    return true;
  }
  if (adPreviewRunning) return false;

  // Native Android/iOS routes to real AdMob Rewarded Video via window.AnvilNativeBridge
  const bridge = window.AnvilNativeBridge;
  if (bridge?.isNative?.()) {
    adPreviewRunning = true;
    showToast('📺 광고를 불러오는 중… 잠시만 기다려 주세요');
    try {
      const adRes = await bridge.showRewardedAd(slot);
      if (adRes?.ok && adRes.rewarded) {
        await onRewarded({ instant: false });
        return true;
      }
      if (adRes?.reason === 'AD_DISMISSED' || adRes?.reason === 'AD_NO_REWARD') {
        showToast('📺 광고를 끝까지 시청해야 보상을 받을 수 있습니다.');
      } else {
        showToast('⚠️ 현재 광고를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.');
      }
      return false;
    } finally {
      adPreviewRunning = false;
    }
  }

  adPreviewRunning = true;
  const modal = $('modalAdPreview');
  const titleEl = $('adPreviewTitle');
  const subEl = $('adPreviewSub');
  const rewEl = $('adPreviewReward');
  const bar = $('adPreviewBar');
  const txt = $('adPreviewTxt');
  if (!modal) {
    adPreviewRunning = false;
    await onRewarded({ instant: false });
    return true;
  }
  if (titleEl) titleEl.textContent = previewMeta?.title || '📺 선택형 보상 광고 수령';
  if (subEl) subEl.textContent = previewMeta?.sub || '보상형 광고 시청 완료 후 보상을 즉시 지급합니다! (강제 광고 0개)';
  if (rewEl) rewEl.innerHTML = previewMeta?.rewardHtml || '보상: <b>🔑 던전 열쇠 +1 · 🪨 강화석 +10 · 📜 스킬북 +1</b>';
  modal.classList.add('open');
  const totalMs = 1500;
  const start = performance.now();
  return await new Promise((resolve) => {
    const tick = (now) => {
      const el = now - start;
      const pct = Math.min(100, (el / totalMs) * 100);
      if (bar) bar.style.width = `${pct.toFixed(0)}%`;
      if (txt) txt.textContent = el < totalMs ? `시청 중… ${Math.max(0.1, (totalMs - el) / 1000).toFixed(1)}초` : '✅ 시청 완료!';
      if (el < totalMs) {
        requestAnimationFrame(tick);
      } else {
        modal.classList.remove('open');
        adPreviewRunning = false;
        Promise.resolve(onRewarded({ instant: false })).finally(() => resolve(true));
      }
    };
    requestAnimationFrame(tick);
  });
}

async function triggerRewardedSupply() {
  ensureDailyReset(S);
  const used = Number(S.dailyAdClaims || 0);
  if (used >= REWARDED_AD_DAILY_CAP) {
    showToast(`✅ 오늘 무료 보급(${REWARDED_AD_DAILY_CAP}/${REWARDED_AD_DAILY_CAP})을 모두 수령했습니다! 내일 자정 충전!`);
    return;
  }
  await runOptInRewardedAd(
    'daily_supply',
    {
      title: '📺 선택형 보상 광고 수령',
      sub: '보상형 광고 시청 완료 후 보급품을 즉시 지급합니다! (강제 광고 0개)',
      rewardHtml: '보상: <b>🔑 던전 열쇠 +1 · 🪨 강화석 +10 · 📜 스킬북 +1</b>',
    },
    () => {
      const res = claimRewardedAdSupply(S);
      if (!res.ok) return;
      saveState(S);
      if (res.fullBonus && res.bonusReward) {
        sfx.play('jackpot', 0.80, 1.05, 40);
        showToast(`🎉 무료 보급 ${res.used}/${res.cap} 완주 보너스! ${_fmtRewardInline(res.reward)} + 추가 ${_fmtRewardInline(res.bonusReward)}`);
      } else {
        sfx.play('clear', 0.72, 1.08, 40);
        showToast(`${res.instant ? '✨ 광고 없이 즉시 수령!' : '📺 무료 보급 수령!'} ${_fmtRewardInline(res.reward)} (${res.used}/${res.cap})`);
      }
      refreshAllUI();
    },
  );
}

let _iapBusy = false;
async function handleIapTierPurchase(tierId) {
  if (_iapBusy) return;
  const tier = VOUCHER_IAP_TIERS.find(x => x.id === tierId);
  if (!tier) return;
  const bridge = window.AnvilNativeBridge;
  if (!bridge?.isNative?.()) {
    showToast(`💳 [${tier.name} · ${tier.priceLabel}] 원스토어 안드로이드 앱에서 결제 가능! 웹에서는 랭킹·암시장 조각 합성 이용!`);
    return;
  }
  _iapBusy = true;
  showToast(`💳 [${tier.name}] 결제 창을 여는 중…`);
  try {
    const payRes = await bridge.purchaseProduct(tier.id);
    if (!payRes?.ok) {
      if (payRes?.reason === 'USER_CANCELLED') {
        showToast('결제가 취소되었습니다.');
      } else {
        sfx.play('fail', 0.48, 0.9, 40);
        showToast(`⚠️ 결제를 완료하지 못했습니다 (${payRes?.reason || 'STORE_ERROR'}).`);
      }
      return;
    }
    showToast('☁️ 서울 서버에서 결제 영수증을 확인하는 중…');
    const srv = await verifyIapReceiptOnServer({
      store: payRes.store || bridge.getStore?.() || 'onestore',
      productId: tier.id,
      sku: payRes.sku || tier.sku,
      orderId: payRes.orderId,
      purchaseToken: payRes.purchaseToken,
    });
    if (!srv?.ok) {
      if (srv?.duplicate) {
        try { await bridge.consumePurchase?.(payRes.purchaseToken, tier.id); } catch { /* ignore */ }
        try { await payRes.acknowledge?.(); } catch { /* ignore */ }
        showToast('ℹ️ 이미 지급이 완료된 결제 영수증입니다.');
      } else {
        sfx.play('fail', 0.5, 0.88, 40);
        showToast(`⚠️ 영수증 확인 실패 (${srv?.reason || 'network'}). 앱 재실행 후 자동 복구되며 문의는 kane001@gmail.com`);
      }
      return;
    }
    try { await bridge.consumePurchase?.(payRes.purchaseToken, tier.id); } catch { /* ignore */ }
    try { await payRes.acknowledge?.(); } catch { /* ignore */ }
    const applied = applyVerifiedIapPurchase(S, tier.id, srv);
    if (applied.ok) {
      saveState(S);
      sfx.play('jackpot', 0.85, 1.04, 40);
      const bonusTxt = applied.bonusTickets > 0 ? ` (첫구매 보너스 +${applied.bonusTickets}개 포함!)` : '';
      showToast(`✦ [${tier.name}] 충전 완료! 다이아 +${applied.totalTickets}개${bonusTxt}`);
      syncAvatarSnapshot(S, getEquippedWeapon(S), true);
      refreshAllUI();
    }
  } finally {
    _iapBusy = false;
  }
}

function openQuestsModal(tab = null) {
  if (tab === 'daily' || tab === 'ach') questsModalTab = tab;
  ensureDailyReset(S);
  renderQuestsModal();
  $('modalQuests')?.classList.add('open');
}

function renderQuestsModal() {
  const body = $('questsBody');
  if (!body) return;
  ensureDailyReset(S);
  $('tabQuestsDaily')?.classList.toggle('on', questsModalTab === 'daily');
  $('tabQuestsAch')?.classList.toggle('on', questsModalTab === 'ach');

  if (questsModalTab === 'daily') {
    const cu = getCatchupBonus(S.bestFloor || 0);
    const adLeftQ = Math.max(0, REWARDED_AD_DAILY_CAP - Number(S.dailyAdClaims || 0));
    const doneCnt = DAILY_QUESTS.filter(q => Number(S.dailyQuestProg?.[q.id] || 0) >= q.target).length;
    const allReady = doneCnt >= DAILY_QUESTS.length && !S.dailyAllClearClaimed;
    const rowsHtml = DAILY_QUESTS.map(q => {
      const cur = Math.min(q.target, Number(S.dailyQuestProg?.[q.id] || 0));
      const done = cur >= q.target;
      const claimed = !!S.dailyQuestClaimed?.[q.id];
      return `
        <div class="quest-row${claimed ? ' claimed' : (done ? ' done' : '')}">
          <div style="min-width:0;flex:1;">
            <div style="font-size:12px;font-weight:900;color:#fff;">${q.icon} ${q.label} <span style="color:${done ? '#4ade80' : '#fde68a'};">(${cur}/${q.target})</span></div>
            <div style="font-size:10.5px;color:#cbd5e1;margin-top:2px;">🎁 ${_fmtRewardHtml(q.reward)}</div>
          </div>
          ${claimed
            ? `<span style="font-size:10.5px;color:#94a3b8;font-weight:900;">✅ 완료</span>`
            : `<button class="mini-btn${done ? '' : ' teal'}" data-qclaim="${q.id}" style="padding:5px 9px;font-size:11px;${done ? 'border-color:#4ade80;background:linear-gradient(180deg,#15803d,#166534);color:#fff;' : ''}" ${done ? '' : 'disabled'}>${done ? '🎁 수령' : '진행중'}</button>`}
        </div>
      `;
    }).join('');

    body.innerHTML = `
      ${cu.active ? `<div style="display:flex;justify-content:center;"><span class="catchup-pill">🌱 원서버 신입 대장장이 가속 ON · 40F까지 사냥 골드·마스터리 XP +${cu.pct}%!</span></div>` : ''}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:7px;padding:7px 9px;border-radius:6px;background:rgba(13,108,98,0.18);border:1px solid rgba(56,168,157,0.48);">
        <div style="font-size:10.5px;color:#ccfbf1;line-height:1.35;">
          ${S.adFree ? '✨ <b>광고 제거권 적용 중!</b> 대기 0초 즉시 보급' : '📺 <b>일일 무료 보급</b> · ✨광고 제거권(✦4개) 시 즉시 수령'}
        </div>
        <button class="mini-btn teal" id="btnQuestRewardedSupply" style="padding:5px 9px;font-size:10.5px;flex-shrink:0;" ${adLeftQ <= 0 ? 'disabled' : ''}>
          ${S.adFree ? `✨ 즉시 수령 (${adLeftQ}/${REWARDED_AD_DAILY_CAP})` : `📺 보급 받기 (${adLeftQ}/${REWARDED_AD_DAILY_CAP})`}
        </button>
      </div>
      <div class="sec-card gold">
        <div class="sec-title">
          <span>🎁 일일 임무 올클리어 상자</span>
          <span class="setup-sec-badge">${doneCnt} / ${DAILY_QUESTS.length}</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:7px;">
          <div style="font-size:11px;color:#fef3c7;">${_fmtRewardHtml(DAILY_ALL_CLEAR_REWARD)}</div>
          ${S.dailyAllClearClaimed
            ? `<span style="font-size:11px;color:#94a3b8;font-weight:900;">✅ 수령 완료</span>`
            : `<button class="mini-btn" id="btnClaimDailyAll" style="padding:6px 10px;${allReady ? 'border-color:#4ade80;background:linear-gradient(180deg,#15803d,#166534);color:#fff;' : ''}" ${allReady ? '' : 'disabled'}>${allReady ? '🎁 올클리어 수령!' : `${doneCnt}/${DAILY_QUESTS.length}`}</button>`}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">${rowsHtml}</div>
    `;

    body.querySelectorAll('[data-qclaim]').forEach(btn => {
      btn.onclick = () => {
        const res = claimDailyQuest(S, btn.dataset.qclaim);
        if (!res.ok) return;
        saveState(S); sfx.play('ok', 0.68, 1.06, 40);
        showToast(`🎁 일일 임무 보상 수령! ${_fmtRewardInline(res.reward)}`);
        refreshAllUI();
      };
    });
    $('btnClaimDailyAll')?.addEventListener('click', () => {
      const res = claimDailyAllClear(S);
      if (!res.ok) return;
      saveState(S); sfx.play('jackpot', 0.78, 1.04, 40);
      showToast(`🌟 일일 올클리어 보상!! ${_fmtRewardInline(res.reward)}`);
      refreshAllUI();
    });
    $('btnQuestRewardedSupply')?.addEventListener('click', () => {
      sfx.unlock();
      triggerRewardedSupply();
    });
    return;
  }

  // TAB 2: GROWTH ACHIEVEMENTS (8 ONE-TIME MILESTONES)
  const achRowsHtml = ACHIEVEMENTS.map(a => {
    const cur = Math.min(a.target, getAchievementProgress(S, a));
    const done = cur >= a.target;
    const claimed = !!S.claimedAchievements?.[a.id];
    return `
      <div class="quest-row${claimed ? ' claimed' : (done ? ' done' : '')}">
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:900;color:#fff;">${a.icon} ${a.label} <span style="color:${done ? '#4ade80' : '#fde68a'};">(${cur}/${a.target})</span></div>
          <div style="font-size:10px;color:#94a3b8;">${a.desc}</div>
          <div style="font-size:10.5px;color:#fef3c7;margin-top:2px;">🎁 ${_fmtRewardHtml(a.reward)}</div>
        </div>
        ${claimed
          ? `<span style="font-size:10.5px;color:#94a3b8;font-weight:900;">✅ 달성</span>`
          : `<button class="mini-btn${done ? '' : ' teal'}" data-aclaim="${a.id}" style="padding:5px 9px;font-size:11px;${done ? 'border-color:#4ade80;background:linear-gradient(180deg,#15803d,#166534);color:#fff;' : ''}" ${done ? '' : 'disabled'}>${done ? '🎁 수령' : '미달성'}</button>`}
      </div>
    `;
  }).join('');

  body.innerHTML = `<div style="display:flex;flex-direction:column;gap:6px;">${achRowsHtml}</div>`;
  body.querySelectorAll('[data-aclaim]').forEach(btn => {
    btn.onclick = () => {
      const res = claimAchievement(S, btn.dataset.aclaim);
      if (!res.ok) return;
      saveState(S); sfx.play('jackpot', 0.72, 1.05, 40);
      showToast(`🏅 업적 [${res.ach.label}] 달성 보상! ${_fmtRewardInline(res.reward)}`);
      refreshAllUI();
    };
  });
}

function renderBag() {
  ensureDailyReset(S);
  const eqW = getEquippedWeapon(S);
  const fw = getForgeWeapon(S);
  const shards = Number(S.charmShards || 0);
  const tShards = Number(S.ticketShards || 0);
  const canCraftTicket = tShards >= TICKET_SHARDS_PER_TICKET;
  const adLeft = Math.max(0, REWARDED_AD_DAILY_CAP - Number(S.dailyAdClaims || 0));
  const bm = getBlackMarketView(S);
  const bmH = Math.floor(bm.remMs / 3600000);
  const bmM = Math.floor((bm.remMs % 3600000) / 60000);
  const bmRefreshLeft = Math.max(0, bm.maxRefresh - bm.refreshCount);
  const patron = getPatronBonus(S.patronSpentKrw || 0);
  const passReadyCnt = countClaimableClimbPass(S);

  if ($('bagSubVault')) {
    $('bagSubVault').textContent = `🎒 보유 무기 (${S.weapons.length})`;
    $('bagSubVault').classList.toggle('on', activeBagSubtab === 'vault');
  }
  if ($('bagSubMarket')) $('bagSubMarket').classList.toggle('on', activeBagSubtab === 'market');
  if ($('bagSubCrest')) $('bagSubCrest').classList.toggle('on', activeBagSubtab === 'crest');

  const box = $('bagBody');
  if (!box) return;

  const vaultSectionHtml = `
    <div class="sec-card">
      <div class="sec-title">
        <span>🎒 보유 무기 (${S.weapons.length})</span>
        <span class="setup-sec-badge">장착 무기 = 1:1·사냥 공용</span>
      </div>
      <div style="font-size:10.5px;color:#f7e4b4;background:rgba(120,46,16,0.28);border:1px solid rgba(230,180,80,0.42);border-radius:5px;padding:6px 8px;margin-bottom:7px;line-height:1.35;">
        🔥 <b>깡강 명품/신작(+10:2칸 · +15:4칸 · +20:6칸)</b>: 여분 깡강은 <b>[🔥제물]</b>로 영구 계승, 여분 무기는 <b>🧭탐험</b> 파견 가능!
      </div>
      <div id="bagList" style="display:flex;flex-direction:column;gap:6px;"></div>
      <div style="display:flex;gap:6px;margin-top:8px;">
        <button class="mini-btn" id="btnVaultGoMarket" style="flex:1;padding:7px 8px;font-size:11px;">🏮 무기 제작 · 암시장 →</button>
        <button class="mini-btn teal" id="btnVaultGoCrest" style="flex:1;padding:7px 8px;font-size:11px;">✦ 다이아 교환소 →</button>
      </div>
    </div>
  `;

  const marketSectionHtml = `
    <div class="sec-card gold">
      <div class="sec-title"><span>🏪 무기 제작 · 수호석 합성</span><span class="setup-sec-badge">+0 무기 60G</span></div>
      <div class="shop-5grid" id="shop5Grid"></div>
      <div style="display:flex;gap:6px;margin-top:8px;">
        <button class="mini-btn" id="buyStone5" style="flex:1;">🪨 강화석 ×5 (110G)</button>
        <button class="mini-btn amber" id="buyStone100" style="flex:1.15;">🪨 강화석 ×100 (2,200G)</button>
      </div>
      <div style="display:flex;gap:6px;margin-top:6px;">
        <button class="mini-btn teal" id="btnCraftCharm" style="flex:1;">🧿 수호석 1장 (${shards}/${CHARM_SHARDS_PER_CHARM})</button>
        <button class="mini-btn amber" id="btnCraftCharmAll" style="flex:1;" ${Math.floor(shards / CHARM_SHARDS_PER_CHARM) >= 1 ? '' : 'disabled'}>✨ 일괄 합성 (${Math.floor(shards / CHARM_SHARDS_PER_CHARM)}장 · 보유 ${S.elixirs || 0})</button>
      </div>
      <div style="font-size:10px;color:#c2b39f;margin-top:5px;line-height:1.35;">
        🧿 <b>수호석는 일반 상점 미판매(희소 아이템)</b> — 🏮암시장 · 🏆랭커전 · 🏯수호석 비경 · 🧭탐험 · 💥파괴 유품으로 획득!
      </div>
    </div>

    <div class="sec-card" id="blackMarketCard" style="border-color:rgba(230,180,80,0.58);background:linear-gradient(135deg,rgba(92,38,16,0.28),rgba(18,13,11,0.96));">
      <div class="sec-title">
        <span>🏮 왕국 암시장 (6시간 골드 시세)</span>
        <span class="setup-sec-badge" style="color:#f7e4b4;border-color:#d99b43;">⏱ ${bmH}시간 ${bmM}분</span>
      </div>
      <div style="font-size:10px;color:#ede2d0;line-height:1.35;margin-bottom:7px;">
        사냥·왕좌 골드로 <b>6시간마다 -10%~-40% 할인 시세</b> 쇼핑! <b>${SHARD_SM}다이아 조각</b>을 골드로 모아 <b>✨광고 제거·🏯등반 패스</b>까지 해금하세요!
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;" id="bmItemList">
        ${bm.items.map(it => {
          const sold = !!bm.bought[`${bm.refreshIdx}_${it.slot}`];
          const canAfford = !sold && (S.gold || 0) >= it.goldCost;
          const discBadge = it.isRare
            ? `<span style="font-size:9.5px;padding:1px 5px;border-radius:4px;background:rgba(153,27,27,0.38);color:#fde68a;border:1px solid #e6b450;font-weight:900;">희귀 -${it.discountPct}%</span>`
            : `<span style="font-size:9.5px;padding:1px 5px;border-radius:4px;background:rgba(180,83,9,0.32);color:#fed7aa;border:1px solid #d98236;font-weight:900;">-${it.discountPct}% 특가</span>`;
          const itemIconHtml = it.isCrestShard ? SHARD_IC : it.icon;
          return `
            <div class="quest-row" style="padding:6px 8px;${sold ? 'opacity:0.52;' : ''}${it.isRare && !sold ? 'border-color:rgba(230,180,80,0.62);' : ''}">
              <div style="min-width:0;flex:1;">
                <div style="font-size:11.5px;font-weight:900;color:#fff;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                  <span>${itemIconHtml} ${it.name}</span>${discBadge}
                </div>
                <div style="font-size:9.8px;color:#c2b39f;margin-top:2px;">${it.desc}</div>
              </div>
              <button class="mini-btn${canAfford ? '' : ' teal'}" data-bm-buy="${it.slot}" style="padding:6px 9px;font-size:10.5px;flex-shrink:0;${canAfford ? 'border-color:#e6b450;background:linear-gradient(180deg,#b45309,#6e2c0c);color:#fffaf0;' : ''}" ${canAfford ? '' : 'disabled'}>
                ${sold ? '✅ 매진' : `🪙 ${fmtNum(it.goldCost)}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;margin-top:7px;">
        <div style="font-size:9.8px;color:#c2b39f;">현재 최고층(${S.bestFloor || 1}F) 기준 시세 자동 조정</div>
        <div style="display:flex;gap:5px;">
          <button class="mini-btn" id="btnBmRefresh" style="flex:1;padding:6px 7px;font-size:10.5px;" ${bmRefreshLeft <= 0 || (S.gold || 0) < bm.effectiveRefreshCost ? 'disabled' : ''}>
            🔄 시세 갱신 (${bm.effectiveRefreshCost === 0 ? '무료' : `🪙${fmtNum(bm.effectiveRefreshCost)}`} · ${bmRefreshLeft}/${bm.maxRefresh})
          </button>
          <button class="mini-btn amber" id="btnBmAdRefresh" style="flex:1;padding:6px 7px;font-size:10.5px;" ${bm.adRefreshLeft <= 0 ? 'disabled' : ''}>
            ${S.adFree ? `✨ 무료 갱신 (${bm.adRefreshLeft}/${bm.adRefreshCap})` : `📺 광고 무료 갱신 (${bm.adRefreshLeft}/${bm.adRefreshCap})`}
          </button>
        </div>
      </div>
    </div>
  `;

  const crestSectionHtml = `
    <div class="sec-card" id="ticketShopCard" style="border-color:rgba(230,180,80,0.58);background:linear-gradient(135deg,rgba(120,53,15,0.26),rgba(18,13,11,0.96));">
      <div class="sec-title">
        <span>${CREST_IC} 다이아 교환소 (확정 100%)</span>
        <span class="setup-sec-badge" style="color:#f7e4b4;border-color:#e6b450;">${CREST_SM} ${S.tickets || 0}개 · ${SHARD_SM} ${tShards}/${TICKET_SHARDS_PER_TICKET}</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:7px;padding:6px 8px;border-radius:5px;background:rgba(14,10,9,0.72);border:1px solid rgba(230,180,80,0.3);">
        <span style="font-size:10px;color:#f7e4b4;line-height:1.35;">
          🏆 매일 랭킹 보상 + 🏮 암시장 골드로 <b>${SHARD_SM}다이아 조각 10개 → ${CREST_SM}1개</b> 합성! 광고 보며 버티다 <b>✨광고 제거(4개)</b>도 무료 해금!
        </span>
        <button class="mini-btn${canCraftTicket ? '' : ' teal'}" id="btnCraftTicket" style="padding:6px 9px;font-size:10.5px;flex-shrink:0;${canCraftTicket ? 'border-color:#fde047;background:linear-gradient(180deg,#ca8a04,#854d0e);color:#fff;' : ''}" ${canCraftTicket ? '' : 'disabled'}>
          ${SHARD_SM}합성 (${tShards}/${TICKET_SHARDS_PER_TICKET})
        </button>
      </div>
      <div id="ticketPackList">
        <div class="crest-featured-grid">
          ${BETA_TICKET_PACKS.filter(pk => pk.oneTime).map(pk => {
            const isOwned = (pk.grantsAdFree && !!S.adFreeOwned) || (pk.grantsClimbPass && !!S.climbPassOwned) || (S.purchasedPacks || []).includes(pk.id);
            const canBuy = !isOwned && (S.tickets || 0) >= pk.costTickets;
            const isJade = !!pk.grantsClimbPass;
            const badge = pk.grantsAdFree ? '평생 특전' : '10~100F 10단';
            const retro = (pk.grantsClimbPass && !isOwned) ? calcClimbPassRetroPreview(S.bestFloor || 0) : null;
            const retroHtml = retro && retro.count > 0
              ? `<div style="font-size:9px;font-weight:900;color:#5eead4;background:rgba(13,108,98,0.28);border:1px solid rgba(56,168,157,0.45);border-radius:4px;padding:3px 5px;margin-bottom:4px;">🎁 ${S.bestFloor}F 즉시 수령: 🧿${retro.elixirs}·📜${retro.scrolls}·🪨${fmtNum(retro.stones)}${retro.ticketShards ? `·◈${retro.ticketShards}` : ''}${retro.tickets ? `·✦${retro.tickets}` : ''}</div>`
              : '';
            return `
              <div class="crest-feat-card${isJade ? ' jade' : ''}${isOwned ? ' owned' : ''}">
                <span class="crest-badge">${badge}</span>
                <div class="crest-ico">${pk.icon}</div>
                <div class="crest-name">${pk.name}</div>
                <div class="crest-sub">${pk.desc}</div>
                <div class="crest-reward-tag">${_fmtRewardHtml(pk.reward)}</div>
                ${retroHtml}
                <button class="crest-buy-btn" data-ticket-pack="${pk.id}" ${canBuy ? '' : 'disabled'}>
                  ${isOwned ? '✅ 보유 중' : `${CREST_SM} ${pk.costTickets}개`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="crest-pack-grid">
          ${BETA_TICKET_PACKS.filter(pk => !pk.oneTime).map(pk => {
            const canBuy = (S.tickets || 0) >= pk.costTickets;
            const r = pk.reward || {};
            const chips = [];
            if (r.gold) chips.push(`🪙+${fmtNum(r.gold)}G`);
            if (r.stones) chips.push(`🪨+${r.stones}`);
            if (r.scrolls) chips.push(`📜+${r.scrolls}`);
            if (r.elixirs) chips.push(`🧿+${r.elixirs}`);
            return `
              <div class="crest-pack-card">
                <div class="crest-ico">${pk.icon}</div>
                <div class="crest-name" title="${pk.name}">${pk.name.replace(/\s*\(.+?\)/, '')}</div>
                <div class="crest-pack-chips">${chips.map(c => `<span>${c}</span>`).join('')}</div>
                <button class="crest-buy-btn" data-ticket-pack="${pk.id}" ${canBuy ? '' : 'disabled'}>
                  ${CREST_SM} ${pk.costTickets}개
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      ${S.climbPassOwned ? `
        <div style="margin-top:8px;padding:7px 8px;border-radius:6px;background:rgba(13,108,98,0.18);border:1px solid rgba(56,168,157,0.55);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
            <span style="font-size:11px;font-weight:900;color:#5eead4;">🏯 등반 성장 패스 보상 (현재 ${S.bestFloor || 0}F)</span>
            <span class="setup-sec-badge">${passReadyCnt > 0 ? `🎁 ${passReadyCnt}건 수령 가능!` : '영구 활성'}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;" id="climbPassList">
            ${CLIMB_PASS_MILESTONES.map(m => {
              const claimed = !!S.climbPassClaimed?.[m.floor];
              const reached = (S.bestFloor || 0) >= m.floor;
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px;border-radius:4px;background:rgba(14,10,9,0.72);font-size:10px;">
                  <span style="color:${reached ? '#f7e4b4' : '#a89986'};min-width:0;flex:1;"><b>${m.floor}F</b> · ${_fmtRewardHtml(m.reward)}</span>
                  ${claimed
                    ? '<span style="color:#4ade80;font-weight:900;flex-shrink:0;">✅ 수령됨</span>'
                    : `<button class="mini-btn${reached ? '' : ' teal'}" data-cpass-claim="${m.floor}" style="padding:3px 8px;font-size:10px;flex-shrink:0;${reached ? 'border-color:#4ade80;background:linear-gradient(180deg,#15803d,#166534);color:#fff;' : ''}" ${reached ? '' : 'disabled'}>${reached ? '🎁 수령' : '🔒'}</button>`}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
      <div style="display:flex;gap:6px;margin-top:7px;">
        <button class="mini-btn teal" id="btnRewardedSupply" style="flex:1;padding:7px 8px;font-size:11px;" ${adLeft <= 0 ? 'disabled' : ''}>
          ${S.adFree ? `✨ 즉시 무료 보급 (${adLeft}/${REWARDED_AD_DAILY_CAP})` : `📺 광고 보고 보급 (${adLeft}/${REWARDED_AD_DAILY_CAP})`}
        </button>
        <button class="mini-btn" id="btnGoRankForTickets" style="flex:1;padding:7px 8px;font-size:11px;">
          🏆 오늘 순위 조각 받기
        </button>
      </div>
      <div style="font-size:9.8px;color:#99f6e4;margin-top:5px;text-align:center;line-height:1.35;">
        🎁 일일 무료 보급 <b>${REWARDED_AD_DAILY_CAP}/${REWARDED_AD_DAILY_CAP} 완주 시</b> ${SHARD_SM}<b>다이아 조각 +${REWARDED_AD_FULL_BONUS.ticketShards} · 📜스킬북 +${REWARDED_AD_FULL_BONUS.scrolls}</b> 추가 보너스!
      </div>
      <div style="margin-top:8px;padding-top:7px;border-top:1px dashed rgba(230,180,80,0.32);">
        ${!getAuthAccountInfo().isLinked ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;margin-bottom:7px;border-radius:5px;background:rgba(15,42,40,0.62);border:1px solid rgba(56,168,157,0.52);">
            <span style="font-size:10px;color:#ccfbf1;line-height:1.35;">⚠️ <b>게스트 계정</b> · ${IAP_LIVE_ENABLED ? '결제·' : ''}기기 변경·재설치 전 <b>이메일 연동</b> 권장! ${!S.accountLinkedRewardClaimed ? '(보상 🧿3·📜2)' : ''}</span>
            <button class="mini-btn teal" id="btnShopLinkAccount" style="padding:4px 8px;font-size:10px;flex-shrink:0;">🔐 연동</button>
          </div>
        ` : ''}
        ${IAP_LIVE_ENABLED ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
          <span style="font-size:10.5px;font-weight:900;color:#f7e4b4;">💳 원스토어 다이아 충전 (${window.AnvilNativeBridge?.isNative?.() ? '즉시 지급' : '앱 결제 지원'} · 가챠 0%)</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;" id="iapLadderGrid">
          ${VOUCHER_IAP_TIERS.map(t => {
            const firstDone = !!S.iapFirstBought?.[t.id];
            const tierBadge = (t.id === 'iap_v1' && firstDone) ? '재충전' : t.badge;
            return `
            <button class="mini-btn" data-iap-tier="${t.id}" style="display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:6px 8px;text-align:left;background:rgba(18,13,11,0.85);border-color:rgba(230,180,80,0.38);">
              <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
                <b style="font-size:11px;color:#fef3c7;">${CREST_SM} ${t.tickets}개</b>
                <span style="font-size:9px;color:#5eead4;font-weight:900;">${tierBadge}</span>
              </div>
              <span style="font-size:10.5px;font-weight:900;color:#e6b450;">${t.priceLabel}</span>
              <span style="font-size:9px;color:#c2b39f;line-height:1.25;">${t.desc}</span>
            </button>
          `;
          }).join('')}
        </div>
        <div style="margin-top:7px;padding:6px 8px;border-radius:5px;background:rgba(18,13,11,0.82);border:1px solid rgba(230,180,80,0.35);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:10.5px;font-weight:900;color:#f7e4b4;">👑 후원 장인 마일리지 (결제 누적 영구 보장 · PvP 스탯 0%)</span>
            <span style="font-size:9.5px;color:#5eead4;font-weight:900;">${patron.badge ? `${patron.badge} ${patron.title}` : '0단'}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:2.5px;font-size:9.5px;color:#ede2d0;line-height:1.35;">
            ${PATRON_TIERS.map(pt => {
              const unlocked = patron.tier >= pt.tier;
              return `<div style="display:flex;justify-content:space-between;gap:6px;color:${unlocked ? '#4ade80' : '#c2b39f'};"><span>${unlocked ? '✅' : pt.badge} <b>${pt.reqKrw.toLocaleString()}원</b> · ${pt.desc}</span></div>`;
            }).join('')}
          </div>
        </div>
        ` : `
        <div style="padding:7px 9px;border-radius:5px;background:rgba(18,13,11,0.82);border:1px solid rgba(56,168,157,0.38);font-size:10px;color:#ede2d0;line-height:1.45;">
          ✨ <b style="color:#f7e4b4;">100% 무료 공정 출시 시즌 (가챠 0% · 강제 광고 0개)</b><br/>
          모든 ${CREST_SM}<b>다이아</b>는 🏆매일 랭킹 보상 · 🏮6시간 암시장 · 📺일일 무료 보급 완주 보너스로 누구나 무료 획득해 <b>광고 제거권·등반 패스</b>까지 해금할 수 있습니다!
        </div>
        `}
      </div>
    </div>
  `;

  box.innerHTML = activeBagSubtab === 'market'
    ? marketSectionHtml
    : (activeBagSubtab === 'crest' ? crestSectionHtml : vaultSectionHtml);

  $('btnVaultGoMarket')?.addEventListener('click', () => {
    sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40);
    activeBagSubtab = 'market';
    box.scrollTop = 0;
    renderBag();
  });
  $('btnVaultGoCrest')?.addEventListener('click', () => {
    sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40);
    activeBagSubtab = 'crest';
    box.scrollTop = 0;
    renderBag();
  });

  $('bmItemList')?.querySelectorAll('[data-bm-buy]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      const res = buyBlackMarketItem(S, Number(btn.dataset.bmBuy));
      if (!res.ok) {
        sfx.play('fail', 0.45, 0.9, 50);
        showToast(res.reason === 'no_gold' ? `🪙 골드가 부족합니다! (필요 ${fmtNum(res.need)}G)` : '이미 품절된 시세 상품입니다!');
        return;
      }
      saveState(S);
      sfx.play('jackpot', 0.72, 1.08, 45);
      showToast(`🏮 암시장 구매 완료! [${res.item.name}] 획득!`);
      refreshAllUI();
    });
  });
  $('btnBmRefresh')?.addEventListener('click', () => {
    sfx.unlock();
    const res = refreshBlackMarket(S);
    if (!res.ok) {
      sfx.play('fail', 0.45, 0.9, 50);
      showToast(res.reason === 'max_refresh' ? '이번 6시간 주기의 시세 갱신을 모두 사용했습니다!' : `🪙 시세 갱신 골드 부족 (${fmtNum(res.need)}G 필요)`);
      return;
    }
    saveState(S);
    sfx.play('ui', 0.52, 1.12, 40);
    showToast(`🔄 왕국 암시장 시세 새로고침 완료! (-${fmtNum(res.cost)}G)`);
    refreshAllUI();
  });
  $('btnBmAdRefresh')?.addEventListener('click', async () => {
    sfx.unlock();
    const bmCur = getBlackMarketView(S);
    if (bmCur.adRefreshLeft <= 0) {
      showToast(`✅ 오늘 암시장 광고 무료 갱신(${REWARDED_AD_BM_DAILY_CAP}/${REWARDED_AD_BM_DAILY_CAP})을 모두 사용했습니다!`);
      return;
    }
    await runOptInRewardedAd(
      'bm_refresh',
      {
        title: '🏮 암시장 광고 무료 갱신',
        sub: '광고 시청 완료 시 골드 소모 없이 암시장 특가 품목을 즉시 새로고침합니다!',
        rewardHtml: '효과: <b>🏮 왕국 암시장 4종 특가 상품 즉시 무료 갱신 (0G)</b>',
      },
      () => {
        const res = refreshBlackMarketByAd(S);
        if (!res.ok) return;
        saveState(S);
        sfx.play('jackpot', 0.68, 1.1, 40);
        showToast(`${res.instant ? '✨ 무료' : '📺 광고'} 암시장 시세 갱신 완료! (0G · 남은 ${res.left}/${res.cap})`);
        refreshAllUI();
      },
    );
  });
  $('btnCraftTicket')?.addEventListener('click', () => {
    sfx.unlock();
    const res = craftTicketFromShards(S);
    if (!res.ok) {
      sfx.play('fail', 0.45, 0.9, 50);
      showToast(`◈ 다이아 조각 ${res.need}개 필요! (보유 ${res.have}개 · 🏆매일 랭킹·🏮암시장 획득)`);
      return;
    }
    saveState(S);
    sfx.play('jackpot', 0.76, 1.08, 45);
    showToast(`✦ 다이아 1개 합성 완료! (보유 ✦${res.tickets}개 · 잔여 조각 ${res.ticketShards})`);
    refreshAllUI();
  });
  $('climbPassList')?.querySelectorAll('[data-cpass-claim]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      const res = claimClimbPassMilestone(S, Number(btn.dataset.cpassClaim));
      if (!res.ok) return;
      saveState(S);
      sfx.play('jackpot', 0.76, 1.06, 45);
      showToast(`🏯 등반 패스 ${res.milestone.floor}F 보상 수령! ${_fmtRewardInline(res.reward)}`);
      refreshAllUI();
    });
  });
  $('btnShopLinkAccount')?.addEventListener('click', () => {
    sfx.unlock(); sfx.play('ui', 0.45, 1.06, 40);
    openAccountModal('link');
  });
  $('iapLadderGrid')?.querySelectorAll('[data-iap-tier]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      sfx.play('ui', 0.46, 1.05, 40);
      handleIapTierPurchase(btn.dataset.iapTier);
    });
  });

  const sGrid = $('shop5Grid');
  if (sGrid) {
    for (const cls of WEAPON_ORDER) {
      const m = WEAPON_CLASSES[cls];
      const btn = document.createElement('button');
      btn.className = 'shop-wbtn';
      btn.innerHTML = `<img src="./art/portraits/cls_${cls}.png?v=9250" alt="${m.label}" /><span>${m.icon}${m.label}</span><span style="font-size:9.5px;color:#a89986;">${m.gripLabel}</span><span style="font-size:10px;color:#f7e4b4;">60G</span>`;
      btn.onclick = () => {
        if (S.gold < 60) { showToast('🪙 60G 필요! 왕좌 수급이나 사냥·모험에서 벌어오세요.'); return; }
        S.gold -= 60;
        const nw = makeWeapon(cls, 0, 0);
        S.weapons.push(nw);
        saveState(S);
        sfx.play('ui', 0.5, 1.0, 40);
        showToast(`✨ +0 ${m.label}(${m.gripLabel}) 제작 완료!`);
        refreshAllUI();
      };
      sGrid.appendChild(btn);
    }
  }

  if ($('buyStone5')) {
    $('buyStone5').onclick = () => {
      if (S.gold < 110) { showToast('🪙 110G가 필요합니다!'); return; }
      S.gold -= 110; S.stones += 5; saveState(S);
      sfx.play('ui', 0.5, 1.0, 40); showToast('🪨 강화석 +5 구매!'); refreshAllUI();
    };
  }
  if ($('buyStone100')) {
    $('buyStone100').onclick = () => {
      if (S.gold < 2200) { showToast('🪙 2,200G가 필요합니다!'); return; }
      S.gold -= 2200; S.stones += 100; saveState(S);
      sfx.play('ok', 0.62, 1.06, 40); showToast(`🪨 강화석 +100 일괄 구매! (보유 ${fmtNum(S.stones)}개)`); refreshAllUI();
    };
  }
  if ($('btnCraftCharm')) {
    $('btnCraftCharm').onclick = () => {
      const res = craftCharmFromShards(S);
      if (!res.ok) {
        sfx.play('fail', 0.45, 0.9, 50);
        showToast(`🧿 수호석 조각 ${CHARM_SHARDS_PER_CHARM}개 필요! (보유 ${res.have}개 · 🏆랭커전·🏯스킬서던전·🧭탐험 획득)`);
        return;
      }
      saveState(S);
      sfx.play('ok', 0.72, 1.08, 40);
      showToast(`🧿 수호석 1장 합성 완료! (보유 ${res.elixirs}장 · 잔여 조각 ${res.charmShards})`);
      refreshAllUI();
    };
  }
  if ($('btnCraftCharmAll')) {
    $('btnCraftCharmAll').onclick = () => {
      const res = craftAllCharmsFromShards(S);
      if (!res.ok) {
        sfx.play('fail', 0.45, 0.9, 50);
        showToast(`🧿 수호석 조각 ${CHARM_SHARDS_PER_CHARM}개 필요! (보유 ${res.have}개)`);
        return;
      }
      saveState(S);
      sfx.play('clear', 0.76, 1.12, 40);
      showToast(`✨ 수호석 ${res.count}장 일괄 합성 완료! (보유 ${res.elixirs}장 · 잔여 조각 ${res.charmShards})`);
      refreshAllUI();
    };
  }
  $('btnRewardedSupply')?.addEventListener('click', () => {
    sfx.unlock();
    triggerRewardedSupply();
  });
  $('btnGoRankForTickets')?.addEventListener('click', () => {
    sfx.unlock();
    sfx.play('ui', 0.46, 1.05, 40);
    renderRankModal();
    $('modalRank')?.classList.add('open');
  });
  $('ticketPackList')?.querySelectorAll('[data-ticket-pack]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      const res = redeemTicketPack(S, btn.dataset.ticketPack);
      if (!res.ok) {
        sfx.play('fail', 0.45, 0.9, 50);
        showToast(`✦ 다이아가 부족합니다! (필요 ${res.need}개 · 보유 ${res.have}개 · 🏆랭킹·🏮암시장 조각 합성!)`);
        return;
      }
      saveState(S);
      sfx.play('jackpot', 0.76, 1.05, 50);
      showToast(`${res.pack.icon} [${res.pack.name}] 교환 완료! ${_fmtRewardInline(res.reward)} (남은 ✦${res.ticketsLeft}개)`);
      refreshAllUI();
    });
  });

  const list = $('bagList');
  if (!list) return;
  const sorted = [...S.weapons].sort((a, b) => calcLiveWeaponRankScore(b) - calcLiveWeaponRankScore(a));
  for (const w of sorted) {
    const isEq = isWeaponEquipped(S, w.id);
    const isAnvil = (w.id === fw?.id);
    const isDisp = isWeaponDispatched(S, w.id);
    const m = WEAPON_CLASSES[w.cls] || WEAPON_CLASSES.hwando;
    const sellG = calcWeaponSellGold(w.lv, w.pureStars);

    const tags = [];
    if (isEq) tags.push('⚔️ 대표 장착 중');
    if (isDisp) tags.push('🧭 탐험 파견 중');
    if (isAnvil && !isEq && !isDisp) tags.push('🔨 모루 작업 중');

    const canSac = !isEq && !isDisp && (w.lv || 0) >= 3;
    const inheritTarget = (fw && fw.id !== w.id) ? fw : eqW;
    const inh = canSac ? calcSacrificeInheritance(w, inheritTarget) : { gain: 0, reason: null };
    let sacPrevSucc = 0, sacPrevDest = 0, sacPrevHits = 0;
    if (canSac && inheritTarget) {
      const simSac = calcSacrificeBonus(w);
      if (simSac) {
        sacPrevHits = simSac.left;
        const baseO = calcEnhanceOdds({ lv: inheritTarget.lv, pity: S.pity, ember: S.ember, heat: S.forgeHeat || 0, useElixir: false, divineActive: (inheritTarget.divineLeft || 0) > 0, sacrifice: null, hammerLv: S.hammerLv || 1, anvilLv: S.anvilLv || 1 });
        const withO = calcEnhanceOdds({ lv: inheritTarget.lv, pity: S.pity, ember: S.ember, heat: S.forgeHeat || 0, useElixir: false, divineActive: (inheritTarget.divineLeft || 0) > 0, sacrifice: simSac, hammerLv: S.hammerLv || 1, anvilLv: S.anvilLv || 1 });
        sacPrevSucc = Math.max(0, Math.round((withO.totalSuccess - baseO.totalSuccess) * 10) / 10);
        sacPrevDest = Math.max(0, Math.round((baseO.destroy - withO.destroy) * 10) / 10);
      }
    }
    const sacBtnStyle = inh.gain > 0
      ? 'padding:5px 7px;font-size:10.5px;border-color:#fde047;background:linear-gradient(180deg,#b45309,#7c2d12);color:#fef9c3;'
      : 'padding:5px 7px;font-size:10.5px;border-color:#fb923c;background:linear-gradient(180deg,#9a3412,#431407);';
    const sacBtnLabel = inh.gain > 0
      ? `🔥제물·계승+${inh.gain}`
      : (sacPrevSucc > 0 ? `🔥제물(+${sacPrevSucc}%)` : '🔥제물');
    const sacOddsNote = (canSac && sacPrevHits > 0)
      ? `<div style="font-size:10px;color:#fdba74;font-weight:800;">🔥 제물(${sacPrevHits}타): 성공 <b style="color:#fde047;">(+${sacPrevSucc}%)</b>${sacPrevDest > 0 ? ` · 파괴 <b style="color:#5eead4;">(-${sacPrevDest}%)</b>` : ''}</div>`
      : '';
    const inhNote = inh.gain > 0
      ? `<div style="font-size:10px;color:#fde047;font-weight:800;">✨ ${getWeaponDisplayName(inheritTarget)}에 🔥깡강 +${inh.gain} 계승 + 아래 제물 동시 적용!</div>${sacOddsNote}`
      : ((w.pureStars || 0) > 0 && canSac && inh.reason
        ? `${sacOddsNote}<div style="font-size:10px;color:#fdba74;font-weight:800;">⚠️ ${inh.reason}</div>`
        : sacOddsNote);

    const bmPerk = getBlackMarketPerk(w.bmPerk);
    const bmPerkBadge = bmPerk
      ? ` <span style="font-size:9.5px;padding:1px 5px;border-radius:4px;background:rgba(153,27,27,0.34);border:1px solid #e6b450;color:#f7e4b4;font-weight:900;" title="${bmPerk.desc}">🏮${bmPerk.icon}${bmPerk.short}</span>`
      : '';
    const row = document.createElement('div');
    row.className = `item-row${isEq ? ' eq-main' : ''}`;
    if (!isEq && !isDisp) {
      row.style.flexDirection = 'column';
      row.style.alignItems = 'stretch';
      row.style.gap = '7px';
    }
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <img src="./art/sprites/${w.cls}_t${getWeaponTierIndex(w.lv)}.png?v=900" style="width:36px;height:36px;image-rendering:pixelated;flex-shrink:0;" />
        <div style="min-width:0;flex:1;">
          <div style="font-size:12.5px;font-weight:900;color:#fff;line-height:1.28;">
            ${getWeaponDisplayName(w)}${_prestigeBadgeHtml(w.pureStars)}${w.pureStars ? ` <span style="color:#fde047;font-size:10.5px;">+${w.pureStars}</span>` : ''}${w.cracked ? ' ⚠️' : ''}${bmPerkBadge}
          </div>
          <div style="font-size:10.5px;color:#cbd5e1;margin-top:1px;">
            ${tags.length ? tags.join(' · ') : `${m.icon} ${m.label}(${m.gripLabel})`}
          </div>
          ${inhNote}
        </div>
      </div>
      <div style="display:flex;gap:5px;flex-shrink:0;${(!isEq && !isDisp) ? 'justify-content:flex-end;flex-wrap:wrap;padding-top:4px;border-top:1px solid rgba(184,139,74,0.18);' : ''}">
        ${isDisp
          ? `<button class="mini-btn teal" data-act="goDispatch" style="padding:5px 8px;font-size:10.5px;">🧭 탐험 중</button>`
          : `
            ${!isEq ? `<button class="mini-btn" data-act="equip" style="padding:5px 9px;font-size:11px;">장착</button>` : ''}
            ${!isEq ? `<button class="mini-btn teal" data-act="forge" style="padding:5px 8px;font-size:10.5px;" title="모루에 올리기">모루</button>` : `<button class="mini-btn teal" data-act="forge" style="padding:5px 9px;font-size:11px;">🔥 강화</button>`}
            ${canSac ? `<button class="mini-btn" data-act="sacrifice" style="${sacBtnStyle}" title="용광로 제물 (${inh.gain > 0 ? '🔥깡강 각인 계승 + ' : ''}벽 돌파)">${sacBtnLabel}</button>` : ''}
            ${!isEq ? `<button class="mini-btn rose" data-act="sell" style="padding:5px 8px;font-size:10.5px;">판매 ${fmtNum(sellG)}G</button>` : ''}
          `}
      </div>
    `;
    row.querySelector('[data-act="goDispatch"]')?.addEventListener('click', () => {
      activeTowerSubtab = 'dispatch';
      switchView('tower');
    });
    row.querySelector('[data-act="equip"]')?.addEventListener('click', () => {
      equipWeapon(S, w.id);
      S.autoClimbWallFloor = 0; // Equipped weapon changed -> re-check auto-climb wall!
      saveState(S); sfx.play('ui', 0.5, 1.04, 40);
      showToast(`⚔️ 대표 무기 장착 → ${getWeaponDisplayName(w)}!`);
      syncAvatarSnapshot(S, getEquippedWeapon(S));
      refreshAllUI();
    });
    row.querySelector('[data-act="forge"]')?.addEventListener('click', () => {
      S.forgeTargetId = w.id; saveState(S); switchView('forge');
    });
    row.querySelector('[data-act="sacrifice"]')?.addEventListener('click', () => {
      const sac = calcSacrificeBonus(w);
      if (!sac) return;
      const curTarget = (fw && fw.id !== w.id) ? fw : eqW;
      const curInh = calcSacrificeInheritance(w, curTarget);
      const idx = S.weapons.findIndex(x => x.id === w.id);
      if (idx >= 0) {
        if (curInh.gain > 0 && curTarget) {
          curTarget.pureStars = curInh.nextPure;
          S.forgeTargetId = curTarget.id;
        }
        S.weapons.splice(idx, 1);
        S.sacrificeBuff = sac;
        if (S.forgeTargetId === w.id) S.forgeTargetId = eqW?.id;
        saveState(S);
        switchView('forge');
        forge.triggerSacrificeFx(sac, curInh, curTarget);
        if (curInh.gain > 0 && curTarget) {
          showToast(`🔥 각인 계승!! ${getWeaponDisplayName(curTarget)} 깡강 +${curInh.prevPure}→+${curInh.nextPure} + 제물 ${sac.left}타 벽 돌파!`);
        } else {
          showToast(`🔥 [${sac.label}] ${sac.left}타 봉헌! 성공(+${sac.succBon}%) · 파괴 대폭 감소`);
        }
        refreshAllUI();
      }
    });
    row.querySelector('[data-act="sell"]')?.addEventListener('click', () => {
      const idx = S.weapons.findIndex(x => x.id === w.id);
      if (idx >= 0) {
        S.weapons.splice(idx, 1); S.gold += sellG; saveState(S);
        sfx.play('ui', 0.5, 1.0, 40); showToast(`🪙 판매 +${fmtNum(sellG)}G!`); refreshAllUI();
      }
    });
    list.appendChild(row);
  }
}

function openRankModal(filter = 'all') {
  rankFilter = filter;
  renderRankModal();
  $('modalRank').classList.add('open');
  refreshLiveWorld(S).then(() => {
    if ($('modalRank').classList.contains('open')) renderRankModal();
  });
}

function renderRankModal() {
  ensureDailyReset(S);
  const myOverallRank = getMyRank('all');
  const myRankTier = getDailyRankReward(myOverallRank);
  const rankClaimed = !!S.dailyRankClaimed;
  const dailyEl = $('rankDailyBanner');
  if (dailyEl) {
    const rw = Number(S.dailyRankerWins || 0);
    dailyEl.innerHTML = `
      <div class="rank-daily-banner" style="margin-bottom:6px;border-color:rgba(230,180,80,0.65);background:linear-gradient(90deg,rgba(120,53,15,0.42),rgba(24,18,14,0.94));">
        <span style="min-width:0;flex:1;">
          <b>${myRankTier.icon} 오늘의 랭킹 보상 (현재 #${myOverallRank}위 · ${myRankTier.label})</b><br/>
          <span style="font-size:10px;color:#fef3c7;">${_fmtRewardHtml(myRankTier.reward)}</span>
        </span>
        ${rankClaimed
          ? `<span class="setup-sec-badge" style="color:#4ade80;border-color:#4ade80;">✅ 수령됨</span>`
          : `<button class="mini-btn" id="btnClaimDailyRank" style="padding:5px 9px;font-size:11px;border-color:#4ade80;background:linear-gradient(180deg,#15803d,#166534);color:#fff;flex-shrink:0;">🎁 수령</button>`}
      </div>
      <div style="font-size:9.5px;color:#cbd5e1;margin-bottom:6px;line-height:1.35;text-align:center;">
        👑1위(${SHARD_SM}4·🧿4·📜4) · 🥈2~10위(${SHARD_SM}3·🧿2~3) · ⚔️11위~참여 전원(${SHARD_SM}2 · 10조각=${CREST_SM}1개!)
      </div>
      <div class="rank-daily-banner">
        <span>🏆 일일 1:1 랭커전 승리 보상 <b>(${rw}/${DAILY_RANKER_REWARD_CAP})</b><br/><span style="font-size:10px;color:#f7e4b4;">아래 랭커 <b>[⚔️ 도전]</b> 승리 시 <b>🧿조각+1 · 📜스킬북+1</b> (도전 무제한)</span></span>
        <span class="setup-sec-badge">🧿 ${S.charmShards || 0}/${CHARM_SHARDS_PER_CHARM}</span>
      </div>
    `;
    $('btnClaimDailyRank')?.addEventListener('click', () => {
      sfx.unlock();
      const res = claimDailyRankReward(S, myOverallRank);
      if (!res.ok) { showToast('✅ 오늘 랭킹 보상을 이미 수령했습니다! 내일 자정 초기화!'); return; }
      saveState(S);
      sfx.play('jackpot', 0.72, 1.06, 50);
      showToast(`${res.tier.icon} #${res.rank}위 일일 랭킹 보상 수령! ${_fmtRewardInline(res.reward)}`);
      renderRankModal();
      refreshAllUI();
    });
  }
  const tabs = [
    { id: 'all', label: '👑 전체' },
    ...WEAPON_ORDER.map(k => ({ id: k, label: `${WEAPON_CLASSES[k].icon} ${WEAPON_CLASSES[k].label}` })),
  ];
  const tb = $('rankTabs');
  tb.innerHTML = '';
  for (const t of tabs) {
    const b = document.createElement('button');
    b.className = `chip-btn${rankFilter === t.id ? ' on' : ''}`;
    b.textContent = t.label;
    b.onclick = () => { rankFilter = t.id; renderRankModal(); };
    tb.appendChild(b);
  }

  const rows = buildRankBoard(rankFilter);
  const myEqLv = getEquippedWeapon(S)?.lv || 0;
  const matchups = pickRankerMatchups(rows, myEqLv);
  const topRows = rows.slice(0, 25);
  const myIdx = rows.findIndex(r => r.me);
  if (myIdx >= 25) topRows.push({ ...rows[myIdx], actualRank: myIdx + 1 });
  const list = $('rankList');
  list.innerHTML = '';

  const makeRowEl = (r, badgeHtml, subExtra = '') => {
    const m = WEAPON_CLASSES[r.cls] || WEAPON_CLASSES.hwando;
    const tIdx = getWeaponTierIndex(r.lv);
    const estVal = fmtNum(calcEstimatedAuctionValue(r.lv, r.pureStars));
    const row = document.createElement('div');
    row.className = `rank-row${r.me ? ' me' : ''}`;
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
        <div class="rank-ava-wrap">
          <img class="r-cls" src="./art/portraits/cls_${WEAPON_CLASSES[r.cls] ? r.cls : 'hwando'}.png?v=9250" alt="${m.label}" />
          <img class="r-wp" src="./art/sprites/${r.cls}_t${tIdx}.png?v=900" alt="" />
        </div>
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;">
            <span style="font-size:12px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${badgeHtml} ${r.nick}
            </span>
            <span style="font-size:10px;font-weight:900;color:#fde68a;white-space:nowrap;flex-shrink:0;">🪙 ${estVal}G</span>
          </div>
          <div style="font-size:10.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">
            +${r.lv}${_prestigeBadgeHtml(r.pureStars)}${r.pureStars ? ` 🔥+${r.pureStars}` : ''} ${m.icon} ${m.label}${subExtra}
          </div>
        </div>
      </div>
      ${r.rival ? `<button class="mini-btn" style="padding:5px 9px;flex-shrink:0;">⚔️ 도전</button>` : `<span style="color:#fde047;font-size:11px;font-weight:900;flex-shrink:0;">내 순위</span>`}
    `;
    if (r.rival) {
      row.querySelector('button').onclick = () => {
        lastDuelReturnTarget = 'rank';
        launchDuelAgainst({ ...r.rival, isRankerMatch: true });
      };
    }
    return row;
  };

  if (matchups.length > 0) {
    const mHdr = document.createElement('div');
    mHdr.style.cssText = 'font-size:11px;font-weight:900;color:#5eead4;margin:2px 2px 3px;display:flex;justify-content:space-between;align-items:center;';
    mHdr.innerHTML = `<span>🎯 내 실력(+${myEqLv}강) 맞춤 추천 상대</span><span style="font-size:9.5px;color:#cbd5e1;">승리 시 🧿조각+1 · 📜+1</span>`;
    list.appendChild(mHdr);
    for (const mr of matchups) {
      const tagBadge = `<span style="color:${mr.matchCol};font-size:10.5px;">[${mr.matchTag}]</span>`;
      const rowEl = makeRowEl(mr, tagBadge, mr.isSparringNpc ? ' · 수련 NPC' : ' · 실서버');
      rowEl.style.borderColor = `${mr.matchCol}66`;
      list.appendChild(rowEl);
    }
  }

  const allHdr = document.createElement('div');
  allHdr.style.cssText = 'font-size:11px;font-weight:900;color:#fde68a;margin:7px 2px 3px;display:flex;justify-content:space-between;align-items:center;';
  allHdr.innerHTML = `<span>🏆 전체 랭킹 · 수련 무사 (${rows.length}명)</span><span style="font-size:9.5px;color:#cbd5e1;">🌐 실서버 · 🥊/🤖 수련 NPC</span>`;
  list.appendChild(allHdr);

  topRows.forEach((r, i) => {
    const rankNum = r.actualRank || (i + 1);
    const rBadge = `<span style="color:${rankNum === 1 ? '#fde047' : '#e2e8f0'};">${rankNum === 1 ? '👑' : `#${rankNum}`}</span>`;
    list.appendChild(makeRowEl(r, rBadge, r.isSparringNpc ? ' · NPC' : ''));
  });
  const sc = $('rankScrollBody');
  if (sc) sc.scrollTop = 0;
}

// =========================================================================
// EVENT BINDINGS
// =========================================================================
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.onclick = () => { sfx.unlock(); sfx.play('ui', 0.45, 1.0, 40); switchView(btn.dataset.view); };
});

$('btnForgeGearSetup').onclick = () => {
  sfx.unlock();
  sfx.play('ui', 0.48, 1.06, 40);
  openAvatarSetup('board');
};

$('btnClaimForge').onclick = () => { sfx.unlock(); claimPassiveIncome(); };
$('btnOfflineClaim1x')?.addEventListener('click', async () => {
  sfx.unlock();
  $('modalOfflineClaim')?.classList.remove('open');
  await _executePassiveClaim(1, false);
});
$('btnOfflineClaim2x')?.addEventListener('click', async () => {
  sfx.unlock();
  if (getOffline2xAdLeft(S) <= 0) {
    $('modalOfflineClaim')?.classList.remove('open');
    await _executePassiveClaim(1, false);
    return;
  }
  $('modalOfflineClaim')?.classList.remove('open');
  const rewarded = await runOptInRewardedAd(
    'offline_double',
    {
      title: '🎁 오프라인 수련 수확 2배!',
      sub: '광고 시청 완료 시 쌓인 오프라인 골드·강화석·조각·스킬북를 2배로 수령합니다!',
      rewardHtml: `보상: <b>🪙 ${fmtNum(Math.floor(S.offlineBankGold || 0) * 2)}G${Math.floor(S.offlineBankStones || 0) > 0 ? ` · 🪨 +${fmtNum(Math.floor(S.offlineBankStones || 0) * 2)}` : ''}</b>`,
    },
    async () => {
      const rec = recordOffline2xAdUse(S);
      if (!rec.ok) {
        await _executePassiveClaim(1, false);
        return;
      }
      await _executePassiveClaim(2, true);
    },
  );
  // If user dismissed ad early, re-open modal so they can still claim 1x or retry 2x smoothly!
  if (!rewarded && (Math.floor(S.offlineBankGold || 0) > 0 || Math.floor(S.offlineBankStones || 0) > 0)) {
    openOfflineClaimModal();
  }
});
$('modalOfflineClaim')?.addEventListener('click', (e) => {
  if (e.target === $('modalOfflineClaim')) $('modalOfflineClaim').classList.remove('open');
});
$('btnElixir').onclick = () => {
  const fw = getForgeWeapon(S);
  const need = calcElixirCost(fw?.lv || 0, S.anvilLv || 1);
  if (!forge.useElixir && S.elixirs < need) {
    sfx.play('fail', 0.45, 0.9, 50);
    showToast(`🧿 수호석 ${need}장 필요! (보유 ${S.elixirs}장 · 조각 ${S.charmShards || 0}/${CHARM_SHARDS_PER_CHARM} · 🏆랭커전·🏯스킬서던전·🧭탐험 획득)`);
    return;
  }
  forge.useElixir = !forge.useElixir;
  saveState(S);
  sfx.play('ui', 0.48, forge.useElixir ? 1.08 : 0.96, 40);
  const hasSac = !!(S.sacrificeBuff && S.sacrificeBuff.left > 0);
  showToast(forge.useElixir
    ? `🧿 수호석 보호 ON! (💥파괴 0% · 실패 시 📉-1강 · +10/+15/+20/+30/+40 안전선 · +2강/명품❌)`
    : (hasSac
      ? `🔥 [${S.sacrificeBuff.label}] 제물 벽 돌파 활성! (✨성공↑·💥파괴↓)`
      : `🔥 깡강화 복귀! (🌟+2강 한방 점프 + [🔥명품/⚡신작] 영구 +${RAW_STAT_PCT_PER}%)`));
  refreshAllUI();
};
$('btnEnhance').onclick = () => {
  sfx.unlock();
  const r = forge.triggerEnhance();
  if (!r.ok && r.reason === 'no_elixir') {
    sfx.play('fail', 0.5, 0.88, 50);
    showToast(`🔒 수호석 보호 잠금! 수호석 ${r.need}장 필요 (보유 ${r.have}장) — 조각 합성 또는 🧿OFF 후 깡강화!`);
  } else if (!r.ok && r.reason === 'no_gold') {
    sfx.play('ui', 0.48, 1.06, 40);
    showToast(`🪙 ${fmtNum(r.need)}G 필요! 사냥터에서 골드·강화석을 벌어오세요!`);
    navigateGuideRoute({ view: 'tower', subtab: 'climb' });
  }
  refreshAllUI();
};
$('btnQuickDuel').onclick = () => { sfx.unlock(); switchView('duel'); };
$('btnLiveRankChip').onclick = () => openRankModal('all');
$('btnRank').onclick = () => openRankModal('all');
$('btnQuests')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.45, 1.04, 40); openQuestsModal('daily'); });
$('btnCloseQuests')?.addEventListener('click', () => $('modalQuests')?.classList.remove('open'));
$('btnCloseQuestsX')?.addEventListener('click', () => $('modalQuests')?.classList.remove('open'));
$('modalQuests')?.addEventListener('click', (e) => { if (e.target === $('modalQuests')) $('modalQuests').classList.remove('open'); });
$('tabQuestsDaily')?.addEventListener('click', () => { questsModalTab = 'daily'; renderQuestsModal(); });
$('tabQuestsAch')?.addEventListener('click', () => { questsModalTab = 'ach'; renderQuestsModal(); });
$('btnCloseRank').onclick = () => $('modalRank').classList.remove('open');
$('btnCloseRankX').onclick = () => $('modalRank').classList.remove('open');
$('modalRank').onclick = (e) => { if (e.target === $('modalRank')) $('modalRank').classList.remove('open'); };

$('btnCloseAscensionX').onclick = () => $('modalAscension').classList.remove('open');
$('btnCloseAscensionCancel').onclick = () => $('modalAscension').classList.remove('open');
$('modalAscension').onclick = (e) => { if (e.target === $('modalAscension')) $('modalAscension').classList.remove('open'); };
$('btnConfirmAscension').onclick = () => {
  const res = performSoftAscension(S, Date.now());
  if (!res.ok) {
    sfx.play('fail', 0.45, 0.9, 50);
    showToast(res.reason === 'max_ascension'
      ? '✨ 이미 5차 최종 승천에 도달했습니다!'
      : `🔒 먼저 사냥 ${res.reqFloor || 20}F 돌파가 필요합니다!`);
    return;
  }
  activeTowerView = 2;
  selectedTowerFloor = 10;
  saveState(S);
  syncAvatarSnapshot(S, getEquippedWeapon(S), true);
  sfx.play('clear', 0.85, 1.12, 80);
  $('modalAscension').classList.remove('open');
  showToast(`🌌 ${res.tier}차 승천 완료!! 공·체 +${res.tier * 15}% · 영구 강화 적용!`);
  refreshAllUI();
};

if ($('btnDuelUlt')) {
  $('btnDuelUlt').onclick = () => {
    sfx.unlock();
    if (!duel.triggerManualUlt()) {
      showToast('🔥 기력이 100% 차면 초절정 오의를 직접 발동할 수 있습니다!');
    }
  };
}
if ($('btnDuelAutoUlt')) {
  $('btnDuelAutoUlt').onclick = () => {
    sfx.unlock();
    S.cfg.duelAutoUlt = (S.cfg.duelAutoUlt === false);
    saveState(S);
    const isAuto = S.cfg.duelAutoUlt !== false;
    $('btnDuelAutoUlt').classList.toggle('on', isAuto);
    $('btnDuelAutoUlt').textContent = isAuto ? '🤖 자동' : '✋ 수동';
    sfx.play('ui', 0.45, 1.06, 35);
    showToast(isAuto ? '🤖 궁극기 자동 발동 ON (기력 100% 시 AI 자동 발동 · 직접 누르면 +10%!)' : '✋ 궁극기 수동 모드 (직접 눌러 +10% 보너스로 발동!)');
  };
}
if ($('btnDuelSpeed')) {
  $('btnDuelSpeed').onclick = () => {
    S.cfg.turbo = (S.cfg.turbo || 1) >= 2 ? 1 : 2;
    sfx.setConfig(S.cfg); saveState(S);
    $('btnDuelSpeed').textContent = `⏩ ×${S.cfg.turbo}`;
  };
}
function _returnFromDuel() {
  bgm.setMood('forge');
  $('modalDuelResult').classList.remove('open');
  $('duelArena').style.display = 'none';
  $('duelLobby').style.display = 'flex';
  if (lastDuelReturnTarget === 'dungeon') {
    lastDuelReturnTarget = 'duel';
    activeTowerSubtab = 'dungeon';
    switchView('tower');
    return;
  }
  if (lastDuelReturnTarget === 'rank') {
    lastDuelReturnTarget = 'duel';
    renderDuelLobby();
    openRankModal(rankFilter);
    return;
  }
  renderDuelLobby();
}

$('btnDuelQuit').onclick = () => {
  duel.stop();
  _returnFromDuel();
};
$('btnDuelToForge').onclick = () => { lastDuelReturnTarget = 'duel'; $('modalDuelResult').classList.remove('open'); switchView('forge'); };
$('btnDuelToSetup').onclick = () => {
  sfx.unlock(); sfx.play('ui', 0.48, 1.06, 40);
  $('modalDuelResult').classList.remove('open');
  $('duelArena').style.display = 'none';
  $('duelLobby').style.display = 'flex';
  renderDuelLobby();
  openAvatarSetup('board');
};
$('btnDuelToLobby').onclick = () => _returnFromDuel();
$('btnDuelNextDungeon')?.addEventListener('click', () => {
  if (!_nextDungeonChallenge) return;
  const { dungeonId, stage } = _nextDungeonChallenge;
  ensureDailyReset(S);
  if (getDungeonFreeLeft(S, dungeonId) < 1 && (S.dungeonKeys || 0) < 1) {
    showToast('🔑 무료 횟수와 만능 열쇠가 모두 부족합니다!');
    return;
  }
  selectedDungeonStage[dungeonId] = stage;
  const rival = buildDungeonBossRival(dungeonId, stage);
  lastDuelReturnTarget = 'dungeon';
  sfx.unlock(); sfx.play('ui', 0.52, 1.08, 40);
  launchDuelAgainst(rival);
});

$('subTabClimb')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.45, 1.02, 40); bgm.setMood('battle'); switchTowerSubtab('climb'); });
$('subTabDungeon')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40); bgm.setMood('forge'); switchTowerSubtab('dungeon'); });
$('subTabDispatch')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40); bgm.setMood('forge'); switchTowerSubtab('dispatch'); });

$('btnCloseAvatarSetupX').onclick = () => { sfx.play('ui', 0.44, 0.96, 40); closeAvatarSetup(); };
$('btnCloseAvatarSetupDone').onclick = () => { sfx.play('ui', 0.50, 1.08, 40); closeAvatarSetup(); };
$('btnSetupQuickChallenge').onclick = () => {
  sfx.unlock();
  const rival = _getCurrentTargetRival();
  closeAvatarSetup();
  if (rival) launchDuelAgainst(rival);
};
$('bagSubtabs')?.querySelectorAll('[data-bagtab]').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.bagtab || 'vault';
    if (activeBagSubtab === tab) return;
    activeBagSubtab = tab;
    sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40);
    if ($('bagBody')) $('bagBody').scrollTop = 0;
    renderBag();
  });
});

$('tabSetupStatus')?.addEventListener('click', () => {
  if (setupModalTab === 'status') return;
  setupModalTab = 'status';
  pickedTomeId = null;
  pickedSlotMode = false;
  if (activeDragCleanup) { activeDragCleanup(); activeDragCleanup = null; }
  sfx.play('ui', 0.42, 1.06, 35);
  renderAvatarSetupModal();
});
$('tabSetupBoard').onclick = () => {
  if (setupModalTab === 'board') return;
  setupModalTab = 'board';
  pickedTomeId = null;
  pickedSlotMode = false;
  if (activeDragCleanup) { activeDragCleanup(); activeDragCleanup = null; }
  sfx.play('ui', 0.42, 1.06, 35);
  renderAvatarSetupModal();
};
$('tabSetupProfile').onclick = () => {
  if (setupModalTab === 'profile') return;
  setupModalTab = 'profile';
  pickedTomeId = null;
  pickedSlotMode = false;
  if (activeDragCleanup) { activeDragCleanup(); activeDragCleanup = null; }
  sfx.play('ui', 0.42, 1.06, 35);
  renderAvatarSetupModal();
};
$('modalAvatarSetup').onclick = (e) => { if (e.target === $('modalAvatarSetup')) closeAvatarSetup(); };

$('btnCloseScoutX').onclick = () => { sfx.play('ui', 0.44, 0.96, 40); closeScoutModal(); };
$('modalScoutRival').onclick = (e) => { if (e.target === $('modalScoutRival')) closeScoutModal(); };
$('btnScoutToSetup').onclick = () => { sfx.play('ui', 0.48, 1.05, 40); closeScoutModal(); openAvatarSetup('board'); };
$('btnScoutChallenge').onclick = () => { if (activeScoutRival) { closeScoutModal(); launchDuelAgainst(activeScoutRival); } };

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('modalAvatarSetup')?.classList.contains('open')) closeAvatarSetup();
  else if ($('modalScoutRival')?.classList.contains('open')) closeScoutModal();
  else if ($('modalHeroStats')?.classList.contains('open')) $('modalHeroStats').classList.remove('open');
  else if ($('modalHuntZones')?.classList.contains('open')) $('modalHuntZones').classList.remove('open');
  else if ($('modalAscension')?.classList.contains('open')) $('modalAscension').classList.remove('open');
  else if ($('modalQuests')?.classList.contains('open')) $('modalQuests').classList.remove('open');
  else if ($('modalRates')?.classList.contains('open')) $('modalRates').classList.remove('open');
  else if ($('modalNotice')?.classList.contains('open')) $('modalNotice').classList.remove('open');
  else if ($('modalRank')?.classList.contains('open')) $('modalRank').classList.remove('open');
  else if ($('modalSettings')?.classList.contains('open')) $('modalSettings').classList.remove('open');
});

$('btnHuntRegion1')?.addEventListener('click', () => switchHuntRegion(1));
$('btnHuntRegion2')?.addEventListener('click', () => switchHuntRegion(2));

$('btnFlPrev').onclick = () => {
  if (_huntDefeatRespawnTimer) { clearTimeout(_huntDefeatRespawnTimer); _huntDefeatRespawnTimer = null; }
  const reg = getActiveHuntRegion(S);
  const nextFl = Math.max(1, getRegionSelectedFloor(S, reg) - 1);
  setRegionFloorState(S, reg, { selected: nextFl });
  S.huntFloorManual = true;
  saveState(S); tower.startExpedition(nextFl, reg);
};
$('btnFlNext').onclick = () => {
  if (_huntDefeatRespawnTimer) { clearTimeout(_huntDefeatRespawnTimer); _huntDefeatRespawnTimer = null; }
  const reg = getActiveHuntRegion(S);
  const bestFl = getRegionBestFloor(S, reg);
  const maxFl = Math.min(MAX_V1_FLOOR, Math.max(1, bestFl + 1));
  const nextFl = Math.min(maxFl, getRegionSelectedFloor(S, reg) + 1);
  setRegionFloorState(S, reg, { selected: nextFl });
  S.huntFloorManual = (nextFl <= bestFl);
  saveState(S); tower.startExpedition(nextFl, reg);
};
$('btnHuntPushTop').onclick = () => {
  if (_huntDefeatRespawnTimer) { clearTimeout(_huntDefeatRespawnTimer); _huntDefeatRespawnTimer = null; }
  const reg = getActiveHuntRegion(S);
  const nextFl = Math.min(MAX_V1_FLOOR, getRegionBestFloor(S, reg) + 1);
  setRegionFloorState(S, reg, { selected: nextFl });
  S.huntFloorManual = false;
  S.autoClimbWallFloor = 0;
  saveState(S);
  sfx.play('ui', 0.52, 1.12, 40);
  tower.startExpedition(nextFl, reg);
};
$('btnHuntAutoClimb')?.addEventListener('click', () => {
  S.cfg.autoClimb = (S.cfg.autoClimb === false);
  if (S.cfg.autoClimb) {
    S.autoClimbWallFloor = 0;
    S.huntFloorManual = false;
    S.lastBgClimbAt = Date.now();
  }
  saveState(S);
  sfx.play('ui', 0.48, S.cfg.autoClimb ? 1.12 : 0.92, 40);
  showToast(S.cfg.autoClimb
    ? '🔁 연속 돌파 ON! 회랑 클리어 시 자동으로 다음 층 회랑에 진입합니다 (벽 도달 시 현재 구역 수련)'
    : '✋ 수동 모드! 5층 보스 버프를 직접 고르고 다음 층을 선택합니다.');
  const reg = getActiveHuntRegion(S);
  const bestFl = getRegionBestFloor(S, reg);
  if (S.cfg.autoClimb && activeView === 'tower' && activeTowerSubtab === 'climb' && !tower.isBreakthrough && bestFl < MAX_V1_FLOOR) {
    const nextFl = Math.min(MAX_V1_FLOOR, bestFl + 1);
    setRegionFloorState(S, reg, { selected: nextFl });
    tower.startExpedition(nextFl, reg);
  }
  refreshAllUI();
});
function openHuntZonesModal(viewRegion = null) {
  const body = $('huntZonesBody');
  if (!body) return;
  const activeReg = getActiveHuntRegion(S);
  const r2Open = isHuntRegionUnlocked(2, S.bestFloor || 0);
  const reg = Number(viewRegion) === 2 ? 2 : (Number(viewRegion) === 1 ? 1 : activeReg);
  const regMeta = getHuntRegionMeta(reg);
  const realms = getTowerRealms(reg);
  if ($('huntZonesTitle')) $('huntZonesTitle').textContent = `${regMeta.icon} ${regMeta.name} 사냥터 이동`;

  const av = getAvatarLoadout(S);
  const eqCls = av.weapon?.cls || 'hwando';
  const wm = getWeaponMastery(S, eqCls);
  const mBon = calcMasteryBonus(wm.lv);
  const lo = calcLoadoutStats(av.weapon, av.armor.id, av.offhand.id, 0, av.rules, av.enchant.id);
  const bestFl1 = Number(S.bestFloor || 0);
  const bestFl = getRegionBestFloor(S, reg);
  const curFl = (tower?.region === reg ? Number(tower?.floor || 1) : getRegionSelectedFloor(S, reg));
  const nextBreak = Math.min(MAX_V1_FLOOR, bestFl + 1);
  const hb = getHeroCombatBonus(S);
  const nextSuit = getZoneSuitability(lo, nextBreak, wm.lv, S.ascensionTier || 0, bestFl, hb, reg, bestFl1);
  const regOpen = isHuntRegionUnlocked(reg, bestFl1);

  const cardsHtml = realms.map((rm) => {
    const unlocked = regOpen && ((rm.minF === 1) || (bestFl >= rm.minF - 1));
    const evalFl = Math.min(rm.maxF, Math.max(rm.minF, bestFl >= rm.maxF ? rm.maxF : Math.min(rm.maxF, Math.max(rm.minF, bestFl + 1))));
    const suit = getZoneSuitability(lo, evalFl, wm.lv, S.ascensionTier || 0, bestFl, hb, reg, bestFl1);
    const isCurrentZone = (activeReg === reg && curFl >= rm.minF && curFl <= rm.maxF);
    const maxReach = unlocked ? Math.min(rm.maxF, Math.max(rm.minF, bestFl + 1)) : rm.minF;
    const midFl = Math.min(maxReach, rm.minF + 4);
    const clearedZone = bestFl >= rm.maxF;
    const btnsHtml = unlocked
      ? `<div class="hz-btns">
          <button type="button" class="mini-btn" data-hz-fl="${rm.minF}" style="padding:4px 8px;font-size:10.5px;">초입 ${rm.minF}F</button>
          ${midFl > rm.minF ? `<button type="button" class="mini-btn" data-hz-fl="${midFl}" style="padding:4px 8px;font-size:10.5px;">중반 ${midFl}F</button>` : ''}
          ${maxReach > midFl ? `<button type="button" class="mini-btn ${maxReach > bestFl ? 'amber' : 'teal'}" data-hz-fl="${maxReach}" style="padding:4px 8px;font-size:10.5px;">${maxReach > bestFl ? `🔥 ${maxReach}F 돌파` : `♻️ ${maxReach}F 수련`}</button>` : ''}
        </div>`
      : `<div style="font-size:10.5px;color:#94a3b8;">🔒 ${!regOpen ? '1막 아르카디아 왕국 100F 정복 시 개방' : `직전 구역 ${rm.minF - 1}F 관문 보스 격파 시 해방`}</div>`;
    return `
      <div class="hz-card ${isCurrentZone ? 'hz-cur' : ''} ${unlocked ? '' : 'hz-locked'}">
        <div class="hz-top">
          <div style="font-size:12.5px;font-weight:900;color:${rm.col};">${rm.icon} ${rm.idx}구역 · ${rm.name} <span style="font-size:10.5px;color:#e7d7bf;">(${rm.minF}~${rm.maxF}F)</span></div>
          <span class="hz-badge" style="color:${suit.col};">${clearedZone ? '✅ 정복 · ' : ''}${suit.badge}</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:6px;font-size:10.5px;color:#cbd5e1;flex-wrap:wrap;">
          <span>권장 <b style="color:#fde68a;">${rm.recEnhance}</b> · ${rm.recRealm}</span>
          <span style="color:#5eead4;font-weight:800;">${rm.specialty?.tag || ''}</span>
        </div>
        <div style="font-size:10px;color:#a89b8d;">🎁 구역 특산: ${rm.specialty?.desc || ''} · 5F/10F 대보스 관문</div>
        ${btnsHtml}
      </div>`;
  }).join('');

  body.innerHTML = `
    <div style="display:flex;gap:6px;">
      <button type="button" class="hr-pill ${reg === 1 ? 'on' : ''}" id="btnHzReg1" style="height:28px;font-size:11px;">🗺️ 1막 아르카디아 왕국 (${bestFl1}/100F)</button>
      <button type="button" class="hr-pill r2 ${reg === 2 ? 'on' : ''} ${r2Open ? '' : 'locked'}" id="btnHzReg2" style="height:28px;font-size:11px;">🌊 2막 드래곤 대륙 ${r2Open ? `(${Number(S.bestFloor2 || 0)}/100F)` : '🔒100F'}</button>
    </div>
    <div style="background:rgba(24,18,14,0.92);border:1px solid ${reg === 2 ? 'rgba(56,189,248,0.55)' : 'rgba(230,180,80,0.45)'};border-radius:7px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11.5px;">
        <span>내 스펙: <b style="color:#fde68a;">${WEAPON_CLASSES[eqCls]?.icon || '⚔️'} +${av.weapon?.lv || 0}</b> · <b style="color:#fef08a;">Lv.${hb.heroLv}</b> · <b style="color:${mBon.realm?.col || '#5eead4'};">${mBon.realm?.badge || '삼류'} ${wm.lv}</b></span>
        <span style="color:#e7d7bf;font-weight:800;">${reg === 2 ? '2막 ' : ''}최고 ${bestFl}F</span>
      </div>
      <div style="font-size:10.5px;color:#cbd5e1;line-height:1.45;">
        ${reg === 2
          ? '🌊 <b>2막 동해 드래곤 대륙 (+36~+80강)</b>: 5차 승천·Lv.100·스킬30 풀빌드 기준 정밀 난이도! 클리어당 <b>600만~2,500만G · 강화석 +7~+18 · 수호석 조각 35~68% · 10F마다 다이아 조각 +2</b>를 수급합니다!'
          : '💡 <b>직접 사냥터 돌파</b>에서 몬스터 처치마다 <b>기사 EXP 레벨업(+1 자유 스탯) · 스킬 XP · 스킬북 · 구역 특산</b>을 획득합니다! 100F 정복 시 <b>🌊 2막 드래곤 대륙</b>가 열립니다!'}
      </div>
      ${regOpen && bestFl < MAX_V1_FLOOR ? `<button type="button" class="btn-enh" id="btnHzJumpFrontier" style="padding:8px 10px;font-size:12px;">🔥 ${reg === 2 ? '2막 ' : ''}최전선 ${nextBreak}F 회랑 돌파전 출정 (${nextSuit.badge})</button>` : ''}
    </div>
    ${cardsHtml}
  `;

  body.querySelector('#btnHzReg1')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.0, 40); openHuntZonesModal(1); });
  body.querySelector('#btnHzReg2')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.1, 40); openHuntZonesModal(2); });

  body.querySelector('#btnHzJumpFrontier')?.addEventListener('click', () => {
    S.activeHuntRegion = reg;
    setRegionFloorState(S, reg, { selected: nextBreak });
    S.huntFloorManual = false;
    S.autoClimbWallFloor = 0;
    saveState(S);
    syncHuntRegionBar();
    $('modalHuntZones').classList.remove('open');
    sfx.play('ui', 0.52, 1.12, 40);
    tower.startExpedition(nextBreak, reg);
  });
  body.querySelectorAll('[data-hz-fl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fl = Math.max(1, Math.min(MAX_V1_FLOOR, Number(btn.dataset.hzFl || 1)));
      S.activeHuntRegion = reg;
      setRegionFloorState(S, reg, { selected: fl });
      S.huntFloorManual = (fl <= bestFl);
      S.autoClimbWallFloor = 0;
      saveState(S);
      syncHuntRegionBar();
      $('modalHuntZones').classList.remove('open');
      sfx.play('ui', 0.50, 1.06, 40);
      tower.startExpedition(fl, reg);
      showToast(`${regMeta.icon} ${getTowerRealm(fl, reg).name} ${fl}F 회랑 이동!`);
    });
  });

  $('modalHuntZones').classList.add('open');
}

function calcEffectiveHeroOverview(state, overrideHeroStats = null, targetWeapon = null) {
  const fw = targetWeapon || getEquippedWeapon(state) || getForgeWeapon(state) || { cls: 'hwando', lv: 0, pureStars: 0 };
  const arm = getActiveArmor(state, fw.cls);
  const enc = getActiveEnchant(state);
  const oh = getActiveOffhand(state, fw.cls);
  const lo = calcLoadoutStats(fw, arm.id, oh.id, 0, state.rules, enc.id);
  const wm = getWeaponMastery(state, fw.cls);
  const mBon = calcMasteryBonus(wm.lv);
  const ascBon = calcAscensionBonus(state.ascensionTier || 0);
  const hb = getHeroCombatBonus(state);
  const sb = overrideHeroStats ? calcHeroStatBonus(overrideHeroStats) : hb.statBon;
  const tb = hb.temperBon;
  const atk = Math.max(1, Math.round(lo.atk * mBon.statMult * ascBon.statMult * sb.atkMult * tb.statMult));
  const maxHp = Math.max(20, Math.round(lo.maxHp * mBon.statMult * ascBon.statMult * sb.hpMult * tb.statMult));
  const duelStats = calcDuelFighterStats(fw, 'none', wm.extremeId, wm.lv, { statBon: sb, temperBon: tb });
  const critPct = +(duelStats.crit * 100).toFixed(1);
  const critDmgPct = Math.round(((lo.combat?.critDmg || 1.85) + (mBon.critDmgAdd || 0) + (sb.critDmgAdd || 0)) * 100);
  const dodgePct = +(duelStats.dodge * 100).toFixed(1);
  const defVal = +(duelStats.defense).toFixed(1);
  const skillBonusPct = +(((mBon.skillMult * sb.skillMult) - 1) * 100).toFixed(1);
  const penPct = +(duelStats.pen * 100).toFixed(1);
  const comboPct = +(duelStats.combo * 100).toFixed(1);
  const counterPct = +(duelStats.counter * 100).toFixed(1);
  const aspdPct = +((sb.huntSpdMult - 1) * 100).toFixed(1);
  const qiPct = +((sb.qiGainMult - 1) * 100).toFixed(1);
  const wMeta = WEAPON_CLASSES[fw.cls] || WEAPON_CLASSES.hwando;
  const duelMeta = DUEL_WEAPONS_V5[fw.cls] || DUEL_WEAPONS_V5.hwando;
  const effDuelCd = +(duelMeta.cd / Math.max(1.0, Math.min(1.25, sb.huntSpdMult || 1.0))).toFixed(2);
  const duelHitsPerSec = +(1 / Math.max(0.25, effDuelCd)).toFixed(2);
  const effHuntCd = Math.max(wMeta.visMinCd || 0.24, (wMeta.baseCd || 0.38) / Math.max(0.6, (lo.combat?.spdMult || 1.0) * (1 + (mBon.cdReduceSec || 0) * 0.14) * (sb.huntSpdMult || 1.0)));
  const huntHitsPerSec = +(1 / effHuntCd).toFixed(2);
  const cp = Math.round(
    atk * 12 + maxHp * 1.4
    + critPct * 18 + (critDmgPct - 185) * 4
    + dodgePct * 22 + defVal * 16
    + skillBonusPct * 12 + penPct * 20
    + comboPct * 18 + counterPct * 15
    + aspdPct * 14 + qiPct * 8
  );
  return { atk, maxHp, cp, critPct, critDmgPct, dodgePct, defVal, skillBonusPct, penPct, comboPct, counterPct, aspdPct, qiPct, effDuelCd, duelHitsPerSec, huntHitsPerSec, wCls: fw.cls, sb, tb };
}

function renderHeroStatsModal(prevSnap = null) {
  const body = $('heroStatsBody');
  if (!body) return;
  const hb = getHeroCombatBonus(S);
  const expPct = hb.heroLv >= MAX_HERO_LV ? 100 : Math.min(100, Math.floor((hb.heroXp / Math.max(1, hb.heroXpNeed)) * 100));
  const temperPct = hb.temperLv >= MAX_TEMPER_LV ? 100 : Math.min(100, Math.floor((hb.temperXp / Math.max(1, hb.temperBon.nextXp)) * 100));
  const sb = hb.statBon;
  const cur = calcEffectiveHeroOverview(S);
  const wMeta = WEAPON_CLASSES[cur.wCls] || WEAPON_CLASSES.hwando;
  const wIdent = WEAPON_BUILD_IDENTITY[cur.wCls] || WEAPON_BUILD_IDENTITY.hwando;

  const fmtDelta = (nowVal, oldVal, suffix = '', digits = 0) => {
    if (!prevSnap || oldVal === undefined) return '';
    const diff = +(nowVal - oldVal).toFixed(digits);
    if (Math.abs(diff) < (digits > 0 ? 0.05 : 1)) return '';
    const sign = diff > 0 ? '+' : '-';
    const cls = diff > 0 ? 'hs-delta' : 'hs-delta neg';
    const absVal = Math.abs(diff);
    const txt = digits > 0
      ? `${sign}${absVal.toFixed(digits)}${suffix}`
      : `${sign}${Math.round(absVal).toLocaleString()}${suffix}`;
    return `<span class="${cls}">${diff > 0 ? '▲' : '▼'}${txt}</span>`;
  };
  const fmtExactStat = (v) => (v >= 1000000 ? fmtNum(v) : Math.round(v).toLocaleString());
  const cellCls = (nowVal, oldVal, digits = 0) => {
    if (!prevSnap || oldVal === undefined) return 'hs-live-cell';
    const diff = +(nowVal - oldVal).toFixed(digits);
    if (Math.abs(diff) < (digits > 0 ? 0.05 : 1)) return 'hs-live-cell';
    return diff > 0 ? 'hs-live-cell changed' : 'hs-live-cell changed-down';
  };

  const statEffectMap = {
    str: `현재: 공격력 +${sb.atkPct}% · 치명피해 +${(sb.critDmgAdd * 100).toFixed(1)}%`,
    agi: `현재: 치명 +${(sb.critAdd * 100).toFixed(1)}% · 회피 +${(sb.dodgeAdd * 100).toFixed(1)}% · 연격 +${(sb.comboAdd * 100).toFixed(1)}% · 공속 +${((sb.huntSpdMult - 1) * 100).toFixed(1)}%`,
    vit: `현재: 최대체력 +${sb.hpPct}% · 방어 +${sb.defAdd} · 반격 +${(sb.counterAdd * 100).toFixed(1)}%`,
    int: `현재: 초식·필살 +${sb.skillPct}% · 관통 +${(sb.penAdd * 100).toFixed(1)}% · 기력 +${((sb.qiGainMult - 1) * 100).toFixed(1)}%`,
  };

  const rowsHtml = HERO_STAT_ORDER.map((k) => {
    const d = HERO_STAT_DEFS[k];
    const val = hb.heroStats[k] || 0;
    const dis1 = hb.heroStatPts < 1 ? 'disabled' : '';
    const dis5 = hb.heroStatPts < 1 ? 'disabled' : '';
    const isRec = Array.isArray(wIdent?.recStats) && wIdent.recStats.includes(k);
    const recTag = isRec ? `<span class="hs-rec-tag">⭐ ${wMeta.label} 추천</span>` : '';
    const softTag = val >= HERO_STAT_SOFTCAP ? `<span class="hs-softcap-tag">${HERO_STAT_SOFTCAP}pt↑ 55%효율</span>` : '';

    // Exact live +1 simulation so player sees WHAT goes up and BY HOW MUCH before tapping!
    let nextPrevHtml = '';
    if (hb.heroStatPts >= 1) {
      const simStats = { ...hb.heroStats, [k]: val + 1 };
      const nxt = calcEffectiveHeroOverview(S, simStats);
      const parts = [];
      if (nxt.atk > cur.atk) parts.push(`공 +${fmtNum(nxt.atk - cur.atk)}`);
      if (nxt.maxHp > cur.maxHp) parts.push(`체 +${fmtNum(nxt.maxHp - cur.maxHp)}`);
      if (k === 'str') parts.push(`치피 +${(val >= HERO_STAT_SOFTCAP ? 0.19 : 0.35).toFixed(2)}%`);
      if (k === 'agi') parts.push(`치명 +${(val >= HERO_STAT_SOFTCAP ? 0.10 : 0.18).toFixed(2)}% · 회피 +${(val >= HERO_STAT_SOFTCAP ? 0.07 : 0.12).toFixed(2)}% · 공속 +${(val >= HERO_STAT_SOFTCAP ? 0.11 : 0.20).toFixed(2)}%`);
      if (k === 'vit') parts.push(`방어 +${(val >= HERO_STAT_SOFTCAP ? 0.25 : 0.45).toFixed(2)}`);
      if (k === 'int') parts.push(`초식 +${(val >= HERO_STAT_SOFTCAP ? 0.30 : 0.55).toFixed(2)}% · 관통 +${(val >= HERO_STAT_SOFTCAP ? 0.10 : 0.18).toFixed(2)}%`);
      if (nxt.cp > cur.cp) parts.push(`전투력 +${fmtNum(nxt.cp - cur.cp)}`);
      nextPrevHtml = `<div class="hs-next-prev">👉 +1 시: ${parts.join(' · ')}</div>`;
    }
    const bigAmt = hb.heroStatPts >= 10 ? 10 : 5;
    return `
      <div class="hs-stat-row">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <span style="font-size:13px;font-weight:900;color:${d.col};">${d.icon} ${d.name}</span>
            <span style="font-size:12px;font-weight:900;color:#fffaf0;">${val} pt</span>
            ${recTag}${softTag}
          </div>
          <div class="hs-per-pt">${d.desc}</div>
          <div style="font-size:10.5px;color:#e7d7bf;margin-top:2px;">${statEffectMap[k]}</div>
          ${nextPrevHtml}
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0;">
          <div style="display:flex;gap:4px;">
            <button type="button" class="mini-btn teal" data-hs-add="${k}" data-hs-amt="1" ${dis1} style="padding:5px 8px;font-size:11px;">+1</button>
            <button type="button" class="mini-btn" data-hs-add="${k}" data-hs-amt="5" ${dis5} style="padding:5px 7px;font-size:11px;">+5</button>
          </div>
          ${hb.heroStatPts >= 10 ? `<button type="button" class="mini-btn" data-hs-add="${k}" data-hs-amt="${bigAmt}" style="padding:3px 6px;font-size:10px;border-color:rgba(251,191,36,0.6);color:#fde68a;">+${bigAmt}</button>` : ''}
        </div>
      </div>`;
  }).join('');

  const presetsHtml = HERO_STAT_PRESETS.map((pr) =>
    `<button type="button" class="mini-btn" data-hs-preset="${pr.id}" style="flex:1;padding:5px 6px;font-size:10.5px;white-space:nowrap;">${pr.icon} ${pr.label}</button>`
  ).join('');

  body.innerHTML = `
    <div style="background:rgba(24,18,14,0.94);border:1px solid rgba(230,180,80,0.55);border-radius:7px;padding:9px 10px;display:flex;flex-direction:column;gap:7px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <b style="font-size:13.5px;color:#fef08a;">🌟 기사 Lv.${hb.heroLv} / ${MAX_HERO_LV}</b>
        <span style="font-size:11.5px;font-weight:900;color:${hb.heroStatPts > 0 ? '#fde047' : '#cbd5e1'};">✨ 미배분 포인트: ${hb.heroStatPts} pt</span>
      </div>
      <div class="exp-bar-wrap" style="height:16px;">
        <div class="exp-fill" style="width:${expPct}%"></div>
        <div class="exp-txt">${hb.heroLv >= MAX_HERO_LV ? 'MAX LEVEL' : `EXP ${fmtNum(hb.heroXp)} / ${fmtNum(hb.heroXpNeed)} (${expPct}%)`}</div>
      </div>
      <div style="font-size:10px;color:#cbd5e1;">💡 레벨업마다 <b>자유 스탯 +${STAT_POINTS_PER_LV}pt</b> 획득 (최대 ${MAX_HERO_LV - 1}pt · ${HERO_STAT_SOFTCAP}pt 초과 시 효율 55% · 사냥 & 1:1 비무 100% 반영)</div>

      <div class="hs-weapon-strip">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <b style="font-size:11.5px;color:${wMeta.col || '#5eead4'};">${wMeta.icon} 장착 무기: ${wMeta.label} [${wIdent.speedTag}]</b>
          <span style="font-size:10px;font-weight:900;color:#fde68a;">비무 ${cur.effDuelCd}s · 사냥 ${cur.huntHitsPerSec}/s</span>
        </div>
        <div style="font-size:10px;color:#cbd5e1;">${wIdent.traitSummary}</div>
        <div style="font-size:10px;color:#fde68a;font-weight:800;">⭐ 추천 특성: ${wIdent.buildTip}</div>
      </div>

      <div class="hs-live-grid">
        <div class="${cellCls(cur.cp, prevSnap?.cp)}">
          <span class="hs-live-k">⚡ 종합 전투력</span>
          <span class="hs-live-v">${fmtExactStat(cur.cp)}${fmtDelta(cur.cp, prevSnap?.cp)}</span>
        </div>
        <div class="${cellCls(cur.atk, prevSnap?.atk)}">
          <span class="hs-live-k">⚔️ 실전 공격력</span>
          <span class="hs-live-v">${fmtExactStat(cur.atk)}${fmtDelta(cur.atk, prevSnap?.atk)}</span>
        </div>
        <div class="${cellCls(cur.maxHp, prevSnap?.maxHp)}">
          <span class="hs-live-k">❤️ 최대 체력</span>
          <span class="hs-live-v">${fmtExactStat(cur.maxHp)}${fmtDelta(cur.maxHp, prevSnap?.maxHp)}</span>
        </div>
        <div class="${cellCls(cur.critPct + cur.critDmgPct, prevSnap ? (prevSnap.critPct + prevSnap.critDmgPct) : undefined, 1)}">
          <span class="hs-live-k">🎯 치명 / 치피</span>
          <span class="hs-live-v">${cur.critPct}%/${cur.critDmgPct}%${fmtDelta(cur.critPct, prevSnap?.critPct, '%', 1) || fmtDelta(cur.critDmgPct, prevSnap?.critDmgPct, '%', 0)}</span>
        </div>
        <div class="${cellCls(cur.duelHitsPerSec + cur.dodgePct + cur.defVal, prevSnap ? (prevSnap.duelHitsPerSec + prevSnap.dodgePct + prevSnap.defVal) : undefined, 2)}">
          <span class="hs-live-k">💨 비스킬속·회피·방어</span>
          <span class="hs-live-v">${cur.effDuelCd}s·${cur.dodgePct}%·${cur.defVal}${fmtDelta(cur.duelHitsPerSec, prevSnap?.duelHitsPerSec, '/s', 2) || fmtDelta(cur.dodgePct, prevSnap?.dodgePct, '%', 1) || fmtDelta(cur.defVal, prevSnap?.defVal, '', 1)}</span>
        </div>
        <div class="${cellCls(cur.skillBonusPct + cur.penPct, prevSnap ? (prevSnap.skillBonusPct + prevSnap.penPct) : undefined, 1)}">
          <span class="hs-live-k">📜 초식 / 관통</span>
          <span class="hs-live-v">+${cur.skillBonusPct}%/${cur.penPct}%${fmtDelta(cur.skillBonusPct, prevSnap?.skillBonusPct, '%', 1) || fmtDelta(cur.penPct, prevSnap?.penPct, '%', 1)}</span>
        </div>
      </div>

      <div class="hs-preset-row">
        ${presetsHtml}
        <button type="button" class="mini-btn" id="btnHsReset" style="padding:5px 7px;font-size:10.5px;border-color:#fb7185;color:#fecdd3;">↺ 초기화</button>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:6px;">
      ${rowsHtml}
    </div>

    <div class="hs-temper-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <b style="font-size:12.5px;color:#fdba74;">🔨 대장장이 연단 Lv.${hb.temperLv} / ${MAX_TEMPER_LV} (${hb.temperBon.title})</b>
        <span style="font-size:10.5px;color:#fde68a;font-weight:900;">누적 ${fmtNum(hb.temperHits)}타</span>
      </div>
      <div class="exp-bar-wrap" style="height:14px;border-color:rgba(251,146,60,0.6);">
        <div class="exp-fill" style="width:${temperPct}%;background:linear-gradient(90deg,#c2410c,#fb923c,#fde68a);"></div>
        <div class="exp-txt">${hb.temperLv >= MAX_TEMPER_LV ? 'MAX 연단' : `연단치 ${hb.temperXp} / ${hb.temperBon.nextXp} (${temperPct}%)`}</div>
      </div>
      <div style="font-size:11px;color:#fffaf0;font-weight:800;">
        영구 효과: <span style="color:#fde047;">공·체 +${hb.temperBon.statPct}%</span>${hb.temperBon.goldDiscPct > 0 ? ` · <span style="color:#5eead4;">강화비 -${hb.temperBon.goldDiscPct}%</span>` : ' · Lv.5마다 강화비 -1%'}
      </div>
      <div style="font-size:10px;color:#cbd5e1;">🔥 강화 성공(+1) · 실패(+2) · 금감/파괴(+4) — 실패해도 망치를 두드릴수록 대장장이 근력이 영구 누적됩니다!</div>
    </div>
  `;

  body.querySelectorAll('[data-hs-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.hsAdd;
      const amt = Number(btn.dataset.hsAmt || 1);
      const before = calcEffectiveHeroOverview(S);
      const r = allocateHeroStat(S, k, amt);
      if (r.ok) {
        saveState(S);
        sfx.play('ui', 0.50, 1.12, 35);
        renderHeroStatsModal(before);
        refreshAllUI();
      }
    });
  });
  body.querySelectorAll('[data-hs-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const before = calcEffectiveHeroOverview(S);
      const r = applyHeroStatPreset(S, btn.dataset.hsPreset);
      if (r.ok) {
        saveState(S);
        sfx.play('clear', 0.55, 1.08, 60);
        showToast(`${r.preset.icon} [${r.preset.label}] 빌드 자동 분배 완료!`);
        renderHeroStatsModal(before);
        refreshAllUI();
      } else {
        showToast('💡 먼저 사냥터에서 Lv.2 이상 레벨업하면 자유 스탯 포인트가 생깁니다!');
      }
    });
  });
  body.querySelector('#btnHsReset')?.addEventListener('click', () => {
    const before = calcEffectiveHeroOverview(S);
    const r = resetHeroStats(S);
    if (r.ok) {
      saveState(S);
      sfx.play('ui', 0.50, 0.94, 40);
      showToast(`↺ 자유 스탯 무료 초기화 완료! (${r.refunded} pt 반환)`);
      renderHeroStatsModal(before);
      refreshAllUI();
    }
  });
}

function openHeroStatsModal() {
  renderHeroStatsModal();
  $('modalHeroStats')?.classList.add('open');
}

$('btnHuntHeroStats')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40); openHeroStatsModal(); });
$('btnForgeHeroStats')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40); openHeroStatsModal(); });
// v10.5.0 Hunt Active 3-Skill + Ult Manual Tap & Auto-Skill Toggle
for (let si = 0; si < 3; si++) {
  $(`btnHuntSk${si}`)?.addEventListener('click', () => {
    sfx.unlock();
    if (!tower.triggerMartialSkill(si, true)) {
      sfx.play('ui', 0.30, 0.85, 60);
    }
  });
}
$('btnHuntUltNow')?.addEventListener('click', () => {
  sfx.unlock();
  if (!tower.triggerUlt()) {
    showToast('🔥 기력 100% 충전 시 필살기를 즉시 발동할 수 있습니다!');
  }
});
$('btnHuntAutoSkill')?.addEventListener('click', () => {
  sfx.unlock();
  S.cfg.autoSkill = (S.cfg.autoSkill === false);
  saveState(S);
  sfx.play('ui', 0.46, S.cfg.autoSkill ? 1.12 : 0.94, 40);
  showToast(S.cfg.autoSkill ? '🤖 사냥 스킬 3초식 자동 시전 ON!' : '✋ 사냥 스킬 3초식 수동 모드 (직접 눌러 발동!)');
});
$('btnCloseHeroStats')?.addEventListener('click', () => { $('modalHeroStats')?.classList.remove('open'); });
$('modalHeroStats')?.addEventListener('click', (e) => { if (e.target === $('modalHeroStats')) $('modalHeroStats').classList.remove('open'); });

$('btnHuntZones')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.48, 1.08, 40); openHuntZonesModal(); });
$('btnCloseHuntZones')?.addEventListener('click', () => { $('modalHuntZones')?.classList.remove('open'); });
$('btnHuntDodge')?.addEventListener('click', () => { sfx.unlock(); tower?.triggerDash(true); });
$('btnHuntEditTactic').onclick = () => { sfx.unlock(); sfx.play('ui', 0.48, 1.06, 40); openAvatarSetup('board'); };
$('tEquipPill')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.48, 1.06, 40); openAvatarSetup('gear'); });
$('btnHuntSpeed').onclick = () => {
  S.cfg.turbo = (S.cfg.turbo || 1) >= 2 ? 1 : 2;
  sfx.setConfig(S.cfg); saveState(S);
  $('btnHuntSpeed').textContent = `⏩ ×${S.cfg.turbo}`;
};
$('btnRetreat').onclick = () => switchView('forge');
$('btnClearCashout').onclick = () => { $('modalClear').classList.remove('open'); switchView('forge'); };
$('btnClearPush').onclick = () => {
  if (selectedBuffId) tower.applyHuntBuff(selectedBuffId);
  $('modalClear').classList.remove('open');
  tower.continueNextFloor();
};

document.querySelectorAll('#modalStarter [data-start]').forEach(btn => {
  btn.onclick = () => {
    sfx.unlock();
    const cls = btn.dataset.start;
    const wm = WEAPON_CLASSES[cls];
    const mw = makeWeapon(cls, 5, 1);
    const demoWeapons = [mw];
    for (const c of WEAPON_ORDER) {
      if (c !== cls) demoWeapons.push(makeWeapon(c, 5, 1));
    }
    const defPreset = (cls === 'bow' || cls === 'staff') ? TACTIC_PRESETS[1].rules : TACTIC_PRESETS[0].rules;
    S.weapons = demoWeapons;
    S.equippedId = mw.id;
    S.forgeTargetId = mw.id;
    S.armor = wm.defaultArmor || 'heavy';
    S.enchant = 'gale';
    S.unlockedEnchants = ['gale'];
    S.offhandByCls = { hwando: 'shield', dagger: 'dual' };
    S.unlockedTalismans = [];
    const tree = WEAPON_MARTIAL_TREES[cls] || WEAPON_MARTIAL_TREES.hwando;
    S.rules = { ...defPreset, board: [...tree.basics] };
    S.weaponMasteries = S.weaponMasteries || {};
    for (const c of WEAPON_ORDER) {
      const tr = WEAPON_MARTIAL_TREES[c] || tree;
      S.weaponMasteries[c] = { lv: 5, xp: 0, hyeongStar: 2, order: [...tr.basics], extremeId: null };
    }
    S.gold = Math.max(2500000, S.gold || 0);
    S.stones = Math.max(800, S.stones || 0);
    S.elixirs = Math.max(25, S.elixirs || 0);
    S.scrolls = Math.max(35, S.scrolls || 0);
    S.tickets = Math.max(20, S.tickets || 0);
    S.bestFloor = Math.max(10, S.bestFloor || 0);
    S.selectedFloor = 10;
    S.maxEnhanceEver = Math.max(5, S.maxEnhanceEver || 0);
    S.pickedStarter = true;
    S.seenQuickGuide = true;
    S.season2GiftClaimed = true;
    S.season2NoticeSeen = true;
    S.lastSeenNoticeVer = MAJOR_UPDATE_ALERT?.ver || 'v10.6';
    S.lastBgClimbAt = Date.now();
    S.bgClimbCarrySec = 0;
    S.lastIncomeClaimAt = Date.now();
    $('modalStarter').classList.remove('open');
    saveState(S);
    refreshAllUI();
    sfx.play('jackpot', 0.72, 1.08, 40);
    showToast(`⚔️ ${wm.label} 출정! 상단 퀵뷰로 [5영웅 · 3단 외형진화 · 드래곤전 · 1:1 VS]를 바로 체험하세요!`);
  };
});

// Pocket Knights Demo Showcase Quick-Bar (1-Tap Hero Swap / +5->+10->+15 Evolution / Dragon Boss / 1:1 VS)
$('btnPkCycleHero')?.addEventListener('click', () => {
  sfx.unlock();
  if (!S.pickedStarter) $('modalStarter')?.classList.remove('open');
  S.pickedStarter = true;
  const curW = getEquippedWeapon(S);
  const curIdx = Math.max(0, WEAPON_ORDER.indexOf(curW?.cls || 'hwando'));
  const nextCls = WEAPON_ORDER[(curIdx + 1) % WEAPON_ORDER.length];
  let nextW = (S.weapons || []).find(w => w.cls === nextCls);
  if (!nextW) {
    nextW = makeWeapon(nextCls, curW?.lv || 5, curW?.pureStars || 1);
    S.weapons.push(nextW);
  } else if ((curW?.lv || 0) > (nextW.lv || 0)) {
    nextW.lv = curW.lv;
    nextW.pureStars = Math.max(nextW.pureStars || 0, curW.pureStars || 0);
  }
  equipWeapon(S, nextW.id);
  S.forgeTargetId = nextW.id;
  saveState(S);
  sfx.play('clear', 0.65, 1.12, 40);
  if (activeView === 'tower') {
    activeTowerSubtab = 'climb';
    switchTowerSubtab('climb');
  }
  refreshAllUI();
  const nm = WEAPON_CLASSES[nextCls]?.label || nextCls;
  showToast(`🔄 영웅 전환: ${nm} (+${nextW.lv}강) · 2D Spine 본 애니메이션 & 고유 스킬 적용!`);
});

$('btnPkEvolve')?.addEventListener('click', () => {
  sfx.unlock();
  if (!S.pickedStarter) $('modalStarter')?.classList.remove('open');
  S.pickedStarter = true;
  const w = getForgeWeapon(S) || getEquippedWeapon(S);
  if (!w) return;
  const cur = w.lv || 0;
  const nextLv = cur < 5 ? 5 : (cur < 10 ? 10 : (cur < 15 ? 15 : 0));
  w.lv = nextLv;
  w.pureStars = nextLv >= 15 ? 3 : (nextLv >= 10 ? 2 : (nextLv >= 5 ? 1 : 0));
  w.cracked = false;
  S.maxEnhanceEver = Math.max(S.maxEnhanceEver || 0, nextLv);
  saveState(S);
  if (activeView !== 'forge') switchView('forge');
  if (forge) {
    forge.flash = 0.92;
    forge.flashCol = nextLv >= 15 ? '#f97316' : (nextLv >= 10 ? '#fde047' : '#38bdf8');
    forge.shake = 3.2;
    forge.swingT = 0.56;
    forge.swingDur = 0.56;
    forge.swingHitFrac = 0.44;
  }
  sfx.play('jackpot', 0.78, nextLv >= 15 ? 1.15 : 1.05, 40);
  refreshAllUI();
  const stageLabel = nextLv >= 15 ? '👑 +15 4차 신화 황제 각성 (황금 왕관 · 에너지 날개 · 초거대 무기!)'
    : (nextLv >= 10 ? '🔥 +10 3차 초월 진화 (드래곤로드 · 신성 봉인 · 대형 화염무기!)'
      : (nextLv >= 5 ? '✨ +5 2차 각성 진화 (황금 갑옷 · 각성 문장 · 인챈트 무기!)' : '🛡️ +0 1차 견습 기본형'));
  showToast(stageLabel);
});

$('btnPkDragon')?.addEventListener('click', () => {
  sfx.unlock();
  if (!S.pickedStarter) $('modalStarter')?.classList.remove('open');
  S.pickedStarter = true;
  S.bestFloor = Math.max(S.bestFloor || 0, 10);
  S.selectedFloor = 10;
  S.huntFloorManual = true;
  S.activeHuntRegion = 1;
  saveState(S);
  activeTowerSubtab = 'climb';
  switchView('tower');
  setTimeout(() => {
    if (tower && typeof tower.forceSpawnDragonBoss === 'function') {
      tower.forceSpawnDragonBoss();
    }
  }, 60);
  sfx.play('ult', 0.70, 1.05, 40);
  showToast('🐉 10F 화염 드래곤 대보스 즉시 강림!! 날개짓 2D 본 보스전 시작!');
});

$('btnPkVs')?.addEventListener('click', () => {
  sfx.unlock();
  if (!S.pickedStarter) $('modalStarter')?.classList.remove('open');
  S.pickedStarter = true;
  S.bestFloor = Math.max(S.bestFloor || 0, 10);
  saveState(S);
  activeTowerView = 1;
  selectedTowerFloor = 10;
  switchView('duel');
  const baseRival = DUEL_RIVALS.find(r => r.tower === 1 && r.floor === 10) || DUEL_RIVALS[DUEL_RIVALS.length - 1];
  const myW = getEquippedWeapon(S);
  const foeCls = (myW?.cls === 'sword') ? 'hwando' : 'sword';
  const demoRival = {
    ...baseRival,
    tower: 1,
    floor: 10,
    nick: foeCls === 'sword' ? '암흑 광전사 다크로드' : '황금 성기사 레온하트',
    weapon: { cls: foeCls, lv: Math.max(6, (myW?.lv || 5)), pureStars: 2 },
    isMirrorSelf: true,
  };
  lastDuelReturnTarget = 'duel';
  setTimeout(() => launchDuelAgainst(demoRival), 100);
});

function openQuickGuide(isFirstBoot = false) {
  const btn = $('btnCloseQuickGuide');
  if (btn) btn.textContent = isFirstBoot ? '🔥 +1강 두드리러 가기!' : '✅ 확인 · 게임으로 돌아가기';
  $('modalQuickGuide')?.classList.add('open');
}
function closeQuickGuide() {
  $('modalQuickGuide')?.classList.remove('open');
  if (!S.seenQuickGuide) {
    S.seenQuickGuide = true;
    saveState(S);
  }
}
$('btnCloseQuickGuide')?.addEventListener('click', () => {
  sfx.unlock();
  sfx.play('ui', 0.48, 1.08, 40);
  closeQuickGuide();
});
$('modalQuickGuide')?.addEventListener('click', (e) => {
  if (e.target === $('modalQuickGuide')) closeQuickGuide();
});

function renderForgeToolsModal() {
  const body = $('forgeToolsBody');
  if (!body) return;
  const bestFl = Math.max(0, Number(S.bestFloor || 0));
  const renderCard = (kind, icon, label, tiers, curLv) => {
    const cur = tiers[curLv - 1];
    const nxt = curLv < tiers.length ? tiers[curLv] : null;
    const floorOk = nxt ? bestFl >= nxt.reqFloor : false;
    const resOk = nxt ? ((S.gold || 0) >= nxt.gold && (S.stones || 0) >= nxt.stones) : false;
    const canUp = !!(nxt && floorOk && resOk);
    const stepBadges = tiers.map(t => {
      const owned = t.lv <= curLv;
      const locked = bestFl < t.reqFloor;
      return `<span style="font-size:9.5px;padding:2px 5px;border-radius:4px;border:1px solid ${owned ? '#e6b450' : (locked ? 'rgba(161,146,126,0.28)' : 'rgba(56,168,157,0.5)')};background:${owned ? 'rgba(180,83,9,0.42)' : 'rgba(18,13,11,0.88)'};color:${owned ? '#f7e4b4' : (locked ? '#8d7f6e' : '#5eead4')};font-weight:800;">Lv.${t.lv} ${t.reqFloor ? `${t.reqFloor}F` : '기본'}</span>`;
    }).join('');
    return `
      <div class="sec-card ${kind === 'hammer' ? 'gold' : ''}" style="border-color:${kind === 'anvil' ? 'rgba(94,234,212,0.55)' : ''};">
        <div class="sec-title">
          <span>${icon} ${label} · <b>Lv.${cur.lv} ${cur.name}</b></span>
          <span class="setup-sec-badge">${curLv}/${tiers.length}</span>
        </div>
        <div style="font-size:11px;color:#fef3c7;margin-bottom:5px;">현재 효과: <b>${cur.desc}</b></div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:7px;">${stepBadges}</div>
        ${nxt ? `
          <div style="background:rgba(14,10,9,0.85);border:1px solid rgba(184,139,74,0.28);border-radius:5px;padding:7px 9px;">
            <div style="font-size:11px;font-weight:900;color:#5eead4;">다음 단계: Lv.${nxt.lv} ${nxt.name} (${nxt.reqFloor}F 돌파 해금)</div>
            <div style="font-size:10.5px;color:#e2e8f0;margin:2px 0 6px;">✨ ${nxt.desc}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:10.5px;color:${floorOk ? '#fde68a' : '#fda4af'};font-weight:800;">
                ${floorOk ? `비용: 🪙 ${fmtNum(nxt.gold)}G · 🪨 ${nxt.stones}` : `🔒 사냥 ${nxt.reqFloor}F 돌파 필요 (현재 ${bestFl}F)`}
              </span>
              <button class="mini-btn${canUp ? '' : ' teal'}" data-up-tool="${kind}" style="padding:6px 11px;font-size:11px;${canUp ? 'border-color:#fbbf24;background:linear-gradient(180deg,#b45309,#78350f);color:#fff;' : ''}" ${canUp ? '' : 'disabled'}>
                ${canUp ? '⬆️ 승급하기' : (floorOk ? '재화 부족' : '잠김')}
              </button>
            </div>
          </div>
        ` : `<div style="font-size:11px;color:#4ade80;font-weight:900;text-align:center;padding:4px 0;">👑 최고 단계 천명 경지 달성!</div>`}
      </div>
    `;
  };
  const fw = getForgeWeapon(S);
  const fwLv = fw?.lv || 0;
  const stokeCost = calcRapidStokeCost(fwLv, S.anvilLv || 1);
  const canStoke = fwLv >= 5 && (S.forgeHeat || 0) < 3 && (S.gold || 0) >= stokeCost;
  const catalystRowsHtml = FORGE_CATALYST_RECIPES.map(rc => {
    const flOk = bestFl >= rc.reqFloor;
    const resOk = (S.gold || 0) >= rc.gold && (S.stones || 0) >= rc.stones;
    const canCraft = flOk && resOk && (S.weapons?.length || 0) < 24;
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:5px;background:rgba(14,10,9,0.85);border:1px solid rgba(184,139,74,0.28);">
        <div style="min-width:0;flex:1;">
          <div style="font-size:11px;font-weight:900;color:#fde68a;">${rc.icon} ${rc.name}</div>
          <div style="font-size:9.8px;color:#cbd5e1;">${rc.desc}</div>
          <div style="font-size:9.8px;color:${flOk ? '#5eead4' : '#fda4af'};font-weight:800;">
            ${flOk ? `비용: 🪙 ${fmtNum(rc.gold)}G · 🪨 ${rc.stones}` : `🔒 사냥 ${rc.reqFloor}F 돌파 필요 (현재 ${bestFl}F)`}
          </div>
        </div>
        <button class="mini-btn${canCraft ? '' : ' teal'}" data-craft-catalyst="${rc.id}" style="padding:5px 9px;font-size:10.5px;flex-shrink:0;${canCraft ? 'border-color:#fbbf24;background:linear-gradient(180deg,#b45309,#78350f);color:#fff;' : ''}" ${canCraft ? '' : 'disabled'}>
          ${canCraft ? '🔥 주조' : (flOk ? '재화 부족' : '잠김')}
        </button>
      </div>
    `;
  }).join('');

  body.innerHTML = `
    <div style="font-size:11px;color:#cbd5e1;line-height:1.45;padding:2px 2px 4px;">
      사냥 탑을 빠르게 돌파할수록 상위 <b>🔨망치(성공·대성공·+20↑ 상한)</b>와 <b>⚒️모루(파괴 억제·비용 절감·수호석 절약)</b>가 열립니다! <span style="color:#5eead4;">(확률 공개표 실시간 반영)</span>
    </div>
    <div class="sec-card" style="border-color:rgba(251,146,60,0.52);">
      <div class="sec-title">
        <span>🔥 명장 화로 급속 가열 (+6%p 즉시 충전)</span>
        <span class="setup-sec-badge">화로 ${S.forgeHeat || 0}/3</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <span style="font-size:10.5px;color:#fef3c7;line-height:1.35;">+5강부터 사용 가능 · 성공 +6%p${fwLv >= 10 ? ' + 신들림 +2/10' : ''} (${fmtNum(stokeCost)}G)</span>
        <button class="mini-btn${canStoke ? '' : ' teal'}" id="btnModalStokeHearth" style="padding:6px 10px;font-size:11px;flex-shrink:0;${canStoke ? 'border-color:#fbbf24;background:linear-gradient(180deg,#b45309,#78350f);color:#fff;' : ''}" ${canStoke ? '' : 'disabled'}>
          ${(S.forgeHeat || 0) >= 3 ? '🔥 최대 가열' : (fwLv < 5 ? '+5강↑ 개방' : `🔥 ${fmtNum(stokeCost)}G`)}
        </button>
      </div>
    </div>
    <div class="sec-card" style="border-color:rgba(230,180,80,0.48);">
      <div class="sec-title">
        <span>⚒️ 제물용 촉매 명검 주조</span>
        <span class="setup-sec-badge">고강 벽 돌파용</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;">${catalystRowsHtml}</div>
    </div>
    ${renderCard('hammer', '🔨', '망치', HAMMER_TIERS, S.hammerLv || 1)}
    ${renderCard('anvil', '⚒️', '모루', ANVIL_TIERS, S.anvilLv || 1)}
  `;
  $('btnModalStokeHearth')?.addEventListener('click', () => {
    sfx.unlock();
    const res = stokeForgeHearthWithGold(S);
    if (!res.ok) {
      sfx.play('fail', 0.45, 0.9, 50);
      showToast(res.reason === 'no_gold' ? `🪙 골드 부족! (${fmtNum(res.need)}G 필요)` : '🔥 이미 최대 화로 상태입니다!');
      return;
    }
    saveState(S);
    sfx.play('pure', 0.72, 1.08, 40);
    showToast(`🔥 명장 화로 급속 가열 완료! 성공률 +6%p${fwLv >= 10 ? ' · 신들림 +2' : ''}!`);
    renderForgeToolsModal();
    refreshAllUI();
  });
  body.querySelectorAll('[data-craft-catalyst]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      const res = craftGoldCatalystWeapon(S, btn.dataset.craftCatalyst);
      if (!res.ok) {
        sfx.play('fail', 0.45, 0.9, 50);
        showToast(res.reason === 'bag_full' ? '🎒 무기함이 가득 찼습니다! (최대 24자루)' : '⚠️ 골드 또는 강화석이 부족합니다!');
        return;
      }
      saveState(S);
      sfx.play('jackpot', 0.78, 1.05, 45);
      showToast(`⚒️ [${res.recipe.name}] 주조 완료! [무기함]에서 🔥제물로 봉헌하세요!`);
      renderForgeToolsModal();
      refreshAllUI();
    });
  });
  body.querySelectorAll('[data-up-tool]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      const res = upgradeForgeTool(S, btn.dataset.upTool);
      if (!res.ok) {
        sfx.play('fail', 0.45, 0.9, 50);
        showToast(res.reason === 'floor_locked'
          ? `🔒 사냥 ${res.reqFloor}F 돌파 후 승급할 수 있습니다!`
          : '⚠️ 골드 또는 강화석이 부족합니다!');
        return;
      }
      saveState(S);
      sfx.play('jackpot', 0.80, 1.06, 50);
      showToast(`⚒️ [${res.tier.name}] Lv.${res.newLv} 승급 완료!! (${res.tier.desc})`);
      renderForgeToolsModal();
      refreshAllUI();
    });
  });
}

$('btnForgeTools')?.addEventListener('click', () => {
  sfx.unlock();
  sfx.play('ui', 0.46, 1.06, 40);
  renderForgeToolsModal();
  $('modalForgeTools')?.classList.add('open');
});
$('btnCloseForgeTools')?.addEventListener('click', () => $('modalForgeTools')?.classList.remove('open'));
$('btnCloseForgeToolsX')?.addEventListener('click', () => $('modalForgeTools')?.classList.remove('open'));
$('modalForgeTools')?.addEventListener('click', (e) => {
  if (e.target === $('modalForgeTools')) $('modalForgeTools').classList.remove('open');
});

function openRatesModal(tab = 'enhance') {
  ratesModalTab = tab;
  renderRatesModal();
  $('modalRates')?.classList.add('open');
}

function renderRatesModal() {
  const body = $('ratesBody');
  if (!body) return;
  $('tabRatesEnhance')?.classList.toggle('on', ratesModalTab === 'enhance');
  $('tabRatesSalvage')?.classList.toggle('on', ratesModalTab === 'salvage');
  $('tabRatesDispatch')?.classList.toggle('on', ratesModalTab === 'dispatch');
  const tbl = buildTransparentRateTable({ hammerLv: S.hammerLv || 1, anvilLv: S.anvilLv || 1 });

  if (ratesModalTab === 'enhance') {
    const rowsHtml = tbl.enhanceRows.map(r => {
      const cls = r.safeLine && r.isDanger ? 'safe-line' : (r.isDanger ? 'danger-row' : '');
      const charmCol = r.isDanger
        ? `${r.charmTotal}% / ${r.charmDrop === 0 ? '안전0%' : `-${r.charmDrop}%`} (×${r.charmCost})`
        : '안전구간';
      return `
        <tr class="${cls}">
          <td>+${r.lv}→+${r.nextLv}${r.safeLine && r.isDanger ? '🛡️' : ''}</td>
          <td style="color:#4ade80;">${r.rawTotal}%</td>
          <td style="color:#ffd56b;">${r.rawGreat}%</td>
          <td style="color:#fb7185;">${r.rawDestroy}%</td>
          <td style="color:#5eead4;">${charmCol}</td>
        </tr>
      `;
    }).join('');
    body.innerHTML = `
      <div class="sec-card" style="font-size:10.5px;color:#e2dce8;line-height:1.4;">
        ✅ <b>실시간 공식 100% 직결 공개표</b> (${tbl.version})<br/>
        · <b>+0~+9</b>: 파괴 0% · 실패 시 천장 기운 +35% (100% 도달 시 확정 성공)<br/>
        · <b>+10↑ 🔥깡강화</b>: 하락 0% · 🌟+2강 & 영구 [🔥명품/⚡신작] · 첫 파괴는 <b>⚠️금감</b> 1회 유예 (강화 성공 시 봉합 · 👻원혼·⚡무기별 신들림 적용)<br/>
        · <b>+10↑ 🧿수호석</b>: 💥파괴 0% · 성공 +3%p · <b>실패의 30~32%가 📉-1강</b> (신들림 경감 · <b>+10/+15/+20/+30/+40 안전선 0%</b> · 원혼 미적용 · 명품/금감 유지 · +2강/명품❌)
      </div>
      <div style="overflow-x:auto;border:1px solid var(--border-dim);border-radius:6px;background:#120d0b;">
        <table class="rate-table">
          <thead>
            <tr><th>단계</th><th>깡 성공</th><th>🌟+2강</th><th>금감/파괴</th><th>🧿수호석(성공/하락)</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
    return;
  }

  if (ratesModalTab === 'salvage') {
    const salHtml = tbl.salvageRows.map(s => `
      <div class="quest-row">
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:900;color:#fff;">${s.icon} ${s.name}</div>
          <div style="font-size:10.5px;color:#cbd5e1;">${s.desc}</div>
        </div>
        <span class="setup-sec-badge" style="font-size:11.5px;color:#fde047;">${s.pct}%</span>
      </div>
    `).join('');
    const sacHtml = tbl.sacrificeRows.map(s => `
      <div class="quest-row">
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:900;color:#fed7aa;">🔥 ${s.lvRange} · ${s.label} (${s.left}타)${s.sacLv >= 20 ? ' · 🛡️최상위 억제' : (s.sacLv >= 15 ? ' · 🛡️상위 억제' : '')}</div>
          <div style="font-size:10.5px;color:#cbd5e1;">성공 +${s.succBon}%p · 파괴 -${s.destroyCut}%p · +11↑/13↑ 깡강 각인 영구 계승${s.sacLv >= 20 ? ' · 고강 파괴하한 -4%p 우대' : (s.sacLv >= 15 ? ' · 고강 파괴하한 -2%p 우대' : '')}</div>
        </div>
      </div>
    `).join('');
    body.innerHTML = `
      <div class="sec-card gold">
        <div class="sec-title"><span>💥 파괴 시 잿더미 유품 회수 확률 (합계 100%)</span></div>
        <div style="display:flex;flex-direction:column;gap:5px;">${salHtml}</div>
      </div>
      <div class="sec-card">
        <div class="sec-title"><span>🔥 여분 무기 제물 촉매 (5단계 · 하락 0%)</span></div>
        <div style="font-size:10px;color:#cbd5e1;margin-bottom:6px;line-height:1.35;">⚖️ <b>+0~+19강</b>은 100% 풀효율 · <b>+20강↑</b>은 제물이 대상보다 15강↓이면 65%, 25강↓이면 35% 감쇠!</div>
        <div style="display:flex;flex-direction:column;gap:5px;">${sacHtml}</div>
      </div>
    `;
    return;
  }

  const dispHtml = tbl.dispatchRows.map(d => `
    <div class="quest-row">
      <div style="min-width:0;flex:1;">
        <div style="font-size:12px;font-weight:900;color:#fff;">${d.icon} ${d.label} (파괴 0%)</div>
        <div style="font-size:10.5px;color:#cbd5e1;">${d.desc}</div>
        <div style="font-size:10.5px;color:#5eead4;margin-top:2px;">+0강: <b>${d.baseGreatPct}%</b> · +10강: <b>${d.atLv10Pct}%</b> · +20강: <b>${d.atLv20Pct}%</b> (상한 ${d.capPct}%)</div>
      </div>
    </div>
  `).join('');
  body.innerHTML = `
    <div class="sec-card gold">
      <div class="sec-title"><span>🧭 여분 무기 영혼 탐험 대성공 공식</span></div>
      <div style="font-size:10.5px;color:#fef3c7;margin-bottom:6px;">기본 대성공 + <b>(파견 무기 강화도 × 2%p)</b> · 최대 <b>65%</b> · 대성공 시 보상 ×1.6배 + 보너스 조각(4시간은 🔑열쇠+1!)</div>
      <div style="display:flex;flex-direction:column;gap:5px;">${dispHtml}</div>
    </div>
  `;
}

function openUpdateAlertModal() {
  const u = MAJOR_UPDATE_ALERT;
  if (!u || !$('modalUpdateAlert')) return;
  if ($('updAlertBadge')) $('updAlertBadge').textContent = u.badge;
  if ($('updAlertVer')) $('updAlertVer').textContent = u.ver;
  if ($('updAlertTitle')) $('updAlertTitle').textContent = u.title;
  if ($('updAlertSub')) $('updAlertSub').textContent = u.subtitle;
  const list = $('updAlertList');
  if (list) {
    list.innerHTML = u.highlights.map((h, idx) => `
      <div class="qguide-card c${(idx % 3) + 1}" style="padding:7px 9px;gap:8px;">
        <div class="qguide-ico" style="width:30px;height:30px;font-size:16px;">${h.ico}</div>
        <div style="min-width:0;">
          <div class="qguide-title" style="font-size:12px;">${h.title}</div>
          <div class="qguide-desc" style="font-size:10.5px;">${h.desc}</div>
        </div>
      </div>
    `).join('');
  }
  $('modalUpdateAlert').classList.add('open');
}

function closeUpdateAlertModal() {
  $('modalUpdateAlert')?.classList.remove('open');
  if (MAJOR_UPDATE_ALERT?.ver && S.lastSeenNoticeVer !== MAJOR_UPDATE_ALERT.ver) {
    S.lastSeenNoticeVer = MAJOR_UPDATE_ALERT.ver;
    saveState(S);
  }
}

$('btnCloseUpdateAlert')?.addEventListener('click', () => {
  sfx.unlock();
  sfx.play('ui', 0.48, 1.08, 40);
  closeUpdateAlertModal();
});
$('btnUpdAlertFullNotes')?.addEventListener('click', () => {
  sfx.unlock();
  sfx.play('ui', 0.45, 1.04, 40);
  closeUpdateAlertModal();
  openNoticeModal();
});
$('modalUpdateAlert')?.addEventListener('click', (e) => {
  if (e.target === $('modalUpdateAlert')) closeUpdateAlertModal();
});

function openNoticeModal() {
  renderNoticeModal();
  const latestPatchVer = LAUNCH_PATCH_NOTES[0]?.ver || '';
  let changed = false;
  if (MAJOR_UPDATE_ALERT?.ver && S.lastSeenNoticeVer !== MAJOR_UPDATE_ALERT.ver) {
    S.lastSeenNoticeVer = MAJOR_UPDATE_ALERT.ver;
    changed = true;
  }
  if (latestPatchVer && S.lastSeenPatchVer !== latestPatchVer) {
    S.lastSeenPatchVer = latestPatchVer;
    changed = true;
  }
  if (changed) { saveState(S); refreshAllUI(); }
  $('modalNotice')?.classList.add('open');
}

function renderNoticeModal() {
  const body = $('noticeBody');
  if (!body) return;
  const mp = getMpStatus();
  const resolvedTier = getPioneerRewardMeta(S.pioneerTier)
    ? S.pioneerTier
    : (getPioneerRewardMeta(mp.pioneerTier) ? mp.pioneerTier : 'none');
  if (resolvedTier !== 'none' && S.pioneerTier !== resolvedTier) S.pioneerTier = resolvedTier;
  const pMeta = getPioneerRewardMeta(resolvedTier);
  const isPioneer = !!pMeta;
  const claimed = !!S.pioneerClaimed;

  // v9.14.2 Live Current Season TOP 5 Hall of Fame (pulls real Seoul DB rankings, falls back cleanly when offline!)
  const liveRaw = getLiveRankingsCache();
  const liveDedup = [];
  const seenNoticeOwners = new Set();
  const seenNoticeNicks = new Set();
  for (const r of liveRaw) {
    const cleanNick = String(r.nick || '기사단장').trim();
    const ownerKey = r.user_id ? `u:${r.user_id}` : `n:${cleanNick}`;
    if (seenNoticeOwners.has(ownerKey) || seenNoticeNicks.has(cleanNick)) continue;
    seenNoticeOwners.add(ownerKey);
    seenNoticeNicks.add(cleanNick);
    liveDedup.push({
      nick: cleanNick,
      cls: WEAPON_CLASSES[r.cls] ? r.cls : 'hwando',
      lv: Number(r.lv || 0),
      pureStars: Number(r.pureStars || 0),
      score: Number(r.rank_score || calcLiveWeaponRankScore({ lv: r.lv, pureStars: r.pureStars })),
      isMe: !!r.isMe,
    });
  }
  const myBestW = [...(S.weapons || [])].sort((a, b) => calcLiveWeaponRankScore(b) - calcLiveWeaponRankScore(a))[0];
  if (myBestW && !liveDedup.some(x => x.isMe)) {
    liveDedup.push({
      nick: S.avatarName || '기사단장',
      cls: myBestW.cls,
      lv: myBestW.lv || 0,
      pureStars: myBestW.pureStars || 0,
      score: calcLiveWeaponRankScore(myBestW),
      isMe: true,
    });
  }
  liveDedup.sort((a, b) => b.score - a.score || b.lv - a.lv);
  const usingLiveServer = liveRaw.length > 0;
  const top5 = (usingLiveServer ? liveDedup.slice(0, 5) : LIVE_HALL_OF_FAME_FALLBACK).map((row, idx) => {
    const rank = idx + 1;
    const badge = rank === 1 ? '👑' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : '🏅'));
    const wMeta = WEAPON_CLASSES[row.cls] || WEAPON_CLASSES.hwando;
    const pureTag = row.pureStars ? ` 🔥${row.pureStars}` : '';
    const floorTag = row.bestFloor ? ` · ${row.bestFloor}F` : '';
    const meTag = row.isMe ? ' <span style="color:#5eead4;">(나)</span>' : '';
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px;color:#fef3c7;padding:4px 0;border-bottom:1px solid rgba(251,191,36,0.14);"><span style="display:inline-flex;align-items:center;gap:5px;min-width:0;"><img src="./art/portraits/cls_${WEAPON_CLASSES[row.cls] ? row.cls : 'hwando'}.png?v=9250" alt="${wMeta.label}" style="width:22px;height:22px;border-radius:6px;object-fit:cover;border:1px solid rgba(251,191,36,0.5);flex-shrink:0;" /><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${badge} <b>#${rank} ${row.nick}</b>${meTag}</span></span><span style="color:#5eead4;font-weight:800;white-space:nowrap;flex-shrink:0;">${wMeta.icon}+${row.lv}강${pureTag}${floorTag}</span></div>`;
  }).join('');

  const liveRankHofCard = `
    <div class="sec-card gold">
      <div class="sec-title">
        <span>🏆 현재 시즌 실시간 명예의 전당 (TOP 5)</span>
        <span class="setup-sec-badge">${usingLiveServer ? '🌐 실시간' : '📊 최신 기록'}</span>
      </div>
      <div style="margin-bottom:7px;">${top5}</div>
      <div style="padding:6px 8px;border-radius:5px;background:rgba(14,10,9,0.72);border:1px solid rgba(230,180,80,0.32);font-size:10.5px;color:#f7e4b4;line-height:1.5;margin-bottom:6px;">
        <div style="font-weight:900;color:#fde047;margin-bottom:2px;">🎁 매일 강화 순위 보상 (자정 초기화 · 격차 ≤2배 · ${SHARD_SM}10조각 = ${CREST_SM}다이아 1개!)</div>
        · 👑 <b>1위</b>: ${SHARD_SM}4조각 · 🧿조각4 · 📜4 · 🪨30 · 8천G<br/>
        · 🥈 <b>2~10위</b>: ${SHARD_SM}3조각 · 🧿조각2~3 · 📜2~3 · 🪨15~22 · 3~5천G<br/>
        · ⚔️ <b>11위~참여 전원</b>: ${SHARD_SM}2조각 + 스킬북·강화석·골드 전원 지급!<br/>
        <div style="font-weight:900;color:#5eead4;margin-top:5px;margin-bottom:2px;">🏅 오픈 베타 시즌 최종 랭킹 보상 (정식 출시 전환 시 지급!)</div>
        · 👑 <b>TOP 3</b>: 영구 👑칭호 + 🧿수호석5 · 📜12 · 🪨80 · 1.5만G<br/>
        · 🏅 <b>TOP 10</b>: 영구 🏅칭호 + 🧿수호석3 · 📜8 · 🪨50 · 1만G<br/>
        · 🎖️ <b>참여 전원</b>: 영구 🎖️칭호 + 🧿수호석2 · 📜5 · 🪨30 · 5천G
      </div>
      <button class="btn-enh" id="btnNoticeOpenRank" style="width:100%;padding:8px;font-size:11.5px;">🏆 실시간 랭킹 확인 & 오늘 순위 보상 받기 →</button>
    </div>
  `;

  const s1Arch = getSeason1ArchiveHof();
  const s1HofSource = (Array.isArray(s1Arch) && s1Arch.length > 0)
    ? s1Arch.slice(0, 5).map(r => ({ rank: r.rank_pos, nick: r.avatar_name, record: `+${r.max_weapon_lv}강${r.best_hunt_floor ? ` · ${r.best_hunt_floor}F` : ''}`, tier: r.rank_pos <= 3 ? 'pioneer_top3' : 'pioneer_top10' }))
    : PIONEER_HALL_OF_FAME;
  const hofRows = s1HofSource.map(h => {
    const m = getPioneerRewardMeta(h.tier);
    return `<div style="display:flex;justify-content:space-between;font-size:10px;color:#cbd5e1;padding:1px 0;"><span>${m?.badge || '🏅'} #${h.rank} ${h.nick}</span><span>${h.record}</span></div>`;
  }).join('');

  const pioneerClaimCard = isPioneer
    ? `
      <div class="sec-card" style="border-color:rgba(251,191,36,0.55);">
        <div class="sec-title">
          <span>${pMeta.title} (베타 1기 감사 선물)</span>
          <span class="setup-sec-badge">${claimed ? '✅ 수령 완료' : '🎁 수령 가능!'}</span>
        </div>
        <div style="font-size:10.5px;color:#fef3c7;line-height:1.45;margin-bottom:6px;">${pMeta.desc}</div>
        ${!claimed
          ? `<button class="btn-enh" id="btnClaimPioneer" style="width:100%;padding:8px;font-size:12px;">🎁 ${pMeta.title} 보상 수령하기!</button>`
          : `<div style="font-size:10.5px;color:#4ade80;">✅ ${pMeta.title} 영구 칭호와 감사 선물이 지급되었습니다!</div>`}
      </div>
    `
    : '';

  const legacyHofCard = `
    <div class="sec-card" style="opacity:0.86;">
      <div class="sec-title"><span>🏛️ 지난 베타 1기 (v7.7) 명예의 전당 기록</span><span class="setup-sec-badge">아카이브</span></div>
      ${hofRows}
    </div>
  `;

  const charterCard = `
    <div class="sec-card">
      <div class="sec-title"><span>⚖️ 《모루의 탑》 4대 공정 운영 원칙</span></div>
      <div style="font-size:11px;color:#e2dce8;line-height:1.5;">
        1. <b>확률 100% 투명 공개</b>: 모든 강화·유품·탐험 확률은 실제 코드와 1:1 동일합니다.<br/>
        2. <b>강제 광고 0개 · 다이아 교환소</b>: 매일 강화 순위·암시장에서 다이아 조각을 모아 광고 제거권·등반 패스까지 해금 가능.<br/>
        3. <b>단일 서버(원서버) + 신입 가속</b>: 40F까지 🌱신입 가속(+50% 골드·숙련 XP) & 1인 1왕좌 공정 경쟁.<br/>
        4. <b>클라우드 백업 & 세이브 코드</b>: 언제든 데이터를 안전하게 백업·복구할 수 있습니다.
      </div>
    </div>
  `;

  const notesHtml = LAUNCH_PATCH_NOTES.map(n => `
    <div class="quest-row">
      <div style="min-width:0;">
        <div style="font-size:11.5px;font-weight:900;color:#5eead4;">[${n.ver}] ${n.title}</div>
        <div style="font-size:10.5px;color:#cbd5e1;margin-top:2px;">${n.desc}</div>
      </div>
    </div>
  `).join('');

  const latestCard = `
    <div class="sec-card" style="border-color:rgba(56,168,157,0.58);background:linear-gradient(135deg,rgba(15,82,78,0.24),rgba(18,13,11,0.96));">
      <div class="sec-title"><span>${MAJOR_UPDATE_ALERT.badge} · ${MAJOR_UPDATE_ALERT.ver}</span><span class="setup-sec-badge">NEW</span></div>
      <div style="font-size:12px;font-weight:900;color:#fef3c7;margin-bottom:5px;">${MAJOR_UPDATE_ALERT.title}</div>
      <div style="display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:#e2e8f0;line-height:1.45;">
        ${MAJOR_UPDATE_ALERT.highlights.map(h => `<div>${h.ico} <b>${h.title}</b> — ${h.desc}</div>`).join('')}
      </div>
    </div>
  `;

  body.innerHTML = `${liveRankHofCard}${pioneerClaimCard}${latestCard}${charterCard}<div class="sec-card"><div class="sec-title"><span>📜 전체 업데이트 내역</span></div><div style="display:flex;flex-direction:column;gap:5px;">${notesHtml}</div></div>${legacyHofCard}`;

  $('btnNoticeOpenRank')?.addEventListener('click', () => {
    sfx.unlock();
    sfx.play('ui', 0.48, 1.06, 40);
    $('modalNotice')?.classList.remove('open');
    openRankModal('all');
  });

  $('btnClaimPioneer')?.addEventListener('click', () => {
    const res = claimPioneerReward(S);
    if (!res.ok) return;
    saveState(S); sfx.play('jackpot', 0.80, 1.05, 40);
    showToast(`🏅 개척자 1기 감사 선물 수령 완료! ${_fmtRewardInline(res.reward)}`);
    renderNoticeModal();
    refreshAllUI();
  });
}

function renderSettingsAccountCard() {
  const card = $('settingsAccountCard');
  if (!card) return;
  const acc = getAuthAccountInfo();
  if (acc.isLinked) {
    card.style.borderColor = 'rgba(74,222,128,0.58)';
    card.innerHTML = `
      <div class="sec-title">
        <span style="color:#86efac;">✅ 정식 이메일 계정 연동됨</span>
        <span class="setup-sec-badge" style="color:#4ade80;border-color:#4ade80;">영구 보호</span>
      </div>
      <div style="font-size:11.5px;color:#f0fdf4;font-weight:800;margin-bottom:7px;word-break:break-all;">📧 ${acc.email}</div>
      <div style="display:flex;gap:6px;">
        <button class="mini-btn teal" id="btnAccChangePw" style="flex:1;padding:6px;font-size:11px;">🔑 비밀번호 변경</button>
        <button class="mini-btn" id="btnAccSwitchLogin" style="flex:1;padding:6px;font-size:11px;">🔄 다른 계정 로그인</button>
      </div>
    `;
    $('btnAccChangePw')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.04, 40); openAccountModal('changepw'); });
    $('btnAccSwitchLogin')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.04, 40); openAccountModal('login'); });
  } else {
    card.style.borderColor = 'rgba(45,212,191,0.58)';
    const rewTag = !S.accountLinkedRewardClaimed ? ' · 🎁 최초 연동 보상 🧿조각3 + 📜스킬북2!' : '';
    card.innerHTML = `
      <div class="sec-title">
        <span style="color:#5eead4;">👤 게스트 계정 (미연동)</span>
        <span class="setup-sec-badge" style="color:#fde68a;border-color:rgba(251,191,36,0.55);">연동 권장</span>
      </div>
      <div style="font-size:10.5px;color:#ccfbf1;line-height:1.4;margin-bottom:7px;">
        폰 변경·앱 삭제에도 무기·랭킹·결제 기록이 사라지지 않게 표준 이메일을 연동하세요${rewTag}
      </div>
      <div style="display:flex;gap:6px;">
        <button class="btn-enh" id="btnAccOpenLink" style="flex:1.15;padding:7px 8px;font-size:11.5px;">🔐 이메일 연동</button>
        <button class="mini-btn teal" id="btnAccOpenLogin" style="flex:0.95;padding:7px 8px;font-size:11px;">🔑 기존 계정 로그인</button>
      </div>
    `;
    $('btnAccOpenLink')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.06, 40); openAccountModal('link'); });
    $('btnAccOpenLogin')?.addEventListener('click', () => { sfx.play('ui', 0.45, 1.04, 40); openAccountModal('login'); });
  }
}

let _accMode = 'link'; // 'link' | 'login' | 'changepw' | 'recovery'
let _accBusy = false;

function renderAccountModal() {
  const titleEl = $('accModalTitle');
  const tabsEl = $('accModeTabs');
  const guideEl = $('accGuideBox');
  const emailRow = $('accEmailRow');
  const pwRow = $('accPwRow');
  const pw2Row = $('accPw2Row');
  const lblPw = $('lblAccPw');
  const btnSub = $('btnAccSubmit');
  const btnReset = $('btnAccResetMail');
  const msgEl = $('accMsg');
  if (msgEl) { msgEl.textContent = ''; msgEl.style.color = '#cbd5e1'; }

  const isPwOnly = (_accMode === 'changepw' || _accMode === 'recovery');
  if (tabsEl) tabsEl.style.display = isPwOnly ? 'none' : 'grid';
  $('tabAccLink')?.classList.toggle('on', _accMode === 'link');
  $('tabAccLogin')?.classList.toggle('on', _accMode === 'login');
  if (emailRow) emailRow.style.display = isPwOnly ? 'none' : 'flex';
  if (pwRow) pwRow.style.display = 'flex';
  if (pw2Row) pw2Row.style.display = (_accMode === 'login') ? 'none' : 'flex';
  if (btnReset) btnReset.style.display = (_accMode === 'login') ? 'block' : 'none';

  if (_accMode === 'link') {
    if (titleEl) titleEl.textContent = '🔐 이메일 계정 연동 (게스트 승격)';
    if (lblPw) lblPw.textContent = '비밀번호 설정 (6자 이상)';
    if (btnSub) btnSub.textContent = '🔐 현재 게스트 계정 연동하기';
    if (guideEl) {
      guideEl.innerHTML = `현재 플레이 중인 <b>무기·층수·랭킹·왕좌·결제 기록을 100% 그대로 유지</b>한 채 이메일 계정으로 영구 보호합니다.${!S.accountLinkedRewardClaimed ? '<br/><b style="color:#fde047;">🎁 최초 연동 완료 시 🧿수호석 조각 +3 · 📜스킬북 +2 즉시 지급!</b>' : ''}`;
    }
  } else if (_accMode === 'login') {
    if (titleEl) titleEl.textContent = '🔑 기존 이메일 계정 로그인';
    if (lblPw) lblPw.textContent = '비밀번호';
    if (btnSub) btnSub.textContent = '🔑 로그인 & 서버 데이터 불러오기';
    if (guideEl) {
      guideEl.innerHTML = '이전에 이메일을 연동해 둔 계정으로 로그인하면 <b>서울 서버 클라우드 저장 데이터</b>를 자동으로 복원합니다.';
    }
  } else {
    if (titleEl) titleEl.textContent = _accMode === 'recovery' ? '🔐 새 비밀번호 설정 (메일 복구)' : '🔑 비밀번호 변경';
    if (lblPw) lblPw.textContent = '새 비밀번호 (6자 이상)';
    if (btnSub) btnSub.textContent = '✅ 새 비밀번호 저장';
    if (guideEl) {
      guideEl.innerHTML = '사용하실 <b>새 비밀번호(6자 이상)</b>를 입력해 주세요.';
    }
  }
}

function openAccountModal(mode = 'link') {
  const acc = getAuthAccountInfo();
  _accMode = (mode === 'link' && acc.isLinked) ? 'login' : mode;
  if ($('inpAccPw')) $('inpAccPw').value = '';
  if ($('inpAccPw2')) $('inpAccPw2').value = '';
  if (acc.email && $('inpAccEmail') && !($('inpAccEmail').value || '').trim()) {
    $('inpAccEmail').value = acc.email;
  }
  renderAccountModal();
  $('modalAccount')?.classList.add('open');
}

async function handleAccountSubmit() {
  if (_accBusy) return;
  const email = ($('inpAccEmail')?.value || '').trim();
  const pw = $('inpAccPw')?.value || '';
  const pw2 = $('inpAccPw2')?.value || '';
  const msgEl = $('accMsg');
  const btn = $('btnAccSubmit');
  const setErr = (t) => {
    sfx.play('fail', 0.46, 0.88, 40);
    if (msgEl) { msgEl.style.color = '#fda4af'; msgEl.textContent = `⚠️ ${t}`; }
  };

  if (_accMode !== 'login' && pw !== pw2) {
    setErr('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
    return;
  }
  _accBusy = true;
  if (btn) { btn.disabled = true; btn.textContent = '처리 중…'; }
  if (msgEl) { msgEl.style.color = '#94a3b8'; msgEl.textContent = '☁️ 서울 인증 서버와 통신 중…'; }

  try {
    if (_accMode === 'link') {
      const res = await linkGuestWithEmail(email, pw);
      if (!res.ok) { setErr(res.message); return; }
      const rew = claimAccountLinkReward(S);
      saveState(S);
      await syncAvatarSnapshot(S, getEquippedWeapon(S), true);
      sfx.play('jackpot', 0.78, 1.04, 40);
      showToast(rew.ok
        ? `🔐 [${res.email}] 연동 완료! 🎁 🧿조각+3 · 📜스킬북+2 지급!`
        : `🔐 [${res.email}] 이메일 계정 연동 & 서버 백업 완료!`);
      $('modalAccount')?.classList.remove('open');
      renderSettingsTelemetry();
      refreshAllUI();
    } else if (_accMode === 'login') {
      const res = await loginWithEmail(email, pw);
      if (!res.ok) { setErr(res.message); return; }
      if (msgEl) { msgEl.style.color = '#5eead4'; msgEl.textContent = '☁️ 로그인 성공! 클라우드 데이터를 불러오는 중…'; }
      const cloudRes = await fetchCloudBackup();
      if (cloudRes.ok && cloudRes.backup) {
        const applied = applyCloudRestoreToLiveGame(cloudRes);
        await refreshLiveWorld(S);
        sfx.play('clear', 0.78, 1.06, 40);
        showToast(`✅ [${res.email}] 로그인 & 복원 완료! (무기 ${applied.weaponCount}자루 · ${S.avatarName})`);
      } else {
        await syncAvatarSnapshot(S, getEquippedWeapon(S), true);
        await refreshLiveWorld(S);
        sfx.play('clear', 0.72, 1.04, 40);
        showToast(`✅ [${res.email}] 로그인 완료! 현재 데이터를 서버에 동기화했습니다.`);
      }
      $('modalStarter')?.classList.remove('open');
      $('modalAccount')?.classList.remove('open');
      $('modalSettings')?.classList.remove('open');
      renderSettingsTelemetry();
      refreshAllUI();
    } else {
      const res = await updateAccountPassword(pw);
      if (!res.ok) { setErr(res.message); return; }
      sfx.play('clear', 0.72, 1.06, 40);
      showToast('✅ 새 비밀번호가 안전하게 저장되었습니다!');
      $('modalAccount')?.classList.remove('open');
      renderSettingsTelemetry();
    }
  } finally {
    _accBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = _accMode === 'link'
        ? '🔐 현재 게스트 계정 연동하기'
        : (_accMode === 'login' ? '🔑 로그인 & 서버 데이터 불러오기' : '✅ 새 비밀번호 저장');
    }
  }
}

$('btnStarterLogin')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.45, 1.05, 40); openAccountModal('login'); });
$('tabAccLink')?.addEventListener('click', () => { _accMode = 'link'; renderAccountModal(); });
$('tabAccLogin')?.addEventListener('click', () => { _accMode = 'login'; renderAccountModal(); });
$('btnCloseAccount')?.addEventListener('click', () => $('modalAccount')?.classList.remove('open'));
$('btnCloseAccountX')?.addEventListener('click', () => $('modalAccount')?.classList.remove('open'));
$('modalAccount')?.addEventListener('click', (e) => { if (e.target === $('modalAccount')) $('modalAccount').classList.remove('open'); });
$('btnAccSubmit')?.addEventListener('click', handleAccountSubmit);
$('inpAccPw')?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && _accMode === 'login') handleAccountSubmit(); });
$('inpAccPw2')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAccountSubmit(); });
$('btnAccResetMail')?.addEventListener('click', async () => {
  if (_accBusy) return;
  const email = ($('inpAccEmail')?.value || '').trim();
  const msgEl = $('accMsg');
  const btn = $('btnAccResetMail');
  _accBusy = true;
  if (btn) btn.disabled = true;
  try {
    const res = await sendPasswordResetEmail(email);
    if (!res.ok) {
      sfx.play('fail', 0.45, 0.88, 40);
      if (msgEl) { msgEl.style.color = '#fda4af'; msgEl.textContent = `⚠️ ${res.message}`; }
      return;
    }
    sfx.play('ui', 0.55, 1.12, 40);
    if (msgEl) { msgEl.style.color = '#5eead4'; msgEl.textContent = `📧 [${res.email}]로 비밀번호 재설정 메일을 발송했습니다! 메일함(또는 스팸함)의 링크를 눌러 주세요.`; }
    showToast(`📧 ${res.email}로 재설정 메일 발송 완료!`);
  } finally {
    _accBusy = false;
    if (btn) btn.disabled = false;
  }
});

function renderSettingsReferral() {
  if ($('myRefCodeTxt')) $('myRefCodeTxt').textContent = S.myRefCode || 'DAL-0000';
  if ($('refCountBadge')) $('refCountBadge').textContent = `${S.referralInvitesCount || 0}/${REFERRAL_REWARDS.maxInvites}명`;
  const inp = $('inpRefCode');
  const btn = $('btnClaimRefCode');
  const msg = $('refResultMsg');
  if (S.referredByCode) {
    if (inp) { inp.value = S.referredByCode; inp.disabled = true; }
    if (btn) { btn.disabled = true; btn.textContent = '✅ 등록됨'; }
    if (msg) { msg.style.color = '#86efac'; msg.textContent = `✅ 동지 코드 [${S.referredByCode}] 등록 완료!`; }
  }
}

function renderSettingsTelemetry() {
  renderSettingsAccountCard();
  renderSettingsReferral();
  const sum = getFunnelSummary();
  const mp = getMpStatus();
  const pMeta = getPioneerRewardMeta(S.pioneerTier) || getPioneerRewardMeta(mp.pioneerTier);
  const pioneerTag = pMeta ? ` · ${pMeta.title}` : '';
  const accTag = mp.isLinked ? `✅ ${mp.email}` : '👤 게스트(미연동)';
  $('inpAvatarName').value = S.avatarName || '기사단장';
  const storeCh = window.AnvilNativeBridge?.getStore?.() || 'web';
  const chLabel = storeCh === 'onestore' ? '원스토어 앱' : (storeCh === 'googleplay' ? '구글플레이 앱' : (storeCh === 'ios' ? 'iOS 앱' : '웹 PWA'));
  const utmSrc = sum.utm?.source || 'direct';
  const utmCmp = sum.utm?.campaign ? ` (${sum.utm.campaign})` : '';
  $('telemetryBox').innerHTML = `
    <b>📊 v1.0.2 (v10.0.0 · 시즌2 아르카디아 왕국) 모루의 탑 · ${chLabel}</b><br/>
    계정 상태: <b style="color:${mp.isLinked ? '#4ade80' : '#fde68a'};">${accTag}</b><br/>
    서버 상태: <b style="color:#5eead4;">${mp.modeLabel}</b><br/>
    접속 ID: <b>${mp.shortId}</b>${pioneerTag} · 실서버 점령 <b>${mp.liveRulersCount}/20F</b> · 랭커 <b>${mp.liveRanksCount}명</b><br/>
    왕좌: <b>${S.occupiedZoneFloor ? `${S.occupiedTower === 2 ? '2탑 ' : ''}${S.occupiedZoneFloor}F` : '무소유'} · 승천 ${S.ascensionTier || 0}회</b> · 탑 등반: <b>${S.bestFloor || 0}/${MAX_V1_FLOOR}F</b><br/>
    1:1 결투: <b>${S.duelWins || 0}승 ${S.duelLosses || 0}패</b> · 🧿수호석 <b>${S.elixirs || 0}</b> · 📜스킬북 <b>${S.scrolls || 0}</b><br/>
    최고 강화: <b>+${S.maxEnhanceEver || 0}강</b> · 광고상태: <b>${OPEN_BETA_FREE_AD ? '🎁 오픈 테스트 전원 무료' : (S.adFree ? '✨ 영구 삭제됨' : '선택형 3종 (보급·오프라인2배·암시장)')}</b><br/>
    유입: <b>${utmSrc}${utmCmp}</b> · 퍼널 기록 <b>${sum.events ?? 0}건</b>${isPreviewAudioGuarded() ? '<br/><span style="color:#fde68a;">🔇 IDE 내장 프리뷰 안전 무음 모드</span> <button class="mini-btn" id="btnForcePreviewAudio" style="padding:2px 8px;margin-left:4px;font-size:10.5px;">🔊 이 탭에서 소리 켜기</button>' : ''}
  `;
  $('btnForcePreviewAudio')?.addEventListener('click', () => {
    setForcePreviewAudio(true);
    sfx.unlock();
    sfx.play('ui', 0.55, 1.0, 20);
    bgm.kick();
    showToast('🔊 이 탭 사운드 해제 완료! (칼소리·BGM 즉시 재생)', 'good');
    renderSettingsTelemetry();
  });
}

$('divBarWrap')?.addEventListener('click', () => {
  sfx.unlock();
  const res = stokeForgeHearthWithGold(S);
  if (!res.ok) {
    if (res.reason === 'low_lv') { showToast('🔨 +5강부터 골드로 화로 급속 가열(+6%p)을 사용할 수 있습니다!'); return; }
    if (res.reason === 'already_max') {
      sfx.play('ui', 0.45, 1.05, 40);
      renderForgeToolsModal();
      $('modalForgeTools')?.classList.add('open');
      return;
    }
    sfx.play('fail', 0.45, 0.9, 50);
    showToast(`🪙 화로 가열 골드 부족! (${fmtNum(res.need)}G 필요)`);
    return;
  }
  saveState(S);
  sfx.play('pure', 0.72, 1.08, 40);
  const fwNow = getForgeWeapon(S);
  showToast(`🔥 명장 화로 급속 가열 완료! 성공률 +6%p${(fwNow?.lv || 0) >= 10 ? ' · 신들림 +2' : ''}!`);
  refreshAllUI();
});
$('forgeOddsRow')?.addEventListener('click', () => { sfx.unlock(); sfx.play('ui', 0.44, 1.04, 40); openRatesModal('enhance'); });
$('btnOpenRates')?.addEventListener('click', () => { sfx.play('ui', 0.44, 1.04, 40); $('modalSettings').classList.remove('open'); openRatesModal('enhance'); });
$('btnNoticeOpenRates')?.addEventListener('click', () => { sfx.play('ui', 0.44, 1.04, 40); $('modalNotice').classList.remove('open'); openRatesModal('enhance'); });
$('btnCloseRates')?.addEventListener('click', () => $('modalRates')?.classList.remove('open'));
$('btnCloseRatesX')?.addEventListener('click', () => $('modalRates')?.classList.remove('open'));
$('modalRates')?.addEventListener('click', (e) => { if (e.target === $('modalRates')) $('modalRates').classList.remove('open'); });
$('tabRatesEnhance')?.addEventListener('click', () => { ratesModalTab = 'enhance'; renderRatesModal(); });
$('tabRatesSalvage')?.addEventListener('click', () => { ratesModalTab = 'salvage'; renderRatesModal(); });
$('tabRatesDispatch')?.addEventListener('click', () => { ratesModalTab = 'dispatch'; renderRatesModal(); });

$('btnOpenNotice')?.addEventListener('click', () => { sfx.play('ui', 0.44, 1.04, 40); $('modalSettings').classList.remove('open'); openNoticeModal(); });
$('btnCloseNotice')?.addEventListener('click', () => $('modalNotice')?.classList.remove('open'));
$('btnCloseNoticeX')?.addEventListener('click', () => $('modalNotice')?.classList.remove('open'));
$('modalNotice')?.addEventListener('click', (e) => { if (e.target === $('modalNotice')) $('modalNotice').classList.remove('open'); });

let _couponBusy = false;
async function handleRedeemCoupon() {
  if (_couponBusy) return;
  const inp = $('inpCouponCode');
  const msgEl = $('couponResultMsg');
  const btn = $('btnRedeemCoupon');
  const raw = (inp?.value || '').trim().toUpperCase();
  if (raw.length < 3) {
    sfx.play('fail', 0.45, 0.9, 40);
    if (msgEl) { msgEl.style.color = '#fda4af'; msgEl.textContent = '⚠️ 쿠폰 코드를 3자 이상 입력해 주세요.'; }
    return;
  }
  if (Array.isArray(S.claimedCoupons) && S.claimedCoupons.includes(raw)) {
    sfx.play('fail', 0.45, 0.9, 40);
    if (msgEl) { msgEl.style.color = '#fdba74'; msgEl.textContent = `ℹ️ 이미 수령한 쿠폰입니다 (${raw}).`; }
    showToast('ℹ️ 이미 수령한 쿠폰입니다!');
    return;
  }
  _couponBusy = true;
  if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }
  if (msgEl) { msgEl.style.color = '#94a3b8'; msgEl.textContent = '☁️ 서울 서버에서 쿠폰을 확인하는 중…'; }
  try {
    const res = await redeemCouponCode(raw);
    if (!res || !res.ok) {
      const reasonMap = {
        offline: '🌐 온라인 서버 연결을 ON으로 켜야 쿠폰을 수령할 수 있습니다.',
        not_authenticated: '🌐 서버 세션 연결 중입니다. 잠시 후 다시 눌러주세요.',
        invalid_code: '⚠️ 쿠폰 코드 형식이 올바르지 않습니다.',
        not_found: '❌ 존재하지 않는 쿠폰 코드입니다. 오타를 확인해 주세요.',
        inactive: '⛔ 현재 비활성화된 쿠폰입니다.',
        expired: '⏰ 사용 기간이 만료된 쿠폰입니다.',
        sold_out: '😢 선착순 수량이 모두 소진된 쿠폰입니다.',
        already_claimed: 'ℹ️ 이미 이 계정으로 수령한 쿠폰입니다!',
      };
      const txt = reasonMap[res?.reason] || `⚠️ 쿠폰 확인 실패 (${res?.reason || '네트워크 오류'})`;
      sfx.play('fail', 0.48, 0.88, 40);
      if (msgEl) { msgEl.style.color = '#fda4af'; msgEl.textContent = txt; }
      showToast(txt);
      return;
    }
    const applied = applyCouponReward(S, res.code || raw, res.title, res.reward);
    if (!applied.ok) {
      if (msgEl) { msgEl.style.color = '#fdba74'; msgEl.textContent = 'ℹ️ 이미 수령한 쿠폰입니다.'; }
      return;
    }
    saveState(S);
    const rew = res.reward || {};
    const parts = [];
    if (rew.gold) parts.push(`🪙+${fmtNum(rew.gold)}G`);
    if (rew.stones) parts.push(`🪨+${rew.stones}`);
    if (rew.elixirs) parts.push(`🧿+${rew.elixirs}장`);
    if (rew.tickets) parts.push(`✦다이아+${rew.tickets}개`);
    if (rew.scrolls) parts.push(`📜+${rew.scrolls}권`);
    if (rew.charmShards) parts.push(`💠+${rew.charmShards}`);
    if (rew.dungeonKeys) parts.push(`🗝️+${rew.dungeonKeys}`);
    const summary = parts.join(' · ') || '보상 지급 완료!';
    if (inp) inp.value = '';
    if (msgEl) { msgEl.style.color = '#5eead4'; msgEl.textContent = `✅ [${res.title || raw}] 수령 완료! (${summary})`; }
    sfx.play('jackpot', 0.80, 1.02, 40);
    showToast(`🎁 [${res.title || raw}] ${summary}`);
    syncAvatarSnapshot(S, getEquippedWeapon(S), true);
    renderSettingsTelemetry();
    refreshAllUI();
  } finally {
    _couponBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = '🎁 받기'; }
  }
}
// =========================================================================
// v10.0.0 📸 JOSEON ROYAL DECREE SHARE CARD · 🗺️ SEASON 2 REBOOT · 🤝 REFERRAL
// =========================================================================
let _activeSharePayload = null;
function openShareCardModal(payload = null) {
  const eqW = getEquippedWeapon(S);
  const cls = WEAPON_CLASSES[payload?.cls] ? payload.cls : (eqW?.cls || 'hwando');
  const per = HERO_PERSONA[cls] || HERO_PERSONA.hwando;
  const p = payload || {
    kind: 'enhance',
    cls,
    lv: eqW?.lv || 0,
    weaponName: getWeaponDisplayName(eqW || { cls, lv: 0 }),
    seal: '大吉',
    headline: `🔥 ${getWeaponDisplayName(eqW || { cls, lv: 0 })}`,
    subline: `${S.avatarName || '기사단장'} · ${per.name} · 사냥 ${S.bestFloor || 0}F`,
    shareText: `🔥 [모루의 탑: 성검 강화] ${S.avatarName || '기사단장'}님 ${getWeaponDisplayName(eqW || { cls, lv: 0 })} 달성! 동지 코드: ${S.myRefCode || ''}`,
  };
  _activeSharePayload = p;
  if ($('shareCardTitle')) $('shareCardTitle').textContent = `📸 왕국 전적카드 인증 · ${p.seal || '大吉'}`;
  $('modalShareCard')?.classList.add('open');

  const canvas = $('shareCardCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const drawCard = (heroImg = null) => {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // Joseon Ebony Lacquer & Warm Gold Border
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1c1410');
    bg.addColorStop(0.5, '#110c0a');
    bg.addColorStop(1, '#1f150f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle crimson radial aura behind emblem
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.42, 30, W * 0.5, H * 0.42, 300);
    rg.addColorStop(0, p.kind === 'shatter' ? 'rgba(201,56,43,0.34)' : 'rgba(230,180,80,0.28)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // Double brass frame
    ctx.strokeStyle = '#e6b450';
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.strokeStyle = 'rgba(230,180,80,0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    // Top Header
    ctx.fillStyle = '#e6b450';
    ctx.font = 'bold 26px "Gowun Batang", serif';
    ctx.textAlign = 'center';
    ctx.fillText('포켓 나이츠 : 성검의 탑 · 시즌 2 아르카디아 왕국', W / 2, 86);

    ctx.fillStyle = 'rgba(230,180,80,0.5)';
    ctx.fillRect(110, 104, W - 220, 2);

    // Hero Portrait Circle
    const cx = W / 2, cy = 325, rad = 148;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#18110d';
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
      ctx.drawImage(heroImg, cx - rad, cy - rad, rad * 2, rad * 2);
    }
    ctx.restore();
    ctx.strokeStyle = p.kind === 'shatter' ? '#fb7185' : '#fde047';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Joseon Red Seal Stamp (낙관)
    const sx = W - 134, sy = 156;
    ctx.fillStyle = 'rgba(185,36,28,0.92)';
    ctx.fillRect(sx, sy, 76, 76);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx + 5, sy + 5, 66, 66);
    ctx.fillStyle = '#fffaf0';
    ctx.font = 'bold 30px "Gowun Batang", serif';
    ctx.fillText(p.seal || '大吉', sx + 38, sy + 49);

    // Headline & Subline
    ctx.fillStyle = p.kind === 'shatter' ? '#fda4af' : '#fef08a';
    ctx.font = '900 40px "Noto Sans KR", sans-serif';
    ctx.fillText(p.headline || '', W / 2, 548);

    ctx.fillStyle = '#f7e4b4';
    ctx.font = '700 24px "Noto Sans KR", sans-serif';
    ctx.fillText(p.weaponName || '', W / 2, 598);

    ctx.fillStyle = '#d6c8b4';
    ctx.font = '600 21px "Noto Sans KR", sans-serif';
    ctx.fillText(p.subline || '', W / 2, 646);

    // Stats & Referral Footer Box
    ctx.fillStyle = 'rgba(25,18,14,0.88)';
    ctx.fillRect(64, 692, W - 128, 124);
    ctx.strokeStyle = 'rgba(230,180,80,0.48)';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 692, W - 128, 124);

    ctx.fillStyle = '#fde68a';
    ctx.font = '800 22px "Noto Sans KR", sans-serif';
    ctx.fillText(`🤝 동지 초대 코드: ${S.myRefCode || 'DAL-0000'}  (입력 시 🧿수호석+1 · 📜스킬북+3)`, W / 2, 742);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px "Noto Sans KR", sans-serif';
    ctx.fillText('원스토어 「포켓 나이츠 : 성검의 탑」 100% 무료 · 쿠폰 PALDO2026', W / 2, 786);

    ctx.restore();
  };

  drawCard(null);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => drawCard(img);
  img.src = `./art/portraits/cls_${cls}.png?v=9250`;
}

$('btnDuelShareCard')?.addEventListener('click', () => {
  sfx.play('ui', 0.5, 1.06, 40);
  openShareCardModal(_lastSharePayload);
});
$('btnCloseShareCard')?.addEventListener('click', () => $('modalShareCard')?.classList.remove('open'));
$('modalShareCard')?.addEventListener('click', (e) => { if (e.target === $('modalShareCard')) $('modalShareCard').classList.remove('open'); });
$('btnDownloadShareCard')?.addEventListener('click', () => {
  const canvas = $('shareCardCanvas');
  if (!canvas) return;
  try {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `dalbit_paldo_${Date.now()}.png`;
    a.click();
    sfx.play('ok', 0.65, 1.08, 40);
    showToast('💾 왕국 전적카드 인증 이미지 저장 완료! 단톡방·커뮤니티에 자랑해 보세요!');
  } catch {
    showToast('⚠️ 이미지 저장을 지원하지 않는 환경입니다. 화면을 캡처해 공유해 주세요!');
  }
});
$('btnCopyShareText')?.addEventListener('click', async () => {
  const txt = `${_activeSharePayload?.shareText || '🔥 [모루의 탑: 성검 강화] 아르카디아 원정대 같이 해요!'}\n🤝 동지 코드: ${S.myRefCode || ''} (입력 시 🧿수호석+1 · 📜스킬북+3) · 🎁 쿠폰: PALDO2026`;
  try {
    await navigator.clipboard.writeText(txt);
    sfx.play('ok', 0.65, 1.08, 40);
    showToast('📋 자랑 문구 복사 완료! 카톡방에 바로 붙여넣으세요!');
  } catch {
    showToast('📋 복사 실패: 직접 문구를 복사해 주세요!');
  }
});

function openSeason2RebootModal() {
  const body = $('s2RebootBody');
  const btn = $('btnClaimS2RebootGift');
  if (!body) return;
  const isVet = !!(S.season1Record?.wasVeteran || S.pioneerTier === 'pioneer_s1');
  const totalTickets = SEASON2_REBOOT_REWARD.allTickets + (isVet ? SEASON2_REBOOT_REWARD.veteranBonusTickets : 0);
  const vetCard = isVet
    ? `<div style="padding:7px 9px;border-radius:6px;background:rgba(180,83,9,0.28);border:1px solid #fde047;font-size:11px;color:#fef08a;line-height:1.45;">
        🏅 <b>시즌 1 개척자 기록 확인!</b> (${S.season1Record?.nick || S.avatarName}${S.season1Record?.maxLv ? ` · 최고 +${S.season1Record.maxLv}강` : ''}${S.season1Record?.bestFloor ? ` · ${S.season1Record.bestFloor}F` : ''})<br/>
        기존 1기 영웅은 <b>명예의 전당</b>에 영구 박제되었으며, 감사 보너스 <b>다이아 +${SEASON2_REBOOT_REWARD.veteranBonusTickets}개</b>가 추가 지급됩니다!
      </div>`
    : '';
  const s2Summary = '아르카디아 왕국 10대 마탑과 정식 시즌 1 출정을 환영합니다! 고속 체험용 다이아와 강화 지원품을 지금 바로 수령하세요.';
  const hiHtml = [
    { ico: '🔨', title: '짜릿한 깡강화 & 망치 연단 성장', desc: '+1강마다 화력이 폭증! 실패·파괴가 쌓여도 망치 연단과 기운이 영구 누적됩니다.' },
    { ico: '🗺️', title: '1막 아르카디아 왕국 → 2막 동해 드래곤 대륙 200층 원정', desc: '제주 한라에서 한양 천명옥좌(100F), 그리고 바다 너머 동해 드래곤 대륙까지 돌파하세요!' },
    { ico: '⚔️', title: '1:1 탑 점령 & 랭커전', desc: '10층마다 왕좌를 점령하면 시간당 금화·스킬북·수호석 조각이 자동 수급됩니다!' },
  ].map(h => `
    <div style="display:flex;gap:7px;align-items:flex-start;padding:6px 8px;border-radius:5px;background:rgba(14,10,9,0.78);border:1px solid rgba(184,139,74,0.28);">
      <span style="font-size:16px;line-height:1.2;flex-shrink:0;">${h.ico}</span>
      <div style="font-size:10.5px;line-height:1.38;color:#e2d6c4;">
        <b style="color:#fef08a;display:block;margin-bottom:1px;">${h.title}</b>
        ${h.desc}
      </div>
    </div>
  `).join('');

  body.innerHTML = `
    <div style="font-size:11.5px;color:#f7e4b4;line-height:1.48;">
      ${s2Summary}
    </div>
    ${vetCard}
    <div class="s2-gift-box">
      <div class="s2-gift-item">${CREST_SM} <span>다이아 <b>+${totalTickets}개</b></span></div>
      <div class="s2-gift-item">📜 <span>스킬북 <b>+${SEASON2_REBOOT_REWARD.allScrolls}권</b></span></div>
      <div class="s2-gift-item">🧿 <span>파괴방지 수호석 <b>+${SEASON2_REBOOT_REWARD.allElixirs}장</b></span></div>
      <div class="s2-gift-item">🪨 <span>강화석 <b>+${SEASON2_REBOOT_REWARD.allStones}개</b></span></div>
    </div>
    <div style="font-size:10px;color:#86efac;text-align:center;font-weight:800;">
      💡 다이아로 ✨광고 영구 제거(4개) + 🏯등반 패스(7개) 즉시 체험 · 🎁 카톡 쿠폰 <b>${SEASON2_REBOOT_REWARD.couponCode}</b>!
    </div>
    <div style="display:flex;flex-direction:column;gap:5px;">${hiHtml}</div>
  `;
  if (btn) {
    btn.textContent = S.season2GiftClaimed
      ? '✅ 시즌 2 지원금 수령 완료 · 출정하기!'
      : `🎁 다이아 ${totalTickets}개 받고 아르카디아 왕국 출정!`;
  }
  $('modalSeason2Reboot')?.classList.add('open');
}

$('btnClaimS2RebootGift')?.addEventListener('click', () => {
  sfx.unlock();
  const res = claimSeason2RebootGift(S);
  S.lastSeenNoticeVer = MAJOR_UPDATE_ALERT.ver;
  saveState(S);
  $('modalSeason2Reboot')?.classList.remove('open');
  if (res.ok) {
    sfx.play('jackpot', 0.85, 1.12, 50);
    showToast(`🎁 시즌 2 개막 선물 수령! 🪙다이아 +${res.tickets}개 · 📜+${res.scrolls} · 🧿+${res.elixirs} · 🪨+${res.stones}!`);
  }
  refreshAllUI();
});
$('btnCloseS2ModalX')?.addEventListener('click', () => {
  S.season2NoticeSeen = true;
  S.lastSeenNoticeVer = MAJOR_UPDATE_ALERT.ver;
  saveState(S);
  $('modalSeason2Reboot')?.classList.remove('open');
});

$('btnCopyMyRefCode')?.addEventListener('click', async () => {
  const code = S.myRefCode || 'DAL-0000';
  const inviteTxt = `🔥 [포켓 나이츠 : 성검의 탑] 시즌 2 「아르카디아 원정대」 오픈!\n전원 다이아 12개 무료 지원 + 쿠폰 PALDO2026!\n🤝 설정 → 동지 코드 [${code}] 입력하면 🧿수호석+1 · 📜스킬북+3 · 🪨30 즉시 지급!`;
  try {
    await navigator.clipboard.writeText(inviteTxt);
    sfx.play('ok', 0.62, 1.08, 40);
    showToast(`📋 내 동지 코드(${code}) 초대 문구 복사 완료!`);
  } catch {
    showToast(`📋 내 동지 코드: ${code} (직접 복사해 친구에게 보내세요!)`);
  }
});

let _refBusy = false;
$('btnClaimRefCode')?.addEventListener('click', async () => {
  if (_refBusy || S.referredByCode) return;
  const inp = $('inpRefCode');
  const msg = $('refResultMsg');
  const code = (inp?.value || '').trim().toUpperCase();
  if (!/^DAL-[A-Z0-9]{4,8}$/.test(code)) {
    if (msg) { msg.style.color = '#fda4af'; msg.textContent = '⚠️ 올바른 동지 코드 형식(예: DAL-7K3A)을 입력해 주세요!'; }
    return;
  }
  if (code === S.myRefCode) {
    if (msg) { msg.style.color = '#fda4af'; msg.textContent = '⚠️ 본인 코드는 입력할 수 없습니다!'; }
    return;
  }
  _refBusy = true;
  if (msg) { msg.style.color = '#fde68a'; msg.textContent = '⏳ 서울 서버 확인 중...'; }
  try {
    const res = await claimReferralCodeOnServer(code);
    if (!res?.ok) {
      const errMap = {
        offline: '오프라인 모드에서는 등록할 수 없습니다.',
        not_found: '존재하지 않는 동지 코드입니다. 철자를 확인해 주세요.',
        self_referral: '본인 코드는 등록할 수 없습니다.',
        already_referred: '이미 동지 코드를 등록한 계정입니다.',
        inviter_full: '해당 동지의 초대 한도(10명)가 가득 찼습니다.',
      };
      if (msg) { msg.style.color = '#fda4af'; msg.textContent = `❌ ${errMap[res?.reason] || '동지 코드 등록 실패'}`; }
      return;
    }
    S.referredByCode = code;
    S.elixirs = (S.elixirs || 0) + REFERRAL_REWARDS.inviteeElixirs;
    S.scrolls = (S.scrolls || 0) + REFERRAL_REWARDS.inviteeScrolls;
    S.stones = (S.stones || 0) + REFERRAL_REWARDS.inviteeStones;
    saveState(S);
    sfx.play('jackpot', 0.8, 1.1, 50);
    if (msg) { msg.style.color = '#86efac'; msg.textContent = `🎉 [${res.inviter_nick || '동지'}] 연결 완료! 🧿수호석+1 · 📜스킬북+3 · 🪨30 지급!`; }
    showToast(`🤝 동지 등록 완료! 🧿수호석+1 · 📜스킬북+3 · 🪨강화석+30 지급!`);
    refreshAllUI();
    renderSettingsReferral();
  } finally {
    _refBusy = false;
  }
});

$('btnRedeemCoupon')?.addEventListener('click', handleRedeemCoupon);
$('inpCouponCode')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleRedeemCoupon(); });

$('btnExportSaveCode')?.addEventListener('click', async () => {
  const code = exportSaveCode(S);
  const inp = $('inpSaveCode');
  if (inp) { inp.value = code; inp.select(); }
  try { await navigator.clipboard?.writeText(code); } catch { /* clipboard optional */ }
  sfx.play('ui', 0.48, 1.08, 40);
  showToast('📋 세이브 코드(MF83:) 생성 & 복사 완료! 안전한 곳에 보관하세요.');
});

$('btnImportSaveCode')?.addEventListener('click', () => {
  const raw = $('inpSaveCode')?.value || '';
  const dec = decodeSaveCode(raw);
  if (!dec.ok) {
    sfx.play('fail', 0.48, 0.88, 40);
    showToast(`⚠️ 잘못된 세이브 코드입니다! (${dec.reason === 'checksum_mismatch' ? '체크섬 불일치' : 'MF83: 형식 확인'})`);
    return;
  }
  const applied = applyRestoredState(S, dec.payload);
  if (!applied.ok) { showToast('⚠️ 세이브 복원에 실패했습니다.'); return; }
  sfx.play('clear', 0.72, 1.06, 40);
  showToast(`📥 세이브 코드 복원 완료! (무기 ${applied.weaponCount}자루 · ${S.avatarName})`);
  renderSettingsTelemetry();
  refreshAllUI();
});

function applyCloudRestoreToLiveGame(cloudRes, toastMsg = null) {
  if (!cloudRes?.ok || !cloudRes.backup) return { ok: false, weaponCount: 0 };
  const applied = applyRestoredState(S, cloudRes.backup);
  if (!applied.ok) return applied;
  if (cloudRes.pioneerTier && cloudRes.pioneerTier !== 'none') S.pioneerTier = cloudRes.pioneerTier;
  saveState(S, true);
  if (S.pickedStarter) $('modalStarter')?.classList.remove('open');
  if (S.season2GiftClaimed) $('modalSeason2Reboot')?.classList.remove('open');
  selectedDungeonStage.scrolls = 0;
  selectedDungeonStage.charm = 0;
  selectedDungeonStage.gold = 0;
  sfx.setConfig(S.cfg);
  bgm.setEnabled(S.cfg?.bgmOn !== false);
  forge.useElixir = !!S.useElixir;
  if (activeView === 'tower' && tower.active) {
    const fl = Math.max(1, Math.min(MAX_V1_FLOOR, S.selectedFloor || getDefaultHuntFloor(S.bestFloor)));
    tower.startExpedition(fl);
  }
  renderSettingsTelemetry();
  refreshAllUI();
  if (toastMsg) showToast(toastMsg);
  return applied;
}

$('btnRestoreCloud')?.addEventListener('click', async () => {
  sfx.unlock();
  const res = await fetchCloudBackup();
  if (!res.ok) {
    sfx.play('fail', 0.48, 0.9, 40);
    showToast(`⚠️ 클라우드 백업을 찾지 못했습니다 (${res.reason === 'no_backup' ? '먼저 ☁️ 백업을 실행해 주세요' : res.reason})`);
    return;
  }
  const applied = applyCloudRestoreToLiveGame(res);
  sfx.play('clear', 0.72, 1.06, 40);
  showToast(`☁️ 클라우드 복구 완료! (무기 ${applied.weaponCount}자루 · ${S.avatarName})`);
});

$('btnSettings').onclick = () => {
  renderSettingsTelemetry();
  $('modalSettings').classList.add('open');
};
$('btnPreviewOnboard').onclick = () => {
  sfx.unlock();
  sfx.play('ui', 0.45, 1.05, 40);
  $('modalSettings').classList.remove('open');
  openQuickGuide(false);
};
$('btnSaveAvatarName').onclick = () => {
  const v = ($('inpAvatarName').value || '').trim().slice(0, 12);
  if (!v) return;
  S.avatarName = v; saveState(S); sfx.play('ui', 0.45, 1.05, 40);
  syncAvatarSnapshot(S, getEquippedWeapon(S), true);
  showToast(`👤 기사 호칭 변경: ${v}!`);
  refreshAllUI();
};
let _skipSaveOnUnload = false;
try {
  if (location.search && /[?&](fresh|deleted)=/.test(location.search)) {
    history.replaceState(null, '', location.pathname);
  }
} catch { /* ignore */ }
$('btnHardResetNew')?.addEventListener('click', () => {
  sfx.unlock();
  sfx.play('ui', 0.45, 0.92, 40);
  $('modalFreshStart')?.classList.add('open');
});
$('btnCancelFreshStart')?.addEventListener('click', () => {
  $('modalFreshStart')?.classList.remove('open');
});
$('modalFreshStart')?.addEventListener('click', (e) => {
  if (e.target === $('modalFreshStart')) $('modalFreshStart').classList.remove('open');
});
$('btnConfirmFreshStart')?.addEventListener('click', () => {
  const btn = $('btnConfirmFreshStart');
  if (btn) { btn.disabled = true; btn.textContent = '초기화 중…'; }
  _skipSaveOnUnload = true;
  clearAuthSessionForFreshStart();
  clearLocalSave();
  const baseUrl = `${location.origin}${location.pathname}`;
  location.replace(`${baseUrl}?fresh=${Date.now()}`);
});

// v9.18.0: In-Game Server Account Deletion (ONE Store & Korean PIPA Compliance)
let _deleteAccBusy = false;
function openDeleteAccountModal() {
  const modal = $('modalDeleteAccount');
  const inp = $('inpDeleteConfirm');
  const btn = $('btnConfirmDeleteAccount');
  const msg = $('deleteAccMsg');
  if (inp) inp.value = '';
  if (btn) { btn.disabled = true; btn.textContent = '🗑️ 영구 탈퇴 실행'; }
  if (msg) { msg.style.color = '#fda4af'; msg.textContent = ''; }
  modal?.classList.add('open');
  setTimeout(() => inp?.focus(), 60);
}
$('btnOpenDeleteAccount')?.addEventListener('click', () => {
  sfx.unlock();
  sfx.play('ui', 0.45, 0.88, 40);
  openDeleteAccountModal();
});
$('inpDeleteConfirm')?.addEventListener('input', (e) => {
  const btn = $('btnConfirmDeleteAccount');
  if (btn) btn.disabled = ((e.target.value || '').trim() !== '탈퇴') || _deleteAccBusy;
});
$('btnCancelDeleteAccount')?.addEventListener('click', () => {
  if (_deleteAccBusy) return;
  $('modalDeleteAccount')?.classList.remove('open');
});
$('modalDeleteAccount')?.addEventListener('click', (e) => {
  if (_deleteAccBusy) return;
  if (e.target === $('modalDeleteAccount')) $('modalDeleteAccount').classList.remove('open');
});
$('btnConfirmDeleteAccount')?.addEventListener('click', async () => {
  if (_deleteAccBusy) return;
  const inp = $('inpDeleteConfirm');
  const btn = $('btnConfirmDeleteAccount');
  const msg = $('deleteAccMsg');
  if ((inp?.value || '').trim() !== '탈퇴') {
    if (msg) { msg.style.color = '#fda4af'; msg.textContent = '⚠️ 확인 문구 "탈퇴"를 정확히 입력해 주세요.'; }
    return;
  }
  _deleteAccBusy = true;
  if (btn) { btn.disabled = true; btn.textContent = '서버 데이터 삭제 중…'; }
  if (msg) { msg.style.color = '#fde68a'; msg.textContent = '☁️ 서울 서버 계정·랭킹·왕좌 기록을 영구 파기하는 중…'; }
  try {
    const res = await deleteMyAccountOnServer();
    if (!res?.ok) {
      if (msg) { msg.style.color = '#fda4af'; msg.textContent = `❌ 서버 탈퇴 처리 실패 (${res?.reason || '네트워크 오류'}). 잠시 후 다시 시도하거나 kane001@gmail.com 으로 문의해 주세요.`; }
      _deleteAccBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '🗑️ 영구 탈퇴 실행'; }
      return;
    }
    _skipSaveOnUnload = true;
    clearAuthSessionForFreshStart();
    clearLocalSave();
    const baseUrl = `${location.origin}${location.pathname}`;
    location.replace(`${baseUrl}?deleted=${Date.now()}`);
  } catch (err) {
    if (msg) { msg.style.color = '#fda4af'; msg.textContent = `❌ 탈퇴 중 오류가 발생했습니다: ${err?.message || '알 수 없는 오류'}`; }
    _deleteAccBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = '🗑️ 영구 탈퇴 실행'; }
  }
});

// v9.18.0: Android Hardware Back Button Guard (Capacitor App Plugin)
let _lastBackPressAt = 0;
try {
  const capApp = window.Capacitor?.Plugins?.App;
  if (capApp?.addListener) {
    capApp.addListener('backButton', () => {
      const openOverlays = Array.from(document.querySelectorAll('.overlay.open'));
      if (openOverlays.length > 0) {
        openOverlays.sort((a, b) => (parseInt(getComputedStyle(b).zIndex, 10) || 0) - (parseInt(getComputedStyle(a).zIndex, 10) || 0));
        const top = openOverlays[0];
        if (top.id === 'modalStarter' && !S.pickedStarter) return;
        if (top.id === 'modalAdPreview' && adPreviewRunning) return;
        top.classList.remove('open');
        return;
      }
      if (activeView !== 'forge') {
        switchView('forge');
        return;
      }
      const now = Date.now();
      if (now - _lastBackPressAt < 2000) {
        saveState(S);
        capApp.exitApp?.();
      } else {
        _lastBackPressAt = now;
        showToast('뒤로가기를 한 번 더 누르면 게임을 종료합니다.');
      }
    });
  }
} catch { /* non-Capacitor browser */ }
$('btnHudCrest')?.addEventListener('click', () => {
  sfx.unlock(); sfx.play('ui', 0.50, 1.06, 40);
  activeBagSubtab = 'crest';
  switchView('bag');
  if ($('bagBody')) $('bagBody').scrollTop = 0;
});
$('btnCloseSettings').onclick = () => $('modalSettings').classList.remove('open');
$('togSfx').onclick = () => { S.cfg.sfxOn = !S.cfg.sfxOn; sfx.setConfig(S.cfg); saveState(S); refreshAllUI(); };
$('togBgm')?.addEventListener('click', () => { sfx.unlock(); S.cfg.bgmOn = S.cfg.bgmOn === false; bgm.setEnabled(S.cfg.bgmOn); saveState(S); refreshAllUI(); });
$('togShake').onclick = () => { S.cfg.shake = !S.cfg.shake; saveState(S); refreshAllUI(); };
$('togTurbo').onclick = () => { S.cfg.turbo = (S.cfg.turbo || 1) >= 2 ? 1 : 2; sfx.setConfig(S.cfg); saveState(S); refreshAllUI(); };
$('togAutoClimb')?.addEventListener('click', () => {
  S.cfg.autoClimb = (S.cfg.autoClimb === false);
  if (S.cfg.autoClimb) { S.autoClimbWallFloor = 0; S.lastBgClimbAt = Date.now(); }
  saveState(S);
  showToast(S.cfg.autoClimb ? '🔁 사냥 자동 등반 ON (다른 탭 작업 중에도 자동 돌파!)' : '✋ 사냥 자동 등반 OFF (수동 모드)');
  refreshAllUI();
});
$('togMpMode').onclick = async () => {
  const cur = getMpStatus().mode;
  const next = cur === 'online' ? 'offline' : 'online';
  await setMultiplayerMode(next, S, getEquippedWeapon(S), () => {
    refreshAllUI();
    if ($('modalSettings').classList.contains('open')) renderSettingsTelemetry();
  });
  showToast(next === 'online' ? '☁️ 서울 게임 서버 실시간 연결 ON!' : '📡 오프라인 연습 모드 전환!');
  renderSettingsTelemetry();
  refreshAllUI();
};
$('btnSyncNow').onclick = async () => {
  sfx.unlock();
  let pulled = false;
  if (getMpStatus().mode !== 'online') {
    await setMultiplayerMode('online', S, getEquippedWeapon(S), () => refreshAllUI());
  } else {
    const pullRes = await pullCloudIfNewer(S, { force: true });
    pulled = !!pullRes.pulled;
    if (!pulled) {
      await syncAvatarSnapshot(S, getEquippedWeapon(S), true);
    }
    await refreshLiveWorld(S);
  }
  renderSettingsTelemetry();
  refreshAllUI();
  if (!pulled) {
    showToast(getMpStatus().connected ? '☁️ 서울 서버 동기화 완료!' : '⚠️ 오프라인 상태 — 로컬 저장 유지');
  }
};

let lastTs = 0;
function loop(ts) {
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;
  try {
    if (activeView === 'forge') forge.update(dt, ts);
    else if (activeView === 'duel' && duel.active) duel.update(dt, ts);
    else if (activeView === 'tower') tower.update(dt, ts);
  } catch (err) {
    console.error('[loop]', err);
  }
  requestAnimationFrame(loop);
}

window.addEventListener('resize', () => { forge.resize(); duel.resize(); tower.resize(); });
document.addEventListener('visibilitychange', () => {
  if (_skipSaveOnUnload) return;
  if (!document.hidden) {
    const passiveChanged = settleOfflinePassiveOnReturn();
    const climbChanged = tickBackgroundAutoClimb(Date.now());
    if (passiveChanged || climbChanged) refreshAllUI();
    if (getAuthAccountInfo().isLinked && getMpStatus().connected) {
      pullCloudIfNewer(S).catch(() => {});
    }
  } else {
    saveState(S, !S.pickedStarter);
  }
});
window.addEventListener('pagehide', () => { if (!_skipSaveOnUnload) saveState(S, !S.pickedStarter); });
setInterval(() => {
  tickOnlineAutoIncome();
  tickBackgroundAutoClimb();
  if (activeView === 'tower' && activeTowerSubtab === 'dispatch') {
    const now = Date.now();
    let needsFullRender = false;
    for (const d of (S.dispatches || [])) {
      const el = document.querySelector(`[data-dtimer="${d.id}"]`);
      const rem = Math.max(0, d.endsAt - now);
      if (rem <= 0 && el) needsFullRender = true;
      else if (el) el.textContent = `⏱ ${_fmtCountdown(rem)}`;
    }
    if (needsFullRender) renderDispatchPanel();
  }
  if (activeView === 'tower' && tower.active) return;
  if (activeView === 'duel' && duel.active) return;
  updateIncomeWidgets();
}, 1000);

(async () => {
  sfx.setConfig(S.cfg);
  bgm.setEnabled(S.cfg.bgmOn !== false);
  const attr = initAttribution();
  recordEvent('session_start', { ch: window.AnvilNativeBridge?.getStore?.() || 'web', src: attr.source });
  await loadAllAssets();
  forge.resize();
  settleOfflinePassiveOnReturn();
  refreshAllUI();
  const recoveryInfo = consumeRecoveryHashFromUrl();
  if (recoveryInfo?.isRecovery) {
    openAccountModal('recovery');
  } else if (!S.pickedStarter) {
    $('modalStarter').classList.add('open');
  } else if (!S.season2GiftClaimed && !S.season2NoticeSeen) {
    openSeason2RebootModal();
  } else if (MAJOR_UPDATE_ALERT?.ver && S.lastSeenNoticeVer !== MAJOR_UPDATE_ALERT.ver) {
    openUpdateAlertModal();
  }
  setSeason2ServerCallbacks({
    onThroneStolen: ({ tower: tw, floor: fl, thiefNick }) => {
      saveState(S, true);
      showToast(`⚔️ [${thiefNick}]님이 내 ${tw === 2 ? '2탑 ' : ''}${fl}F 왕좌를 빼앗았습니다! 바로 재탈환 도전 가능!`);
      if (activeView === 'duel' && $('duelLobby')?.style.display !== 'none') renderDuelLobby();
    },
    onCloudRestore: (cloudRes) => {
      const applied = applyCloudRestoreToLiveGame(
        cloudRes,
        `☁️ 다른 기기 최신 저장본 자동 동기화 완료! (${cloudRes.backup?.avatarName || '기사단장'} · ${cloudRes.backup?.bestFloor || 0}F)`,
      );
      if (applied.ok) sfx.play('clear', 0.65, 1.05, 40);
    },
    onRefReward: ({ count, ticketShards, charmShards }) => {
      saveState(S);
      sfx.play('jackpot', 0.8, 1.12, 50);
      showToast(`🤝 초청한 동지 ${count}명 합류! ◈통보조각+${ticketShards} · 🧿조각+${charmShards} 도착!`);
      refreshAllUI();
    },
    onS1Veteran: () => {
      if (!S.season1Record) {
        S.season1Record = { wasVeteran: true, nick: S.avatarName || '기사단장', maxLv: 0, bestFloor: 0 };
      } else {
        S.season1Record.wasVeteran = true;
      }
      if (S.pioneerTier === 'none') S.pioneerTier = 'pioneer_s1';
      if (S.season2GiftClaimed && !S.season2VeteranTopupDone) {
        const top = claimSeason2RebootGift(S, true);
        if (top.ok && top.topupOnly) {
          saveState(S);
          sfx.play('jackpot', 0.82, 1.1, 50);
          showToast(`🏅 시즌 1 개척자 인증! 추가 감사 다이아 +${top.tickets}개 지급!`);
          refreshAllUI();
        }
      } else {
        saveState(S);
      }
    },
  });
  let pioneerNotified = false;
  let iapSyncedOnce = false;
  initMultiplayer(S, getEquippedWeapon(S), () => {
    refreshAllUI();
    if ($('modalSettings')?.classList.contains('open')) renderSettingsTelemetry();
    if ($('modalRank')?.classList.contains('open')) renderRankModal();
    if (activeView === 'duel' && $('duelLobby').style.display !== 'none') renderDuelLobby();
    if (!iapSyncedOnce && getMpStatus().connected) {
      iapSyncedOnce = true;
      fetchMyIapSummary().then(sum => {
        if (sum?.ok && syncIapSummaryFromServer(S, sum)) {
          saveState(S);
          refreshAllUI();
        }
      }).catch(() => {});
    }
    const pMeta = getPioneerRewardMeta(S.pioneerTier) || getPioneerRewardMeta(getMpStatus().pioneerTier);
    if (pMeta && !S.pioneerClaimed && !pioneerNotified) {
      pioneerNotified = true;
      showToast(`🎁 ${pMeta.title} 보상 도착! 우측 상단 ⚙️ → 공지에서 바로 수령하세요!`);
    }
  });
  requestAnimationFrame(loop);
})();
