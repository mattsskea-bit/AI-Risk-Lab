import { useCallback, useEffect, useRef, useState } from "react";

import { getCatalogue } from "../api/catalogue.service";
import { ApiError } from "../api/http.client";
import type { CatalogueState, UseCatalogueResult } from "./catalogue.types";

export function useCatalogue(): UseCatalogueResult {
  const [state, setState] = useState<CatalogueState>({
    status: "loading",
  });

  const [requestVersion, setRequestVersion] = useState(0);
  const activeRequestRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    const activeRequest = activeRequestRef.current;

    activeRequestRef.current = null;
    activeRequest?.abort();

    setState({ status: "loading" });
    setRequestVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    activeRequestRef.current = controller;

    const isCurrentRequest = () =>
      activeRequestRef.current === controller && !controller.signal.aborted;

    async function loadCatalogue(): Promise<void> {
      try {
        const data = await getCatalogue({
          signal: controller.signal,
        });

        if (!isCurrentRequest()) return;

        setState({
          status: data.products.length > 0 ? "success" : "empty",
          data,
          checkedAt: new Date().toISOString(),
        });
      } catch (error: unknown) {
        if (!isCurrentRequest()) return;

        setState({
          status: "error",
          error:
            error instanceof ApiError
              ? error
              : new ApiError(
                  "NETWORK_ERROR",
                  "Unable to retrieve the product catalogue.",
                ),
          checkedAt: new Date().toISOString(),
        });
      } finally {
        if (activeRequestRef.current === controller) {
          activeRequestRef.current = null;
        }
      }
    }

    void loadCatalogue();

    return () => {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
      }

      controller.abort();
    };
  }, [requestVersion]);

  return {
    state,
    isLoading: state.status === "loading",
    refresh,
  };
}
