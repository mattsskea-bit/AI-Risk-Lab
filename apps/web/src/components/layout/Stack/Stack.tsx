import type { ComponentPropsWithoutRef } from "react";

import "./Stack.scss";

export type StackGap = "none" | "xs" | "sm" | "md" | "lg";

export type StackAlign = "stretch" | "start" | "center" | "end";

export interface StackProps extends ComponentPropsWithoutRef<"div"> {
  readonly gap?: StackGap;
  readonly align?: StackAlign;
}

export function Stack({
  children,
  className,
  gap = "sm",
  align = "stretch",
  ...rest
}: StackProps) {
  const classes = [
    "stack",
    `stack--gap-${gap}`,
    `stack--align-${align}`,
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
