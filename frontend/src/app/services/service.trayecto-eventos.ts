import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { EventoOpcion } from '../models/trayecto';
import { SKIP_TOKEN } from '../utils/token.context';

@Injectable({ providedIn: 'root' })
export class ServiceTrayectoEventos {
  private readonly url = environment.apiPropia;

  constructor(private _http: HttpClient) {}

  async getEventosDisponibles(): Promise<EventoOpcion[]> {
    const data = await firstValueFrom(
      this._http.get<EventoOpcion[] | null>(`${this.url}api/eventos`, {
        context: new HttpContext().set(SKIP_TOKEN, true),
      })
    );

    const ahora = Date.now();
    return (data ?? [])
      .filter((evento) => {
        if (evento.activo === false) {
          return false;
        }
        const fechaMs = new Date(evento.inicio).getTime();
        return !Number.isNaN(fechaMs) && fechaMs >= ahora;
      })
      .sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime());
  }
}