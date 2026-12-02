export type ApiErrorCode =
    | 'NETWORK_ERROR'
    | 'HTTP_ERROR'
    | 'INVALID_RESPONSE'
    | 'TIMEOUT'
    | 'CANCELLED';

export class ApiError extends Error {
    public readonly code: ApiErrorCode;
    public readonly status?: number;

    constructor(
        code: ApiErrorCode,
        message: string,
        status?: number,
    ) {
        super(message);

        this.name = 'ApiError';
        this.code = code;
        this.status = status;
    }
}


interface ResponseSchema<T> {
    safeParse(data: unknown):
        | { success: true; data: T }
        | { success: false };
}

interface RequestOptions {
    signal?: AbortSignal;
    timeoutMs?: number;
}

export async function getJson<T>(
    path: string,
    schema: ResponseSchema<T>,
    options: RequestOptions = {},
): Promise<T> {
    const timeoutSignal = AbortSignal.timeout(
        options.timeoutMs ?? 5000,
    );

    const signal = options.signal
        ? AbortSignal.any([options.signal, timeoutSignal])
        : timeoutSignal;

    try {
        const response = await fetch(path, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
            },
            cache: 'no-store',
            signal,
        });

        if (!response.ok) {
            throw new ApiError(
                'HTTP_ERROR',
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

            throw new ApiError(
                'INVALID_RESPONSE',
                'The API did not return valid JSON.',
            );
        }

        const result = schema.safeParse(data);

        if (!result.success) {
            throw new ApiError(
                'INVALID_RESPONSE',
                'The API response does not match the expected contract.',
            );
        }

        return result.data;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        if (signal.aborted) {
            if (signal.reason?.name === 'TimeoutError') {
                throw new ApiError(
                    'TIMEOUT',
                    'The API request timed out.',
                );
            }

            throw new ApiError(
                'CANCELLED',
                'The API request was cancelled.',
            );
        }

        throw new ApiError(
            'NETWORK_ERROR',
            'Unable to communicate with the API.',
        );
    }
}

