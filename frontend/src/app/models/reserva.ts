export type TipoEntradaReserva = 'Reserva' | 'ColaEspera' | string;

export const ESTADO_RESERVA_ESTILOS: Record<string, { label: string; classes: string }> = {
  Confirmada: {
    label: 'Confirmada',
    classes: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
  },
  EnEspera: {
    label: 'En lista de espera',
    classes: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
  },
  Cancelada: {
    label: 'Cancelada',
    classes: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
  },
};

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

export interface MiReservaDto {
  id: number;
  tipoEntrada: TipoEntradaReserva;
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
  esRescateSOS?: boolean;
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