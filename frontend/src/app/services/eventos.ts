import { Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { SKIP_TOKEN } from '../utils/token.context';
import { map, Observable } from 'rxjs';
import { Evento, CrearEventoDto } from '../models/evento';
import { EventoDetalle } from '../models/evento-detalle';
import { environment } from '../../environments/environment.development';

@Injectable({
  providedIn: 'root'
})
export class EventosService {

  private apiUrl = environment.apiPropia + 'api/eventos';

  constructor(private http: HttpClient) {}

  // Obtener todos los eventos.
  getEventos(): Observable<Evento[]> {
    return this.http.get<Evento[]>(this.apiUrl, {
      context: new HttpContext().set(SKIP_TOKEN, true)
    });
  }

  getEventosDisponibles(): Observable<Evento[]> {
    return this.getEventos().pipe(map(eventos => eventos
      .filter(evento => evento.activo && Date.parse(evento.inicio) >= Date.now())
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
    ));
  }

  // Obtener el detalle de un evento.
  getEventoPorId(id: number): Observable<EventoDetalle> {
    return this.http.get<EventoDetalle>(`${this.apiUrl}/${id}`);
  }

  // Crear y publicar un evento.
  crearEvento(datos: CrearEventoDto): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(this.apiUrl, datos);
  }

  // Apuntarse a un evento.
  asistirEvento(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/asistir`, {});
  }

  // Cancelar la asistencia a un evento.
  cancelarAsistencia(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/asistir`);
  }
}