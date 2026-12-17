import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../../services/service.toast';
import { ToastItem } from '../../models/notification';

@Component({
  selector: 'app-toast-container-component',
  standalone: false,
  templateUrl: './toast-container-component.html',
  styleUrl: './toast-container-component.css'
})
export class ToastContainerComponent {
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  public readonly toasts = this.toast.toasts;
  public readonly soundEnabled = this.toast.soundEnabled;

  cerrar(id: number, event: Event): void {
    event.stopPropagation();
    this.toast.dismiss(id);
  }

  onToastClick(toast: ToastItem): void {
    if (!toast.route) {
      return;
    }

    this.toast.dismiss(toast.id);

    void this.router.navigate([toast.route], {
      queryParams: toast.queryParams
    });
  }

  toggleSonido(event: Event): void {
    event.stopPropagation();
    this.toast.toggleSound();
  }

  pausar(id: number): void {
    this.toast.pause(id);
  }

  reanudar(id: number): void {
    this.toast.resume(id);
  }
}