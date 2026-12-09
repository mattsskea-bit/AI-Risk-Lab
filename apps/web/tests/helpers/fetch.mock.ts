import type { TestContext } from "node:test";

export interface FetchCall {
  readonly input: RequestInfo | URL;
  readonly init?: RequestInit;
}

export type FetchHandler = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Response | Promise<Response>;

// ============================================================
// 1. Isolated Fetch mock
// ============================================================

export function mockFetch(
  context: TestContext,
  handler: FetchHandler,
): readonly FetchCall[] {
  const calls: FetchCall[] = [];

  context.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      calls.push({
        input,
        init,
      });

      return handler(input, init);
    },
  );

  return calls;
}

// ============================================================
// 2. JSON response factory
// ============================================================

export function createJsonResponse(
  body: unknown,
  status = 200,
  headers: HeadersInit = {},
): Response {
  const responseHeaders = new Headers(headers);

  responseHeaders.set("Content-Type", "application/json");

  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders,
  });
}

// ============================================================
// 3. Abort-aware pending request
// ============================================================

export function waitForAbort(signal?: AbortSignal | null): Promise<never> {
  return new Promise<never>((_, reject) => {
    if (!signal) {
      reject(new Error("Expected an AbortSignal."));

      return;
    }

    if (signal.aborted) {
      reject(signal.reason);

      return;
    }

    signal.addEventListener(
      "abort",
      () => {
        reject(signal.reason);
      },
      {
        once: true,
      },
    );
  });
}
