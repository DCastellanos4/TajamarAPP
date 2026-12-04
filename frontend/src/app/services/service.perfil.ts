import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { PerfilApp, PerfilMeResponse } from '../models/perfil';
import { ServiceAuth } from './service.auth';

@Injectable({ providedIn: 'root' })
export class ServicePerfil {
  private readonly url = environment.apiPropia;

  constructor(
    private _http: HttpClient,
    private _authState: ServiceAuth
  ) {}

  async getMiPerfil(): Promise<PerfilMeResponse> {
    const response = await firstValueFrom(
      this._http.get<PerfilMeResponse>(`${this.url}api/perfil/me`)
    );
    this._authState.setPerfilCompletado(Boolean(response.perfilCompletado));
    return response;
  }

  async guardarPerfil(perfil: PerfilApp): Promise<PerfilApp> {
    const headers = new HttpHeaders().set('content-type', 'application/json');
    const response = await firstValueFrom(
      this._http.post<PerfilApp>(`${this.url}api/perfil`, JSON.stringify(perfil), {
        headers,
      })
    );
    this._authState.setPerfilCompletado(true);
    return response;
  }
}
