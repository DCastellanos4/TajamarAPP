import { Injectable, inject, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { ServiceAuth } from './service.auth';
import { ToastService } from './service.toast';
import { NotificacionDto, PlazasActualizadasEvent } from '../models/notification';

export type SignalRConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

@Injectable({ providedIn: 'root' })
export class ServiceSignalR {
  private readonly _auth = inject(ServiceAuth);
  private readonly _toast = inject(ToastService);

  private _hubConnection: signalR.HubConnection | null = null;
  private _startPromise: Promise<void> | null = null;
  private _connectionEpoch = 0;
  private readonly _suscripcionesTrayectos = new Map<number, number>();

  private readonly _nuevaReserva$ = new Subject<NotificacionDto>();
  private readonly _promocionCola$ = new Subject<NotificacionDto>();
  private readonly _trayectoCancelado$ = new Subject<NotificacionDto>();
  private readonly _plazasActualizadas$ = new Subject<PlazasActualizadasEvent>();

  public readonly connectionState = signal<SignalRConnectionState>('disconnected');

  public get onNuevaReserva(): Observable<NotificacionDto> {
    return this._nuevaReserva$.asObservable();
  }

  public get onPromocionCola(): Observable<NotificacionDto> {
    return this._promocionCola$.asObservable();
  }

  public get onTrayectoCancelado(): Observable<NotificacionDto> {
    return this._trayectoCancelado$.asObservable();
  }

  public get onPlazasActualizadas(): Observable<PlazasActualizadasEvent> {
    return this._plazasActualizadas$.asObservable();
  }

  async iniciarConexion(): Promise<void> {
    const token = this._auth.getToken();
    if (!token) {
      return;
    }

    if (
      this._hubConnection &&
      (this._hubConnection.state === signalR.HubConnectionState.Connected ||
        this._hubConnection.state === signalR.HubConnectionState.Reconnecting)
    ) {
      return;
    }

    if (this._startPromise) {
      return this._startPromise;
    }

    const epoch = ++this._connectionEpoch;
    this.connectionState.set('connecting');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(this.buildHubUrl(), {
        accessTokenFactory: () => this._auth.getToken() ?? '',
        transport:
          signalR.HttpTransportType.WebSockets |
          signalR.HttpTransportType.ServerSentEvents |
          signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this._hubConnection = connection;
    this.registerHandlers(connection);

    this._startPromise = (async () => {
      try {
        await connection.start();
        if (this._connectionEpoch !== epoch || this._hubConnection !== connection) {
          await connection.stop();
          return;
        }
        this.connectionState.set('connected');
        await this.sincronizarGruposActivos(connection);
      } catch (err) {
        if (this._hubConnection === connection) {
          this._hubConnection = null;
          this.connectionState.set('disconnected');
        }
        console.warn('[SignalR] No se pudo establecer conexión con el hub:', err);
      } finally {
        if (this._connectionEpoch === epoch) {
          this._startPromise = null;
        }
      }
    })();

    return this._startPromise;
  }

  async detenerConexion(): Promise<void> {
    this._connectionEpoch++;
    this._startPromise = null;

    const connection = this._hubConnection;
    this._hubConnection = null;
    this.connectionState.set('disconnected');

    if (connection) {
      try {
        await connection.stop();
      } catch {
        return;
      }
    }
  }

  async unirseATrayecto(trayectoId: number): Promise<void> {
    if (!Number.isInteger(trayectoId) || trayectoId <= 0) {
      return;
    }

    const prevCount = this._suscripcionesTrayectos.get(trayectoId) ?? 0;
    this._suscripcionesTrayectos.set(trayectoId, prevCount + 1);

    if (
      prevCount === 0 &&
      this._hubConnection?.state === signalR.HubConnectionState.Connected
    ) {
      await this.invokeSafe(this._hubConnection, 'UnirseATrayecto', trayectoId);
    }
  }

  async salirDeTrayecto(trayectoId: number): Promise<void> {
    const prevCount = this._suscripcionesTrayectos.get(trayectoId);
    if (prevCount == null) {
      return;
    }

    if (prevCount <= 1) {
      this._suscripcionesTrayectos.delete(trayectoId);
      if (this._hubConnection?.state === signalR.HubConnectionState.Connected) {
        await this.invokeSafe(this._hubConnection, 'SalirDeTrayecto', trayectoId);
      }
      return;
    }

    this._suscripcionesTrayectos.set(trayectoId, prevCount - 1);
  }

  private registerHandlers(connection: signalR.HubConnection): void {
    connection.onreconnecting(() => {
      if (this._hubConnection === connection) {
        this.connectionState.set('reconnecting');
      }
    });

    connection.onreconnected(() => {
      if (this._hubConnection !== connection) {
        return;
      }
      this.connectionState.set('connected');
      void this.sincronizarGruposActivos(connection);
    });

    connection.onclose(() => {
      if (this._hubConnection === connection) {
        this.connectionState.set('disconnected');
      }
    });

    connection.on('NuevaReserva', (notificacion: NotificacionDto) => {
      if (this._hubConnection !== connection) {
        return;
      }
      this._nuevaReserva$.next(notificacion);
      this._toast.live('success', notificacion.mensaje, notificacion.titulo, {
        badge: 'Nueva reserva',
        actionLabel: 'Ver pasajeros',
        route: '/mi-actividad',
        queryParams: { tab: 'viajes' },
      });
    });

    connection.on('PromocionCola', (notificacion: NotificacionDto) => {
      if (this._hubConnection !== connection) {
        return;
      }
      this._promocionCola$.next(notificacion);
      const trayectoId = this.toPositiveInt(notificacion.datos['trayectoId']);
      this._toast.live('info', notificacion.mensaje, notificacion.titulo, {
        badge: 'Plaza asignada',
        actionLabel: trayectoId ? 'Ver trayecto' : 'Ir a mis reservas',
        route: trayectoId ? `/trayectos/${trayectoId}` : '/mi-actividad',
        queryParams: trayectoId ? undefined : { tab: 'reservas' },
      });
    });

    connection.on('TrayectoCancelado', (notificacion: NotificacionDto) => {
      if (this._hubConnection !== connection) {
        return;
      }
      this._trayectoCancelado$.next(notificacion);
      this._toast.live('error', notificacion.mensaje, notificacion.titulo, {
        badge: 'Cancelado',
        actionLabel: 'Ver reservas',
        route: '/mi-actividad',
        queryParams: { tab: 'reservas' },
      });
    });

    connection.on('PlazasActualizadas', (notificacion: NotificacionDto) => {
      if (this._hubConnection !== connection) {
        return;
      }
      const trayectoId = this.toPositiveInt(notificacion.datos['trayectoId']);
      const plazasDisponibles = this.toNonNegativeInt(notificacion.datos['plazasDisponibles']);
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

      this._plazasActualizadas$.next({
        trayectoId,
        plazasDisponibles,
        estadoTrayecto,
      });
    });
  }

  private async sincronizarGruposActivos(connection: signalR.HubConnection): Promise<void> {
    const ids = Array.from(this._suscripcionesTrayectos.keys());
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
    } catch {
      return;
    }
  }

  private buildHubUrl(): string {
    const base = environment.apiPropia.replace(/\/+$/, '');
    const root = base.endsWith('/api') ? base.slice(0, -4) : base;
    return `${root}/hubs/notificaciones`;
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