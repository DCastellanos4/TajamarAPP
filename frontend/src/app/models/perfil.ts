import { UsuarioSesion } from './usuarioSession';

export interface PerfilApp {
  telefono: string | null;
  esConductor: boolean;
  marcaCoche: string | null;
  modeloCoche: string | null;
  colorCoche: string | null;
  matricula: string | null;
  plazasCoche: number;
  bio: string | null;
}

export interface PerfilMeResponse {
  usuario: UsuarioSesion;
  perfilCompletado: boolean;
  perfilApp: PerfilApp | null;
}

export interface PerfilGuardarResponse {
  mensaje: string;
  perfil: PerfilApp;
}
