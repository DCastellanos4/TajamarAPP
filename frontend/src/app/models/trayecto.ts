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