import { useEffect, useRef } from 'react';

type Props = {
  /** 'dark' on deep-forest entrance opening, 'light' on warm xuan-paper mountain views */
  tone: 'dark' | 'light';
  /** Disable custom cursor inside embedded game iframes */
  hidden?: boolean;
  /** Disable exponential lag when reduced-motion / calm stillness is active */
  calm?: boolean;
};

/**
 * Global minimal architectural ring cursor (30px hairline ring + wide-tracked serif "EXPLORER").
 * Matches Figma Master Components `Editorial / ExplorerCursor` (34:186) & `Cursor / ExplorerRing (Dark Entry)` (14:31).
 */
export function ExplorerCursor({ tone, hidden = false, calm = false }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    visible: false,
    interactive: false,
    frame: 0,
    prev: 0,
  });

  useEffect(() => {
    const el = elRef.current;
    if (!el || hidden) {
      if (el) {
        el.dataset.visible = 'false';
        el.style.visibility = 'hidden';
      }
      return;
    }

    const canHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    if (!canHover) return;

    const st = stateRef.current;

    const place = (x: number, y: number) => {
      // Hotspot sits directly at the center of the 30px ring (15px from top of cursor box)
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -15px, 0)`;
    };

    const tick = (now: number) => {
      const elapsed = st.prev ? Math.max(0, Math.min(64, now - st.prev)) : 16;
      st.prev = now;
      const factor = 1 - Math.exp(-elapsed / 42);
      st.x += (st.tx - st.x) * factor;
      st.y += (st.ty - st.y) * factor;
      const settled = Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) < 0.35;
      if (settled) {
        st.x = st.tx;
        st.y = st.ty;
      }
      place(st.x, st.y);
      st.frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      st.tx = event.clientX;
      st.ty = event.clientY;
      const target = event.target instanceof Element
        ? event.target.closest('button, a, [role="button"], .mountain-marker, .editorial-index-row')
        : null;
      const isInteractive = Boolean(target && !target.hasAttribute('disabled'));
      if (st.interactive !== isInteractive) {
        st.interactive = isInteractive;
        el.dataset.interactive = isInteractive ? 'true' : 'false';
      }

      if (!st.visible || calm) {
        st.x = st.tx;
        st.y = st.ty;
        st.visible = true;
        el.dataset.visible = 'true';
        el.style.visibility = 'visible';
        place(st.x, st.y);
      }
      if (!calm && !st.frame) {
        st.prev = 0;
        st.frame = requestAnimationFrame(tick);
      }
    };

    const onHide = () => {
      cancelAnimationFrame(st.frame);
      st.frame = 0;
      st.visible = false;
      st.interactive = false;
      el.dataset.visible = 'false';
      el.dataset.interactive = 'false';
      el.style.visibility = 'hidden';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onHide);
    window.addEventListener('blur', onHide);
    return () => {
      cancelAnimationFrame(st.frame);
      st.frame = 0;
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onHide);
      window.removeEventListener('blur', onHide);
    };
  }, [hidden, calm]);

  if (hidden) return null;

  return (
    <div
      ref={elRef}
      className="explorer-cursor"
      data-tone={tone}
      data-visible="false"
      data-interactive="false"
      aria-hidden="true"
    >
      <span className="explorer-cursor-ring" />
      <span className="explorer-cursor-label">EXPLORER</span>
    </div>
  );
}
