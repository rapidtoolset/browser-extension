import type { ReactNode } from "react";
import classNames from "classnames";
import { WarningIcon } from "./icons";

interface ErrorAlertProps {
  children: ReactNode;
  className?: string;
}

/** Compact Bootstrap danger alert with a warning icon. */
export default function ErrorAlert({ children, className }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className={classNames(
        "alert alert-danger d-flex align-items-start gap-2 m-0 px-3 py-2 border-0 small text-start",
        className,
      )}
    >
      {/* 1.25em, as the website sizes icons in text, centered on the first
          line (1.5em high) */}
      <WarningIcon
        className="flex-shrink-0"
        style={{ fontSize: "1.25em", marginTop: "0.125em" }}
      />
      <span
        className="min-w-0 text-balance"
        style={{ overflowWrap: "anywhere" }}
      >
        {children}
      </span>
    </div>
  );
}
