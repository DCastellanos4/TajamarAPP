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
