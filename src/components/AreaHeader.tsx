import type { ComponentProps } from "react";

/** The heading of a part of the page, as the website's AreaHeader draws it. */
export default function AreaHeader(props: ComponentProps<"h2">) {
  return (
    <h2
      className="h6 mb-0 min-w-0 text-muted text-uppercase text-balance fw-extrabold"
      {...props}
    />
  );
}
