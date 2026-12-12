import { ToastVariant } from "../models/notification";


type AudioContextConstructor = typeof AudioContext;

let sharedAudioContext: AudioContext | null = null;
let listenersAttached = false;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

function getOrCreateContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) {
    return null;
  }
  if (!sharedAudioContext) {
    sharedAudioContext = new Ctor();
  }
  return sharedAudioContext;
}

export function attachAudioUnlockListeners(): void {
  if (typeof window === 'undefined' || listenersAttached) {
    return;
  }
  listenersAttached = true;

  const unlock = (): void => {
    try {
      const ctx = getOrCreateContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      return;
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true, once: true });
  window.addEventListener('keydown', unlock, { passive: true, once: true });
}

export function playNotificationChime(variant: ToastVariant): void {
  try {
    const ctx = getOrCreateContext();
    if (!ctx) {
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const tones =
      variant === 'error' || variant === 'warning'
        ? [523.25, 392.0]
        : [659.25, 880.0];

    tones.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = now + index * 0.11;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.15, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.28);

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(startAt);
      oscillator.stop(startAt + 0.3);
    });
  } catch {
    return;
  }
}