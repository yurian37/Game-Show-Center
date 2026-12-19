import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled]):not([aria-disabled="true"])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'audio[controls]',
  'video[controls]',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

let openModalCount = 0;
let savedBodyPaddingRight = '';

function lockBodyScroll() {
  if (typeof document === 'undefined') return;
  openModalCount += 1;
  if (openModalCount === 1) {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    savedBodyPaddingRight = document.body.style.paddingRight;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.classList.add('gsc-modal-open');
  }
}

function unlockBodyScroll() {
  if (typeof document === 'undefined') return;
  openModalCount = Math.max(0, openModalCount - 1);
  if (openModalCount === 0) {
    document.body.classList.remove('gsc-modal-open');
    document.body.style.paddingRight = savedBodyPaddingRight;
  }
}

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

/**
 * Reusable WCAG-compliant Modal primitive.
 * Provides portal rendering, focus trap, Escape dismissal, body scroll-lock,
 * backdrop click dismissal, ARIA dialog semantics, and trigger focus restoration.
 */
export default function Modal({
  isOpen,
  onClose,
  ariaLabelledBy,
  ariaDescribedBy,
  ariaLabel,
  closeOnBackdrop = true,
  closeOnEscape = true,
  canClose = true,
  overlayClassName = 'bg-[#2a210f]/60 dark:bg-black/80 backdrop-blur-sm',
  panelClassName = '',
  initialFocusRef = null,
  children,
}) {
  const panelRef = useRef(null);
  const pointerDownOnBackdropRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const canCloseRef = useRef(canClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    canCloseRef.current = canClose;
  }, [onClose, canClose]);

  // Body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [isOpen]);

  // Initial focus, focus trap, Escape key, and focus restoration
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    const panel = panelRef.current;
    if (panel) {
      const target =
        initialFocusRef?.current ||
        panel.querySelector('[autofocus], [data-autofocus]') ||
        getFocusableElements(panel)[0] ||
        panel;

      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return;
        if (closeOnEscape && canCloseRef.current) {
          event.preventDefault();
          onCloseRef.current?.();
        }
        return;
      }

      if (event.key !== 'Tab') return;
      const currentPanel = panelRef.current;
      if (!currentPanel) return;

      const focusables = getFocusableElements(currentPanel);
      if (focusables.length === 0) {
        event.preventDefault();
        currentPanel.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (!currentPanel.contains(active) || active === first || active === currentPanel) {
          event.preventDefault();
          last.focus();
        }
      } else if (!currentPanel.contains(active) || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen, closeOnEscape, initialFocusRef]);

  if (!isOpen) return null;

  const content = (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn ${overlayClassName}`}
      onMouseDown={(e) => {
        pointerDownOnBackdropRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (
          closeOnBackdrop &&
          canClose &&
          pointerDownOnBackdropRef.current &&
          e.target === e.currentTarget
        ) {
          onClose?.();
        }
        pointerDownOnBackdropRef.current = false;
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-label={!ariaLabelledBy ? ariaLabel : undefined}
        tabIndex={-1}
        className={`outline-none ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}
