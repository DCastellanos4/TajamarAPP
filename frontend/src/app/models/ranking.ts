export type RankingTipo = 'conductores' | 'pasajeros';

export interface RankingItemDto {
  usuarioId: number;
  nombre: string;
  imagen: string | null;
  total: number;
}

export interface MedallaDto {
  codigo: string;
  nombre: string;
  conseguida: boolean;
  progreso: number;
  objetivo: number;
  otorgadaUtc: string | null;
}

export const MEDALLA_DESCRIPCIONES: Record<string, string> = {
  SALVADOR_EXAMENES:
    'Rescata a un compañero con una alerta SOS activa y completa el trayecto hasta el final.',

  PUNTUALIDAD_SUIZA:
    'Recibe la etiqueta «Puntual» en 3 trayectos finalizados como conductor.',

  COCHE_ESCOBA:
    'Completa un trayecto con todas las plazas ocupadas promocionando a alguien desde la lista de espera.',
};