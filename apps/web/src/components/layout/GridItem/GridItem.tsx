import type { ComponentPropsWithoutRef } from "react";

import type { ResponsiveGridSpans } from "../layout.types";

export interface GridItemProps
  extends ComponentPropsWithoutRef<"div">, ResponsiveGridSpans {}

export function GridItem({
  children,
  className,
  span = 12,
  sm,
  md,
  lg,
  xl,
  xxl,
  ...rest
}: GridItemProps) {
  const classes = [
    "grid__item",
    `grid__item--span-${span}`,
    sm !== undefined ? `grid__item--sm-${sm}` : undefined,
    md !== undefined ? `grid__item--md-${md}` : undefined,
    lg !== undefined ? `grid__item--lg-${lg}` : undefined,
    xl !== undefined ? `grid__item--xl-${xl}` : undefined,
    xxl !== undefined ? `grid__item--2xl-${xxl}` : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div {...rest} className={classes}>
      {children}
    </div>
  );
}
