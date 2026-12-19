/**
 * multiplayer.js — Phase 4 Live Seoul Supabase Adapter (`v4.3.0`, Offline-Resilient)
 *
 * - Zero-friction 1-second Anonymous Auth (`POST /auth/v1/signup` with `{}`).
 * - Connects to dedicated `v4_*` 5 tables & 8 hardened RPCs on Seoul `offline_demo_sandbox`,
 *   leaving legacy v7.7.0 22 production tables 100% untouched.
 * - Automatic offline fallback + toggleable in Settings (`#togMpMode`).
 */

import {
  TAX_THRONE_CONFIG, DUEL_RIVALS, WEAPON_CLASSES, TALISMANS, BASIC_TOME_ORDER,
  WEAPON_EXTREMES, MAX_WEAPON_MASTERY_LV, normalizeBoardForWeapon,
  calcTaxThroneAccrual, calcHuntTaxContribution,
  getValidArmor, getValidEnchant, getValidOffhand, getUnlockedRawSlots, normalizeRules,
  REFERRAL_REWARDS,
} from './balance.js?v=pk24';
import { buildCompactBackupPayload, shouldPreferCloudBackup } from './state.js?v=pk24';

export const DEFAULT_SB_URL = '';
export const DEFAULT_SB_KEY = '';

const MODE_KEY = 'pk_demo_mp_mode_v1';
const SESSION_KEY = 'pk_demo_sb_session_v1';
const LEGACY_SB_SESSION_KEY = 'pk_demo_sb_session_legacy';

// Isolated Portfolio/Skin Demo: strictly offline local sandbox (ZERO calls to live ONE Store Seoul DB!)
let _mode = 'offline';
let _session = null;

let _connected = false;
let _connecting = false;
let _lastSyncAt = 0;
let _lastError = null;
let _liveThrones = [];
let _liveRankings = [];
let _liveS1Hof = [];
let _liveInbox = null;
let _onRefRewardCb = null;
let _onS1VeteranCb = null;
let _onCloudRestoreCb = null;
let _onThroneStolenCb = null;
let _lastCloudPullAt = 0;

export function setSeason2ServerCallbacks({ onRefReward = null, onS1Veteran = null, onCloudRestore = null, onThroneStolen = null } = {}) {
  _onRefRewardCb = onRefReward;
  _onS1VeteranCb = onS1Veteran;
  _onCloudRestoreCb = onCloudRestore;
  _onThroneStolenCb = onThroneStolen;
}

export function getSeason1ArchiveHof() {
  return _liveS1Hof;
}
let _onUpdateCb = null;
let _pollTimer = null;
let _tokenTimer = null;
let _syncTimer = null;
let _authPromise = null;
let _refreshPromise = null;

export function isServiceRoleKey(key) {
  try {
    const s = String(key || '').trim();
    if (/^sb_secret_/i.test(s)) return true;
    const parts = s.split('.');
    if (parts.length !== 3) return false;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(b64));
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}

function getEndpoint() {
  const winCfg = (typeof window !== 'undefined' && window.__V4_SUPABASE__) ? window.__V4_SUPABASE__ : null;
  const url = String(winCfg?.url || DEFAULT_SB_URL).replace(/\/+$/, '');
  const key = String(winCfg?.anonKey || DEFAULT_SB_KEY).trim();
  if (!url || !key || isServiceRoleKey(key)) return null;
  return { url, key };
}

let _sessionLocked = false;

function persistSession(data) {
  if (_sessionLocked || !data || !data.access_token) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = data.expires_at ? Number(data.expires_at) : (nowSec + Number(data.expires_in || 3600));
  _session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || _session?.refresh_token || null,
    expires_at: expiresAt,
    user: data.user || _session?.user || null,
  };
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(_session)); } catch { /* ignore */ }
  return _session;
}

export function clearAuthSessionForFreshStart() {
  _sessionLocked = true;
  _session = null;
  _connected = false;
  if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
  if (_tokenTimer) { clearInterval(_tokenTimer); _tokenTimer = null; }
  if (_syncTimer) { clearTimeout(_syncTimer); _syncTimer = null; }
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LEGACY_SB_SESSION_KEY);
  } catch { /* ignore */ }
}

