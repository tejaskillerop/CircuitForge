import { analyzeMentorContext } from './contextReader';
import {
  createMentorProvider,
  loadMentorSettings,
  MentorLLMProvider,
} from './aiProvider';
import {
  getSpeechRecognitionCtor,
  sparkyVoice,
  SparkyVoiceController,
  SpeechRecognitionInstanceLike,
} from './voiceEngine';
import { formatForSpeech } from './voiceFormatter';
import { useSparkyLiveStore } from '@/state/useSparkyLiveStore';

/**
 * Extracts completed short sentences cleanly from a streaming LLM buffer
 * so Sparky can start speaking within ~1 second while text continues streaming.
 */
export function extractCompleteSentences(
  fullText: string,
  alreadyConsumedChars: number
): { sentences: string[]; nextConsumedChars: number } {
  const unseen = fullText.slice(alreadyConsumedChars);
  const sentences: string[] = [];
  const regex = /[^.!?\n]+(?:[.!?]+(?=\s|$)|\n+)/g;
  let match: RegExpExecArray | null;
  let lastEnd = 0;

  while ((match = regex.exec(unseen)) !== null) {
    const raw = match[0].trim();
    lastEnd = match.index + match[0].length;
    if (!raw) continue;
    const cleaned = formatForSpeech(raw, 1);
    if (cleaned.length >= 2) {
      sentences.push(cleaned);
    }
  }

  return {
    sentences,
    nextConsumedChars: alreadyConsumedChars + lastEnd,
  };
}

export interface LiveCallDependencies {
  recognitionCtor?: (new () => SpeechRecognitionInstanceLike) | null;
  voice?: SparkyVoiceController;
  createProvider?: () => MentorLLMProvider;
}

class SparkyLiveCallManager {
  private rec: SpeechRecognitionInstanceLike | null = null;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private deps: LiveCallDependencies = {};
  private turnSeq = 0;
  private active = false;
  private latestTranscript = '';

  configureForTests(deps: LiveCallDependencies): void {
    this.deps = deps;
  }

  resetForTests(): void {
    this.endCall();
    this.deps = {};
    this.turnSeq = 0;
    this.latestTranscript = '';
  }

  private getVoice(): SparkyVoiceController {
    return this.deps.voice ?? sparkyVoice;
  }

  private getRecCtor(): (new () => SpeechRecognitionInstanceLike) | null {
    if ('recognitionCtor' in this.deps) {
      return this.deps.recognitionCtor ?? null;
    }
    return getSpeechRecognitionCtor();
  }

  private getProvider(): MentorLLMProvider {
    if (this.deps.createProvider) return this.deps.createProvider();
    return createMentorProvider(loadMentorSettings());
  }

  isCallActive(): boolean {
    return this.active;
  }

  /**
   * Starts a continuous hands-free phone-call session with Sparky Cloud.
   * Falls back politely if SpeechRecognition is unavailable in the browser.
   */
  startCall(): boolean {
    const live = useSparkyLiveStore.getState();
    const Ctor = this.getRecCtor();

    if (!Ctor) {
      this.active = false;
      live.setCallState('unsupported');
      live.setMood('curious');
      live.setCallError(
        'Continuous voice input requires Chrome or Edge Web Speech API. Text chat still works seamlessly!'
      );
      live.setBubbleText('Voice input isn’t supported here — open Chat to type!');
      return false;
    }

    this.endCall();
    this.active = true;
    this.turnSeq += 1;
    live.setCallError(null);
    live.setCallTranscript('');
    live.setCallReplyText('');
    live.setMood('curious');

    if (live.pushToTalkOnly) {
      live.setCallState('listening');
      live.setBubbleText('Call ready — hold Mic to speak!');
      return true;
    }

    this.openListeningWindow();
    return true;
  }

