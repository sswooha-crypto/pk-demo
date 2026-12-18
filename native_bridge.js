/**
 * native_bridge.js — Unified Native JS Bridge for 《모루의 탑 : 달빛 대장간》 v9.19.0 (v1.0 Launch)
 *
 * Exposes:
 *   window.AnvilNativeBridge = {
 *     version,
 *     CATALOG,
 *     isNative(),
 *     getStore(),
 *     showRewardedAd(slot),
 *     purchaseProduct(productId),
 *     consumePurchase(purchaseToken, productId),
 *     restorePurchases()
 *   }
 *
 * Security & Compliance Guarantees:
 *   - Auto-detects Capacitor Android/iOS runtime (`window.Capacitor?.isNativePlatform?.()`).
 *   - Routes Rewarded Ads to `@capacitor-community/admob` (production unit ID from store_ids.local.json)
 *     and Consumable IAP to ONE store IAP SDK v21 (`OneStoreIap` Capacitor plugin) or Google Play Billing.
 *   - NEVER fakes paid receipts in production web or open-beta builds:
 *     web IAP calls always return `{ ok: false, reason: 'WEB_PREVIEW_ONLY' }`.
 *   - Every real native purchase returns `{ purchaseToken, orderId, sku, productId }` which MUST be
 *     validated & deduplicated via Supabase RPC `v4_verify_iap_receipt` BEFORE granting crests and
 *     BEFORE calling `consumePurchase(purchaseToken)`!
 */
