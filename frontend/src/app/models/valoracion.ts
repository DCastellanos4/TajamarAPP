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
  conductorIdUsuario: number;
  conductorPerfilId: number;
  conductorNombre: string;
  conductorFoto: string | null;
  puntuacionMedia: number;
  totalResenas: number;
  desgloseEstrellas: {
    [estrellas: number]: number;
  };
  resenas: Resena[];
}