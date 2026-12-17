export type AlertaSosCreada = Pick<AlertaSos, 'id' | 'zona' | 'horaLimite'>;

export interface TrayectoCompatible {
  id: number;
}

export interface AlertaSos {
  id: number;
  alumnoId: number;
  zona: string;
  horaLimite: string;
  trayectos: TrayectoCompatible[];
}