/**
 * Web Speech API Text-to-Speech utility for English and Bengali pronunciation.
 * Gracefully detects browser capabilities and provides speed control.
 */

export interface SpeechOptions {
  rate?: number; // 0.5 to 1.5 (default 0.9 for learners)
  pitch?: number;
  lang?: string; // default 'en-US' or 'en-GB'
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakEnglish(text: string, options: SpeechOptions = {}): void {
  if (!isSpeechSupported()) {
    console.warn('Web Speech API is not supported in this browser.');
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = options.lang || 'en-US';
  utterance.rate = options.rate ?? 0.88; // slightly slower for clear ESL learning
  utterance.pitch = options.pitch ?? 1.0;

  // Attempt to select an English voice if available
  const voices = window.speechSynthesis.getVoices();
  const englishVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
  if (englishVoice) {
    utterance.voice = englishVoice;
  }

  window.speechSynthesis.speak(utterance);
}

// Web Speech API - Speech Recognition (STT)
export function isSpeechRecognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  );
}

export function startSpeechRecognition(callbacks: {
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}): { stop: () => void; abort: () => void } | null {
  if (!isSpeechRecognitionSupported()) {
    callbacks.onError?.('Speech recognition is not supported in this browser.');
    return null;
  }

  try {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      callbacks.onTranscript(final || interim, Boolean(final));
    };

    recognition.onerror = (event: any) => {
      callbacks.onError?.(event.error || 'Speech recognition error');
    };

    recognition.onend = () => {
      callbacks.onEnd?.();
    };

    recognition.start();

    return {
      stop: () => {
        try {
          recognition.stop();
        } catch (_) {}
      },
      abort: () => {
        try {
          recognition.abort();
        } catch (_) {}
      },
    };
  } catch (err: any) {
    callbacks.onError?.(err?.message || 'Failed to start recognition');
    return null;
  }
}

// Browser MediaRecorder Audio Utility
export function isMediaRecorderSupported(): boolean {
  const mediaRecorder = (globalThis as { MediaRecorder?: unknown }).MediaRecorder;
  const mediaDevices = typeof navigator !== 'undefined'
    ? (navigator as unknown as { mediaDevices?: { getUserMedia?: unknown } }).mediaDevices
    : undefined;
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(mediaDevices && typeof mediaDevices.getUserMedia === 'function' && typeof mediaRecorder === 'function')
  );
}
