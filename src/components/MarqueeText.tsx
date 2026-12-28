import { useEffect, useRef, useState, type CSSProperties } from "react";
import classNames from "classnames";

/**
 * Text on one line. While it's too long for the line it moves through it like a
 * marquee, or ends in an ellipsis for users who prefer reduced motion
 * (.marquee-text, _header.scss).
 */
export default function MarqueeText({ text }: { text: string }) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  // The text's width in pixels while it doesn't fit, else null
  const [overflowingWidth, setOverflowingWidth] = useState<number | null>(null);
  const moving = overflowingWidth !== null;

  // Measured at first, and whenever the line's width changes, as the sidebar's does
  useEffect(() => {
    const observer = new ResizeObserver(([line]) => {
      const width = textRef.current?.getBoundingClientRect().width;
      if (!line || width === undefined) return;
      setOverflowingWidth(width > line.contentRect.width ? width : null);
    });
    if (lineRef.current) observer.observe(lineRef.current);
    return () => observer.disconnect();
  }, [text]);

  return (
    // Another text starts from its beginning
    <span
      key={text}
      ref={lineRef}
      className={classNames("d-block p-1 text-truncate", {
        "marquee-text": moving,
      })}
      style={{ "--marquee-text-width": overflowingWidth } as CSSProperties}
    >
      <span className="marquee-text-track">
        <span ref={textRef}>{text}</span>
        {moving && (
          <span className="marquee-text-copy" aria-hidden="true">
            {text}
          </span>
        )}
      </span>
    </span>
  );
}
