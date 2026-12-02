import AsyncStorage from "@react-native-async-storage/async-storage";

import { areAdsEnabled } from "./admob";
import { showInterstitialIfReady } from "./interstitial";

/**
 * Keep the existing storage key so users retain their current EAN-search count
 * after this policy update.
 */
export const AD_EAN_SEARCH_COUNT_STORAGE_KEY =
  "@beautysafe/ad_scan_count";

/**
 * Backwards-compatible name for older imports and development tooling.
 */
export const AD_SCAN_COUNT_STORAGE_KEY =
  AD_EAN_SEARCH_COUNT_STORAGE_KEY;

const MAX_REMEMBERED_SEARCH_EVENTS = 200;

export type SuccessfulEanSearchResult = {
  processed: boolean;
  searchCount: number;
  /** Backwards-compatible count field used by camera-scan callers. */
  scanCount: number;
  eligible: boolean;
  shown: boolean;
};

const processedSearchEventIds = new Set<string>();

let cachedSearchCount: number | null = null;
let searchOperationQueue: Promise<void> = Promise.resolve();
let hasAttemptedPromotionalBannerInterstitialThisSession = false;

function logStorageError(operation: string, error: unknown) {
  if (__DEV__) {
    console.warn(
      `[Ads] could not ${operation} EAN search count`,
      error,
    );
  }
}

function parseCount(value: string | null): number {
  const parsed = Number(value);

  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
}

async function readSearchCount(): Promise<number> {
  if (cachedSearchCount !== null) {
    return cachedSearchCount;
  }

  try {
    cachedSearchCount = parseCount(
      await AsyncStorage.getItem(AD_EAN_SEARCH_COUNT_STORAGE_KEY),
    );
  } catch (error) {
    cachedSearchCount = 0;
    logStorageError("read", error);
  }

  return cachedSearchCount;
}

async function persistSearchCount(searchCount: number): Promise<void> {
  cachedSearchCount = searchCount;

  try {
    await AsyncStorage.setItem(
      AD_EAN_SEARCH_COUNT_STORAGE_KEY,
      String(searchCount),
    );
  } catch (error) {
    logStorageError("persist", error);
  }
}

function rememberSearchEvent(eventId: string) {
  processedSearchEventIds.add(eventId);

  if (processedSearchEventIds.size <= MAX_REMEMBERED_SEARCH_EVENTS) {
    return;
  }

  const oldestEventId = processedSearchEventIds.values().next().value;

  if (oldestEventId) {
    processedSearchEventIds.delete(oldestEventId);
  }
}

/**
 * Product-search interstitial policy:
 *
 * - first ad at search 2
 * - then one ad after every 5 additional successful searches
 *
 * Eligible sequence: 2, 7, 12, 17, 22, 27, ...
 */
export function isSuccessfulEanSearchAdEligible(
  searchCount: number,
): boolean {
  return searchCount >= 2 && (searchCount - 2) % 5 === 0;
}

/**
 * Preserve the previous public helper name while using the unified EAN policy.
 */
export function isSuccessfulCameraScanAdEligible(
  scanCount: number,
): boolean {
  return isSuccessfulEanSearchAdEligible(scanCount);
}

/**
 * Show at most one interstitial for the first Home promotional banner opened
 * during the current JavaScript app session.
 *
 * The attempt is recorded even when the ad is not available. This guarantees
 * that a no-fill or loading failure never causes a later banner visit to show
 * a delayed, unexpected video. The shared interstitial service still owns the
 * loaded state, showing lock, cooldown, and preload lifecycle.
 */
export async function showFirstPromotionalBannerInterstitial(): Promise<boolean> {
  if (hasAttemptedPromotionalBannerInterstitialThisSession) {
    return false;
  }

  hasAttemptedPromotionalBannerInterstitialThisSession = true;

  if (!areAdsEnabled()) {
    return false;
  }

  if (__DEV__) {
    console.info(
      "[Ads] first promotional banner interstitial eligible",
    );
  }

  return showInterstitialIfReady(
    "first-promotional-banner",
    { waitForClose: true },
  );
}

/**
 * Record one successful EAN product search exactly once per navigation event.
 *
 * The serialized queue and event-id set prevent React re-renders, query
 * refetches, or concurrent effects from incrementing the persisted counter
 * more than once for the same search.
 */
export function recordSuccessfulEanSearch(
  searchEventId: string,
): Promise<SuccessfulEanSearchResult> {
  if (!areAdsEnabled()) {
    const currentCount = cachedSearchCount ?? 0;

    return Promise.resolve({
      processed: false,
      searchCount: currentCount,
      scanCount: currentCount,
      eligible: false,
      shown: false,
    });
  }

  const normalizedEventId = searchEventId.trim();

  const operation = searchOperationQueue.then(async () => {
    if (!areAdsEnabled()) {
      const currentCount = cachedSearchCount ?? 0;

      return {
        processed: false,
        searchCount: currentCount,
        scanCount: currentCount,
        eligible: false,
        shown: false,
      };
    }

    const previousCount = await readSearchCount();

    if (!areAdsEnabled()) {
      return {
        processed: false,
        searchCount: previousCount,
        scanCount: previousCount,
        eligible: false,
        shown: false,
      };
    }

    if (
      !normalizedEventId ||
      processedSearchEventIds.has(normalizedEventId)
    ) {
      if (__DEV__ && normalizedEventId) {
        console.info(
          `[Ads] duplicate EAN search ignored: ${normalizedEventId}`,
        );
      }

      return {
        processed: false,
        searchCount: previousCount,
        scanCount: previousCount,
        eligible: false,
        shown: false,
      };
    }

    rememberSearchEvent(normalizedEventId);

    const searchCount = previousCount + 1;
    await persistSearchCount(searchCount);

    const eligible = isSuccessfulEanSearchAdEligible(searchCount);

    if (__DEV__) {
      console.info(`[Ads] successful EAN search count: ${searchCount}`);

      if (eligible) {
        console.info(
          `[Ads] interstitial eligible: ean-search-${searchCount}`,
        );
      }
    }

    /**
     * If the ad is unavailable, showInterstitialIfReady returns immediately
     * and preloads the next ad. The missed checkpoint is never replayed later.
     */
    const shown = eligible
      ? await showInterstitialIfReady(`ean-search-${searchCount}`)
      : false;

    return {
      processed: true,
      searchCount,
      scanCount: searchCount,
      eligible,
      shown,
    };
  });

  searchOperationQueue = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}

/**
 * Camera scans use the same successful EAN-search counter and policy while
 * retaining the existing API used by scan history and journey scanner flows.
 */
export function recordSuccessfulCameraScan(
  scanEventId: string,
): Promise<SuccessfulEanSearchResult> {
  return recordSuccessfulEanSearch(scanEventId);
}

export function runDevelopmentAdPolicyChecks() {
  if (!__DEV__) {
    return;
  }

  const expectedEligibleCounts = new Set([
    2,
    7,
    12,
    17,
    22,
    27,
  ]);

  const failures: number[] = [];

  for (let count = 1; count <= 30; count += 1) {
    if (
      isSuccessfulEanSearchAdEligible(count) !==
      expectedEligibleCounts.has(count)
    ) {
      failures.push(count);
    }
  }

  if (failures.length > 0) {
    console.warn(
      `[Ads] EAN search policy check failed at: ${failures.join(", ")}`,
    );
    return;
  }

  console.info(
    "[Ads] EAN search policy check passed for searches 1-30",
  );
}
