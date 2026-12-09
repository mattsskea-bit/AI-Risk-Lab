import { useEffect, useState } from "react";

import type { ComponentPropsWithoutRef, ReactNode } from "react";

import "./Alert.scss";

export type AlertVariant = "info" | "success" | "warning" | "error";

export type AlertAnnouncement = "off" | "polite" | "assertive";

export interface AlertProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "title"
> {
  readonly variant?: AlertVariant;
  readonly title?: string;
  readonly icon?: ReactNode;
  readonly announcement?: AlertAnnouncement;
  readonly visible?: boolean;
  readonly onExited?: () => void;
}

// Fallback in case transitionend is not dispatched.
const EXIT_FALLBACK_MS = 250;

export function Alert({
  children,
  className,
  variant = "info",
  title,
  icon,
  announcement = "off",
  visible = true,
  onExited,
  ...rest
}: AlertProps) {
  const [retained, setRetained] = useState(visible);

  const shouldRender = visible || retained;

  useEffect(() => {
    if (visible) {
      return;
    }

    if (!retained) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const timeoutId = window.setTimeout(
      () => {
        setRetained(false);
      },
      reducedMotion ? 0 : EXIT_FALLBACK_MS,
    );

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [visible, retained]);

  // Synchronize retention when the alert becomes visible.
  if (visible && !retained) {
    setRetained(true);
  }

  useEffect(() => {
    if (!visible && !retained) {
      // No callback on an initially hidden alert.
      return;
    }
  }, [visible, retained]);

  if (!shouldRender) {
    return null;
  }

  const classes = [
    "alert",
    `alert--${variant}`,
    visible ? "alert--visible" : "alert--exiting",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const role =
    announcement === "assertive"
      ? "alert"
      : announcement === "polite"
        ? "status"
        : undefined;

  return (
    <div
      {...rest}
      className={classes}
      role={visible ? role : undefined}
      aria-atomic={visible && announcement !== "off" ? true : undefined}
      aria-hidden={!visible || undefined}
      inert={!visible}
      onTransitionEnd={(event) => {
        rest.onTransitionEnd?.(event);

        if (
          event.target === event.currentTarget &&
          event.propertyName === "opacity" &&
          !visible
        ) {
          setRetained(false);
          onExited?.();
        }
      }}
    >
      {icon && (
        <span className="alert__icon" aria-hidden="true">
          {icon}
        </span>
      )}

      <div className="alert__content">
        {title && <p className="alert__title">{title}</p>}

        {children && <div className="alert__message">{children}</div>}
      </div>
    </div>
  );
}
