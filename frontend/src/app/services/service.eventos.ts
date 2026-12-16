import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CrearEventoDto, EventoDto } from '../models/evento';

@Injectable({
  providedIn: 'root',
})
export class ServiceEventos {
  private readonly _http = inject(HttpClient);
  private readonly _apiUrl = `${environment.apiPropia}api/eventos`;

  crearEvento(payload: CrearEventoDto): Promise<EventoDto> {
    return firstValueFrom(
      this._http.post<EventoDto>(this._apiUrl, payload)
    );
  }
}