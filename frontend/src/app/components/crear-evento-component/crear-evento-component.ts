import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CrearEventoDto } from '../../models/evento';
import { ServiceEventos } from '../../services/service.eventos';
import { ToastService } from '../../services/service.toast';
import {
  extractApiErrorMessage,
  formatFechaHoraEs,
  getNowDateTimeLocalMin,
} from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-crear-evento-component',
  standalone: false,
  templateUrl: './crear-evento-component.html',
})
export class CrearEventoComponent implements OnInit {
  private readonly _fb = inject(FormBuilder);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _router = inject(Router);
  private readonly _serviceEventos = inject(ServiceEventos);
  private readonly _toast = inject(ToastService);

  private readonly fechaFuturaValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    if (!value) {
      return null;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return { fechaInvalida: true };
    }
    if (parsed.getTime() < Date.now() - 60_000) {
      return { fechaPasada: true };
    }
    return null;
  };

  private readonly urlOpcionalValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value as string | null)?.trim() ?? '';
    if (!value) {
      return null;
    }
    return /^https?:\/\/.+/i.test(value) ? null : { urlInvalida: true };
  };

  public readonly embedded = input<boolean>(false);

  public readonly isSaving = signal(false);
  public readonly submitError = signal('');
  public readonly imagenError = signal(false);
  public readonly minFechaInicio = signal(getNowDateTimeLocalMin());

  public readonly nombrePreview = signal('');
  public readonly inicioPreview = signal('');
  public readonly lugarPreview = signal('');
  public readonly imagenPreview = signal('');
  public readonly descripcionPreview = signal('');

  public readonly eventoForm = this._fb.group({
    nombre: this._fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
    inicio: this._fb.nonNullable.control('', [Validators.required, this.fechaFuturaValidator]),
    lugar: this._fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
    imagen: this._fb.nonNullable.control('', [this.urlOpcionalValidator, Validators.maxLength(500)]),
    descripcion: this._fb.nonNullable.control('', [Validators.required, Validators.maxLength(1000)]),
  });

  public readonly fechaFormateadaPreview = computed(() => {
    const raw = this.inicioPreview();
    if (!raw) {
      return 'Fecha y hora por definir';
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      return 'Fecha y hora por definir';
    }
    return formatFechaHoraEs(parsed.toISOString());
  });

  ngOnInit(): void {
    this.eventoForm.controls.nombre.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => this.nombrePreview.set(val ?? ''));

    this.eventoForm.controls.inicio.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => this.inicioPreview.set(val ?? ''));

    this.eventoForm.controls.lugar.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => this.lugarPreview.set(val ?? ''));

    this.eventoForm.controls.imagen.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => {
        this.imagenError.set(false);
        this.imagenPreview.set((val ?? '').trim());
      });

    this.eventoForm.controls.descripcion.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => this.descripcionPreview.set(val ?? ''));
  }

  fijarTajamar(): void {
    this.eventoForm.controls.lugar.setValue('Tajamar');
    this.eventoForm.controls.lugar.markAsDirty();
  }

  async guardar(): Promise<void> {
    if (this.isSaving()) {
      return;
    }

    this.submitError.set('');
    this.eventoForm.markAllAsTouched();

    if (this.eventoForm.invalid) {
      this._toast.warning('Revisa los campos obligatorios antes de publicar.', 'Formulario incompleto');
      return;
    }

    const raw = this.eventoForm.getRawValue();
    const fechaInicio = new Date(raw.inicio);
    if (Number.isNaN(fechaInicio.getTime())) {
      this.submitError.set('La fecha y hora de inicio no es válida.');
      return;
    }

    const payload: CrearEventoDto = {
      nombre: raw.nombre.trim(),
      inicio: fechaInicio.toISOString(),
      lugar: raw.lugar.trim(),
      imagen: raw.imagen.trim(),
      descripcion: raw.descripcion.trim(),
    };

    this.isSaving.set(true);

    try {
      await this._serviceEventos.crearEvento(payload);
      this._toast.success('El evento ya aparece en el tablón de T-Llevo.', 'Evento publicado');
      await this._router.navigate(['/']);
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudo publicar el evento.');
      this.submitError.set(msg);
      this._toast.error(msg, 'Error al publicar evento');
    } finally {
      this.isSaving.set(false);
    }
  }

  hasFieldError(controlName: keyof typeof this.eventoForm.controls): boolean {
    const control = this.eventoForm.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }
}