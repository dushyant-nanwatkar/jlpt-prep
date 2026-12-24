// Web Speech API wrapper with Japanese Voice discovery and speed control
let japaneseVoice = null;
let voicesLoaded = false;

function initVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const updateVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    // Prioritize natural/Google/Apple Japanese voices
    japaneseVoice = 
      voices.find(v => v.lang.startsWith('ja') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Premium') || v.name.includes('Kyoko') || v.name.includes('Otoya'))) ||
      voices.find(v => v.lang.startsWith('ja') || v.lang === 'ja_JP' || v.lang === 'ja-JP') ||
      null;
    voicesLoaded = true;
  };

  updateVoice();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = updateVoice;
  }
}

initVoices();

export function speakJapanese(text, rate = 1.0, { requireJapaneseVoice = false, onError } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return false;

  try {
    const voice = japaneseVoice || window.speechSynthesis.getVoices().find(item => /^ja\b/i.test(item.lang));
    if (requireJapaneseVoice && !voice) return false;
    window.speechSynthesis.cancel(); // Stop any pending utterance
    const cleanText = text.replace(/[\(\)\[\]\{\}「」『』]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ja-JP';
    utterance.rate = Math.max(0.5, Math.min(2.0, rate));

    if (voice) utterance.voice = voice;
    if (onError) utterance.onerror = event => {
      if (!['canceled', 'interrupted'].includes(event.error)) onError(event);
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    console.warn('TTS playback error:', err);
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
