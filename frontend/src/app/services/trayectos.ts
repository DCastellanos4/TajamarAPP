import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { ResultadoPaginado, TrayectoResumen } from '../models/trayecto';

@Injectable({
  providedIn: 'root'
})
export class TrayectosService {

  private apiUrl = environment.apiPropia + 'api/trayectos';

  constructor(private http: HttpClient) {}

  // Obtener trayectos asociados a un evento que tengan plazas disponibles.
  getTrayectosDeEvento(eventoId: number): Observable<ResultadoPaginado<TrayectoResumen>> {
    const params = new HttpParams()
      .set('eventoId', eventoId)
      .set('soloConPlazas', true)
      .set('pagina', 1)
      .set('tamanoPagina', 50);

    return this.http.get<ResultadoPaginado<TrayectoResumen>>(
      this.apiUrl,
      { params }
    );
  }

  // Publicar un trayecto, asociado opcionalmente a un evento.
  crearTrayecto(datos: {
    origen: string;
    destino: string;
    fechaHoraSalida: string;
    plazasTotales: number;
    tipoTrayecto: string;
    modalidad: string;
    eventoId: number | null;
  }): Observable<unknown> {
    return this.http.post<unknown>(this.apiUrl, datos);
  }
}