export type ApiErrorCode =
  | "NETWORK_ERROR"
  | "HTTP_ERROR"
  | "INVALID_REQUEST"
  | "INVALID_RESPONSE"
  | "TIMEOUT"
  | "CANCELLED";

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status?: number;

  constructor(code: ApiErrorCode, message: string, status?: number) {
    super(message);

    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

// ============================================================
// 1. Transport contracts
// ============================================================

interface ResponseSchema<T> {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
}

export interface RequestOptions {
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
}

export interface JsonResponse<T> {
  readonly data: T;
  readonly status: number;
  readonly ok: boolean;
  readonly headers: Headers;
}

interface JsonRequestOptions extends RequestOptions {
  readonly method: "GET" | "POST";
  readonly body?: string;
  readonly acceptErrorResponses?: boolean;
}

const DEFAULT_TIMEOUT_MS = 5000;

// ============================================================
// 2. Shared JSON transport
// ============================================================

async function requestJson<T>(
  path: string,
  schema: ResponseSchema<T>,
  options: JsonRequestOptions,
): Promise<JsonResponse<T>> {
  const timeoutSignal = AbortSignal.timeout(
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  const signal = options.signal
    ? AbortSignal.any([options.signal, timeoutSignal])
    : timeoutSignal;

  try {
    signal.throwIfAborted();

    const headers = new Headers({
      Accept: "application/json",
    });

    if (options.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(path, {
      method: options.method,
      headers,
      body: options.body,
      cache: "no-store",
      signal,
    });

    signal.throwIfAborted();

    // Preserve the existing GET error behavior.
    if (!response.ok && !options.acceptErrorResponses) {
      throw new ApiError(
        "HTTP_ERROR",
        `Request failed with status ${response.status}.`,
        response.status,
      );
    }

    let data: unknown;

    try {
      data = await response.json();
    } catch (error) {
      if (signal.aborted) {
        throw error;
      }

      // An intermediary, such as a reverse proxy,
      // may return an HTML error page instead of JSON.
      if (!response.ok) {
        throw new ApiError(
          "HTTP_ERROR",
          `Request failed with status ${response.status}.`,
          response.status,
        );
      }

      throw new ApiError(
        "INVALID_RESPONSE",
        "The API did not return valid JSON.",
        response.status,
      );
    }

    signal.throwIfAborted();

    const result = schema.safeParse(data);

    if (!result.success) {
      throw new ApiError(
        "INVALID_RESPONSE",
        "The API response does not match the expected contract.",
        response.status,
      );
    }

    signal.throwIfAborted();

    return {
      data: result.data,
      status: response.status,
      ok: response.ok,
      headers: response.headers,
    };
  } catch (error) {
    if (signal.aborted) {
      if (signal.reason?.name === "TimeoutError") {
        throw new ApiError("TIMEOUT", "The API request timed out.");
      }

      throw new ApiError("CANCELLED", "The API request was cancelled.");
    }

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError("NETWORK_ERROR", "Unable to communicate with the API.");
  }
}

// ============================================================
// 3. Public GET transport
// ============================================================

export async function getJson<T>(
  path: string,
  schema: ResponseSchema<T>,
  options: RequestOptions = {},
): Promise<T> {
  const response = await requestJson(path, schema, {
    ...options,
    method: "GET",
    acceptErrorResponses: false,
  });

  return response.data;
}

// ============================================================
// 4. Public POST transport
// ============================================================

export async function postJson<T>(
  path: string,
  body: unknown,
  schema: ResponseSchema<T>,
  options: RequestOptions = {},
): Promise<JsonResponse<T>> {
  let serializedBody: string | undefined;

  try {
    serializedBody = JSON.stringify(body);
  } catch {
    throw new ApiError(
      "INVALID_REQUEST",
      "The request could not be serialized.",
    );
  }

  if (serializedBody === undefined) {
    throw new ApiError(
      "INVALID_REQUEST",
      "The request does not contain valid JSON.",
    );
  }

  return requestJson(path, schema, {
    ...options,
    method: "POST",
    body: serializedBody,
    acceptErrorResponses: true,
  });
}
