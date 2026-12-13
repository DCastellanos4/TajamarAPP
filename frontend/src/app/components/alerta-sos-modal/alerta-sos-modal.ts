import { Component, EventEmitter, Input, Output } from '@angular/core';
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

  constructor(
    private alertasService: AlertasService
  ) {}

  publicarAlerta(): void {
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

    if (isNaN(fechaLimite.getTime()) || fechaLimite <= new Date()) {
      this.error = 'La hora límite debe ser posterior a la hora actual.';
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