function clearSession() {
  _session = null;
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

async function refreshAccessToken() {
  if (_refreshPromise) return _refreshPromise;
  _refreshPromise = (async () => {
    const ep = getEndpoint();
    if (!ep || !_session?.refresh_token) return false;
    try {
      const res = await fetch(`${ep.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ep.key },
        body: JSON.stringify({ refresh_token: _session.refresh_token }),
      });
      if (!res.ok) {
        if (res.status === 400 || res.status === 401) clearSession();
        return false;
      }
      const data = await res.json();
      if (!data?.access_token) return false;
      persistSession(data);
      return true;
    } catch {
      return false;
    } finally {
      _refreshPromise = null;
    }
  })();
  return _refreshPromise;
}

async function signupAnonymous() {
  const ep = getEndpoint();
  if (!ep) return false;
  const res = await fetch(`${ep.url}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ep.key },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(`Anon auth failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  if (!data?.access_token) throw new Error('Anonymous sign-in returned no token');
  persistSession(data);
  return true;
}

export async function ensureAuthSession() {
  if (_mode !== 'online') return null;
  if (_session?.access_token && _session?.expires_at && _session.expires_at * 1000 > Date.now() + 60000) {
    return _session;
  }
  if (_authPromise) return _authPromise;
  _authPromise = (async () => {
    try {
      if (_session?.refresh_token) {
        const refreshed = await refreshAccessToken();
        if (refreshed && _session?.access_token) return _session;
      }
      await signupAnonymous();
      return _session;
    } finally {
      _authPromise = null;
    }
  })();
  return _authPromise;
}

async function callRpc(fnName, payload = {}, { requireAuth = true, retryAuth = true } = {}) {
  if (_mode !== 'online') return null;
  const ep = getEndpoint();
  if (!ep) return null;
  try {
    if (requireAuth) await ensureAuthSession();
    const token = _session?.access_token;
    if (requireAuth && !token) return null;

    const headers = { 'Content-Type': 'application/json', apikey: ep.key };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${ep.url}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload || {}),
    });
    if (res.status === 401 && requireAuth && retryAuth) {
      const ok = await refreshAccessToken();
      if (!ok) {
        clearSession();
        await ensureAuthSession();
      }
      return callRpc(fnName, payload, { requireAuth, retryAuth: false });
    }
    if (!res.ok) {
      _lastError = `${fnName}:${res.status}`;
      return null;
    }
    _connected = true;
    _lastError = null;
    return await res.json();
  } catch (err) {
    _lastError = err?.message || 'network';
    return null;
  }
}

function _extractCombatProfileFromCloud(cloud, cls) {
  if (!cloud || typeof cloud !== 'object') return null;
  const ascTier = Math.max(0, Math.min(5, Math.floor(Number(cloud.ascensionTier || 0))));
  const ascMind = typeof cloud.ascensionMind === 'string' && cloud.ascensionMind ? cloud.ascensionMind : 'mind_sword';
  const rawSb = (cloud.simbeop && typeof cloud.simbeop === 'object') ? cloud.simbeop : null;
  const sbId = rawSb?.active || null;
  const sbStar = sbId ? Math.max(1, Math.min(5, Math.floor(Number(rawSb?.stars?.[sbId] || 1)))) : null;
  const wm = cloud.weaponMasteries?.[cls] || null;
  const hyStar = wm?.hyeongStar ? Math.max(1, Math.min(5, Math.floor(Number(wm.hyeongStar)))) : null;
  const heroLv = Math.max(1, Math.min(100, Math.floor(Number(cloud.heroLv || 1))));
  const rawHs = (cloud.heroStats && typeof cloud.heroStats === 'object') ? cloud.heroStats : null;
  const heroStats = rawHs ? {
    str: Math.max(0, Math.floor(Number(rawHs.str || 0))),
    agi: Math.max(0, Math.floor(Number(rawHs.agi || 0))),
    vit: Math.max(0, Math.floor(Number(rawHs.vit || 0))),
    int: Math.max(0, Math.floor(Number(rawHs.int || 0))),
  } : null;
  const temperLv = Math.max(0, Math.min(50, Math.floor(Number(cloud.temperLv || 0))));
  return { ascensionTier: ascTier, ascensionMind: ascMind, simbeopId: sbId, simbeopStar: sbStar, hyeongStar: hyStar, heroLv, heroStats, temperLv };
}

function normalizeSnapshot(snap, fallbackRival = null, rulerCloud = null) {
  const rawW = snap?.weapon || fallbackRival?.weapon || { cls: 'hwando', lv: 1, pureStars: 0 };
  const cls = WEAPON_CLASSES[rawW.cls] ? rawW.cls : (fallbackRival?.weapon?.cls || 'hwando');
  const lv = Math.max(0, Math.min(80, Number(rawW.lv || 0)));
  const pureStars = Math.max(0, Math.min(getUnlockedRawSlots(lv), Number(rawW.pureStars || 0)));
  const armor = getValidArmor(snap?.armor || fallbackRival?.armor, cls).id;
  const enchant = getValidEnchant(snap?.enchant || fallbackRival?.enchant).id;
  const offhand = getValidOffhand(cls, snap?.offhand || fallbackRival?.offhand).id;
  const rawRules = snap?.rules || fallbackRival?.rules || {};
  const rules = normalizeRules(rawRules);
  rules.board = normalizeBoardForWeapon(rawRules.board, cls);
  const masteryLv = Math.max(1, Math.min(MAX_WEAPON_MASTERY_LV, Number(rawRules.masteryLv || fallbackRival?.masteryLv || 1)));
  const rawExt = rawRules.extremeId || fallbackRival?.extremeId || null;
  const extremeId = (rawExt && WEAPON_EXTREMES[rawExt]?.weaponCls === cls) ? rawExt : null;
  // v10.5.8 Full Defender Parity: read ascension, simbeop, hyeong, heroStats & temperLv from snapshot
  // (or fall back seamlessly to the ruler's live _cloud profile for already-saved v1.0.2 snapshots!)
  const cp = _extractCombatProfileFromCloud(rulerCloud, cls);
  const hasSnapAsc = typeof snap?.ascensionTier === 'number';
  const hasSnapHs = !!(snap?.heroStats && typeof snap.heroStats === 'object');
  const out = { weapon: { cls, lv, pureStars }, armor, enchant, offhand, rules, masteryLv, extremeId };
  if (hasSnapAsc) out.ascensionTier = Math.max(0, Math.min(5, Math.floor(snap.ascensionTier)));
  else if (cp) out.ascensionTier = cp.ascensionTier;
  if (snap?.ascensionMind) out.ascensionMind = snap.ascensionMind;
  else if (cp?.ascensionMind) out.ascensionMind = cp.ascensionMind;
  if (snap?.simbeopId) out.simbeopId = snap.simbeopId;
  else if (cp?.simbeopId) out.simbeopId = cp.simbeopId;
  if (typeof snap?.simbeopStar === 'number') out.simbeopStar = Math.max(1, Math.min(5, Math.floor(snap.simbeopStar)));
  else if (cp?.simbeopStar) out.simbeopStar = cp.simbeopStar;
  if (typeof snap?.hyeongStar === 'number') out.hyeongStar = Math.max(1, Math.min(5, Math.floor(snap.hyeongStar)));
  else if (cp?.hyeongStar) out.hyeongStar = cp.hyeongStar;
  if (typeof snap?.heroLv === 'number') out.heroLv = Math.max(1, Math.min(100, Math.floor(snap.heroLv)));
  else if (cp) out.heroLv = cp.heroLv;
  if (hasSnapHs) {
    out.heroStats = {
      str: Math.max(0, Math.floor(Number(snap.heroStats.str || 0))),
      agi: Math.max(0, Math.floor(Number(snap.heroStats.agi || 0))),
      vit: Math.max(0, Math.floor(Number(snap.heroStats.vit || 0))),
      int: Math.max(0, Math.floor(Number(snap.heroStats.int || 0))),
    };
  } else if (cp?.heroStats) {
    out.heroStats = cp.heroStats;
  }
  if (typeof snap?.temperLv === 'number') out.temperLv = Math.max(0, Math.min(50, Math.floor(snap.temperLv)));
  else if (cp) out.temperLv = cp.temperLv;
  return out;
}

function hydrateRevengeQueue(S, _invasions = []) {
  // v8.0 Legacy Cleanup: raid/revenge alerts retired
  if (S) S.revengeQueue = [];
  return;
  const existingIds = new Set(S.revengeQueue.map(x => x.liveLogId).filter(Boolean));
  let added = false;
  for (const inv of invasions) {
    if (!inv || !inv.id || existingIds.has(inv.id)) continue;
    const baseRival = DUEL_RIVALS.find(r => (r.serverSlot || r.floor) === Number(inv.floor) || r.floor === Number(inv.floor)) || DUEL_RIVALS[DUEL_RIVALS.length - 1];
    const snap = normalizeSnapshot(inv.summary?.snapshot, baseRival);
    S.revengeQueue.unshift({
      id: `live_inv_${inv.id}`,
      liveLogId: inv.id,
      floor: Number(inv.floor || 1),
      nick: String(inv.attacker_nick || '침공 도전자').slice(0, 12),
      isRevenge: true,
      ...snap,
      bountyGold: Math.round((baseRival?.bountyGold || 220) * 1.60),
      bountyStones: Math.max(2, Math.round((baseRival?.bountyStones || 1) * 1.5)),
      title: `🚨 ${inv.floor}F 실시간 침공 (복수 ×1.6!)`,
      invadedAt: inv.created_at ? new Date(inv.created_at).getTime() : Date.now(),
    });
    added = true;
  }
  if (S.revengeQueue.length > 10) S.revengeQueue = S.revengeQueue.slice(0, 10);
  if (added && _onUpdateCb) _onUpdateCb();
}

export async function refreshLiveWorld(S) {
  if (_mode !== 'online') return false;
  try {
    const [thrones, rankings, s1Hof] = await Promise.all([
      callRpc('v4_s2_get_tower_thrones', {}, { requireAuth: false }),
      callRpc('v4_s2_get_weapon_rankings', { p_cls: null }, { requireAuth: false }),
      _liveS1Hof.length ? Promise.resolve(_liveS1Hof) : callRpc('v4_s2_get_season1_hof', {}, { requireAuth: false }),
    ]);
    if (Array.isArray(thrones)) {
      _liveThrones = thrones;
      // v10.5.7 Instant Throne-Theft Detection: if another live user claimed our occupied throne,
      // vacate stale local occupation immediately so we can challenge & recapture in 1 tap!
      const myUid = _session?.user?.id || null;
      const occFl = Number(S?.occupiedZoneFloor || 0);
      const occTw = Number(S?.occupiedTower || 1);
      if (S && myUid && occFl > 0) {
        const mySlot = (occTw === 2 ? 10 : 0) + Math.floor(occFl / 10);
        const slotRow = thrones.find(t => Number(t?.floor) === mySlot);
        if (slotRow && slotRow.ruler_id && slotRow.ruler_id !== myUid) {
          S.occupiedZoneFloor = 0;
          S.occupiedSinceAt = 0;
          if (_onThroneStolenCb) {
            _onThroneStolenCb({
              tower: occTw,
              floor: occFl,
              thiefNick: String(slotRow.ruler_nick || '상대 유저').slice(0, 12),
            });
          }
        }
      }
    }
    if (Array.isArray(rankings)) _liveRankings = rankings;
    if (Array.isArray(s1Hof) && s1Hof.length) _liveS1Hof = s1Hof;
    _lastSyncAt = Date.now();
    if (_onUpdateCb) _onUpdateCb();
    return true;
  } catch {
    return false;
  }
}

export async function pullCloudIfNewer(S, { force = false } = {}) {
  if (_mode !== 'online' || !S) return { pulled: false, reason: 'offline' };
  const now = Date.now();
  if (!force && (now - _lastCloudPullAt) < 15000) return { pulled: false, reason: 'throttled' };
  _lastCloudPullAt = now;
  const cloudRes = await fetchCloudBackup();
  if (cloudRes.ok && cloudRes.backup && shouldPreferCloudBackup(S, cloudRes.backup)) {
    if (_onCloudRestoreCb) {
      await _onCloudRestoreCb(cloudRes);
    }
    return { pulled: true, cloudRes };
  }
  return { pulled: false, cloudRes };
}

export async function initMultiplayer(S, equippedWeapon, onUpdate = null) {
  _onUpdateCb = onUpdate;
  if (_mode !== 'online' || _connecting) return getMpStatus();
  _connecting = true;
  try {
    await ensureAuthSession();
    _connected = !!_session?.access_token;
    if (_connected) {
      // v10.5.6 Pull-Before-Push: check cloud backup FIRST so opening PC/second device
      // NEVER overwrites newer phone progress before pulling it!
      const pullRes = await pullCloudIfNewer(S, { force: true });
      if (!pullRes.pulled) {
        const hasServerBackup = !!pullRes.cloudRes?.ok;
        if (S?.pickedStarter || !hasServerBackup) {
          await syncAvatarSnapshot(S, equippedWeapon, true);
        }
      }
      await refreshLiveWorld(S);
      if (!_pollTimer && typeof document !== 'undefined') {
        _pollTimer = setInterval(() => {
          if (_mode === 'online' && !document.hidden) refreshLiveWorld(S);
        }, 35000);
      }
      if (!_tokenTimer) {
        _tokenTimer = setInterval(() => {
          if (_mode === 'online' && _session?.refresh_token) refreshAccessToken();
        }, 40 * 60 * 1000);
      }
    }
  } catch (err) {
    _connected = false;
    _lastError = err?.message || 'connect_fail';
  } finally {
    _connecting = false;
    if (_onUpdateCb) _onUpdateCb();
  }
  return getMpStatus();
}

export async function setMultiplayerMode(_modeReq, S, equippedWeapon, onUpdate = null) {
  _mode = 'offline';
  if (onUpdate) _onUpdateCb = onUpdate;
  _connected = false;
  if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
  if (_tokenTimer) { clearInterval(_tokenTimer); _tokenTimer = null; }
  if (_onUpdateCb) _onUpdateCb();
  return getMpStatus();
}

export function getAuthAccountInfo() {
  const user = _session?.user || null;
  const email = (user?.email && String(user.email).includes('@')) ? String(user.email).trim() : null;
  const isLinked = !!(email && user?.is_anonymous !== true);
  return {
    isLinked,
    isAnonymous: !isLinked,
    email,
    userId: user?.id || null,
  };
}

function _translateAuthError(status, rawBody, fallbackMsg) {
  let msg = '';
  let code = '';
  try {
    const j = JSON.parse(rawBody || '{}');
    msg = String(j.msg || j.error_description || j.message || j.error || '');
    code = String(j.error_code || j.code || '');
  } catch {
    msg = String(rawBody || '');
  }
  const low = `${code} ${msg}`.toLowerCase();
  if (low.includes('already') || low.includes('email_exists') || low.includes('registered')) {
    return '이미 가입된 이메일입니다. [🔑 기존 계정 로그인]을 이용해 주세요.';
  }
  if (low.includes('invalid login') || low.includes('invalid_credentials') || low.includes('invalid_grant')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (low.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않았습니다. 받은편지함의 인증 링크를 확인해 주세요.';
  }
  if (low.includes('weak_password') || low.includes('at least') || low.includes('password should be')) {
    return '비밀번호는 6자 이상으로 입력해 주세요.';
  }
  if (low.includes('same_password') || low.includes('different from the old')) {
    return '이전과 다른 새 비밀번호를 입력해 주세요.';
  }
  if (status === 429 || low.includes('rate_limit') || low.includes('too many')) {
    return '요청이 너무 빠릅니다. 1분 뒤 다시 시도해 주세요.';
  }
  if (low.includes('invalid email') || low.includes('unable to validate email')) {
    return '올바른 이메일 주소 형식으로 입력해 주세요.';
  }
  return fallbackMsg || `인증 처리 실패 (${status})`;
}

export function consumeRecoveryHashFromUrl() {
  if (typeof window === 'undefined' || !window.location?.hash) return { isRecovery: false };
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash || !rawHash.includes('access_token=')) return { isRecovery: false };
  const params = new URLSearchParams(rawHash);
  const type = params.get('type');
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const expiresIn = Number(params.get('expires_in') || 3600);
  if (type === 'recovery' && accessToken) {
    _sessionLocked = false;
    persistSession({ access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn });
    _connected = true;
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* ignore */ }
    return { isRecovery: true };
  }
  return { isRecovery: false };
}

export async function linkGuestWithEmail(rawEmail, rawPassword) {
  if (_mode !== 'online') return { ok: false, message: '🌐 온라인 서버 연결을 ON으로 켜야 이메일 연동이 가능합니다.' };
  const ep = getEndpoint();
  if (!ep) return { ok: false, message: '서버 연결 설정을 찾을 수 없습니다.' };
  const email = String(rawEmail || '').trim().toLowerCase();
  const password = String(rawPassword || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, message: '올바른 이메일 주소를 입력해 주세요. (예: name@gmail.com)' };
  }
  if (password.length < 6) {
    return { ok: false, message: '비밀번호는 6자 이상 입력해 주세요.' };
  }
  try {
    await ensureAuthSession();
    if (!_session?.access_token) return { ok: false, message: '서버 세션 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.' };
    const doPut = (tok) => fetch(`${ep.url}/auth/v1/user`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', apikey: ep.key, Authorization: `Bearer ${tok}` },
      body: JSON.stringify({ email, password }),
    });
    let res = await doPut(_session.access_token);
    if (res.status === 401) {
      const ok = await refreshAccessToken();
      if (ok && _session?.access_token) res = await doPut(_session.access_token);
    }
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      return { ok: false, message: _translateAuthError(res.status, text, '이메일 연동에 실패했습니다.') };
    }
    let userObj = null;
    try { userObj = JSON.parse(text); } catch { userObj = null; }
    if (userObj && userObj.id) {
      _session = { ..._session, user: { ...userObj, email: userObj.email || email, is_anonymous: false } };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(_session)); } catch { /* ignore */ }
    }
    // Refresh JWT immediately so access_token claims reflect the upgraded email account
    await refreshAccessToken();
    if (_session && !_session.user?.email) {
      _session.user = { ...(_session.user || {}), email, is_anonymous: false };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(_session)); } catch { /* ignore */ }
    }
    _connected = true;
    if (_onUpdateCb) _onUpdateCb();
    return { ok: true, email, userId: _session?.user?.id || null };
  } catch (err) {
    return { ok: false, message: `네트워크 오류: ${err?.message || '연결 실패'}` };
  }
}

export async function loginWithEmail(rawEmail, rawPassword) {
  if (_mode !== 'online') return { ok: false, message: '🌐 온라인 서버 연결을 ON으로 켜야 로그인할 수 있습니다.' };
  const ep = getEndpoint();
  if (!ep) return { ok: false, message: '서버 연결 설정을 찾을 수 없습니다.' };
  const email = String(rawEmail || '').trim().toLowerCase();
  const password = String(rawPassword || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, message: '올바른 이메일 주소를 입력해 주세요.' };
  }
  if (password.length < 6) {
    return { ok: false, message: '비밀번호는 6자 이상 입력해 주세요.' };
  }
  try {
    const res = await fetch(`${ep.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ep.key },
      body: JSON.stringify({ email, password }),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      return { ok: false, message: _translateAuthError(res.status, text, '로그인에 실패했습니다.') };
    }
    const data = JSON.parse(text);
    if (!data?.access_token) return { ok: false, message: '로그인 토큰을 받지 못했습니다.' };
    _sessionLocked = false;
    persistSession(data);
    _connected = true;
    _lastError = null;
    if (_onUpdateCb) _onUpdateCb();
    return { ok: true, email: data.user?.email || email, userId: data.user?.id || null };
  } catch (err) {
    return { ok: false, message: `네트워크 오류: ${err?.message || '연결 실패'}` };
  }
}

export async function sendPasswordResetEmail(rawEmail) {
  if (_mode !== 'online') return { ok: false, message: '🌐 온라인 서버 연결을 ON으로 켜야 재설정 메일을 보낼 수 있습니다.' };
  const ep = getEndpoint();
  if (!ep) return { ok: false, message: '서버 연결 설정을 찾을 수 없습니다.' };
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, message: '재설정 메일을 받을 이메일 주소를 입력해 주세요.' };
  }
  try {
    const redirectTo = (typeof window !== 'undefined' && window.location)
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;
    const res = await fetch(`${ep.url}/auth/v1/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ep.key },
      body: JSON.stringify(redirectTo ? { email, redirect_to: redirectTo } : { email }),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      return { ok: false, message: _translateAuthError(res.status, text, '재설정 메일 발송에 실패했습니다.') };
    }
    return { ok: true, email };
  } catch (err) {
    return { ok: false, message: `네트워크 오류: ${err?.message || '연결 실패'}` };
  }
}

export async function updateAccountPassword(newPassword) {
  if (_mode !== 'online') return { ok: false, message: '🌐 온라인 서버 연결을 ON으로 켜야 비밀번호를 변경할 수 있습니다.' };
  const ep = getEndpoint();
  if (!ep) return { ok: false, message: '서버 연결 설정을 찾을 수 없습니다.' };
  const password = String(newPassword || '');
  if (password.length < 6) {
    return { ok: false, message: '새 비밀번호는 6자 이상 입력해 주세요.' };
  }
  try {
    if (!_session?.access_token) await ensureAuthSession();
    if (!_session?.access_token) return { ok: false, message: '로그인 세션을 확인할 수 없습니다.' };
    const res = await fetch(`${ep.url}/auth/v1/user`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', apikey: ep.key, Authorization: `Bearer ${_session.access_token}` },
      body: JSON.stringify({ password }),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      return { ok: false, message: _translateAuthError(res.status, text, '비밀번호 변경에 실패했습니다.') };
    }
    let userObj = null;
    try { userObj = JSON.parse(text); } catch { userObj = null; }
    if (userObj && userObj.id) {
      _session = { ..._session, user: userObj };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(_session)); } catch { /* ignore */ }
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: `네트워크 오류: ${err?.message || '연결 실패'}` };
  }
}

export function getMpStatus() {
  const uid = _session?.user?.id || null;
  const acc = getAuthAccountInfo();
  const realRulers = _liveThrones.filter(t => !!t.ruler_id).length;
  const isOnline = (_mode === 'online' && _connected);
  return {
    connected: isOnline,
    mode: _mode,
    userId: uid,
    shortId: uid ? uid.slice(0, 8) : '-',
    isLinked: acc.isLinked,
    email: acc.email,
    pioneerTier: _liveInbox?.pioneer_tier || 'none',
    modeLabel: isOnline
      ? '☁️ 서울 게임 서버 실시간 연결됨'
      : (_mode === 'offline' ? '📡 오프라인 연습 모드' : '🔄 서울 서버 연결 대기/폴백 중'),
    lastSyncAt: _lastSyncAt,
    lastError: _lastError,
    liveRulersCount: realRulers,
    liveRanksCount: _liveRankings.length,
    tables: ['v4_s2_players', 'v4_s2_weapons', 'v4_s2_tower_thrones', 'v4_s2_duel_logs', 'v4_s2_referrals'],
  };
}

export function getLiveTowerRivals(occupiedTower = 0, occupiedZoneFloor = 0) {
  const myUid = _session?.user?.id || null;
  const occTw = Number(occupiedTower || 0);
  const occFl = Number(occupiedZoneFloor || 0);
  const byFloor = new Map();
  for (const t of _liveThrones) {
    if (t && t.floor) byFloor.set(Number(t.floor), t);
  }
  const cloudByUid = new Map();
  for (const rk of _liveRankings) {
    if (rk?.user_id && rk?.rules?._cloud && !cloudByUid.has(rk.user_id)) {
      cloudByUid.set(rk.user_id, rk.rules._cloud);
    }
  }
  return DUEL_RIVALS.map(base => {
    const slotKey = base.serverSlot || base.floor;
    const t = byFloor.get(slotKey);
    if (!t || !t.ruler_id) {
      return {
        ...base,
        isLiveUser: false,
        isMe: false,
        rulerId: null,
        taxVaultGold: Number(t?.tax_vault_gold || 0),
        taxContributors: Number(t?.tax_contributors || 0),
      };
    }
    const isMeRaw = !!(myUid && t.ruler_id === myUid);
    // v7.0 Single-Throne Enforcement: hide stale pre-v7.0 DB rows owned by self on other zones
    if (occFl > 0 && isMeRaw && ((base.tower || 1) !== occTw || base.floor !== occFl)) {
      return {
        ...base,
        isLiveUser: false,
        isMe: false,
        rulerId: null,
        taxVaultGold: Number(t?.tax_vault_gold || 0),
        taxContributors: Number(t?.tax_contributors || 0),
      };
    }
    const norm = normalizeSnapshot(t.snapshot, base, cloudByUid.get(t.ruler_id) || null);
    return {
      ...base,
      nick: String(t.ruler_nick || base.nick).slice(0, 12),
      ...norm,
      isLiveUser: true,
      isMe: isMeRaw,
      rulerId: t.ruler_id,
      taxVaultGold: Number(t.tax_vault_gold || 0),
      taxContributors: Number(t.tax_contributors || 0),
      title: isMeRaw
        ? `👑 내가 지배 중인 ${base.tower === 2 ? '2탑 ' : ''}${base.floor}F (${base.zoneRange || base.floor + 'F'}) 왕좌!`
        : `🌐 ${base.tower === 2 ? '2탑 ' : ''}${base.floor}F 실제 유저 · ${t.ruler_nick}`,
    };
  });
}

export function getLiveRankingsCache() {
  const myUid = _session?.user?.id || null;
  return _liveRankings.map(r => {
    const cls = WEAPON_CLASSES[r.cls] ? r.cls : 'hwando';
    const lv = Math.max(0, Math.min(80, Number(r.lv || 0)));
    const pureStars = Math.max(0, Math.min(getUnlockedRawSlots(lv), Number(r.pure_stars || 0)));
    const armor = getValidArmor(r.armor, cls).id;
    const enchant = getValidEnchant(r.enchant).id;
    const offhand = getValidOffhand(cls, r.offhand_by_cls?.[cls]).id;
    const rules = normalizeRules(r.rules);
    rules.board = normalizeBoardForWeapon(r.rules?.board, cls);
    const masteryLv = Math.max(1, Math.min(MAX_WEAPON_MASTERY_LV, Number(r.rules?.masteryLv || r.rules?._cloud?.weaponMasteries?.[cls]?.lv || 1)));
    const rawExt = r.rules?.extremeId || r.rules?._cloud?.weaponMasteries?.[cls]?.extremeId || null;
    const extremeId = (rawExt && WEAPON_EXTREMES[rawExt]?.weaponCls === cls) ? rawExt : null;
    const cp = _extractCombatProfileFromCloud(r.rules?._cloud || null, cls);
    return {
      ...r,
      cls, lv, pureStars, armor, enchant, offhand, rules, masteryLv, extremeId,
      ...(cp || {}),
      isMe: !!(myUid && r.user_id === myUid),
    };
  });
}

export function getTaxVaultSummary(S, nowMs = Date.now()) {
  const domFl = Number(S?.dominatedFloor || 0);
  const holds10 = domFl >= 10;
  const holds20 = domFl >= 20;

  if (_mode === 'online' && _connected && _liveInbox) {
    const thrones = Array.isArray(_liveInbox.thrones) ? _liveInbox.thrones : [];
    const t10 = thrones.find(t => Number(t.floor) === 10);
    const t20 = thrones.find(t => Number(t.floor) === 20);
    const g10 = Number(t10?.tax_vault_gold || 0);
    const g20 = Number(t20?.tax_vault_gold || 0);
    const c10 = Number(t10?.tax_contributors || 0);
    const c20 = Number(t20?.tax_contributors || 0);
    const esc = Number(_liveInbox.unclaimed_tax_gold || 0);
    const liveHolds10 = !!t10;
    const liveHolds20 = !!t20;
    const totalGold = g10 + g20 + esc;
    const ratePerMin = (liveHolds10 ? TAX_THRONE_CONFIG[10].baseTributePerMin : 0)
      + (liveHolds20 ? TAX_THRONE_CONFIG[20].baseTributePerMin : 0);
    return {
      holds10: liveHolds10,
      holds20: liveHolds20,
      holdsAny: liveHolds10 || liveHolds20 || esc > 0,
      totalGold,
      gold10: g10,
      gold20: g20,
      escrowGold: esc,
      huntersCount: c10 + c20,
      ratePerMin,
      cfg10: TAX_THRONE_CONFIG[10],
      cfg20: TAX_THRONE_CONFIG[20],
    };
  }

  const lastAt = Number(S?.lastTaxClaimAt || S?.lastIncomeClaimAt || nowMs);
  const elapsedSec = Math.max(0, Math.min(8 * 3600, (nowMs - lastAt) / 1000));
  const accrued = calcTaxThroneAccrual(domFl, elapsedSec);
  const direct = Number(S?.pendingTaxGold || 0);
  return {
    holds10,
    holds20,
    holdsAny: holds10 || holds20,
    totalGold: accrued.totalGold + direct,
    gold10: accrued.gold10 + (holds10 && !holds20 ? direct : 0),
    gold20: accrued.gold20 + (holds20 ? direct : 0),
    escrowGold: 0,
    huntersCount: accrued.huntersCount + Number(S?.pendingTaxHunters || 0),
    ratePerMin: accrued.ratePerMin,
    cfg10: TAX_THRONE_CONFIG[10],
    cfg20: TAX_THRONE_CONFIG[20],
  };
}

export async function claimTaxThroneVault(S, nowMs = Date.now()) {
  const sum = getTaxVaultSummary(S, nowMs);
  if (!sum.holdsAny || sum.totalGold <= 0) {
    return { ok: false, gold: 0, hunters: 0, holds10: sum.holds10, holds20: sum.holds20 };
  }
  let claimedGold = sum.totalGold;
  let claimedHunters = sum.huntersCount;
  if (_mode === 'online' && _connected) {
    let remoteTotal = 0;
    let remoteHunters = 0;
    const floorsToClaim = [];
    if (sum.holds10 || sum.escrowGold > 0) floorsToClaim.push(10);
    if (sum.holds20) floorsToClaim.push(20);
    for (const fl of floorsToClaim) {
      const res = await callRpc('v4_claim_ruler_taxes', { p_throne_floor: fl }, { requireAuth: true });
      if (res?.ok) {
        remoteTotal += Number(res.claimed_gold || 0);
        remoteHunters += Number(res.contributors || 0);
      }
    }
    if (remoteTotal <= 0) {
      await refreshLiveWorld(S);
      return { ok: false, gold: 0, hunters: 0, holds10: sum.holds10, holds20: sum.holds20 };
    }
    claimedGold = remoteTotal;
    claimedHunters = remoteHunters || claimedHunters;
    await refreshLiveWorld(S);
  }
  S.gold = (S.gold || 0) + claimedGold;
  S.totalTaxCollected = (S.totalTaxCollected || 0) + claimedGold;
  S.pendingTaxGold = 0;
  S.pendingTaxHunters = 0;
  S.lastTaxClaimAt = nowMs;
  return {
    ok: true,
    gold: claimedGold,
    hunters: claimedHunters,
    holds10: sum.holds10,
    holds20: sum.holds20,
  };
}

export async function recordHuntTaxTribute(S, huntFloor, huntGold) {
  const c = calcHuntTaxContribution(huntFloor, huntGold);
  if (c.taxGold <= 0) return c;
  if (_mode === 'online' && _connected) {
    callRpc('v4_record_hunt_tax', {
      p_hunt_floor: Math.max(1, Math.min(1000, Math.round(huntFloor))),
      p_hunt_gold: Math.max(1, Math.round(huntGold)),
    }, { requireAuth: true }).catch(() => {});
  } else {
    const domFl = Number(S?.dominatedFloor || 0);
    if ((c.throneFloor === 10 && domFl >= 10) || (c.throneFloor === 20 && domFl >= 20)) {
      S.pendingTaxGold = (S.pendingTaxGold || 0) + c.taxGold;
      S.pendingTaxHunters = (S.pendingTaxHunters || 0) + 1;
    }
  }
  return c;
}

export function syncAvatarSnapshot(S, equippedWeapon, immediate = false) {
  if (_mode !== 'online' || !S) return Promise.resolve(null);
  if (!S.pickedStarter && getAuthAccountInfo().isLinked) return Promise.resolve(null);
  const run = async () => {
    const w = equippedWeapon || null;
    const wCls = WEAPON_CLASSES[w?.cls] ? w.cls : 'hwando';
    const wm = S.weaponMasteries?.[wCls] || null;
    const syncRules = {
      ...(S.rules || {}),
      board: wm?.order || S.rules?.board || [],
      masteryLv: wm?.lv || 1,
      extremeId: wm?.extremeId || null,
      _cloud: buildCompactBackupPayload(S),
    };
    const res = await callRpc('v4_s2_upsert_avatar_snapshot', {
      p_avatar_name: S.avatarName || '달빛 검객',
      p_avatar_theme: S.avatarTheme || 'teal',
      p_armor_id: S.armor || 'heavy',
      p_enchant_id: S.enchant || 'gale',
      p_offhand_by_cls: S.offhandByCls || { hwando: 'shield', dagger: 'dual' },
      p_rules: syncRules,
      p_dominated_floor: Math.max(0, Math.min(20, S.occupiedZoneFloor ? ((S.occupiedTower === 2 ? 10 : 0) + Math.floor(S.occupiedZoneFloor / 10)) : Number(S.dominatedFloor || 0))),
      p_best_hunt_floor: Math.max(0, Math.min(100, Number(S.bestFloor || 0))),
      p_weapon_id: w?.id || null,
      p_weapon_cls: w?.cls || 'hwando',
      p_weapon_lv: Math.max(0, Math.min(80, Number(w?.lv || 0))),
      p_pure_stars: Math.max(0, Math.min(getUnlockedRawSlots(w?.lv || 0), Number(w?.pureStars || 0))),
      p_cracked: !!w?.cracked,
      p_ref_code: S.myRefCode || null,
    }, { requireAuth: true });
    if (res?.cloud_newer && _onCloudRestoreCb) {
      await pullCloudIfNewer(S, { force: true });
      return res;
    }
    if (res?.pioneer_tier && res.pioneer_tier !== 'none') S.pioneerTier = res.pioneer_tier;
    if (typeof res?.ref_count === 'number') S.referralInvitesCount = Math.max(S.referralInvitesCount || 0, res.ref_count);
    if (res?.s1_veteran && _onS1VeteranCb) _onS1VeteranCb(res);
    if (Number(res?.new_ref_rewards || 0) > 0) {
      const cnt = Number(res.new_ref_rewards);
      const tShards = cnt * REFERRAL_REWARDS.inviterTicketShards;
      const cShards = cnt * REFERRAL_REWARDS.inviterCharmShards;
      S.ticketShards = (S.ticketShards || 0) + tShards;
      S.charmShards = (S.charmShards || 0) + cShards;
      if (_onRefRewardCb) _onRefRewardCb({ count: cnt, ticketShards: tShards, charmShards: cShards });
    }
    return res;
  };
  if (immediate) return run();
  clearTimeout(_syncTimer);
  _syncTimer = setTimeout(() => { run(); }, 1200);
  return Promise.resolve(null);
}

export async function reportTowerVictory(S, floor, elapsedSec, equippedWeapon, summary = {}) {
  if (_mode !== 'online' || !S) return null;
  const w = equippedWeapon || null;
  const wCls = WEAPON_CLASSES[w?.cls] ? w.cls : 'hwando';
  const wm = S.weaponMasteries?.[wCls] || null;
  const safeLv = Math.max(0, Math.min(80, Number(w?.lv || 0)));
  const syncRules = {
    ...(S.rules || {}),
    board: wm?.order || S.rules?.board || [],
    masteryLv: wm?.lv || 1,
    extremeId: wm?.extremeId || null,
  };
  const res = await callRpc('v4_s2_claim_tower_floor', {
    p_floor: Math.max(1, Math.min(20, Number(floor || 1))),
    p_elapsed_sec: Math.max(1.55, Number(Number(elapsedSec || 2.0).toFixed(2))),
    p_attacker_nick: S.avatarName || '달빛 검객',
    p_snapshot: {
      weapon: w ? { cls: w.cls, lv: safeLv, pureStars: Math.min(getUnlockedRawSlots(safeLv), w.pureStars || 0) } : null,
      armor: S.armor,
      enchant: S.enchant,
      offhand: S.offhandByCls?.[w?.cls] || 'twohand',
      rules: syncRules,
      ascensionTier: Math.max(0, Math.min(5, Math.floor(Number(S.ascensionTier || 0)))),
      ascensionMind: S.ascensionMind || 'mind_sword',
      simbeopId: S.simbeop?.active || 'yusu',
      simbeopStar: Math.max(1, Math.min(5, Math.floor(Number(S.simbeop?.stars?.[S.simbeop?.active || 'yusu'] || 1)))),
      hyeongStar: Math.max(1, Math.min(5, Math.floor(Number(wm?.hyeongStar || 1)))),
      heroLv: Math.max(1, Math.min(100, Math.floor(Number(S.heroLv || 1)))),
      heroStats: {
        str: Math.max(0, Math.floor(Number(S.heroStats?.str || 0))),
        agi: Math.max(0, Math.floor(Number(S.heroStats?.agi || 0))),
        vit: Math.max(0, Math.floor(Number(S.heroStats?.vit || 0))),
        int: Math.max(0, Math.floor(Number(S.heroStats?.int || 0))),
      },
      temperLv: Math.max(0, Math.min(50, Math.floor(Number(S.temperLv || 0)))),
    },
    p_summary: summary,
  }, { requireAuth: true });
  await refreshLiveWorld(S);
  return res;
}

export async function reportRevengeResolved(logId, won) {
  if (_mode !== 'online' || !logId) return null;
  return callRpc('v4_resolve_revenge', { p_log_id: Number(logId), p_won: !!won }, { requireAuth: true });
}

export async function fetchCloudBackup() {
  if (_mode !== 'online') return { ok: false, reason: 'offline' };
  const ep = getEndpoint();
  if (!ep) return { ok: false, reason: 'no_endpoint' };
  try {
    await ensureAuthSession();
    const uid = _session?.user?.id;
    const token = _session?.access_token;
    if (!uid || !token) return { ok: false, reason: 'no_session' };
    const res = await fetch(
      `${ep.url}/rest/v1/v4_s2_players?user_id=eq.${encodeURIComponent(uid)}&select=rules,pioneer_tier,updated_at&limit=1`,
      { headers: { apikey: ep.key, Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    const cloud = row?.rules?._cloud || null;
    if (!cloud || !Array.isArray(cloud.weapons) || cloud.weapons.length === 0) {
      return { ok: false, reason: 'no_backup' };
    }
    return {
      ok: true,
      backup: cloud,
      pioneerTier: row?.pioneer_tier || 'none',
      updatedAt: row?.updated_at || null,
    };
  } catch (err) {
    return { ok: false, reason: err?.message || 'network' };
  }
}

export async function redeemCouponCode(rawCode) {
  if (_mode !== 'online') return { ok: false, reason: 'offline' };
  const code = String(rawCode || '').trim().toUpperCase();
  if (code.length < 3 || code.length > 32) return { ok: false, reason: 'invalid_code' };
  const res = await callRpc('v4_redeem_coupon', { p_code: code }, { requireAuth: true });
  if (!res) return { ok: false, reason: _lastError || 'network' };
  return res;
}

export async function claimReferralCodeOnServer(rawCode) {
  if (_mode !== 'online') return { ok: false, reason: 'offline' };
  const code = String(rawCode || '').trim().toUpperCase();
  if (!/^DAL-[A-Z0-9]{4,8}$/.test(code)) return { ok: false, reason: 'invalid_code' };
  const res = await callRpc('v4_s2_claim_referral', { p_ref_code: code }, { requireAuth: true });
  if (!res) return { ok: false, reason: _lastError || 'network' };
  return res;
}

export async function deleteMyAccountOnServer() {
  if (_mode !== 'online') return { ok: true, localOnly: true };
  if (!_session?.access_token) return { ok: true, localOnly: true };
  const res = await callRpc('v4_delete_my_account', {}, { requireAuth: true });
  if (!res || !res.ok) return { ok: false, reason: res?.reason || _lastError || 'network' };
  return res;
}

export async function verifyIapReceiptOnServer({ store, productId, sku, orderId, purchaseToken }) {
  if (_mode !== 'online') return { ok: false, reason: 'offline' };
  const res = await callRpc('v4_verify_iap_receipt', {
    p_store: String(store || 'onestore'),
    p_product_id: String(productId || ''),
    p_sku: String(sku || ''),
    p_order_id: orderId ? String(orderId) : null,
    p_purchase_token: String(purchaseToken || ''),
  }, { requireAuth: true });
  if (!res) return { ok: false, reason: _lastError || 'network' };
  return res;
}

export async function fetchMyIapSummary() {
  if (_mode !== 'online' || !_session?.access_token) return { ok: false, reason: 'offline' };
  const res = await callRpc('v4_get_my_iap_summary', {}, { requireAuth: true });
  if (!res || !res.ok) return { ok: false, reason: res?.reason || _lastError || 'network' };
  return res;
}
