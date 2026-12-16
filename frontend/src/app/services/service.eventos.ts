import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CrearEventoDto, Evento, EventoDetalle, EventoDto } from '../models/evento';
import { SKIP_TOKEN } from '../utils/token.context';

@Injectable({
  providedIn: 'root',
})
export class ServiceEventos {
  private readonly _http = inject(HttpClient);
  private readonly _apiUrl = `${environment.apiPropia}api/eventos`;

  getEventos(): Promise<Evento[]> {
    return firstValueFrom(
      this._http.get<Evento[]>(this._apiUrl, {
        context: new HttpContext().set(SKIP_TOKEN, true),
      })
    );
  }

  getEventoPorId(id: number): Promise<EventoDetalle> {
    return firstValueFrom(
      this._http.get<EventoDetalle>(`${this._apiUrl}/${id}`)
    );
  }

  crearEvento(payload: CrearEventoDto): Promise<EventoDto> {
    return firstValueFrom(
      this._http.post<EventoDto>(this._apiUrl, payload)
    );
  }

  asistirEvento(id: number): Promise<void> {
    return firstValueFrom(
      this._http.post<void>(`${this._apiUrl}/${id}/asistir`, {})
    );
  }

  cancelarAsistencia(id: number): Promise<void> {
    return firstValueFrom(
      this._http.delete<void>(`${this._apiUrl}/${id}/asistir`)
    );
  }
}