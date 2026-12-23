import type { ReactNode } from "react";

interface EmptyStateProps {
  /** Icon element (size and color are standardized by EmptyState) */
  icon?: ReactNode;
  /** Primary message */
  title: ReactNode;
  /** Secondary / descriptive message */
  description?: ReactNode;
  /** Extra content such as action buttons */
  children?: ReactNode;
}

/** Message for empty lists, straight on the page background (no panel). */
export default function EmptyState({
  icon,
  title,
  description,
  children,
}: EmptyStateProps) {
  return (
    <div className="d-flex flex-column align-items-center gap-2 p-4 text-center">
      {icon && (
        <span className="empty-state-icon mb-1 text-body-secondary">
          {icon}
        </span>
      )}
      {/* In the website's title color. A search query in it can be one long word */}
      <p
        className="mb-0 fw-medium text-dark-emphasis text-balance"
        style={{ overflowWrap: "anywhere" }}
      >
        {title}
      </p>
      {description && (
        <p className="mb-0 small text-body-secondary text-balance">
          {description}
        </p>
      )}
      {children}
    </div>
  );
}
