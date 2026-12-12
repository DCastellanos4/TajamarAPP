import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ColaCreadaDto, MiReservaDto, ReservaCreadaDto } from '../models/reserva';

@Injectable({ providedIn: 'root' })
export class ServiceReservas {
  private readonly url = environment.apiPropia;

  constructor(private _http: HttpClient) {}

  async reservarPlaza(trayectoId: number): Promise<ReservaCreadaDto> {
    return firstValueFrom(
      this._http.post<ReservaCreadaDto>(`${this.url}api/trayectos/${trayectoId}/reservar`, {})
    );
  }

  async unirseACola(trayectoId: number): Promise<ColaCreadaDto> {
    return firstValueFrom(
      this._http.post<ColaCreadaDto>(`${this.url}api/trayectos/${trayectoId}/cola`, {})
    );
  }

  async getMisReservas(): Promise<MiReservaDto[]> {
    return firstValueFrom(
      this._http.get<MiReservaDto[]>(`${this.url}api/reservas/mis-reservas`)
    );
  }

  async cancelarReserva(idReserva: number): Promise<void> {
    return firstValueFrom(
      this._http.delete<void>(`${this.url}api/reservas/${idReserva}`)
    );
  }

  async salirDeCola(idCola: number): Promise<{ mensaje?: string }> {
    return firstValueFrom(
      this._http.delete<{ mensaje?: string }>(`${this.url}api/reservas/cola/${idCola}`)
    );
  }
}