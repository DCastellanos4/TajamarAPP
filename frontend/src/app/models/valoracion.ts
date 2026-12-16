export interface CrearValoracion {
  trayectoId: number;
  puntuacion: number;
  comentario: string | null;
  tags: string | null;
}

export interface Resena {
  id: number;
  trayectoId: number;
  conductorPerfilId: number;
  pasajeroUsuarioId: number;
  pasajeroNombre: string;
  pasajeroFoto: string | null;
  puntuacion: number;
  comentario: string | null;
  tags: string | null;
  fechaCreacion: string;
  origenTrayecto: string | null;
  destinoTrayecto: string | null;
}

export interface ResumenResenasConductor {
  conductorPerfilId?: number;
  puntuacionMedia?: number | null;
  totalResenas?: number;
  desgloseEstrellas?: Record<number, number>;
  resenas: Resena[];
}