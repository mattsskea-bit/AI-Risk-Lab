import type { ComponentPropsWithoutRef } from "react";

import type { GridGap } from "../layout.types";

export interface GridProps extends ComponentPropsWithoutRef<"div"> {
  readonly gap?: GridGap;
}

const GAP_CLASSES: Record<GridGap, string> = {
  default: "",
  compact: "grid--compact",
  none: "grid--no-gap",
};

export function Grid({
  children,
  className,
  gap = "default",
  ...rest
}: GridProps) {
  const classes = ["grid", GAP_CLASSES[gap], className]
    .filter(Boolean)
    .join(" ");

  return (
    <div {...rest} className={classes}>
      {children}
    </div>
  );
}
