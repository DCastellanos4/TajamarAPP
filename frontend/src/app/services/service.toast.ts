import { Injectable, signal } from '@angular/core';
import {
  ToastItem,
  ToastOptions,
  ToastVariant
} from '../models/notification';
import {
  attachAudioUnlockListeners,
  playNotificationChime
} from '../utils/notification.sound';

interface ToastTimerEntry {
  handle: ReturnType<typeof setTimeout>;
  remaining: number;
  startedAt: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly MAX_TOASTS = 5;
  private readonly DEFAULT_DURATION = 4000;
  private readonly LIVE_DURATION = 6500;
  private readonly EXIT_ANIMATION_MS = 230;
  private readonly SOUND_MUTE_KEY = 'rutatech_sound_muted';

  private nextId = 1;
  private readonly timers = new Map<number, ToastTimerEntry>();

  public readonly toasts = signal<ToastItem[]>([]);
  public readonly soundEnabled = signal<boolean>(
    this.readInitialSoundPreference()
  );

  constructor() {
    attachAudioUnlockListeners();
  }

  success(message: string, title?: string, options?: ToastOptions): number {
    return this.enqueue('success', message, title, options);
  }

  error(message: string, title?: string, options?: ToastOptions): number {
    return this.enqueue('error', message, title, options);
  }

  warning(message: string, title?: string, options?: ToastOptions): number {
    return this.enqueue('warning', message, title, options);
  }

  info(message: string, title?: string, options?: ToastOptions): number {
    return this.enqueue('info', message, title, options);
  }

  live(
    variant: ToastVariant,
    message: string,
    title?: string,
    options?: ToastOptions
  ): number {
    return this.enqueue(variant, message, title, {
      ...options,
      live: true,
      badge: options?.badge ?? 'En vivo',
      sound: options?.sound ?? true,
      duration: options?.duration ?? this.LIVE_DURATION
    });
  }

  dismiss(id: number): void {
    const existing = this.toasts().find(toast => toast.id === id);

    if (!existing || existing.closing) {
      return;
    }

    this.clearTimer(id);

    this.toasts.update(list =>
      list.map(toast =>
        toast.id === id ? { ...toast, closing: true } : toast
      )
    );

    setTimeout(() => {
      this.toasts.update(list =>
        list.filter(toast => toast.id !== id)
      );
    }, this.EXIT_ANIMATION_MS);
  }

  pause(id: number): void {
    const entry = this.timers.get(id);

    if (!entry) {
      return;
    }

    clearTimeout(entry.handle);

    const elapsed = Date.now() - entry.startedAt;
    entry.remaining = Math.max(0, entry.remaining - elapsed);
  }

  resume(id: number): void {
    const entry = this.timers.get(id);
    const toast = this.toasts().find(item => item.id === id);

    if (!entry || !toast || toast.closing) {
      return;
    }

    if (entry.remaining <= 0) {
      this.dismiss(id);
      return;
    }

    entry.startedAt = Date.now();
    entry.handle = setTimeout(
      () => this.dismiss(id),
      entry.remaining
    );
  }

  clear(): void {
    this.timers.forEach(entry => clearTimeout(entry.handle));
    this.timers.clear();
    this.toasts.set([]);
  }

  toggleSound(): void {
    const next = !this.soundEnabled();
    this.soundEnabled.set(next);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.SOUND_MUTE_KEY, String(!next));
      } catch {
        // Si el navegador bloquea localStorage, mantenemos el estado actual.
      }
    }
  }

  private enqueue(
    variant: ToastVariant,
    message: string,
    title?: string,
    options?: ToastOptions
  ): number {
    const id = this.nextId++;
    const duration = Math.max(
      1500,
      options?.duration ?? this.DEFAULT_DURATION
    );

    const item: ToastItem = {
      id,
      variant,
      title,
      message,
      duration,
      live: Boolean(options?.live),
      badge: options?.badge,
      actionLabel: options?.actionLabel,
      route: options?.route,
      queryParams: options?.queryParams,
      closing: false
    };

    this.toasts.update(current => {
      const next = [...current, item];

      while (next.length > this.MAX_TOASTS) {
        const evicted = next.shift();

        if (evicted) {
          this.clearTimer(evicted.id);
        }
      }

      return next;
    });

    this.startTimer(id, duration);

    if (options?.sound === true && this.soundEnabled()) {
      playNotificationChime(variant);
    }

    return id;
  }

  private startTimer(id: number, duration: number): void {
    this.clearTimer(id);

    const handle = setTimeout(
      () => this.dismiss(id),
      duration
    );

    this.timers.set(id, {
      handle,
      remaining: duration,
      startedAt: Date.now()
    });
  }

  private clearTimer(id: number): void {
    const entry = this.timers.get(id);

    if (entry) {
      clearTimeout(entry.handle);
      this.timers.delete(id);
    }
  }

  private readInitialSoundPreference(): boolean {
    if (typeof window === 'undefined') {
      return true;
    }

    try {
      return localStorage.getItem(this.SOUND_MUTE_KEY) !== 'true';
    } catch {
      return true;
    }
  }
}