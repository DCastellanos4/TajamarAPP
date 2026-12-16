export interface AlertaTrayectoCompatible {
  id: number;
}

export interface AlertaSos {
  id: number;
  alumnoId: number;
  zona: string;
  horaLimite: string;
  trayectos: AlertaTrayectoCompatible[];
}

export interface CrearAlertaSosRequest {
  zona: string;
  horaLimite: string;
}

export interface CrearAlertaSosResponse {
  id: number;
  zona: string;
  horaLimite: string;
}