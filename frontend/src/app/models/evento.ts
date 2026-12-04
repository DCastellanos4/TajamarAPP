export interface Evento {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string | null;
  activo: boolean;
  totalAsistentes: number;
}