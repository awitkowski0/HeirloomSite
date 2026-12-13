'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import styles from './StickyBuyBar.module.css';

/**
 * A phone-width Add to Cart bar (Google Ads Wave 6 audit, P1-3).
 *
 * The real button sits right after the finish picker and scrolls away as soon
 * as the shopper reads the description or the facts. This bar repeats it,
 * pinned above the bottom nav, only while the real button is OUT of view above
 * the viewport (the shopper has scrolled past it) and the site footer is not
 * on screen. It runs the SAME handler and shows the SAME label as the real
 * button, so it can never add something different.
 *
 * - Hidden with CSS from 1024px up, where the decision column is already beside
 *   the photograph.
 * - position: fixed, so showing and hiding it moves nothing (no layout shift).
 * - Sits above .bottom-nav (measured, so it follows the nav's real height) and
 *   below the consent banner (900) and the cart popup (1000), so a dialog or
 *   the cookie choice is never covered by it.
 * - Rendered in the server HTML but visibility:hidden until shown, so it is
 *   not focusable or announced while invisible.
 */
export default function StickyBuyBar({
  targetRef,
  label,
  disabled,
  onClick,
}: {
  /** The page's real Add to Cart button. */
  targetRef: RefObject<HTMLElement | null>;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  const [pastButton, setPastButton] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = targetRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => {
      // Out of view AND above the viewport = scrolled past it.
      setPastButton(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(target);
    return () => io.disconnect();
  }, [targetRef]);

  useEffect(() => {
    const footer = document.querySelector('.site-footer');
    if (!footer || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting));
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  // Keep the bar just above the bottom nav at whatever height it really is
  // (the nav is display:none from 768px, which measures as 0).
  useEffect(() => {
    const bar = barRef.current;
    const nav = document.querySelector<HTMLElement>('.bottom-nav');
    if (!bar) return;
    const place = () => bar.style.setProperty('--bottom-nav-h', `${nav ? nav.offsetHeight : 0}px`);
    place();
    if (!nav || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(place);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);

  const visible = pastButton && !footerInView;

  return (
    <div
      ref={barRef}
      className={styles.bar}
      data-sticky-buy-bar
      data-visible={visible ? 'true' : 'false'}
      role="region"
      aria-label="Quick add to cart"
    >
      <button
        type="button"
        className={`add-to-cart ${styles.button}`}
        disabled={disabled}
        onClick={onClick}
        tabIndex={visible ? 0 : -1}
      >
        {label}
      </button>
    </div>
  );
}
