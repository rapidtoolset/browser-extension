import classNames from "classnames";

/** Bootstrap's small border spinner, as the website's Spinner draws it; hidden from screen readers. */
export default function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={classNames("spinner-border spinner-border-sm", className)}
      role="status"
      aria-hidden="true"
    />
  );
}
