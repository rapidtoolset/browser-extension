import classNames from "classnames";

interface SidebarContainerProps {
  children: React.ReactNode;
  /** Additional class names on the container */
  className?: string;
}

/**
 * Wrapper filling a sidebar (Chrome's side panel, Firefox's sidebar), the
 * counterpart of PopupContainer: the browser sets the sidebar's size, and the
 * user changes it, so it takes the page's full width and height. Overflow is
 * hidden so flex children with `flex-grow-1` fill it and scroll their own
 * content. Like PopupContainer, it adds no padding.
 */
export default function SidebarContainer({
  children,
  className,
}: SidebarContainerProps) {
  return (
    <div
      className={classNames("overflow-hidden", className)}
      style={{ height: "100vh" }}
    >
      {children}
    </div>
  );
}
