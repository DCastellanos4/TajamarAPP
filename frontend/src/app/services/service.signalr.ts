import { Injectable, inject, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Observable, Subject } from 'rxjs';

import { environment } from '../../environments/environment';
import { ToastService } from './service.toast';
import {
  NotificacionDto,
  PlazasActualizadasEvent
} from '../models/notification';

export type SignalRConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

@Injectable({ providedIn: 'root' })
export class ServiceSignalR {
  private readonly toast = inject(ToastService);

  private hubConnection: signalR.HubConnection | null = null;
  private startPromise: Promise<void> | null = null;
  private connectionEpoch = 0;

  private readonly suscripcionesTrayectos = new Map<number, number>();

  private readonly nuevaReserva$ = new Subject<NotificacionDto>();
  private readonly promocionCola$ = new Subject<NotificacionDto>();
  private readonly trayectoCancelado$ = new Subject<NotificacionDto>();
  private readonly plazasActualizadas$ =
    new Subject<PlazasActualizadasEvent>();
  private readonly nuevaAlertaSos$ = new Subject<NotificacionDto>();

  public readonly connectionState =
    signal<SignalRConnectionState>('disconnected');

  // Conservamos una señal para poder migrar el menú SOS sin perder datos.
  public readonly alertaSos = signal<NotificacionDto | null>(null);

  public get onNuevaReserva(): Observable<NotificacionDto> {
    return this.nuevaReserva$.asObservable();
  }

  public get onPromocionCola(): Observable<NotificacionDto> {
    return this.promocionCola$.asObservable();
  }

  public get onTrayectoCancelado(): Observable<NotificacionDto> {
    return this.trayectoCancelado$.asObservable();
  }

  public get onPlazasActualizadas(): Observable<PlazasActualizadasEvent> {
    return this.plazasActualizadas$.asObservable();
  }

  public get onNuevaAlertaSos(): Observable<NotificacionDto> {
    return this.nuevaAlertaSos$.asObservable();
  }

