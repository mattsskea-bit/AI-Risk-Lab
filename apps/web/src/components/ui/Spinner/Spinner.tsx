import type { ComponentPropsWithoutRef } from "react";

import "./Spinner.scss";

export type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps extends Omit<
  ComponentPropsWithoutRef<"span">,
  "children"
> {
  readonly size?: SpinnerSize;
  readonly label?: string;
}

export function Spinner({
  size = "md",
  label,
  className,
  ...rest
}: SpinnerProps) {
  const classes = ["spinner", `spinner--${size}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      {...rest}
      className={classes}
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
    >
      {label && <span className="u-visually-hidden">{label}</span>}
    </span>
  );
}
