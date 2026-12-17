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