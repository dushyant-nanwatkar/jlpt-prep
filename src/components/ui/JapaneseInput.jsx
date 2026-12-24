import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../../context/DataContext';
import { getCandidates } from '../../utils/japaneseInput.mjs';
import './japanese-input.css';

export default function JapaneseInput({
  as: Field = 'input', japanese = true, value, onValueChange, onEnterWithoutSuggestion,
  leading, trailing, 'aria-describedby': describedBy, ref, ...props
}) {
  const { vocabList } = useData();
  const field = useRef(null);
  const setFieldRef = node => {
    field.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const bar = useRef(null);
  const pendingCaret = useRef(null);
  const composing = useRef(false);
  const id = useId();
  const [enabled, setEnabled] = useState(japanese);
  const [focused, setFocused] = useState(false);
  const [nativeComposition, setNativeComposition] = useState(false);
  const [selection, setSelection] = useState(null);
  const [active, setActive] = useState({ signature: null, index: 0 });
  const [dismissed, setDismissed] = useState(null);
  const supportsSuggestions = props.inputMode !== 'numeric';
  const visible = supportsSuggestions && focused && !nativeComposition && !props.disabled && !props.readOnly;
  const suggestion = useMemo(() => visible && enabled && selection
    ? getCandidates(value, selection.start, selection.end, vocabList)
    : null, [visible, enabled, value, selection, vocabList]);
  const signature = suggestion ? JSON.stringify([value, selection.start, selection.end]) : null;
  const candidates = signature === dismissed ? [] : suggestion?.candidates ?? [];
  const selected = active.signature === signature ? active.index : 0;

  function readSelection(input) {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    setSelection(previous => previous?.start === start && previous?.end === end ? previous : { start, end });
  }

  useLayoutEffect(() => {
    if (pendingCaret.current === null) return;
    const caret = pendingCaret.current;
    pendingCaret.current = null;
    field.current.setSelectionRange(caret, caret);
    readSelection(field.current);
    setDismissed(JSON.stringify([value, caret, caret]));
  }, [value]);

  useLayoutEffect(() => {
    const option = bar.current?.querySelector('[aria-selected="true"]');
    const list = option?.parentElement;
    if (!list) return;
    const bounds = list.getBoundingClientRect();
    const item = option.getBoundingClientRect();
    if (item.left < bounds.left) list.scrollLeft += item.left - bounds.left;
    if (item.right > bounds.right) list.scrollLeft += item.right - bounds.right;
  }, [signature, selected]);

  function toggle() {
    setEnabled(enabled => !enabled);
    setDismissed(null);
  }

  function commit(candidate) {
    const { start, end } = suggestion;
    const next = value.slice(0, start) + candidate + value.slice(end);
    if (props.maxLength >= 0 && next.length > props.maxLength) return;
    field.current.focus({ preventScroll: true });
    pendingCaret.current = start + candidate.length;
    onValueChange(next);
  }

  function onKeyDown(event) {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) {
      // A native IME owns its candidate keys while composing.
      event.stopPropagation();
      return;
    }
    if (supportsSuggestions && event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'j') {
      event.preventDefault();
      toggle();
      return;
    }
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (!candidates.length) {
      if (event.key === 'Enter' && onEnterWithoutSuggestion) {
        event.preventDefault();
        if (!event.repeat) onEnterWithoutSuggestion();
      }
      return;
    }
    const direction = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (direction) {
      event.preventDefault();
      setActive({ signature, index: (selected + direction + candidates.length) % candidates.length });
    } else if (event.key === 'Tab' || event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) commit(candidates[selected] ?? candidates[0]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDismissed(signature);
    }
  }

  return <span className="kana-input">
    {supportsSuggestions && <span className="kana-slot" data-open={visible} inert={!visible}>
      <span className="kana-clip">
        <span className="kana-bar" ref={bar} role="group" aria-label="Japanese input assistant">
          <span className="kana-bar-row">
            <button
              type="button" className="kana-toggle" tabIndex={-1} aria-label="Japanese input"
              aria-pressed={enabled} onMouseDown={event => event.preventDefault()} onClick={toggle}
            >{enabled ? 'あ' : 'ABC'}</button>
            {candidates.length > 0 ? (
              <span className="kana-candidates" role="listbox" aria-label="Japanese suggestions" aria-orientation="horizontal">
                {candidates.map((candidate, index) => <button
                  key={candidate} type="button" role="option" lang="ja" tabIndex={-1}
                  aria-selected={index === selected} onMouseDown={event => event.preventDefault()}
                  onClick={() => commit(candidate)}
                >{candidate}</button>)}
              </span>
            ) : <span className="kana-idle">{enabled ? 'Type romaji or select a Japanese word' : 'Enable Japanese suggestions'}</span>}
          </span>
          <span className="kana-hint" id={`${id}-hint`}>
            {candidates.length > 0 ? 'Arrows choose · Enter or Tab inserts · Esc dismisses' : 'Alt + J switches Japanese input'}
          </span>
          <span className="sr-only" aria-live="polite">{candidates[selected] ?? ''}</span>
        </span>
      </span>
    </span>}
    <span className="kana-field">
      {leading}
      <Field
        {...props}
        ref={setFieldRef}
        value={value}
        aria-describedby={[describedBy, visible ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined}
        onFocus={event => { readSelection(event.currentTarget); setFocused(true); }}
        onBlur={() => { setFocused(false); composing.current = false; setNativeComposition(false); setDismissed(null); }}
        onSelect={event => { if (!composing.current) readSelection(event.currentTarget); }}
        onChange={event => {
          onValueChange(event.currentTarget.value);
          if (!composing.current) readSelection(event.currentTarget);
          setDismissed(null);
        }}
        onCompositionStart={() => { composing.current = true; setNativeComposition(true); }}
        onCompositionEnd={event => { composing.current = false; setNativeComposition(false); readSelection(event.currentTarget); }}
        onKeyDown={onKeyDown}
      />
      {trailing}
    </span>
  </span>;
}
