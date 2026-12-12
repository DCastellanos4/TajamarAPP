import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../../services/service.toast';
import { ToastItem, ToastVariant } from '../../models/notification';

@Component({
  selector: 'app-toast-container-component',
  standalone: false,
  templateUrl: './toast-container-component.html',
})
export class ToastContainerComponent {
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  public readonly toasts = this._toast.toasts;
  public readonly soundEnabled = this._toast.soundEnabled;

  cerrar(id: number, event: Event): void {
    event.stopPropagation();
    this._toast.dismiss(id);
  }

  onToastClick(toast: ToastItem): void {
    if (!toast.route) {
      return;
    }
    this._toast.dismiss(toast.id);
    void this._router.navigate([toast.route], {
      queryParams: toast.queryParams,
    });
  }

  toggleSonido(event: Event): void {
    event.stopPropagation();
    this._toast.toggleSound();
  }

  pausar(id: number): void {
    this._toast.pause(id);
  }

  reanudar(id: number): void {
    this._toast.resume(id);
  }

  getCardClasses(variant: ToastVariant): string {
    switch (variant) {
      case 'success':
        return 'border-emerald-500/40 bg-[#111827]/95 shadow-emerald-950/30';
      case 'error':
        return 'border-rose-500/40 bg-[#111827]/95 shadow-rose-950/30';
      case 'warning':
        return 'border-amber-500/40 bg-[#111827]/95 shadow-amber-950/30';
      default:
        return 'border-indigo-500/40 bg-[#111827]/95 shadow-indigo-950/30';
    }
  }

  getAccentClasses(variant: ToastVariant): string {
    switch (variant) {
      case 'success':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'error':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      case 'warning':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      default:
        return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    }
  }

  getProgressClasses(variant: ToastVariant): string {
    switch (variant) {
      case 'success':
        return 'bg-emerald-400';
      case 'error':
        return 'bg-rose-400';
      case 'warning':
        return 'bg-amber-400';
      default:
        return 'bg-indigo-400';
    }
  }

  getDotClasses(variant: ToastVariant): string {
    switch (variant) {
      case 'success':
        return 'bg-emerald-400';
      case 'error':
        return 'bg-rose-400';
      case 'warning':
        return 'bg-amber-400';
      default:
        return 'bg-indigo-400';
    }
  }
}