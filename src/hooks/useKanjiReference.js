import { useCallback, useEffect, useState } from 'react';
import { loadKanji } from '../lib/kanji.mjs';

const KANJI_DATA_BASE = `${import.meta.env.BASE_URL}data/kanji/`;

/**
 * Lazily loads the read-only Kanji Explorer dataset and exposes retry/loading state.
 */
export function useKanjiReference(enabled = true) {
  const [ref, setRef] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setLoading(true);
    setError('');
    loadKanji(KANJI_DATA_BASE)
      .then((loaded) => {
        if (!active) return;
        setRef(loaded);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load Kanji reference data.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled, attempt]);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  return { ref, loading, error, retry };
}
