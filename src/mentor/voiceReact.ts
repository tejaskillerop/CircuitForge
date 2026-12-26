import { useEffect, useState } from 'react';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  sparkyVoice,
  SparkyVoiceSettings,
} from './voiceEngine';

export interface SparkyVoiceHookState {
  settings: SparkyVoiceSettings;
  isSpeaking: boolean;
  isMicOpen: boolean;
  caption: string;
  voices: SpeechSynthesisVoice[];
  ttsSupported: boolean;
  micSupported: boolean;
}

function snapshotVoiceState(): SparkyVoiceHookState {
  return {
    settings: sparkyVoice.getSettings(),
    isSpeaking: sparkyVoice.isSpeaking(),
    isMicOpen: sparkyVoice.isMicOpen(),
    caption: sparkyVoice.getCurrentCaption(),
    voices: sparkyVoice.getAvailableVoices(),
    ttsSupported: isSpeechSynthesisSupported(),
    micSupported: isSpeechRecognitionSupported(),
  };
}

export function useSparkyVoice(): SparkyVoiceHookState {
  const [state, setState] = useState<SparkyVoiceHookState>(snapshotVoiceState);

  useEffect(() => {
    const sync = () => setState(snapshotVoiceState());
    const unsub = sparkyVoice.subscribeState(sync);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', sync);
    }

    sync();
    return () => {
      unsub();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', sync);
      }
    };
  }, []);

  return state;
}
