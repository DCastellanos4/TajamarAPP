import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output
} from '@angular/core';
import { AlertasService } from '../../services/alertas';

@Component({
  selector: 'app-alerta-sos-modal',
  standalone: false,
  styleUrl: './alerta-sos-modal.css',
  templateUrl: './alerta-sos-modal.html',
})
export class AlertaSosModal {

  @Input() visible = false;

  @Output() cerrar = new EventEmitter<void>();
  @Output() alertaCreada = new EventEmitter<void>();

  public zona = '';
  public horaLimite = '';
  public cargando = false;
  public error = '';

  public horaMinima = '';

  constructor(
    private alertasService: AlertasService
  ) {}

  @HostListener('document:keydown.escape')
  alPulsarEscape(): void {
    if (this.visible && !this.cargando) {
      this.cerrarModal();
    }
  }

  actualizarHoraMinima(): void {
    const ahora = new Date();
    const desfase = ahora.getTimezoneOffset() * 60000;

    this.horaMinima = new Date(
      ahora.getTime() - desfase
    ).toISOString().slice(0, 16);
  }

  establecerMinutos(minutos: number): void {
    const fecha = new Date();
    fecha.setMinutes(fecha.getMinutes() + minutos);

    const desfase = fecha.getTimezoneOffset() * 60000;

    this.horaLimite = new Date(
      fecha.getTime() - desfase
    ).toISOString().slice(0, 16);

    this.error = '';
  }

  publicarAlerta(): void {
    if (this.cargando) {
      return;
    }

    this.error = '';

    const zonaLimpia = this.zona.trim();

    if (!zonaLimpia) {
      this.error = 'Indica la zona donde necesitas ayuda.';
      return;
    }

    if (!this.horaLimite) {
      this.error = 'Indica hasta qué hora necesitas que te rescaten.';
      return;
    }

    const fechaLimite = new Date(this.horaLimite);

    if (
      isNaN(fechaLimite.getTime()) ||
      fechaLimite <= new Date()
    ) {
      this.error = 'La hora límite debe ser posterior a la hora actual.';
      this.actualizarHoraMinima();
      return;
    }

    this.cargando = true;

    this.alertasService.crearAlerta({
      zona: zonaLimpia,
      horaLimite: fechaLimite.toISOString()
    }).subscribe({
      next: () => {
        this.cargando = false;
        this.zona = '';
        this.horaLimite = '';
        this.error = '';

        this.alertaCreada.emit();
        this.cerrar.emit();
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje
          || 'No se ha podido publicar la alerta. Inténtalo de nuevo.';
      }
    });
  }

  cerrarModal(): void {
    if (this.cargando) {
      return;
    }

    this.error = '';
    this.cerrar.emit();
  }
}