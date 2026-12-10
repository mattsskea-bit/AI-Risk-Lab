import type { ComponentPropsWithoutRef } from "react";

import "./Badge.scss";

export type BadgeVariant = "neutral" | "info" | "success" | "warning" | "error";

export type BadgeSize = "sm" | "md";

export interface BadgeProps extends ComponentPropsWithoutRef<"span"> {
  readonly variant?: BadgeVariant;
  readonly size?: BadgeSize;
  readonly dot?: boolean;
}

export function Badge({
  children,
  className,
  variant = "neutral",
  size = "md",
  dot = false,
  ...rest
}: BadgeProps) {
  const classes = ["badge", `badge--${variant}`, `badge--${size}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span {...rest} className={classes}>
      {dot && <span className="badge__dot" aria-hidden="true" />}

      <span className="badge__label">{children}</span>
    </span>
  );
}
