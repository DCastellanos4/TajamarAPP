import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ResultadoPaginado,
  TrayectoResumen,
  TrayectoDetalleDto,
  EstimacionCosteDto,
  CrearTrayectoDto,
  EditarTrayectoDto
} from '../models/trayecto';
import { PasajerosTrayectoDto } from '../models/reserva';
import { SKIP_TOKEN } from '../utils/token.context';

@Injectable({
  providedIn: 'root'
})
export class TrayectosService {

  private apiUrl = environment.apiPropia + 'api/trayectos';

  constructor(private http: HttpClient) {}

  // Buscar trayectos con filtros y paginación.
  // Es una consulta pública: no necesita token.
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
      {
        params,
        context: new HttpContext().set(SKIP_TOKEN, true)
      }
    );
  }

  // Obtener trayectos asociados a un evento con plazas disponibles.
  getTrayectosDeEvento(
    eventoId: number
  ): Observable<ResultadoPaginado<TrayectoResumen>> {

    const params = new HttpParams()
      .set('eventoId', eventoId)
      .set('soloConPlazas', true)
      .set('pagina', 1)
      .set('tamanoPagina', 50);

    return this.http.get<ResultadoPaginado<TrayectoResumen>>(
      this.apiUrl,
      {
        params,
        context: new HttpContext().set(SKIP_TOKEN, true)
      }
    );
  }

  // Obtener el detalle de un trayecto.
  // Es una consulta pública.
  getTrayectoPorId(id: number): Observable<TrayectoDetalleDto> {
    return this.http.get<TrayectoDetalleDto>(
      `${this.apiUrl}/${id}`,
      {
        context: new HttpContext().set(SKIP_TOKEN, true)
      }
    );
  }

  // Calcular el coste estimado de un trayecto.
  calcularCoste(
    origen: string,
    destino: string,
    plazas: number = 1
  ): Observable<EstimacionCosteDto> {

    const params = new HttpParams()
      .set('origen', origen.trim())
      .set('destino', destino.trim())
      .set('plazas', String(Math.max(1, plazas)));

    return this.http.get<EstimacionCosteDto>(
      `${this.apiUrl}/calcular-coste`,
      { params }
    );
  }

  // Publicar un trayecto con todos los campos del contrato API.
  crearTrayecto(datos: CrearTrayectoDto): Observable<TrayectoDetalleDto> {
    return this.http.post<TrayectoDetalleDto>(this.apiUrl, datos);
  }

  // Editar un trayecto publicado.
  editarTrayecto(
    id: number,
    datos: EditarTrayectoDto
  ): Observable<TrayectoDetalleDto> {
    return this.http.put<TrayectoDetalleDto>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  // Eliminar un trayecto publicado.
  eliminarTrayecto(id: number): Observable<unknown> {
    return this.http.delete<unknown>(
      `${this.apiUrl}/${id}`
    );
  }

  // Finalizar manualmente un trayecto propio (solo conductor).
  finalizarTrayecto(id: number): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(
      `${this.apiUrl}/${id}/finalizar`,
      {}
    );
  }

  // Obtener los trayectos publicados por el usuario autenticado.
  getMisViajes(): Observable<TrayectoResumen[]> {
    return this.http.get<TrayectoResumen[]>(
      `${this.apiUrl}/mis-viajes`
    );
  }

  // Consultar pasajeros confirmados y alumnos en lista de espera.
  getPasajerosTrayecto(id: number): Observable<PasajerosTrayectoDto> {
    return this.http.get<PasajerosTrayectoDto>(
      `${this.apiUrl}/${id}/pasajeros`
    );
  }
}