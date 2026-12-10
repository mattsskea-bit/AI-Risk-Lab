import type { CatalogueResponse } from "@ai-risk-lab/shared";
import type { ApiError } from "../api/http.client";

export type CatalogueState =
  | { status: "loading" }
  | {
      status: "success";
      data: CatalogueResponse;
      checkedAt: string;
    }
  | {
      status: "empty";
      data: CatalogueResponse;
      checkedAt: string;
    }
  | {
      status: "error";
      error: ApiError;
      checkedAt: string;
    };

export interface UseCatalogueResult {
  state: CatalogueState;
  isLoading: boolean;
  refresh: () => void;
}