  openListeningWindow(): boolean {
    if (!this.active) return false;
    const Ctor = this.getRecCtor();
    if (!Ctor) return false;
    const voice = this.getVoice();
    const live = useSparkyLiveStore.getState();

    this.stopRecognitionInstance();
    voice.stopSpeaking('mic-opened');
    voice.setMicOpen(true);
    live.setCallState('listening');
    live.setMood('curious');
    this.latestTranscript = '';
    live.setCallTranscript('');

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (ev) => {
        if (!this.active) return;
        let combined = '';
        let hasFinal = false;
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const item = ev.results[i];
          const t = item[0]?.transcript ?? '';
          if (t) combined += (combined ? ' ' : '') + t.trim();
          if (item.isFinal) hasFinal = true;
        }
        const trimmed = combined.trim();
        if (!trimmed) return;

        // Immediate barge-in interruption if Sparky is currently speaking!
        const storeNow = useSparkyLiveStore.getState();
        if (
          (storeNow.callState === 'speaking' || storeNow.callState === 'thinking') &&
          storeNow.bargeInEnabled
        ) {
          this.interruptForUserSpeech();
        }

        this.latestTranscript = trimmed;
        storeNow.setCallTranscript(trimmed);

        if (!storeNow.pushToTalkOnly) {
          if (this.pauseTimer) clearTimeout(this.pauseTimer);
          this.pauseTimer = setTimeout(
            () => {
              if (this.active && this.latestTranscript.trim()) {
                void this.submitTurn(this.latestTranscript);
              }
            },
            hasFinal ? 550 : 950
          );
        }
      };

      rec.onerror = () => {
        if (!this.active) return;
        // Switch gently to listening ready or show permission note
        voice.setMicOpen(false);
        const s = useSparkyLiveStore.getState();
        if (s.callState === 'listening') {
          s.setCallError('Mic paused or blocked — check mic permission or tap Push-to-Talk.');
        }
      };

      rec.onend = () => {
        this.rec = null;
        if (!this.active) return;
        const s = useSparkyLiveStore.getState();
        // Auto-reopen continuous hands-free mic if idle/listening & not push-to-talk
        if (s.callState === 'listening' && !s.pushToTalkOnly && !this.pauseTimer) {
          setTimeout(() => {
            if (this.active && useSparkyLiveStore.getState().callState === 'listening') {
              this.openListeningWindow();
            }
          }, 180);
        }
      };

