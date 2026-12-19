import type { Language } from '../types';

export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  isStaticHost: boolean;
  timedOut: boolean;
  data: T | null;
  errorMessage?: string;
}

const DEFAULT_TIMEOUT_MS = 8000;

export function getStaticHostApiError(language: Language): string {
  return language === 'bn'
    ? 'এই স্ট্যাটিক হোস্টিংয়ে (যেমন GitHub Pages) ব্যাকএন্ড সার্ভার সক্রিয় নেই। জরুরি সহায়তার জন্য ৯৯৯, ১০৯, ১০৯৮ বা ১৬৪৩০ নম্বরে সরাসরি যোগাযোগ করুন।'
    : 'The backend server is not active on this static host (e.g. GitHub Pages). For help or reporting, please contact verified services such as 999, 109, 1098, or 16430 directly.';
}

export function getTimeoutApiError(language: Language): string {
  return language === 'bn'
    ? 'সার্ভার থেকে সাড়া পেতে বেশি সময় লাগছে। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
    : 'The server took too long to respond. Please check your connection and try again.';
}

export async function safeFetchJson<T = Record<string, unknown>>(
  url: string,
  options?: RequestInit,
  language: Language = 'bn',
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<SafeJsonResult<T>> {
  const controller = new AbortController();
  let didTimeout = false;

  const timer = globalThis.setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  const externalSignal = options?.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    if (!isJson) {
      const isStaticHost =
        response.status === 404 || response.status === 405 || response.status === 200;
      return {
        ok: false,
        status: response.status,
        isStaticHost,
        timedOut: false,
        data: null,
        errorMessage: isStaticHost ? getStaticHostApiError(language) : undefined,
      };
    }

    const data = (await response.json()) as T;
    return {
      ok: response.ok,
      status: response.status,
      isStaticHost: false,
      timedOut: false,
      data,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      isStaticHost: false,
      timedOut: didTimeout,
      data: null,
      errorMessage: didTimeout ? getTimeoutApiError(language) : undefined,
    };
  } finally {
    globalThis.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
