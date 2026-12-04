import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Evento } from '../models/evento';
import { EventoDetalle } from '../models/evento-detalle';
import { environment } from '../../environments/environment.development';

@Injectable({
  providedIn: 'root'
})
export class EventosService {

  private apiUrl = environment.apiPropia + 'api/eventos';

  constructor(private http: HttpClient) {}

  // Obtener todos los eventos
  getEventos(): Observable<Evento[]> {
    return this.http.get<Evento[]>(this.apiUrl);
  }

  // Obtener el detalle de un evento por su ID
  getEventoPorId(id: number): Observable<EventoDetalle> {
    return this.http.get<EventoDetalle>(`${this.apiUrl}/${id}`);
  }
}