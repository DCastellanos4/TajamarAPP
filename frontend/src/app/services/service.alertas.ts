import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { RescateSosResponse } from '../models/rescate-sos';
import { AlertaSos, CrearAlertaSosRequest, CrearAlertaSosResponse } from '../models/alertas-sos';

@Injectable({
  providedIn: 'root',
})
export class ServiceAlertas {
  private readonly _http = inject(HttpClient);
  private readonly _apiUrl = `${environment.apiPropia}api/alertas`;

  getAlertasActivas(): Promise<AlertaSos[]> {
    return firstValueFrom(this._http.get<AlertaSos[]>(`${this._apiUrl}/activas`));
  }

  crearAlerta(datos: CrearAlertaSosRequest): Promise<CrearAlertaSosResponse> {
    return firstValueFrom(this._http.post<CrearAlertaSosResponse>(`${this._apiUrl}/sos`, datos));
  }

  rescatarAlerta(alertaId: number, trayectoId: number): Promise<RescateSosResponse> {
    return firstValueFrom(
      this._http.post<RescateSosResponse>(`${this._apiUrl}/${alertaId}/rescatar`, { trayectoId })
    );
  }
}