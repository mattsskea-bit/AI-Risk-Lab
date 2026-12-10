import type { ComponentPropsWithoutRef } from "react";

import "./Card.scss";

export type CardVariant = "default" | "elevated" | "outlined";

export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps extends ComponentPropsWithoutRef<"div"> {
  readonly variant?: CardVariant;
  readonly padding?: CardPadding;
  readonly hoverable?: boolean;
}

export function Card({
  children,
  className,
  variant = "default",
  padding = "md",
  hoverable = false,
  ...rest
}: CardProps) {
  const classes = [
    "card",
    `card--${variant}`,
    `card--padding-${padding}`,
    hoverable ? "card--hoverable" : undefined,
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
