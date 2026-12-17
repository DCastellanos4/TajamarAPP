import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-confirm-modal-component',
  standalone: false,
  templateUrl: './confirm-modal-component.html',
})
export class ConfirmModalComponent {
  readonly open = input(false);
  readonly title = input('Confirmar acción');
  readonly description = input('');
  readonly highlightTitle = input('');
  readonly highlightSubtitle = input('');
  readonly confirmText = input('Confirmar');
  readonly loadingText = input('Procesando…');
  readonly cancelText = input('Volver');
  readonly variant = input<'danger' | 'warning' | 'info'>('danger');
  readonly infoItems = input<string[]>([]);
  readonly errorMessage = input('');
  readonly isLoading = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog()?.nativeElement;
      if (this.open() && element && !element.open) {
        element.showModal();
      } else if (!this.open() && element?.open) {
        element.close();
      }
    });
  }

  cancelar(): void {
    if (!this.isLoading()) this.cancelled.emit();
  }
}
