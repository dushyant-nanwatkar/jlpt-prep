import React, { useEffect, useRef } from 'react';
import { ArrowLeft, X } from 'lucide-react';

/**
 * Shared accessible modal dialog with focus return, Escape handling, and optional back navigation.
 */
export default function StudyDialog({
  title,
  onBack,
  onClose,
  children,
  titleId = 'study-dialog-title',
}) {
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (onBack) onBack();
        else onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && prev.isConnected) {
        prev.focus();
      }
    };
  }, [onBack, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[680px] max-h-[92vh] flex flex-col rounded-3xl border border-white/15 bg-[#0d121c] text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center gap-2 px-4 py-3 border-b border-white/10 shrink-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Back"
              title="Back"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <h2 id={titleId} className="text-lg font-bold flex-1 truncate">
            {title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-xl text-sm font-medium text-primary hover:bg-white/10 transition-colors"
            aria-label="Close dialog"
          >
            <X size={16} />
            <span>Close</span>
          </button>
        </header>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-4 py-3">
          {children}
        </div>
      </div>
    </div>
  );
}
