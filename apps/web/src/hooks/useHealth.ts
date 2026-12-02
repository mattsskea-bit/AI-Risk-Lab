import {
    useCallback,
    useEffect,
    useState,
} from 'react';

import type { HealthResponse } from '@ai-risk-lab/shared';

import { getHealth } from '../api/health.service';
import { ApiError } from '../api/http.client';

type HealthState =
    | { status: 'loading' }
    | {
        status: 'success';
        data: HealthResponse;
        checkedAt: string;
    }
    | {
        status: 'error';
        error: ApiError;
        checkedAt: string;
    };

export function useHealth() {
    const [state, setState] = useState<HealthState>({
        status: 'loading',
    });

    const [requestVersion, setRequestVersion] = useState(0);

    const refresh = useCallback(() => {
        setState({ status: 'loading' });
        setRequestVersion((previous) => previous + 1);
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        void getHealth(controller.signal)
            .then((data) => {
                if (controller.signal.aborted) {
                    return;
                }

                setState({
                    status: 'success',
                    data,
                    checkedAt: new Date().toISOString(),
                });
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted) {
                    return;
                }

                const apiError =
                    error instanceof ApiError
                        ? error
                        : new ApiError(
                            'NETWORK_ERROR',
                            'An unexpected request error occurred.',
                        );

                setState({
                    status: 'error',
                    error: apiError,
                    checkedAt: new Date().toISOString(),
                });
            });

        return () => {
            controller.abort();
        };
    }, [requestVersion]);

    return {
        state,
        refresh,
    };
}