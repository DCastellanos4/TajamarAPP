import { Resena } from './valoracion';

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