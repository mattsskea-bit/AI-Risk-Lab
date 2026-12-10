export type GridSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type GridGap = "default" | "compact" | "none";

export interface ResponsiveGridSpans {
  readonly span?: GridSpan;
  readonly sm?: GridSpan;
  readonly md?: GridSpan;
  readonly lg?: GridSpan;
  readonly xl?: GridSpan;
  readonly xxl?: GridSpan;
}
