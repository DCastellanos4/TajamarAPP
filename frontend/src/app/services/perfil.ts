import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.development';
import {
  PerfilApp,
  PerfilGuardarResponse,
  PerfilMeResponse
} from '../models/perfil';

@Injectable({
  providedIn: 'root'
})
export class ServicePerfil {

  private readonly url = environment.apiPropia;

  constructor(private http: HttpClient) {}

  getMiPerfil(): Promise<PerfilMeResponse> {
    return firstValueFrom(
      this.http.get<PerfilMeResponse>(
        `${this.url}api/perfil/me`
      )
    );
  }

  async guardarPerfil(perfil: PerfilApp): Promise<PerfilApp> {
    const respuesta = await firstValueFrom(
      this.http.post<PerfilGuardarResponse>(
        `${this.url}api/perfil`,
        perfil
      )
    );

    return respuesta.perfil;
  }
}