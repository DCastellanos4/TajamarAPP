export type TipoEntradaReserva = 'Reserva' | 'ColaEspera' | string;

export const ESTADO_RESERVA_ESTILOS: Record<
  string,
  { label: string; classes: string }
> = {
  Confirmada: {
    label: 'Confirmada',
    classes: 'estado-confirmada',
  },
  EnEspera: {
    label: 'En lista de espera',
    classes: 'estado-espera',
  },
  Cancelada: {
    label: 'Cancelada',
    classes: 'estado-cancelada',
  },
  Promocionado: {
    label: 'Plaza asignada',
    classes: 'estado-promocionado',
  },
};

export interface MiReserva {
  id: number;
  tipoEntrada: string;
  idReserva: number | null;
  idCola: number | null;
  estado: string;
  posicionCola: number | null;
  fechaRegistro: string;

  trayectoId: number;
  origen: string;
  destino: string;
  fechaHoraSalida: string;
  tipoTrayecto: string;
  modalidad: string;
  turno: string | null;
  diasSemana: string | null;
  plazasTotales: number;
  plazasDisponibles: number;
  estadoTrayecto: string;
  eventoId: number | null;
  eventoTitulo: string | null;

  conductorIdUsuario: number;
  conductorNombre: string;
  conductorFoto: string | null;
  conductorTelefono: string | null;
  coche: string | null;
  colorCoche: string | null;
  matricula: string | null;

  esRescateSOS: boolean;
}

export interface ReservaCreadaDto {
  id: number;
  trayectoId: number;
  estado: string;
}

export interface ColaCreadaDto {
  trayectoId: number;
  posicion: number;
  estado: string;
}

export interface PasajeroResumenDto {
  idReserva: number;
  idUsuario: number;
  nombre: string;
  apellidos: string;
  email: string | null;
  foto: string | null;
  telefono: string | null;
  bio: string | null;
  fechaReserva: string;
  estado: string;
}

export interface AlumnoEnColaDto {
  idCola: number;
  idUsuario: number;
  posicion: number;
  nombre: string;
  apellidos: string;
  foto: string | null;
  fechaRegistro: string;
}

export interface PasajerosTrayectoDto {
  trayectoId: number;
  origen: string;
  destino: string;
  fechaHoraSalida: string;
  plazasTotales: number;
  plazasDisponibles: number;
  plazasOcupadas: number;
  estado: string;
  pasajerosConfirmados: PasajeroResumenDto[];
  alumnosEnCola: AlumnoEnColaDto[];
}