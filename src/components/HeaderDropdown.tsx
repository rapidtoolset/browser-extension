import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

interface HeaderDropdownProps {
  /** The button's icon */
  icon: ReactNode;
  /** ARIA label for the button and the menu */
  ariaLabel: string;
  /**
   * Menu items (`menuitem` or `menuitemradio` elements, the selected ones with
   * the `active` class), given a function closing the menu
   */
  children: (close: () => void) => ReactNode;
}

// menuitem, menuitemradio and menuitemcheckbox
const MENU_ITEM_SELECTOR = '[role^="menuitem"]';

/**
 * Header button opening a menu below it. Opening focuses the first selected
 * item; arrow keys, Home and End move between items; Escape closes the menu
 * and refocuses the button.
 */
export default function HeaderDropdown({
  icon,
  ariaLabel,
  children,
}: HeaderDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!isOpen || !menuRef.current) return;
    const menu = menuRef.current;
    const item =
      menu.querySelector<HTMLElement>(`${MENU_ITEM_SELECTOR}.active`) ??
      menu.querySelector<HTMLElement>(MENU_ITEM_SELECTOR);
    item?.focus();
  }, [isOpen]);

  // Handle click outside to close dropdown
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR),
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    let next: number;
    switch (event.key) {
      case "Escape":
        event.preventDefault();
        close();
        return;
      case "Tab":
        setIsOpen(false);
        return;
      case "ArrowDown":
        next = (index + 1) % items.length;
        break;
      case "ArrowUp":
        next = (index - 1 + items.length) % items.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    items[next]?.focus();
  };

  return (
    <div className="position-relative">
      <button
        ref={buttonRef}
        type="button"
        data-bs-theme="dark"
        className="header-button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        {icon}
      </button>

      {isOpen && (
        <ul
          ref={menuRef}
          role="menu"
          aria-label={ariaLabel}
          className="header-menu dropdown-menu show shadow-lg"
          onKeyDown={handleMenuKeyDown}
        >
          {children(close)}
        </ul>
      )}
    </div>
  );
}
