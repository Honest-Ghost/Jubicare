/**
 * Mic button for a text field (old-app parity: "Type or use the mic"). Tap to talk, live text while
 * speaking, tap again to stop; the transcript is appended to the field (never replaces typing).
 * English (India) / Hindi toggle. Hidden when the device has no speech recognition.
 * Touch-first: 44px targets, no hover-only state, works the same in the browser and the APK.
 */
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import type { FormControl } from '@angular/forms';
import { LucideDynamicIcon, LucideMic, LucideSquare } from '@lucide/angular';
import {
  SpeechInputError,
  SpeechInputService,
  type SpeechLang,
} from '@core/device/speech-input.service';

const LANG_KEY = 'jubicare.voiceLang';

function savedLang(): SpeechLang {
  try {
    return localStorage.getItem(LANG_KEY) === 'hi-IN' ? 'hi-IN' : 'en-IN';
  } catch {
    return 'en-IN';
  }
}

@Component({
  selector: 'app-voice-input',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (speech.supported()) {
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="mic"
          [class.on]="speech.listening()"
          [attr.aria-pressed]="speech.listening()"
          [attr.aria-label]="speech.listening() ? 'Stop voice input' : 'Speak ' + label()"
          [disabled]="control().disabled"
          (click)="toggle()"
        >
          <svg [lucideIcon]="speech.listening() ? stopIcon : micIcon" [size]="18"></svg>
          <span>{{ speech.listening() ? 'Listening… tap to stop' : 'Speak' }}</span>
        </button>
        <div class="langs" role="group" aria-label="Voice language">
          @for (l of langs; track l.value) {
            <button
              type="button"
              [attr.aria-pressed]="lang() === l.value"
              [disabled]="speech.listening()"
              (click)="setLang(l.value)"
            >
              {{ l.label }}
            </button>
          }
        </div>
      </div>
      @if (partial()) {
        <p class="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700" aria-live="polite">
          {{ partial() }}
        </p>
      }
      @if (error()) {
        <p class="mt-2 text-xs text-danger" role="alert">{{ error() }}</p>
      }
    }
  `,
  styles: `
    .mic {
      display: inline-flex;
      min-height: 44px;
      align-items: center;
      gap: 8px;
      padding: 0 14px;
      border: 1px solid var(--border-strong);
      border-radius: 999px;
      background: var(--surface-0);
      color: var(--brand-700);
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
    }
    .mic.on {
      border-color: var(--danger);
      background: var(--danger-50, #fee2e2);
      color: var(--danger);
      animation: pulse 1.2s ease-in-out infinite;
    }
    .mic:disabled {
      opacity: 0.5;
    }
    .mic:focus-visible,
    .langs button:focus-visible {
      outline: 2px solid var(--brand-600);
      outline-offset: 2px;
    }
    .langs {
      display: inline-flex;
      overflow: hidden;
      border: 1px solid var(--border-strong);
      border-radius: 999px;
    }
    .langs button {
      min-width: 52px;
      min-height: 44px;
      border: 0;
      background: var(--surface-0);
      color: var(--text-600);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .langs button[aria-pressed='true'] {
      background: var(--brand-50);
      color: var(--brand-700);
    }
    @keyframes pulse {
      50% {
        box-shadow: 0 0 0 6px rgb(220 38 38 / 0.15);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .mic.on {
        animation: none;
      }
    }
  `,
})
export class VoiceInputComponent {
  protected readonly speech = inject(SpeechInputService);
  readonly control = input.required<FormControl<string | null>>();
  /** Field name for the screen-reader label, e.g. "patient remarks". */
  readonly label = input('text');
  /** Field max length; the appended text is cut to fit. */
  readonly maxLength = input<number>(1000);
  protected readonly micIcon = LucideMic;
  protected readonly stopIcon = LucideSquare;
  protected readonly langs = [
    { value: 'en-IN' as const, label: 'EN' },
    { value: 'hi-IN' as const, label: 'हिं' },
  ];
  protected readonly lang = signal<SpeechLang>(savedLang());
  protected readonly partial = signal('');
  protected readonly error = signal<string | null>(null);

  protected setLang(lang: SpeechLang): void {
    this.lang.set(lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* per-device convenience only */
    }
  }

  protected async toggle(): Promise<void> {
    if (this.speech.listening()) return this.speech.stop();
    this.error.set(null);
    this.partial.set('');
    try {
      const text = await this.speech.start(this.lang(), (t) => this.partial.set(t));
      if (text) this.append(text);
    } catch (e) {
      this.error.set(
        e instanceof SpeechInputError ? e.message : 'Voice input stopped. Please try again.',
      );
    } finally {
      this.partial.set('');
    }
  }

  private append(text: string): void {
    const c = this.control();
    const current = (c.value ?? '').trimEnd();
    const next = (current ? `${current} ${text}` : text).slice(0, this.maxLength());
    c.setValue(next);
    c.markAsDirty();
  }
}
