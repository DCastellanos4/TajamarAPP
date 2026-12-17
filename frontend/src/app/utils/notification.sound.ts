import type { ToastVariant } from '../models/notification';

type AudioContextCompatible = typeof AudioContext;

let audioContext: AudioContext | null = null;
let listenersAttached = false;

function getAudioContext(): AudioContext | null {
  try {
    const AudioContextConstructor: AudioContextCompatible | undefined =
      typeof window !== 'undefined' ? window.AudioContext : undefined;

    if (!AudioContextConstructor) {
      return null;
    }

    if (!audioContext) {
      audioContext = new AudioContextConstructor();
    }

    return audioContext;
  } catch {
    return null;
  }
}

export function playNotificationChime(variant: ToastVariant): void {
  const context = getAudioContext();

  if (!context || context.state !== 'running') {
    return;
  }

  const now = context.currentTime;

  const playTone = (frequency: number, startTime: number): void => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.12, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.22);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + 0.23);
  };

  const alerta = variant === 'error' || variant === 'warning';
  playTone(alerta ? 523 : 660, now);
  playTone(alerta ? 392 : 880, now + 0.13);
}

export function attachAudioUnlockListeners(): void {
  if (typeof window === 'undefined' || listenersAttached) {
    return;
  }

  listenersAttached = true;

  const unlockAudio = (): void => {
    const context = getAudioContext();

    if (context?.state === 'suspended') {
      void context.resume();
    }
  };

  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
}