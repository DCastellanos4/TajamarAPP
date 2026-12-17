import { ChangeDetectorRef, Component, Input, inject } from '@angular/core';
import { AbstractControl, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { CrearEventoDto } from '../../models/evento';
import { EventosService } from '../../services/eventos';
import { ToastService } from '../../services/service.toast';

@Component({
  selector: 'app-crear-evento-component',
  standalone: false,
  templateUrl: './crear-evento-component.html',
  styleUrl: './crear-evento-component.css',
})
export class CrearEventoComponent {
  @Input() embedded = false;

  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);
  private eventosService = inject(EventosService);
  private toast = inject(ToastService);
  private router = inject(Router);

  cargando = false;
  enviado = false;
  vistaPrevia = true;

  fechaMinima = this.obtenerFechaMinima();

  eventoForm = this.fb.group({
    nombre: ['', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(100)
    ]],
    inicio: ['', [Validators.required, (control: AbstractControl) =>
      !control.value || Date.parse(control.value) > Date.now() ? null : { fechaPasada: true }
    ]],
    lugar: ['', [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(150)
    ]],
    imagen: ['', Validators.pattern(/^https?:\/\/.+/i)],
    descripcion: ['', [
      Validators.required,
      Validators.minLength(20),
      Validators.maxLength(2000)
    ]]
  });

  get nombre() {
    return this.eventoForm.get('nombre');
  }

  get inicio() {
    return this.eventoForm.get('inicio');
  }

  get lugar() {
    return this.eventoForm.get('lugar');
  }

  get imagen() {
    return this.eventoForm.get('imagen');
  }

  get descripcion() {
    return this.eventoForm.get('descripcion');
  }

  get formularioValido(): boolean {
    return this.eventoForm.valid;
  }

  obtenerFechaMinima(): string {
    const ahora = new Date();
    const desfase = ahora.getTimezoneOffset() * 60000;

    return new Date(ahora.getTime() - desfase)
      .toISOString()
      .slice(0, 16);
  }

  fijarTajamar(): void {
    this.eventoForm.patchValue({
      lugar: 'Tajamar'
    });
  }

  alternarVistaPrevia(): void {
    this.vistaPrevia = !this.vistaPrevia;
  }

  obtenerFechaFormateada(): string {
    const fecha = this.inicio?.value;

    if (!fecha) {
      return 'Fecha pendiente';
    }

    return new Date(fecha).toLocaleString('es-ES', {
      dateStyle: 'long',
      timeStyle: 'short'
    });
  }

  enviarEvento(): void {
    if (this.cargando) return;
    this.inicio?.updateValueAndValidity();
    this.enviado = true;

    if (this.eventoForm.invalid) {
      this.eventoForm.markAllAsTouched();
      this.toast.warning(
        'Revisa los campos obligatorios antes de continuar.'
      );
      return;
    }

    const valores = this.eventoForm.getRawValue();

    const datos: CrearEventoDto = {
      nombre: valores.nombre!.trim(),
      inicio: new Date(valores.inicio!).toISOString(),
      lugar: valores.lugar!.trim(),
      imagen: valores.imagen?.trim() || '',
      descripcion: valores.descripcion!.trim()
    };

    this.cargando = true;

    this.eventosService.crearEvento(datos)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (respuesta) => {
          this.toast.success('El evento se ha publicado correctamente.');
          this.router.navigate(['/eventos', respuesta.id]);
        },
        error: (error) => {
          if (error.status === 403) {
            this.toast.error(
              'No tienes permisos para publicar eventos. Necesitas el rol de gestor de eventos.'
            );
            return;
          }

          if (error.status === 401) {
            this.toast.error(
              'Tu sesión ha caducado. Inicia sesión de nuevo.'
            );
            return;
          }

          this.toast.error(
            'No se ha podido publicar el evento. Inténtalo de nuevo.'
          );
        }
      });
  }
}