  async iniciarConexion(): Promise<void> {
    const token = this.getToken();

    if (!token) {
      return;
    }

    if (
      this.hubConnection &&
      (
        this.hubConnection.state === signalR.HubConnectionState.Connected ||
        this.hubConnection.state === signalR.HubConnectionState.Reconnecting
      )
    ) {
      return;
    }

    if (this.startPromise) {
      return this.startPromise;
    }

    const epoch = ++this.connectionEpoch;

    this.connectionState.set('connecting');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(this.buildHubUrl(), {
        accessTokenFactory: () => this.getToken() ?? '',
        transport:
          signalR.HttpTransportType.WebSockets |
          signalR.HttpTransportType.ServerSentEvents |
          signalR.HttpTransportType.LongPolling
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this.hubConnection = connection;
    this.registerHandlers(connection);

    this.startPromise = (async () => {
      try {
        await connection.start();

        if (
          this.connectionEpoch !== epoch ||
          this.hubConnection !== connection
        ) {
          await connection.stop();
          return;
        }

        this.connectionState.set('connected');
        await this.sincronizarGruposActivos(connection);
      } catch (error) {
        if (this.hubConnection === connection) {
          this.hubConnection = null;
          this.connectionState.set('disconnected');
        }

        console.warn(
          '[SignalR] No se pudo establecer conexión con el hub:',
          error
        );
      } finally {
        if (this.connectionEpoch === epoch) {
          this.startPromise = null;
        }
      }
    })();

    return this.startPromise;
  }

  async detenerConexion(): Promise<void> {
    this.connectionEpoch++;
    this.startPromise = null;

    const connection = this.hubConnection;

    this.hubConnection = null;
    this.connectionState.set('disconnected');

    if (connection) {
      try {
        await connection.stop();
      } catch (error) {
        console.warn('[SignalR] Error al cerrar la conexión:', error);
      }
    }
  }

  async unirseATrayecto(trayectoId: number): Promise<void> {
    if (!Number.isInteger(trayectoId) || trayectoId <= 0) {
      return;
    }

    const previousCount =
      this.suscripcionesTrayectos.get(trayectoId) ?? 0;

    this.suscripcionesTrayectos.set(trayectoId, previousCount + 1);

    if (
      previousCount === 0 &&
      this.hubConnection?.state === signalR.HubConnectionState.Connected
    ) {
      await this.invokeSafe(
        this.hubConnection,
        'UnirseATrayecto',
        trayectoId
      );
    }
  }

  async salirDeTrayecto(trayectoId: number): Promise<void> {
    const previousCount = this.suscripcionesTrayectos.get(trayectoId);

    if (previousCount == null) {
      return;
    }

    if (previousCount <= 1) {
      this.suscripcionesTrayectos.delete(trayectoId);

      if (
        this.hubConnection?.state === signalR.HubConnectionState.Connected
      ) {
        await this.invokeSafe(
          this.hubConnection,
          'SalirDeTrayecto',
          trayectoId
        );
      }

      return;
    }

    this.suscripcionesTrayectos.set(trayectoId, previousCount - 1);
  }

  private registerHandlers(connection: signalR.HubConnection): void {
    connection.onreconnecting(() => {
      if (this.hubConnection === connection) {
        this.connectionState.set('reconnecting');
      }
    });

    connection.onreconnected(() => {
      if (this.hubConnection !== connection) {
        return;
      }

      this.connectionState.set('connected');
      void this.sincronizarGruposActivos(connection);
    });

    connection.onclose(() => {
      if (this.hubConnection === connection) {
        this.connectionState.set('disconnected');
      }
    });

    connection.on('NuevaReserva', (notificacion: NotificacionDto) => {
      if (this.hubConnection !== connection) {
        return;
      }

      this.nuevaReserva$.next(notificacion);

      this.toast.live(
        'success',
        notificacion.mensaje,
        notificacion.titulo,
        {
          badge: 'Nueva reserva',
          actionLabel: 'Ver pasajeros',
          route: '/mi-actividad',
          queryParams: { tab: 'viajes' }
        }
      );
    });

    connection.on('PromocionCola', (notificacion: NotificacionDto) => {
      if (this.hubConnection !== connection) {
        return;
      }

      this.promocionCola$.next(notificacion);

      const trayectoId = this.toPositiveInt(
        notificacion.datos['trayectoId']
      );

      this.toast.live(
        'info',
        notificacion.mensaje,
        notificacion.titulo,
        {
          badge: 'Plaza asignada',
          actionLabel: trayectoId ? 'Ver trayecto' : 'Ir a mis reservas',
          route: trayectoId
            ? `/trayectos/${trayectoId}`
            : '/mi-actividad',
          queryParams: trayectoId
            ? undefined
            : { tab: 'reservas' }
        }
      );
    });

    connection.on('TrayectoCancelado', (notificacion: NotificacionDto) => {
      if (this.hubConnection !== connection) {
        return;
      }

      this.trayectoCancelado$.next(notificacion);

      this.toast.live(
        'error',
        notificacion.mensaje,
        notificacion.titulo,
        {
          badge: 'Cancelado',
          actionLabel: 'Ver reservas',
          route: '/mi-actividad',
          queryParams: { tab: 'reservas' }
        }
      );
    });

    connection.on('PlazasActualizadas', (notificacion: NotificacionDto) => {
      if (this.hubConnection !== connection) {
        return;
      }

      const trayectoId = this.toPositiveInt(
        notificacion.datos['trayectoId']
      );

      const plazasDisponibles = this.toNonNegativeInt(
        notificacion.datos['plazasDisponibles']
      );

      if (trayectoId === null || plazasDisponibles === null) {
        return;
      }

      const estadoRaw = notificacion.datos['estadoTrayecto'];

      const estadoTrayecto =
        typeof estadoRaw === 'string' && estadoRaw.trim()
          ? estadoRaw.trim()
          : plazasDisponibles === 0
            ? 'Completo'
            : 'Activo';

      this.plazasActualizadas$.next({
        trayectoId,
        plazasDisponibles,
        estadoTrayecto
      });
    });

    connection.on('NuevaAlertaSos', (notificacion: NotificacionDto) => {
      if (this.hubConnection !== connection) {
        return;
      }

      this.alertaSos.set(notificacion);
      this.nuevaAlertaSos$.next(notificacion);

      this.toast.live(
        'error',
        notificacion.mensaje,
        notificacion.titulo,
        {
          badge: 'S.O.S.',
          actionLabel: 'Ver alertas',
          route: '/alertas-sos',
          sound: true
        }
      );
    });
  }

  private async sincronizarGruposActivos(
    connection: signalR.HubConnection
  ): Promise<void> {
    const ids = Array.from(this.suscripcionesTrayectos.keys());

    for (const id of ids) {
      if (connection.state !== signalR.HubConnectionState.Connected) {
        return;
      }

      await this.invokeSafe(connection, 'UnirseATrayecto', id);
    }
  }

  private async invokeSafe(
    connection: signalR.HubConnection,
    method: string,
    trayectoId: number
  ): Promise<void> {
    try {
      await connection.invoke(method, trayectoId);
    } catch (error) {
      console.warn(`[SignalR] No se pudo ejecutar ${method}:`, error);
    }
  }

  private buildHubUrl(): string {
    const base = environment.apiPropia.replace(/\/+$/, '');
    const root = base.endsWith('/api')
      ? base.slice(0, -4)
      : base;

    return `${root}/hubs/notificaciones`;
  }

  private getToken(): string | null {
    return sessionStorage.getItem('Token');
  }

  private toPositiveInt(value: unknown): number | null {
    const num = typeof value === 'number' ? value : Number(value);

    return Number.isInteger(num) && num > 0 ? num : null;
  }

  private toNonNegativeInt(value: unknown): number | null {
    const num = typeof value === 'number' ? value : Number(value);

    return Number.isInteger(num) && num >= 0 ? num : null;
  }
}