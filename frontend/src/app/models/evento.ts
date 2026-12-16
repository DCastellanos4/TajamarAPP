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