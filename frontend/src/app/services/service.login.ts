import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario } from '../models/usuario';
import { LoginResponse } from '../models/loginResponse';
import { ServiceAuth } from './service.auth';
import { SKIP_TOKEN } from '../utils/token.context';

@Injectable()
export class ServiceLogin {

  urlAlumnos = environment.apiAlumnos;
  url = environment.apiPropia;

  constructor(
    private _http: HttpClient,
    private _authState: ServiceAuth
  ) {}

  async logIn(usu: Usuario): Promise<LoginResponse> {
    const request = 'api/auth/login';

    const headers = new HttpHeaders().set(
      'content-type',
      'application/json'
    );

    const response = await firstValueFrom(
      this._http.post<LoginResponse>(
        this.url + request,
        JSON.stringify(usu),
        {
          headers,
          context: new HttpContext().set(SKIP_TOKEN, true)
        }
      )
    );

    if (response?.token) {
      this._authState.logIn(response);
    }

    return response;
  }
}