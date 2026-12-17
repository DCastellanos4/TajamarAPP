import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import {
  MiReserva,
  ReservaCreadaDto,
  ColaCreadaDto,
} from '../models/reserva';

@Injectable({
  providedIn: 'root'
})
export class ReservasService {

  private apiUrl = environment.apiPropia;

  constructor(private http: HttpClient) {}

  getMisReservas(): Observable<MiReserva[]> {
    return this.http.get<MiReserva[]>(
      `${this.apiUrl}api/reservas/mis-reservas`
    );
  }

  reservarPlaza(trayectoId: number): Observable<ReservaCreadaDto> {
    return this.http.post<ReservaCreadaDto>(
      `${this.apiUrl}api/trayectos/${trayectoId}/reservar`,
      {}
    );
  }

  unirseACola(trayectoId: number): Observable<ColaCreadaDto> {
    return this.http.post<ColaCreadaDto>(
      `${this.apiUrl}api/trayectos/${trayectoId}/cola`,
      {}
    );
  }

  cancelarReserva(idReserva: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}api/reservas/${idReserva}`
    );
  }

  salirDeCola(idCola: number): Observable<{ mensaje?: string }> {
    return this.http.delete<{ mensaje?: string }>(
      `${this.apiUrl}api/reservas/cola/${idCola}`
    );
  }
}