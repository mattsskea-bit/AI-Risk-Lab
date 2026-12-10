import {
  catalogueResponseSchema,
  type CatalogueResponse,
} from "@ai-risk-lab/shared";

import { getJson } from "./http.client";

export const CATALOGUE_ENDPOINT = "/api/products";
export const CATALOGUE_TIMEOUT_MS = 5000;

export interface CatalogueRequestOptions {
  signal?: AbortSignal;
}

export function getCatalogue(
  options: CatalogueRequestOptions = {},
): Promise<CatalogueResponse> {
  return getJson(CATALOGUE_ENDPOINT, catalogueResponseSchema, {
    signal: options.signal,
    timeoutMs: CATALOGUE_TIMEOUT_MS,
  });
}
