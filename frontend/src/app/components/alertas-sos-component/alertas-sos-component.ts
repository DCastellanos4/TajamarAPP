import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TrayectoResumenDto } from '../../models/trayecto';
import { ServiceAlertas } from '../../services/service.alertas';
import { ServiceSignalR } from '../../services/service.signalr';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ToastService } from '../../services/service.toast';
import { extractApiErrorMessage, formatFechaHoraEs } from '../../utils/trayecto.helpers';
import { AlertaSos } from '../../models/alertas-sos';

@Component({
  selector: 'app-alertas-sos-component',
  standalone: false,
  templateUrl: './alertas-sos-component.html',
})
export class AlertasSosComponent implements OnInit {
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _serviceAlertas = inject(ServiceAlertas);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _signalr = inject(ServiceSignalR);
  private readonly _toast = inject(ToastService);

  public readonly alertas = signal<AlertaSos[]>([]);
  public readonly misViajes = signal<TrayectoResumenDto[]>([]);
  public readonly cargando = signal(true);
  public readonly actualizando = signal(false);
  public readonly error = signal('');
  public readonly rescateEnCurso = signal<string | null>(null);
  public readonly modalRescateAbierto = signal(false);

  public readonly viajesPorId = computed(() => {
    const mapa = new Map<number, TrayectoResumenDto>();
    for (const viaje of this.misViajes()) {
      mapa.set(viaje.id, viaje);
    }
    return mapa;
  });

  ngOnInit(): void {
    this._signalr.onPlazasActualizadas
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        void this.cargarAlertas(false);
      });

    this._signalr.onTrayectoCancelado
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        void this.cargarAlertas(false);
      });

    void this.cargarAlertas();
  }

  async cargarAlertas(mostrarLoader = true): Promise<void> {
    if (mostrarLoader) {
      this.cargando.set(true);
      this.error.set('');
    } else {
      this.actualizando.set(true);
    }

    try {
      const [alertasData, viajesData] = await Promise.all([
        this._serviceAlertas.getAlertasActivas(),
        this._serviceTrayectos.getMisViajes().catch(() => [] as TrayectoResumenDto[]),
      ]);

      this.alertas.set(alertasData);
      this.misViajes.set(viajesData);
      this.error.set('');
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, 'No se pudieron cargar las alertas S.O.S.');
      if (mostrarLoader || this.alertas().length === 0) {
        this.error.set(msg);
      }
      this._toast.error(msg, 'Error al cargar alertas');
    } finally {
      if (mostrarLoader) {
        this.cargando.set(false);
      } else {
        this.actualizando.set(false);
      }
    }
  }

  async rescatarAlerta(alertaId: number, trayectoId: number): Promise<void> {
    if (this.rescateEnCurso() !== null) {
      return;
    }

    this.rescateEnCurso.set(`${alertaId}-${trayectoId}`);

    try {
      const resultado = await this._serviceAlertas.rescatarAlerta(alertaId, trayectoId);
      this._toast.success(
        `Plaza asignada en el trayecto #${resultado.trayectoId} (reserva #${resultado.reservaId}).`,
        'Rescate confirmado'
      );
      await this.cargarAlertas(false);
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(
        err,
        'No se pudo completar el rescate. Es posible que otro conductor ya haya atendido esta alerta.'
      );
      this._toast.error(msg, 'Rescate no disponible');
      await this.cargarAlertas(false);
    } finally {
      this.rescateEnCurso.set(null);
    }
  }

  getTrayectoDetalle(trayectoId: number): TrayectoResumenDto | undefined {
    return this.viajesPorId().get(trayectoId);
  }

  formatFecha(fechaIso: string): string {
    return formatFechaHoraEs(fechaIso);
  }
}