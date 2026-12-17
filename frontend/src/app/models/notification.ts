export type TipoNotificacion =
  | 'NUEVA_RESERVA'
  | 'PROMOCION_COLA'
  | 'TRAYECTO_CANCELADO'
  | 'PLAZAS_ACTUALIZADAS'
  | 'NUEVA_ALERTA_SOS';

export interface NotificacionDatos {
  trayectoId?: number;
  nombrePasajero?: string;
  origen?: string;
  destino?: string;
  plazasDisponibles?: number;
  estadoTrayecto?: string;

  // Datos de las alertas SOS
  alertaId?: number;
  zona?: string;
  horaLimite?: string;
  nombreAlumno?: string;

  [key: string]: unknown;
}

export interface NotificacionDto {
  tipo: TipoNotificacion | string;
  titulo: string;
  mensaje: string;
  fecha: string;
  datos: NotificacionDatos;
}

export interface PlazasActualizadasEvent {
  trayectoId: number;
  plazasDisponibles: number;
  estadoTrayecto: string;
}

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  duration?: number;
  live?: boolean;
  badge?: string;
  sound?: boolean;
  actionLabel?: string;
  route?: string;
  queryParams?: Record<string, string>;
}

export interface ToastItem {
  id: number;
  variant: ToastVariant;
  title?: string;
  message: string;
  duration: number;
  live: boolean;
  badge?: string;
  actionLabel?: string;
  route?: string;
  queryParams?: Record<string, string>;
  closing: boolean;
}