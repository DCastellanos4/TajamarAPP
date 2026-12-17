import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

import {
  MedallaDto,
  RankingItemDto,
  RankingTipo
} from '../models/ranking';

@Injectable({
  providedIn: 'root'
})
export class RankingService {

  private readonly url = environment.apiPropia;

  constructor(private http: HttpClient) {}

  async getRankingConductores(): Promise<RankingItemDto[]> {
    return firstValueFrom(
      this.http.get<RankingItemDto[]>(
        `${this.url}api/ranking/conductores`
      )
    );
  }

  async getRankingPasajeros(): Promise<RankingItemDto[]> {
    return firstValueFrom(
      this.http.get<RankingItemDto[]>(
        `${this.url}api/ranking/pasajeros`
      )
    );
  }

  getRanking(tipo: RankingTipo): Promise<RankingItemDto[]> {
    return tipo === 'pasajeros'
      ? this.getRankingPasajeros()
      : this.getRankingConductores();
  }

  async getMisMedallas(): Promise<MedallaDto[]> {
    return firstValueFrom(
      this.http.get<MedallaDto[]>(
        `${this.url}api/medallas/me`
      )
    );
  }
}