import { HttpClient, HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CrearTrayectoDto,
  EditarTrayectoDto,
  EstimacionCosteDto,
  FiltroTrayectos,
  TrayectoDetalleDto,
  TrayectoResumenDto,
  TrayectoResumenDtoResultadoPaginadoDto,
} from '../models/trayecto';
import { SKIP_TOKEN } from '../utils/token.context';
import { PasajerosTrayectoDto } from '../models/reserva';

@Injectable({ providedIn: 'root' })
export class ServiceTrayectos {
  private readonly url = environment.apiPropia;

  constructor(private _http: HttpClient) {}

  async buscarTrayectos(
    filtro: FiltroTrayectos = {}
  ): Promise<TrayectoResumenDtoResultadoPaginadoDto> {
    let params = new HttpParams()
      .set('Pagina', String(Math.max(1, filtro.Pagina ?? 1)))
      .set('TamanoPagina', String(Math.min(100, Math.max(1, filtro.TamanoPagina ?? 9))));

    if (filtro.Origen?.trim()) {
      params = params.set('Origen', filtro.Origen.trim());
    }
    if (filtro.Destino?.trim()) {
      params = params.set('Destino', filtro.Destino.trim());
    }
    if (filtro.Fecha?.trim()) {
      params = params.set('Fecha', filtro.Fecha.trim());
    }
    if (filtro.TipoTrayecto?.trim()) {
      params = params.set('TipoTrayecto', filtro.TipoTrayecto.trim());
    }
    if (filtro.Modalidad?.trim()) {
      params = params.set('Modalidad', filtro.Modalidad.trim());
    }
    if (filtro.Turno?.trim()) {
      params = params.set('Turno', filtro.Turno.trim());
    }
    if (filtro.EventoId != null && !Number.isNaN(Number(filtro.EventoId))) {
      params = params.set('EventoId', String(filtro.EventoId));
    }
    if (filtro.SoloConPlazas === true) {
      params = params.set('SoloConPlazas', 'true');
    }

    return firstValueFrom(
      this._http.get<TrayectoResumenDtoResultadoPaginadoDto>(`${this.url}api/trayectos`, {
        params,
        context: new HttpContext().set(SKIP_TOKEN, true),
      })
    );
  }

  async getTrayectoPorId(id: number): Promise<TrayectoDetalleDto> {
    return firstValueFrom(
      this._http.get<TrayectoDetalleDto>(`${this.url}api/trayectos/${id}`, {
        context: new HttpContext().set(SKIP_TOKEN, true),
      })
    );
  }

  async calcularCoste(
    origen: string,
    destino: string,
    plazas = 1
  ): Promise<EstimacionCosteDto> {
    const params = new HttpParams()
      .set('origen', origen.trim())
      .set('destino', destino.trim())
      .set('plazas', String(Math.max(1, plazas)));

    return firstValueFrom(
      this._http.get<EstimacionCosteDto>(`${this.url}api/trayectos/calcular-coste`, {
        params,
      })
    );
  }

  async crearTrayecto(dto: CrearTrayectoDto): Promise<TrayectoDetalleDto> {
    const headers = new HttpHeaders().set('content-type', 'application/json');
    return firstValueFrom(
      this._http.post<TrayectoDetalleDto>(`${this.url}api/trayectos`, JSON.stringify(dto), {
        headers,
      })
    );
  }

  async editarTrayecto(id: number, dto: EditarTrayectoDto): Promise<TrayectoDetalleDto> {
    const headers = new HttpHeaders().set('content-type', 'application/json');
    return firstValueFrom(
      this._http.put<TrayectoDetalleDto>(`${this.url}api/trayectos/${id}`, JSON.stringify(dto), {
        headers,
      })
    );
  }

  async eliminarTrayecto(id: number): Promise<unknown> {
    return firstValueFrom(this._http.delete(`${this.url}api/trayectos/${id}`));
  }

  async getMisViajes(): Promise<TrayectoResumenDto[]> {
    return firstValueFrom(
      this._http.get<TrayectoResumenDto[]>(`${this.url}api/trayectos/mis-viajes`)
    );
  }

  async getPasajerosTrayecto(id: number): Promise<PasajerosTrayectoDto> {
    return firstValueFrom(
      this._http.get<PasajerosTrayectoDto>(`${this.url}api/trayectos/${id}/pasajeros`)
    );
  }
}