(function (root) {
  'use strict';

  var BRIDGE_VERSION = '10.6.3';

  // Production Google AdMob Rewarded Video Unit ID (Android ONE Store / Google Play)
  var DEFAULT_REWARDED_AD_UNIT_ANDROID = 'ca-app-pub-2348404029203372/7762817127';
  var DEFAULT_REWARDED_AD_UNIT_IOS = 'ca-app-pub-3940256099942544/1712485313';

  /**
   * v1.0 Fair-Monetization Consumable Catalog — 4-Tier Moonlight Crest (달빛 증표) Ladder.
   * Keys & SKUs MUST stay 1:1 synchronized with `balance.js` (`VOUCHER_IAP_TIERS`)
   * and Seoul Supabase RPC `v4_verify_iap_receipt`.
   */
  var CATALOG = Object.freeze({
    iap_v1: Object.freeze({
      id: 'iap_v1',
      sku: 'dalbit_crest_1500',
      googlePlaySku: 'dalbit_crest_1500',
      oneStoreSku: 'dalbit_crest_1500',
      priceKrw: 1500,
      tickets: 1,
      firstBonus: 1,
      type: 'consumable',
      title: '상평통보 1개'
    }),
    iap_v4: Object.freeze({
      id: 'iap_v4',
      sku: 'dalbit_crest_5500',
      googlePlaySku: 'dalbit_crest_5500',
      oneStoreSku: 'dalbit_crest_5500',
      priceKrw: 5500,
      tickets: 4,
      firstBonus: 1,
      type: 'consumable',
      title: '상평통보 4개'
    }),
    iap_v12: Object.freeze({
      id: 'iap_v12',
      sku: 'dalbit_crest_15000',
      googlePlaySku: 'dalbit_crest_15000',
      oneStoreSku: 'dalbit_crest_15000',
      priceKrw: 15000,
      tickets: 12,
      firstBonus: 2,
      type: 'consumable',
      title: '상평통보 12개'
    }),
    iap_v28: Object.freeze({
      id: 'iap_v28',
      sku: 'dalbit_crest_33000',
      googlePlaySku: 'dalbit_crest_33000',
      oneStoreSku: 'dalbit_crest_33000',
      priceKrw: 33000,
      tickets: 28,
      firstBonus: 4,
      type: 'consumable',
      title: '상평통보 28개'
    })
  });

  // Reverse lookup: store SKU -> internal productId
  var SKU_TO_ID = (function () {
    var map = Object.create(null);
    Object.keys(CATALOG).forEach(function (key) {
      var item = CATALOG[key];
      map[item.sku] = key;
      map[item.googlePlaySku] = key;
      map[item.oneStoreSku] = key;
    });
    return map;
  })();

  // Runtime state guards (prevent double-tap races)
  var _adMobInitialized = false;
  var _cdvStoreInitialized = false;
  var _adInFlight = false;
  var _purchaseInFlight = false;

  function getCapacitor() {
    if (typeof root !== 'undefined' && root && root.Capacitor) {
      return root.Capacitor;
    }
    return null;
  }

  function isLocalhost() {
    try {
      var loc = root && root.location;
      if (!loc || !loc.hostname) return false;
      return (
        loc.hostname === 'localhost' ||
        loc.hostname === '127.0.0.1' ||
        loc.hostname === '[::1]'
      );
    } catch (_e) {
      return false;
    }
  }

  /**
   * Explicit local-dev-only simulation gate.
   * Never active on production domains (GitHub Pages, custom domains, or native builds).
   */
  function isDevTestMode() {
    if (isNative()) return false;
    return Boolean(root && root.__ANVIL_DEV_BRIDGE_TEST__ === true && isLocalhost());
  }

  function normalizeStoreChannel(raw) {
    if (!raw || typeof raw !== 'string') return null;
    var val = raw.trim().toLowerCase();
    if (val === 'onestore' || val === 'one_store' || val === 'one-store') return 'onestore';
    if (val === 'googleplay' || val === 'google_play' || val === 'google-play' || val === 'play') return 'googleplay';
    if (val === 'ios' || val === 'appstore' || val === 'app_store') return 'ios';
    if (val === 'web') return 'web';
    return null;
  }

  function readMetaStoreChannel() {
    try {
      if (!root || !root.document || !root.document.querySelector) return null;
      var el = root.document.querySelector('meta[name="anviltower-store"]');
      return el ? normalizeStoreChannel(el.getAttribute('content')) : null;
    } catch (_e) {
      return null;
    }
  }

  /**
   * Returns true only when running inside a native Capacitor Android/iOS shell.
   */
  function isNative() {
    try {
      var cap = getCapacitor();
      if (cap && typeof cap.isNativePlatform === 'function') {
        return Boolean(cap.isNativePlatform());
      }
      return false;
    } catch (_e) {
      return false;
    }
  }

  /**
   * Returns active distribution channel: 'onestore' | 'googleplay' | 'ios' | 'web'
   */
  function getStore() {
    if (!isNative()) {
      return 'web';
    }

    var injected = normalizeStoreChannel(root && root.__ANVIL_STORE_CHANNEL__);
    if (injected && injected !== 'web') return injected;

    var metaStore = readMetaStoreChannel();
    if (metaStore && metaStore !== 'web') return metaStore;

    var cap = getCapacitor();
    var platform = cap && typeof cap.getPlatform === 'function' ? cap.getPlatform() : '';
    if (platform === 'ios') return 'ios';

    if (
      (cap && cap.Plugins && cap.Plugins.OneStoreIap) ||
      (root && root.OneStoreIap)
    ) {
      return 'onestore';
    }

    if (platform === 'android') return 'onestore';
    return 'web';
  }

  function getSkuForStore(item, store) {
    if (store === 'onestore') return item.oneStoreSku || item.sku;
    return item.googlePlaySku || item.sku;
  }

  function resolveRewardedAdUnitId(slot) {
    var store = getStore();
    var customUnits = root && root.__ANVIL_ADMOB_UNITS__;
    if (customUnits && typeof customUnits === 'object') {
      if (slot && customUnits[slot]) return String(customUnits[slot]);
      if (customUnits.defaultRewarded) return String(customUnits.defaultRewarded);
    }
    return store === 'ios' ? DEFAULT_REWARDED_AD_UNIT_IOS : DEFAULT_REWARDED_AD_UNIT_ANDROID;
  }

  function sleepMs(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  /**
   * Displays an opt-in Rewarded Video Ad for the given reward slot.
   * Native: dispatches to `@capacitor-community/admob`.
   * Web: returns `{ ok: false, reason: 'WEB_PREVIEW_ONLY' }` so game UI falls back cleanly.
   */
  async function showRewardedAd(slot) {
    var safeSlot = typeof slot === 'string' && slot.trim() ? slot.trim() : 'daily_supply';
    var store = getStore();

    if (_adInFlight) {
      return {
        ok: false,
        rewarded: false,
        slot: safeSlot,
        store: store,
        reason: 'AD_ALREADY_IN_PROGRESS'
      };
    }

    if (!isNative()) {
      if (isDevTestMode()) {
        _adInFlight = true;
        try {
          await sleepMs(1500);
          return {
            ok: true,
            rewarded: true,
            simulated: true,
            slot: safeSlot,
            store: 'web',
            provider: 'dev_sim'
          };
        } finally {
          _adInFlight = false;
        }
      }
      return {
        ok: false,
        rewarded: false,
        slot: safeSlot,
        store: 'web',
        reason: 'WEB_PREVIEW_ONLY',
        message: '보상형 광고는 원스토어/구글플레이 앱 설치 후 이용할 수 있습니다.'
      };
    }

    var cap = getCapacitor();
    var AdMob = cap && cap.Plugins && cap.Plugins.AdMob;
    if (!AdMob || typeof AdMob.prepareRewardVideoAd !== 'function' || typeof AdMob.showRewardVideoAd !== 'function') {
      return {
        ok: false,
        rewarded: false,
        slot: safeSlot,
        store: store,
        reason: 'ADMOB_PLUGIN_UNAVAILABLE'
      };
    }

    _adInFlight = true;
    var handles = [];
    var timers = [];
    function safeTimeout(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }
    try {
      var isTesting = Boolean(root && root.__ANVIL_ADMOB_TESTING__ === true);
      if (!_adMobInitialized && typeof AdMob.initialize === 'function') {
        await Promise.race([
          AdMob.initialize({
            initializeForTesting: isTesting
          }),
          new Promise(function (_, reject) {
            safeTimeout(function () { reject(new Error('ADMOB_INIT_TIMEOUT')); }, 10000);
          })
        ]);
        _adMobInitialized = true;
      }

      var adId = resolveRewardedAdUnitId(safeSlot);
      var rewardPayload = null;
      var settled = false;
      var settleShow = null;

      var showOutcomePromise = new Promise(function (resolve) {
        settleShow = function (outcome) {
          if (settled) return;
          settled = true;
          resolve(outcome);
        };
      });

      if (typeof AdMob.addListener === 'function') {
        var hReward = await AdMob.addListener('onRewardedVideoAdReward', function (rewardItem) {
          rewardPayload = rewardItem || { type: 'reward', amount: 1 };
        });
        var hDismiss = await AdMob.addListener('onRewardedVideoAdDismissed', function () {
          // Grace window (350ms) in case reward event arrives just after dismiss on some ad networks.
          safeTimeout(function () {
            if (rewardPayload) {
              settleShow({
                ok: true,
                rewarded: true,
                slot: safeSlot,
                store: store,
                provider: 'admob',
                reward: rewardPayload
              });
            } else {
              settleShow({
                ok: false,
                rewarded: false,
                slot: safeSlot,
                store: store,
                provider: 'admob',
                reason: 'AD_DISMISSED'
              });
            }
          }, 350);
        });
        var hFailShow = await AdMob.addListener('onRewardedVideoAdFailedToShow', function (errObj) {
          settleShow({
            ok: false,
            rewarded: false,
            slot: safeSlot,
            store: store,
            provider: 'admob',
            reason: 'AD_LOAD_FAILED',
            error: (errObj && (errObj.message || errObj.code)) ? String(errObj.message || errObj.code) : 'FAILED_TO_SHOW'
          });
        });
        handles.push(hReward, hDismiss, hFailShow);
      }

      await Promise.race([
        AdMob.prepareRewardVideoAd({
          adId: adId,
          isTesting: isTesting
        }),
        new Promise(function (_, reject) {
          safeTimeout(function () { reject(new Error('AD_PREPARE_TIMEOUT')); }, 15000);
        })
      ]);

      // v10.6.3: @capacitor-community/admob v6 Android only resolves `showRewardVideoAd()`
      // inside OnUserEarnedRewardListener — early dismiss or show failure leaves the Promise
      // pending forever unless raced with Dismissed / FailedToShow / safety timeout.
      safeTimeout(function () {
        if (rewardPayload) {
          settleShow({
            ok: true,
            rewarded: true,
            slot: safeSlot,
            store: store,
            provider: 'admob',
            reward: rewardPayload
          });
        } else {
          settleShow({
            ok: false,
            rewarded: false,
            slot: safeSlot,
            store: store,
            provider: 'admob',
            reason: 'AD_TIMEOUT'
          });
        }
      }, 120000);

      Promise.resolve(AdMob.showRewardVideoAd()).then(
        function (showRes) {
          if (!rewardPayload && showRes && (showRes.amount || showRes.type)) {
            rewardPayload = showRes;
          }
          if (rewardPayload) {
            settleShow({
              ok: true,
              rewarded: true,
              slot: safeSlot,
              store: store,
              provider: 'admob',
              reward: rewardPayload
            });
          } else {
            safeTimeout(function () {
              settleShow(rewardPayload ? {
                ok: true,
                rewarded: true,
                slot: safeSlot,
                store: store,
                provider: 'admob',
                reward: rewardPayload
              } : {
                ok: false,
                rewarded: false,
                slot: safeSlot,
                store: store,
                provider: 'admob',
                reason: 'AD_NO_REWARD'
              });
            }, 350);
          }
        },
        function (showErr) {
          settleShow({
            ok: false,
            rewarded: false,
            slot: safeSlot,
            store: store,
            provider: 'admob',
            reason: 'AD_LOAD_FAILED',
            error: showErr && showErr.message ? showErr.message : String(showErr)
          });
        }
      );

      return await showOutcomePromise;
    } catch (err) {
      return {
        ok: false,
        rewarded: false,
        slot: safeSlot,
        store: store,
        provider: 'admob',
        reason: 'AD_LOAD_FAILED',
        error: err && err.message ? err.message : String(err)
      };
    } finally {
      _adInFlight = false;
      for (var t = 0; t < timers.length; t++) {
        clearTimeout(timers[t]);
      }
      for (var i = 0; i < handles.length; i++) {
        try {
          if (handles[i] && typeof handles[i].remove === 'function') {
            handles[i].remove();
          }
        } catch (_ignore) {}
      }
    }
  }

  /**
   * Native ONE store IAP SDK v21 adapter (consumable Moonlight Crest packs).
   */
  async function purchaseViaOneStore(item) {
    var cap = getCapacitor();
    var plugin = (cap && cap.Plugins && cap.Plugins.OneStoreIap) || (root && root.OneStoreIap);
    var sku = getSkuForStore(item, 'onestore');

    if (!plugin || typeof plugin.purchase !== 'function') {
      return {
        ok: false,
        store: 'onestore',
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'ONESTORE_PLUGIN_UNAVAILABLE'
      };
    }

    try {
      var res = await plugin.purchase({
        productId: sku,
        productType: 'inapp'
      });

      if (!res || res.cancelled || res.ok === false) {
        return {
          ok: false,
          store: 'onestore',
          productId: item.id,
          sku: sku,
          priceKrw: item.priceKrw,
          reason: res && res.cancelled ? 'USER_CANCELLED' : (res && res.reason) || 'PURCHASE_FAILED'
        };
      }

      var token = res.purchaseToken || res.purchaseData || null;
      if (!token) {
        return {
          ok: false,
          store: 'onestore',
          productId: item.id,
          sku: sku,
          priceKrw: item.priceKrw,
          reason: 'MISSING_PURCHASE_TOKEN'
        };
      }

      return {
        ok: true,
        store: 'onestore',
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        orderId: res.orderId || null,
        purchaseToken: token,
        signature: res.signature || null,
        receipt: res.purchaseData || token
      };
    } catch (err) {
      return {
        ok: false,
        store: 'onestore',
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'ONESTORE_PURCHASE_ERROR',
        error: err && err.message ? err.message : String(err)
      };
    }
  }

  /**
   * Finalizes/consumes a verified ONE Store consumable purchase so it can be bought again
   * and will NOT auto-refund after 3 days. Call ONLY after server RPC `v4_verify_iap_receipt` succeeds!
   */
  async function consumePurchase(purchaseToken, productId) {
    if (!purchaseToken || !isNative()) {
      return { ok: false, reason: 'NOT_APPLICABLE' };
    }
    var store = getStore();
    if (store === 'onestore') {
      var cap = getCapacitor();
      var plugin = (cap && cap.Plugins && cap.Plugins.OneStoreIap) || (root && root.OneStoreIap);
      var fn = plugin && (plugin.consumePurchase || plugin.consume);
      if (!fn) {
        return { ok: false, store: 'onestore', reason: 'CONSUME_UNAVAILABLE' };
      }
      try {
        await fn.call(plugin, { purchaseToken: purchaseToken, productId: productId || null });
        return { ok: true, store: 'onestore' };
      } catch (err) {
        return {
          ok: false,
          store: 'onestore',
          reason: 'CONSUME_FAILED',
          error: err && err.message ? err.message : String(err)
        };
      }
    }
    return { ok: true, store: store };
  }

  /**
   * Ensures cordova-plugin-purchase (CdvPurchase.store) is registered and initialized once.
   */
  async function ensureCdvStoreReady(storeChannel) {
    var cdv = root && root.CdvPurchase;
    if (!cdv || !cdv.store) return null;
    var storeObj = cdv.store;
    if (_cdvStoreInitialized) return storeObj;

    var platform =
      storeChannel === 'ios'
        ? (cdv.Platform && cdv.Platform.APPLE_APPSTORE) || 'ios-appstore'
        : (cdv.Platform && cdv.Platform.GOOGLE_PLAY) || 'android-playstore';

    var registrations = Object.keys(CATALOG).map(function (key) {
      var entry = CATALOG[key];
      var productType =
        entry.type === 'consumable'
          ? (cdv.ProductType && cdv.ProductType.CONSUMABLE) || 'consumable'
          : (cdv.ProductType && cdv.ProductType.NON_CONSUMABLE) || 'non consumable';
      return {
        id: getSkuForStore(entry, storeChannel),
        type: productType,
        platform: platform
      };
    });

    storeObj.register(registrations);
    await storeObj.initialize([platform]);
    _cdvStoreInitialized = true;
    return storeObj;
  }

  /**
   * Native Google Play Billing / App Store adapter via cordova-plugin-purchase.
   */
  async function purchaseViaCdvPurchase(item, storeChannel) {
    var sku = getSkuForStore(item, storeChannel);
    var storeObj;
    try {
      storeObj = await ensureCdvStoreReady(storeChannel);
    } catch (initErr) {
      return {
        ok: false,
        store: storeChannel,
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'BILLING_INIT_FAILED',
        error: initErr && initErr.message ? initErr.message : String(initErr)
      };
    }

    if (!storeObj) {
      return {
        ok: false,
        store: storeChannel,
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'BILLING_PLUGIN_UNAVAILABLE'
      };
    }

    var product = typeof storeObj.get === 'function' ? storeObj.get(sku) : null;
    var offer = product && typeof product.getOffer === 'function' ? product.getOffer() : null;
    if (!offer || typeof offer.order !== 'function') {
      return {
        ok: false,
        store: storeChannel,
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'PRODUCT_OFFER_UNAVAILABLE'
      };
    }

    return new Promise(function (resolve) {
      var settled = false;
      var timeoutId = setTimeout(function () {
        if (settled) return;
        settled = true;
        resolve({
          ok: false,
          store: storeChannel,
          productId: item.id,
          sku: sku,
          priceKrw: item.priceKrw,
          reason: 'PURCHASE_TIMEOUT'
        });
      }, 90000);

      function finishOnce(result) {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        resolve(result);
      }

      if (typeof storeObj.when === 'function') {
        storeObj.when().approved(function (tx) {
          var matchesSku =
            tx &&
            Array.isArray(tx.products) &&
            tx.products.some(function (p) {
              return p && p.id === sku;
            });
          if (!matchesSku) return;

          var purchaseToken =
            tx.purchaseToken ||
            (tx.parentReceipt && tx.parentReceipt.purchaseToken) ||
            tx.transactionId ||
            null;

          finishOnce({
            ok: Boolean(purchaseToken),
            store: storeChannel,
            productId: item.id,
            sku: sku,
            priceKrw: item.priceKrw,
            orderId: tx.transactionId || null,
            purchaseToken: purchaseToken,
            receipt: (tx.parentReceipt && tx.parentReceipt.nativeData) || purchaseToken,
            reason: purchaseToken ? undefined : 'MISSING_PURCHASE_TOKEN',
            acknowledge: function () {
              return typeof tx.finish === 'function' ? tx.finish() : Promise.resolve();
            }
          });
        });
      }

      Promise.resolve(offer.order()).then(function (orderErr) {
        if (orderErr && orderErr.isError) {
          var isCancelled =
            orderErr.code === (root.CdvPurchase && root.CdvPurchase.ErrorCode && root.CdvPurchase.ErrorCode.PAYMENT_CANCELLED);
          finishOnce({
            ok: false,
            store: storeChannel,
            productId: item.id,
            sku: sku,
            priceKrw: item.priceKrw,
            reason: isCancelled ? 'USER_CANCELLED' : 'PURCHASE_FAILED',
            error: orderErr.message || String(orderErr.code || 'ORDER_ERROR')
          });
        }
      }).catch(function (err) {
        finishOnce({
          ok: false,
          store: storeChannel,
          productId: item.id,
          sku: sku,
          priceKrw: item.priceKrw,
          reason: 'PURCHASE_ERROR',
          error: err && err.message ? err.message : String(err)
        });
      });
    });
  }

  /**
   * Purchases a catalog product by internal productId (`iap_v1`, `iap_v4`, `iap_v12`, `iap_v28`).
   * Never mints fake receipts in production web.
   */
  async function purchaseProduct(productId) {
    var store = getStore();
    var item = productId && Object.prototype.hasOwnProperty.call(CATALOG, productId)
      ? CATALOG[productId]
      : null;

    if (!item) {
      return {
        ok: false,
        store: store,
        productId: String(productId || ''),
        reason: 'UNKNOWN_PRODUCT'
      };
    }

    var sku = getSkuForStore(item, store);

    if (_purchaseInFlight) {
      return {
        ok: false,
        store: store,
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'PURCHASE_ALREADY_IN_PROGRESS'
      };
    }

    if (!isNative()) {
      if (isDevTestMode()) {
        _purchaseInFlight = true;
        try {
          await sleepMs(1200);
          return {
            ok: true,
            simulated: true,
            isDevTestOnly: true,
            store: 'web',
            productId: item.id,
            sku: sku,
            priceKrw: item.priceKrw,
            orderId: 'DEV_TEST_' + item.id + '_' + Date.now(),
            purchaseToken: null,
            receipt: null,
            reason: 'DEV_TEST_SIMULATED'
          };
        } finally {
          _purchaseInFlight = false;
        }
      }

      return {
        ok: false,
        store: 'web',
        productId: item.id,
        sku: sku,
        priceKrw: item.priceKrw,
        reason: 'WEB_PREVIEW_ONLY',
        message: '실제 인앱 결제는 원스토어 안드로이드 앱에서 지원됩니다. (웹에서는 랭킹·암시장 조각 합성 이용 가능)'
      };
    }

    _purchaseInFlight = true;
    try {
      if (store === 'onestore') {
        return await purchaseViaOneStore(item);
      }
      return await purchaseViaCdvPurchase(item, store);
    } finally {
      _purchaseInFlight = false;
    }
  }

  /**
   * Queries unconsumed ONE Store / Google Play purchases for recovery after crash/network drop.
   */
  async function restorePurchases() {
    var store = getStore();

    if (!isNative()) {
      return {
        ok: false,
        store: 'web',
        items: [],
        reason: 'WEB_PREVIEW_ONLY',
        message: '미지급 결제 복구는 원스토어/구글플레이 앱에서만 사용할 수 있습니다.'
      };
    }

    if (store === 'onestore') {
      var cap = getCapacitor();
      var plugin = (cap && cap.Plugins && cap.Plugins.OneStoreIap) || (root && root.OneStoreIap);
      if (!plugin || typeof plugin.queryPurchases !== 'function') {
        return {
          ok: false,
          store: 'onestore',
          items: [],
          reason: 'ONESTORE_PLUGIN_UNAVAILABLE'
        };
      }
      try {
        var res = await plugin.queryPurchases({ productType: 'inapp' });
        var rawList = (res && Array.isArray(res.purchases)) ? res.purchases : [];
        var mapped = rawList
          .map(function (p) {
            var sku = p && (p.productId || p.sku);
            var id = sku ? SKU_TO_ID[sku] : null;
            if (!id) return null;
            return {
              productId: id,
              sku: sku,
              orderId: p.orderId || null,
              purchaseToken: p.purchaseToken || p.purchaseData || null
            };
          })
          .filter(Boolean);

        return {
          ok: true,
          store: 'onestore',
          items: mapped
        };
      } catch (err) {
        return {
          ok: false,
          store: 'onestore',
          items: [],
          reason: 'RESTORE_FAILED',
          error: err && err.message ? err.message : String(err)
        };
      }
    }

    try {
      var storeObj = await ensureCdvStoreReady(store);
      if (!storeObj) {
        return {
          ok: false,
          store: store,
          items: [],
          reason: 'BILLING_PLUGIN_UNAVAILABLE'
        };
      }
      if (typeof storeObj.restorePurchases === 'function') {
        await storeObj.restorePurchases();
      }
      return {
        ok: true,
        store: store,
        items: []
      };
    } catch (err) {
      return {
        ok: false,
        store: store,
        items: [],
        reason: 'RESTORE_FAILED',
        error: err && err.message ? err.message : String(err)
      };
    }
  }

  var bridge = Object.freeze({
    version: BRIDGE_VERSION,
    CATALOG: CATALOG,
    isNative: isNative,
    getStore: getStore,
    showRewardedAd: showRewardedAd,
    purchaseProduct: purchaseProduct,
    consumePurchase: consumePurchase,
    restorePurchases: restorePurchases
  });

  if (typeof root !== 'undefined' && root) {
    root.AnvilNativeBridge = bridge;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = bridge;
  }
})(typeof window !== 'undefined' ? window : globalThis);
