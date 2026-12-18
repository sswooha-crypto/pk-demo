/**
 * telemetry.js — Offline-First Funnel Telemetry + First-Touch UTM Attribution + Optional GA4 Bridge (v9.26.3)
 * Tracks exact timestamps for: session_start, starter_picked, first_enhance,
 * first_hunt_enter, first_floor_clear, first_duel, enhance, duel_finish.
 */

const TELEMETRY_KEY = 'moonlight_forge_v1_telemetry';
const UTM_KEY = 'moonlight_forge_v1_utm';
const ONCE_KEY = 'moonlight_forge_v1_once';

const cleanTag = (v) => String(v || '').replace(/[^a-zA-Z0-9가-힣_\-./]/g, '').slice(0, 40);

export function getAttribution() {
  try {
    const saved = JSON.parse(localStorage.getItem(UTM_KEY) || 'null');
    if (saved && typeof saved === 'object' && saved.source) {
      return {
        source: cleanTag(saved.source) || 'direct',
        medium: cleanTag(saved.medium),
        campaign: cleanTag(saved.campaign),
        content: cleanTag(saved.content),
        referrer: cleanTag(saved.referrer),
        landedAt: Number(saved.landedAt || 0),
      };
    }
  } catch { /* ignore */ }
  return { source: 'direct', medium: '', campaign: '', content: '', referrer: '', landedAt: 0 };
}

export function initAttribution() {
  try {
    const existing = JSON.parse(localStorage.getItem(UTM_KEY) || 'null');
    const sp = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
    const utmSource = cleanTag(sp.get('utm_source') || sp.get('ref'));
    const utmMedium = cleanTag(sp.get('utm_medium'));
    const utmCampaign = cleanTag(sp.get('utm_campaign'));
    const utmContent = cleanTag(sp.get('utm_content'));
    let refHost = '';
    try {
      if (typeof document !== 'undefined' && document.referrer) {
        refHost = cleanTag(new URL(document.referrer).hostname);
      }
    } catch { /* ignore */ }

    if (!existing || utmSource) {
      const attr = {
        source: utmSource || refHost || 'direct',
        medium: utmMedium || (refHost ? 'referral' : ''),
        campaign: utmCampaign,
        content: utmContent,
        referrer: refHost,
        landedAt: Date.now(),
      };
      localStorage.setItem(UTM_KEY, JSON.stringify(attr));
      return attr;
    }
    return getAttribution();
  } catch {
    return getAttribution();
  }
}

export function recordEvent(name, detail = {}) {
  try {
    const attr = getAttribution();
    const src = cleanTag(detail.src) || attr.source || 'direct';
    const payload = { ...detail, src };
    const log = JSON.parse(localStorage.getItem(TELEMETRY_KEY) || '[]');
    log.push({ t: Date.now(), e: name, d: payload });
    if (log.length > 200) log.splice(0, log.length - 200);
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(log));
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', name, { ...payload, utm_source: src, utm_medium: attr.medium || '', utm_campaign: attr.campaign || '' });
    }
  } catch { /* ignore */ }
}

export function recordOnce(name, detail = {}) {
  try {
    const seen = JSON.parse(localStorage.getItem(ONCE_KEY) || '{}');
    if (seen[name]) return false;
    seen[name] = Date.now();
    localStorage.setItem(ONCE_KEY, JSON.stringify(seen));
    recordEvent(name, detail);
    return true;
  } catch {
    return false;
  }
}

export function getFunnelSummary() {
  try {
    const log = JSON.parse(localStorage.getItem(TELEMETRY_KEY) || '[]');
    const first = (ev) => log.find(x => x.e === ev)?.t || null;
    const t0 = first('session_start');
    const secTo = (ev) => {
      const t = first(ev);
      return (t0 && t) ? +((t - t0) / 1000).toFixed(1) : null;
    };
    return {
      events: log.length,
      utm: getAttribution(),
      secToStarter: secTo('starter_picked'),
      secToFirstEnhance: secTo('first_enhance'),
      secToFirstHunt: secTo('first_hunt_enter'),
      secToFirstClear: secTo('first_floor_clear'),
      secToFirstDuel: secTo('first_duel'),
    };
  } catch {
    return { events: 0, utm: getAttribution() };
  }
}
