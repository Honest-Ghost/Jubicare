/**
 * Voice-to-text for free-text fields (old-app parity: Patient Remarks mic).
 *
 * - APK (Capacitor): Android's on-device SpeechRecognizer through
 *   `@capacitor-community/speech-recognition` (needs RECORD_AUDIO, declared in the manifest;
 *   the runtime prompt is requested on first use).
 * - Browser: the Web Speech API (Chrome / Edge / Safari). Firefox has none → `supported` is false
 *   and the mic button hides itself.
 *
 * One session at a time. `start()` streams partial text through `onPartial` and resolves with the
 * final transcript ('' if nothing was heard). `stop()` ends the session early and keeps what was said.
 */
import { Injectable, NgZone, inject, signal } from '@angular/core';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

export type SpeechLang = 'en-IN' | 'hi-IN';

export class SpeechInputError extends Error {
  constructor(
    readonly reason: 'unsupported' | 'denied' | 'no-speech' | 'failed',
    message: string,
  ) {
    super(message);
  }
}

/** Minimal Web Speech API surface (not in lib.dom for every TS target). */
interface WebRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<WebResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
interface WebResult {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
type WebRecognitionCtor = new () => WebRecognition;

function webRecognitionCtor(): WebRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, WebRecognitionCtor | undefined>;
  return w['SpeechRecognition'] ?? w['webkitSpeechRecognition'] ?? null;
}

@Injectable({ providedIn: 'root' })
export class SpeechInputService {
  private readonly zone = inject(NgZone);
  private readonly native = Capacitor.isNativePlatform();
  /** True when this device can do voice input (native always tries; web needs the API). */
  readonly supported = signal(this.native || webRecognitionCtor() !== null);
  readonly listening = signal(false);
  private stopper: (() => void) | null = null;

  async start(lang: SpeechLang, onPartial: (text: string) => void): Promise<string> {
    if (this.listening()) this.stop();
    return this.native ? this.startNative(lang, onPartial) : this.startWeb(lang, onPartial);
  }

  stop(): void {
    this.stopper?.();
  }

  /** Speech service present and microphone permission granted (asks on first use). */
  private async ensureNativeReady(): Promise<void> {
    const { available } = await SpeechRecognition.available();
    if (!available) {
      this.supported.set(false);
      throw new SpeechInputError('unsupported', 'Voice input is not available on this phone.');
    }
    let perm = await SpeechRecognition.checkPermissions();
    if (perm.speechRecognition !== 'granted') perm = await SpeechRecognition.requestPermissions();
    if (perm.speechRecognition !== 'granted') {
      throw new SpeechInputError('denied', 'Allow microphone access to use voice input.');
    }
  }

  private async startNative(lang: SpeechLang, onPartial: (t: string) => void): Promise<string> {
    await this.ensureNativeReady();
    let latest = '';
    const handles: PluginListenerHandle[] = [];
    return new Promise<string>((resolve, reject) => {
      const finish = () => {
        handles.forEach((h) => void h.remove());
        this.stopper = null;
        this.zone.run(() => {
          this.listening.set(false);
          resolve(latest.trim());
        });
      };
      void (async () => {
        handles.push(
          await SpeechRecognition.addListener('partialResults', (d) => {
            latest = d.matches?.[0] ?? latest;
            this.zone.run(() => onPartial(latest));
          }),
          await SpeechRecognition.addListener('listeningState', (s) => {
            if (s.status === 'stopped') finish();
          }),
        );
        this.stopper = () => void SpeechRecognition.stop();
        this.zone.run(() => this.listening.set(true));
        try {
          await SpeechRecognition.start({ language: lang, partialResults: true, popup: false });
        } catch (e) {
          handles.forEach((h) => void h.remove());
          this.stopper = null;
          this.zone.run(() => this.listening.set(false));
          reject(new SpeechInputError('failed', String((e as Error)?.message ?? e)));
        }
      })();
    });
  }

  private startWeb(lang: SpeechLang, onPartial: (t: string) => void): Promise<string> {
    const Ctor = webRecognitionCtor();
    if (!Ctor) return Promise.reject(new SpeechInputError('unsupported', 'No voice input here.'));
    const rec = Object.assign(new Ctor(), {
      lang,
      interimResults: true,
      continuous: true,
      maxAlternatives: 1,
    });
    const t = { final: '', interim: '' };
    let failure: SpeechInputError | null = null;
    return new Promise<string>((resolve, reject) => {
      rec.onresult = (e) => {
        collect(e, t);
        this.zone.run(() => onPartial(`${t.final}${t.interim}`.trim()));
      };
      rec.onerror = (e) => (failure = webError(e.error));
      rec.onend = () => {
        this.stopper = null;
        this.zone.run(() => {
          this.listening.set(false);
          const text = `${t.final}${t.interim}`.trim();
          if (failure && !text) reject(failure);
          else resolve(text);
        });
      };
      this.stopper = () => rec.stop();
      this.listening.set(true);
      try {
        rec.start();
      } catch {
        this.listening.set(false);
        this.stopper = null;
        reject(new SpeechInputError('failed', 'Voice input could not start.'));
      }
    });
  }
}

/** Folds a Web Speech result event into the running final + interim transcript. */
function collect(
  e: { resultIndex: number; results: ArrayLike<WebResult> },
  t: { final: string; interim: string },
): void {
  t.interim = '';
  for (let i = e.resultIndex; i < e.results.length; i++) {
    const r = e.results[i] as WebResult;
    if (r.isFinal) t.final += `${r[0].transcript} `;
    else t.interim += r[0].transcript;
  }
}

/** Web Speech API error code → message the counsellor can act on (null = user stopped it). */
function webError(code: string): SpeechInputError | null {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return new SpeechInputError('denied', 'Allow microphone access to use voice input.');
    case 'no-speech':
      return new SpeechInputError('no-speech', "Didn't catch that. Tap the mic and speak again.");
    case 'aborted':
      return null;
    default:
      return new SpeechInputError('failed', 'Voice input stopped. Please try again.');
  }
}
