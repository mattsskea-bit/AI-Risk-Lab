import type { ComponentPropsWithoutRef } from "react";

export interface ContainerProps extends ComponentPropsWithoutRef<"div"> {
  readonly fluid?: boolean;
}

export function Container({
  children,
  className,
  fluid = false,
  ...rest
}: ContainerProps) {
  const classes = [
    "container",
    fluid ? "container--fluid" : undefined,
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
