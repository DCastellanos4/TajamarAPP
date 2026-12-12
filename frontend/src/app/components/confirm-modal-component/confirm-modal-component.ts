import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal-component',
  standalone: false,
  templateUrl: './confirm-modal-component.html',
})
export class ConfirmModalComponent {
  @Input() open = false;
  @Input() title = 'Confirmar acción';
  @Input() description = '';
  @Input() highlightTitle = '';
  @Input() highlightSubtitle = '';
  @Input() confirmText = 'Confirmar';
  @Input() loadingText = 'Procesando...';
  @Input() cancelText = 'Cancelar';
  @Input() variant: 'danger' | 'warning' | 'info' = 'danger';
  @Input() infoItems: string[] = [];
  @Input() isLoading = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && !this.isLoading) {
      this.cancelled.emit();
    }
  }

  onBackdropClick(): void {
    if (!this.isLoading) {
      this.cancelled.emit();
    }
  }

  onCancel(): void {
    if (!this.isLoading) {
      this.cancelled.emit();
    }
  }

  onConfirm(): void {
    if (!this.isLoading) {
      this.confirmed.emit();
    }
  }
}