      this.rec = rec;
      rec.start();
      return true;
    } catch {
      voice.setMicOpen(false);
      live.setCallError('Could not open microphone — use Push-to-Talk or text chat.');
      return false;
    }
  }

  /**
   * Stops Sparky speaking immediately on user voice interruption or button press.
   */
  interruptForUserSpeech(): void {
    this.turnSeq += 1;
    const voice = this.getVoice();
    voice.stopSpeaking('interrupted');
    useSparkyLiveStore.getState().setCallState('listening');
    useSparkyLiveStore.getState().setMood('curious');
    if (!voice.isMicOpen()) {
      voice.setMicOpen(true);
    }
  }

  /**
   * Sends the captured turn to Sparky Cloud (with live circuit state + chat history),
   * streams text incrementally, and starts speaking short sentences as they arrive.
   */
  async submitTurn(rawTranscript: string): Promise<void> {
    const question = rawTranscript.trim();
    const initialCallState = useSparkyLiveStore.getState().callState;
    const isUnsupportedFallback = !this.active && initialCallState === 'unsupported';
    if (!question || (!this.active && !isUnsupportedFallback)) return;

    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }

    const myTurn = ++this.turnSeq;
    const voice = this.getVoice();
    const live = useSparkyLiveStore.getState();

    // Pause active listening during Sparky's spoken reply so TTS doesn't loop into mic
    this.stopRecognitionInstance();
    voice.setMicOpen(false);
    if (!isUnsupportedFallback) {
      live.setCallState('thinking');
    }
    live.setMood('thinking');
    live.setCallReplyText('');
    live.setCallError(isUnsupportedFallback ? live.callError : null);

    let consumedChars = 0;
    let spokeAnySentence = false;

    try {
      const analysis = analyzeMentorContext();
      const provider = this.getProvider();
      const reply = await provider.generateReply({
        userMessage: question,
        history: live.callHistory,
        analysis,
        onChunk: (partial: string) => {
          if ((!this.active && !isUnsupportedFallback) || myTurn !== this.turnSeq) return;
          useSparkyLiveStore.getState().setCallReplyText(partial);

          const { sentences, nextConsumedChars } = extractCompleteSentences(
            partial,
            consumedChars
          );
          if (sentences.length > 0) {
            consumedChars = nextConsumedChars;
            if (!isUnsupportedFallback) {
              useSparkyLiveStore.getState().setCallState('speaking');
            }
            useSparkyLiveStore.getState().setMood('talking');
            for (const s of sentences) {
              if (!voice.getSettings().muted) {
                if (!spokeAnySentence) {
                  voice.speak(s, { category: 'reply', maxSentences: 1, interrupt: true });
                } else {
                  voice.speakQueuedSentence(s);
                }
                spokeAnySentence = true;
              }
            }
          }
        },
      });

      if ((!this.active && !isUnsupportedFallback) || myTurn !== this.turnSeq) return;

      const storeNow = useSparkyLiveStore.getState();
      storeNow.setCallReplyText(reply.text);
      storeNow.appendCallTurn(question, reply.text);
      if (reply.highlight) {
        storeNow.setAnchor(
          {
            partInstanceId: reply.highlight.partInstanceIds[0],
            pinRef: reply.highlight.pinRefs[0],
            wireId: reply.highlight.wireIds?.[0],
          },
          reply.highlight
        );
      }

      // Flush remainder sentence(s) cleanly
      const tail = formatForSpeech(reply.text.slice(consumedChars), 2);
      if (tail && !voice.getSettings().muted) {
        if (!isUnsupportedFallback) {
          storeNow.setCallState('speaking');
        }
        storeNow.setMood('talking');
        if (!spokeAnySentence) {
          voice.speak(tail, { category: 'reply', maxSentences: 2, interrupt: true });
        } else {
          voice.speakQueuedSentence(tail);
        }
        spokeAnySentence = true;
      }

      if (isUnsupportedFallback) {
        storeNow.setCallState('unsupported');
        storeNow.setMood(spokeAnySentence ? 'talking' : 'happy');
        return;
      }

      // Automatically re-arm continuous hands-free mic after speech completes!
      if (!storeNow.pushToTalkOnly) {
        this.waitForSpeechDoneThenListen(myTurn, spokeAnySentence);
      } else {
        storeNow.setCallState('listening');
        storeNow.setMood('idle');
      }
    } catch {
      if ((!this.active && !isUnsupportedFallback) || myTurn !== this.turnSeq) return;
      if (isUnsupportedFallback) {
        live.setMood('worried');
        return;
      }
      live.setCallError('Lost connection to Sparky Cloud — switching back to listen.');
      if (!live.pushToTalkOnly) {
        this.openListeningWindow();
      } else {
        live.setCallState('listening');
        live.setMood('worried');
      }
    }
  }

  private waitForSpeechDoneThenListen(myTurn: number, hadSpeech: boolean): void {
    const voice = this.getVoice();
    if (!hadSpeech || !voice.isSpeaking()) {
      if (this.active && myTurn === this.turnSeq) {
        this.openListeningWindow();
      }
      return;
    }

    const unsub = voice.subscribeEvents((ev) => {
      if (ev.type === 'speaking-stopped') {
        unsub();
        if (this.active && myTurn === this.turnSeq) {
          this.openListeningWindow();
        }
      }
    });
  }

  private stopRecognitionInstance(): void {
    if (this.rec) {
      try {
        this.rec.stop();
      } catch {
        // Ignore browser stop errors
      }
      this.rec = null;
    }
  }

  endCall(): void {
    this.active = false;
    this.turnSeq += 1;
    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    this.stopRecognitionInstance();
    const voice = this.getVoice();
    voice.stopListening();
    voice.stopSpeaking('esc');
    const live = useSparkyLiveStore.getState();
    live.resetCallSession();
    live.setMood('idle');
  }
}

export const sparkyLiveCall = new SparkyLiveCallManager();
