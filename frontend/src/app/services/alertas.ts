import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { AlertaSos, AlertaSosCreada } from '../models/alertas/alerta-sos';
import { RescateSos } from '../models/alertas/rescate-sos';

@Injectable({
  providedIn: 'root'
})
export class AlertasService {

  private apiUrl = environment.apiPropia + 'api/alertas';

  constructor(private http: HttpClient) {}

  // Obtener las alertas compatibles con el conductor conectado.
  getAlertasActivas(): Observable<AlertaSos[]> {
    return this.http.get<AlertaSos[]>(`${this.apiUrl}/activas`);
  }

  // Publicar una nueva alerta S.O.S.
  crearAlerta(datos: {
    zona: string;
    horaLimite: string;
  }): Observable<AlertaSosCreada> {
    return this.http.post<AlertaSosCreada>(`${this.apiUrl}/sos`, datos);
  }

  // Rescatar una alerta utilizando un trayecto compatible.
  rescatarAlerta(id: number, trayectoId: number): Observable<RescateSos> {
    return this.http.post<RescateSos>(
      `${this.apiUrl}/${id}/rescatar`,
      { trayectoId }
    );
  }
}