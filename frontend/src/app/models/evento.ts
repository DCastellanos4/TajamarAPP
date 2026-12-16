export interface Evento {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string | null;
  activo: boolean;
  totalAsistentes: number;
}

export interface EventoDetalle {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string | null;
  activo: boolean;
  descripcion: string | null;
  organizador: {
    id: number;
    nombre: string;
  } | null;
  totalAsistentes: number;
  inscrito: boolean;
}

export interface CrearEventoDto {
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string;
  descripcion: string;
}

export interface EventoDto {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string | null;
  descripcion: string | null;
}