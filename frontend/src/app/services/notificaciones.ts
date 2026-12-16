import { Injectable, effect, signal } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState
} from '@microsoft/signalr';

import { environment } from '../../environments/environment';
import { ServiceAuth } from './service.auth';

export interface NotificacionDto {
  tipo: string;
  titulo: string;
  mensaje: string;
  fecha: string;
  datos: {
    alertaId?: number;
    zona?: string;
    horaLimite?: string;
    nombreAlumno?: string;
    [key: string]: unknown;
  };
}

@Injectable({
  providedIn: 'root'
})
export class NotificacionesService {

  private connection: HubConnection | null = null;

  // Última alerta SOS recibida.
  public alertaSos = signal<NotificacionDto | null>(null);

  // Estado de conexión con SignalR.
  public conectado = signal<boolean>(false);

  constructor(private auth: ServiceAuth) {

    effect(() => {
      const autenticado = this.auth.logged();

      if (autenticado) {
        void this.conectar();
      } else {
        void this.desconectar();
      }
    });

  }

  private async conectar(): Promise<void> {

    if (
      this.connection &&
      this.connection.state !== HubConnectionState.Disconnected
    ) {
      return;
    }

    const connection = new HubConnectionBuilder()
      .withUrl(`${environment.apiPropia}hubs/notificaciones`, {
        accessTokenFactory: () =>
          sessionStorage.getItem('Token') ?? ''
      })
      .withAutomaticReconnect()
      .build();

    this.connection = connection;

    connection.on('NuevaAlertaSos', (notificacion: NotificacionDto) => {
      console.log('Nueva alerta SOS recibida:', notificacion);
      this.alertaSos.set(notificacion);
    });

    connection.on('RecibirNotificacion', (notificacion: NotificacionDto) => {
      console.log('Notificación recibida:', notificacion);
    });

    connection.onreconnected(() => {
      this.conectado.set(true);
      console.log('SignalR: conexión recuperada.');
    });

    connection.onclose(() => {
      this.conectado.set(false);
      console.log('SignalR: conexión cerrada.');
    });

    try {
      await connection.start();

      this.conectado.set(true);
      console.log('SignalR: conectado correctamente.');

    } catch (error) {
      this.conectado.set(false);
      console.error('SignalR: error al conectar:', error);
    }

  }

  private async desconectar(): Promise<void> {

    if (!this.connection) {
      return;
    }

    const connection = this.connection;
    this.connection = null;

    try {
      await connection.stop();
    } catch (error) {
      console.error('SignalR: error al desconectar:', error);
    }

    this.conectado.set(false);
  }

}