import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, catchError, forkJoin, of } from 'rxjs';
import { AlertasService } from '../../services/alertas';
import { TrayectosService } from '../../services/trayectos';
import { ServiceSignalR } from '../../services/service.signalr';
import { AlertaSos } from '../../models/alertas/alerta-sos';
import { RescateSos } from '../../models/alertas/rescate-sos';
import { TrayectoResumen } from '../../models/trayecto';

@Component({
  selector: 'app-alertas-sos-component',
  standalone: false,
  styleUrl: './alertas-sos-component.css',
  templateUrl: './alertas-sos-component.html',
})
export class AlertasSosComponent implements OnInit, OnDestroy {

  public alertas: AlertaSos[] = [];
  public viajesPorId = new Map<number, TrayectoResumen>();

  public cargando = true;
  public actualizando = false;

  public error = '';
  public mensaje = '';

  public rescateEnCurso: string | null = null;

  private readonly suscripciones = new Subscription();

  constructor(
    private alertasService: AlertasService,
    private trayectosService: TrayectosService,
    private signalR: ServiceSignalR,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.escucharCambiosEnTiempoReal();
    this.cargarAlertas();
  }

  ngOnDestroy(): void {
    this.suscripciones.unsubscribe();
  }

  private escucharCambiosEnTiempoReal(): void {

    this.suscripciones.add(
      this.signalR.onNuevaAlertaSos.subscribe(() => {
        this.cargarAlertas(false);
      })
    );

    this.suscripciones.add(
      this.signalR.onPlazasActualizadas.subscribe(() => {
        this.cargarAlertas(false);
      })
    );

    this.suscripciones.add(
      this.signalR.onTrayectoCancelado.subscribe(() => {
        this.cargarAlertas(false);
      })
    );
  }

  public cargarAlertas(mostrarCarga = true): void {

    this.error = '';

    if (mostrarCarga) {
      this.cargando = true;
    } else {
      this.actualizando = true;
    }

    this.cdr.detectChanges();

    forkJoin({
      alertas: this.alertasService.getAlertasActivas(),
      viajes: this.trayectosService.getMisViajes().pipe(
        catchError(() => of([] as TrayectoResumen[]))
      )
    }).subscribe({
      next: (resultado) => {

        this.alertas = resultado.alertas;

        this.viajesPorId = new Map(
          resultado.viajes.map(viaje => [viaje.id, viaje])
        );

        this.cargando = false;
        this.actualizando = false;

        this.cdr.detectChanges();
      },

      error: (err) => {

        this.cargando = false;
        this.actualizando = false;

        this.error = err.error?.mensaje
          || 'No se han podido cargar las alertas S.O.S. Inténtalo de nuevo.';

        this.cdr.detectChanges();
      }
    });
  }

  public obtenerTrayecto(trayectoId: number): TrayectoResumen | undefined {
    return this.viajesPorId.get(trayectoId);
  }

  public rescatarAlerta(alertaId: number, trayectoId: number): void {

    if (this.rescateEnCurso !== null) {
      return;
    }

    this.error = '';
    this.mensaje = '';
    this.rescateEnCurso = `${alertaId}-${trayectoId}`;

    this.cdr.detectChanges();

    this.alertasService.rescatarAlerta(alertaId, trayectoId).subscribe({

      next: (resultado: RescateSos) => {

        this.rescateEnCurso = null;

        this.mensaje =
          `¡Rescate confirmado! Se ha creado la reserva ${resultado.reservaId}.`;

        this.cargarAlertas(false);
      },

      error: (err) => {

        this.rescateEnCurso = null;

        if (err.status === 409) {
          this.cargarAlertas(false);
        }
        this.error = err.error?.mensaje ?? err.error?.title
          ?? 'No se ha podido completar el rescate. Actualiza las alertas e inténtalo de nuevo.';

        this.cdr.detectChanges();
      }
    });
  }
}