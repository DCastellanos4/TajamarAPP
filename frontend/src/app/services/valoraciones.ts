import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { CrearValoracion, Resena } from '../models/valoracion';
import { ResumenResenasConductor } from '../models/resumen-resenas';

@Injectable({
  providedIn: 'root'
})
export class ValoracionesService {

  private apiUrl = environment.apiPropia;

  constructor(private http: HttpClient) {}

  crearValoracion(valoracion: CrearValoracion): Observable<Resena> {
    return this.http.post<Resena>(
      `${this.apiUrl}api/valoraciones`,
      valoracion
    );
  }

  getResenasConductor(id: number): Observable<ResumenResenasConductor> {
    return this.http.get<ResumenResenasConductor>(
      `${this.apiUrl}api/conductores/${id}/resenas`
    );
  }
}