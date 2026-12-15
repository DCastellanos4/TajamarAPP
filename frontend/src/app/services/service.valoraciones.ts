import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CrearValoracion, Resena, ResumenResenasConductor } from '../models/valoracion';

@Injectable({
  providedIn: 'root',
})
export class ServiceValoraciones {
  private readonly _http = inject(HttpClient);
  private readonly _baseUrl = environment.apiPropia;

  crearValoracion(valoracion: CrearValoracion): Promise<Resena> {
    return firstValueFrom(
      this._http.post<Resena>(`${this._baseUrl}api/valoraciones`, valoracion)
    );
  }

  getResenasConductor(conductorUsuarioId: number): Promise<ResumenResenasConductor> {
    return firstValueFrom(
      this._http.get<ResumenResenasConductor>(
        `${this._baseUrl}api/conductores/${conductorUsuarioId}/resenas`
      )
    );
  }
}