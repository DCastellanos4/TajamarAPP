import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { MiReserva } from '../models/reserva';

@Injectable({
  providedIn: 'root'
})
export class ReservasService {

  private apiUrl = environment.apiPropia + 'api/reservas';

  constructor(private http: HttpClient) {}

  getMisReservas(): Observable<MiReserva[]> {
    return this.http.get<MiReserva[]>(`${this.apiUrl}/mis-reservas`);
  }

}