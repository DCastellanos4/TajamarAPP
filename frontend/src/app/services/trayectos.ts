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

  // Buscar trayectos con filtros y paginación.
  buscarTrayectos(filtros: {
    origen?: string;
    destino?: string;
    fecha?: string;
    tipoTrayecto?: string;
    modalidad?: string;
    turno?: string;
    eventoId?: number;
    soloConPlazas?: boolean;
    pagina?: number;
    tamanoPagina?: number;
  }): Observable<ResultadoPaginado<TrayectoResumen>> {

    let params = new HttpParams();

    Object.entries(filtros).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(clave, valor.toString());
      }
    });

    return this.http.get<ResultadoPaginado<TrayectoResumen>>(
      this.apiUrl,
      { params }
    );
  }

  // Obtener trayectos asociados a un evento con plazas disponibles.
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

  // Obtener los trayectos publicados por el usuario autenticado.
  getMisViajes(): Observable<TrayectoResumen[]> {
    return this.http.get<TrayectoResumen[]>(`${this.apiUrl}/mis-viajes`);
  }

  // Publicar un trayecto.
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