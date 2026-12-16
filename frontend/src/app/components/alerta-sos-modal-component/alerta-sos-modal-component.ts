import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { ServiceAlertas } from '../../services/service.alertas';
import { ToastService } from '../../services/service.toast';
import { extractApiErrorMessage } from '../../utils/trayecto.helpers';
import { CrearAlertaSosResponse } from '../../models/alertas-sos';

@Component({
  selector: 'app-alerta-sos-modal',
  standalone: false,
  templateUrl: './alerta-sos-modal-component.html',
})
export class AlertaSosModalComponent implements OnChanges {
  private readonly _serviceAlertas = inject(ServiceAlertas);
  private readonly _toast = inject(ToastService);

  @Input() visible = false;

  @Output() cerrar = new EventEmitter<void>();
  @Output() alertaCreada = new EventEmitter<CrearAlertaSosResponse>();

  public readonly zona = signal('');
  public readonly horaLimite = signal('');
  public readonly minDateTime = signal('');
  public readonly cargando = signal(false);
  public readonly error = signal('');

  public readonly atajosMinutos = [30, 45, 60] as const;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']?.currentValue === true) {
      this.error.set('');
      this.minDateTime.set(this.toLocalDateTimeInput(new Date()));
      if (!this.horaLimite()) {
        this.aplicarAtajoMinutos(45);
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.visible && !this.cargando()) {
      this.cerrarModal();
    }
  }

  onZonaInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.zona.set(target?.value ?? '');
    if (this.error()) {
      this.error.set('');
    }
  }

  onHoraLimiteInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.horaLimite.set(target?.value ?? '');
    if (this.error()) {
      this.error.set('');
    }
  }

  aplicarAtajoMinutos(minutos: number): void {
    const ahora = new Date();
    this.minDateTime.set(this.toLocalDateTimeInput(ahora));
    const objetivo = new Date(ahora.getTime() + minutos * 60_000);
    this.horaLimite.set(this.toLocalDateTimeInput(objetivo));
    if (this.error()) {
      this.error.set('');
    }
  }

  async publicarAlerta(event?: Event): Promise<void> {
    event?.preventDefault();
    if (this.cargando()) {
      return;
    }

    this.error.set('');
    const zonaLimpia = this.zona().trim();

    if (!zonaLimpia) {
      this.error.set('Indica el punto o barrio donde necesitas que te recojan.');
      return;
    }

    if (!this.horaLimite()) {
      this.error.set('Selecciona hasta qué hora necesitas llegar a Tajamar.');
      return;
    }

    const fechaLimite = new Date(this.horaLimite());
    if (Number.isNaN(fechaLimite.getTime()) || fechaLimite <= new Date()) {
      this.error.set('La hora límite debe ser posterior a la hora actual.');
      return;
    }

    this.cargando.set(true);

    try {
      const creada = await this._serviceAlertas.crearAlerta({
        zona: zonaLimpia,
        horaLimite: fechaLimite.toISOString(),
      });

      this.zona.set('');
      this.horaLimite.set('');
      this._toast.success(
        `Alerta publicada desde ${creada.zona}. Los conductores compatibles ya pueden verla.`,
        'Alerta S.O.S. enviada'
      );
      this.alertaCreada.emit(creada);
      this.cerrar.emit();
    } catch (err: unknown) {
      this.error.set(
        extractApiErrorMessage(err, 'No se pudo publicar la alerta S.O.S. Inténtalo de nuevo.')
      );
    } finally {
      this.cargando.set(false);
    }
  }

  cerrarModal(): void {
    if (this.cargando()) {
      return;
    }
    this.error.set('');
    this.cerrar.emit();
  }

  private toLocalDateTimeInput(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}`;
  }
}