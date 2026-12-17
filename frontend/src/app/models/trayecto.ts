export const TIPO_TRAYECTO_OPCIONES = [
  { value: 'Puntual', label: 'Puntual (fecha concreta)' },
  { value: 'Recurrente', label: 'Recurrente (semanal)' },
] as const;

export const MODALIDAD_OPCIONES = [
  { value: 'SoloIda', label: 'Solo ida' },
  { value: 'SoloVuelta', label: 'Solo vuelta' },
  { value: 'IdaYVuelta', label: 'Ida y vuelta' },
] as const;

export const TURNO_OPCIONES = [
  { value: 'Manana', label: 'Mañana' },
  { value: 'Tarde', label: 'Tarde' },
] as const;

export const DIAS_SEMANA_OPCIONES = [
  { code: 'L', label: 'Lunes' },
  { code: 'M', label: 'Martes' },
  { code: 'X', label: 'Miércoles' },
  { code: 'J', label: 'Jueves' },
  { code: 'V', label: 'Viernes' },
  { code: 'S', label: 'Sábado' },
  { code: 'D', label: 'Domingo' },
] as const;

export const ESTADO_TRAYECTO_ESTILOS: Record<
  string,
  { label: string; classes: string }
> = {
  Activo: { label: 'Activo', classes: 'estado-activo' },
  Completo: { label: 'Completo', classes: 'estado-completo' },
  Cancelado: { label: 'Cancelado', classes: 'estado-cancelado' },
  Finalizado: { label: 'Finalizado', classes: 'estado-finalizado' },
  NoDisponible: { label: 'No disponible', classes: 'estado-no-disponible' },
};

export interface TrayectoResumen {
  id: number;
  conductorNombre: string;
  conductorImagen: string | null;
  coche: string | null;
  origen: string;
  destino: string;
  fechaHoraSalida: string;
  plazasDisponibles: number;
  plazasTotales: number;
  tipoTrayecto: string;
  modalidad: string;
  turno: string | null;
  diasSemana: string | null;
  estado: string;
  eventoId: number | null;
  conductorPuntuacionMedia: number | null;
  conductorTotalResenas: number;
  tieneRescateSOS: boolean;
}

export interface ResultadoPaginado<T> {
  elementos: T[];
  totalRegistros: number;
  paginaActual: number;
  totalPaginas: number;
  tienePaginaAnterior: boolean;
  tienePaginaSiguiente: boolean;
}

// Alias para mantener compatibilidad con los nombres de Harry.
export type TrayectoResumenDto = TrayectoResumen;
export type TrayectoResumenDtoResultadoPaginadoDto =
  ResultadoPaginado<TrayectoResumenDto>;

export interface ConductorResumenDto {
  idPerfil: number;
  idUsuario: number;
  nombre: string;
  apellidos: string;
  imagen: string | null;
  telefono: string | null;
  marcaCoche: string | null;
  modeloCoche: string | null;
  colorCoche: string | null;
  matricula: string | null;
  bio: string | null;
  puntuacionMedia: number | null;
  totalResenas: number;
}

export interface EstimacionCosteDto {
  distanciaKm: number;
  costeTotalTrayecto: number;
  plazasOcupadas: number;
  costePorPlaza: number;
  conceptoBizum: string | null;
  telefonoBizum: string | null;
  ahorroEstimadoVsTaxi: number;
  co2AhorradoKg: number;
}

export interface TrayectoDetalleDto {
  id: number;
  conductor: ConductorResumenDto;
  origen: string;
  destino: string;
  fechaHoraSalida: string;
  plazasTotales: number;
  plazasDisponibles: number;
  tipoTrayecto: string;
  modalidad: string;
  diasSemana: string | null;
  turno: string | null;
  estado: string;
  eventoId: number | null;
  eventoTitulo: string | null;
  fechaCreacion: string;
  conductorPuntuacionMedia: number | null;
  conductorTotalResenas: number;
  estimacionCoste: EstimacionCosteDto | null;
}

export interface FiltroTrayectos {
  Origen?: string;
  Destino?: string;
  Fecha?: string;
  TipoTrayecto?: string;
  Modalidad?: string;
  Turno?: string;
  EventoId?: number | null;
  SoloConPlazas?: boolean;
  Pagina?: number;
  TamanoPagina?: number;
}

export interface CrearTrayectoDto {
  origen: string;
  destino: string | null;
  fechaHoraSalida: string;
  plazasTotales: number;
  tipoTrayecto: string;
  modalidad: string;
  diasSemana: string | null;
  turno: string | null;
  eventoId: number | null;
}

export interface EditarTrayectoDto {
  origen: string;
  destino: string;
  fechaHoraSalida: string;
  plazasTotales: number;
  modalidad: string;
  diasSemana: string | null;
  turno: string | null;
}

export interface EventoOpcion {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen?: string | null;
  activo?: boolean;
  totalAsistentes?: number;
}