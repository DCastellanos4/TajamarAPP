import { Injectable, computed, signal } from '@angular/core';
import { LoginResponse } from '../models/loginResponse';
import { UsuarioSesion } from '../models/usuarioSession';

@Injectable({
  providedIn: 'root'
})
export class ServiceAuth {

  private readonly TOKEN_KEY = 'Token';
  private readonly USUARIO_KEY = 'Usuario';
  private readonly PERFIL_COMPLETADO_KEY = 'PerfilCompletado';

  public logged = signal<boolean>(false);
  public token = signal<string | null>(null);
  public currentUser = signal<UsuarioSesion | null>(null);
  public perfilCompletado = signal<boolean>(false);

  readonly puedeCrearEventos = computed(() => {
    const rol = this.currentUser()?.rol?.toUpperCase();
    return rol === 'GESTOREVENTOS' || rol === 'ADMINISTRADOR';
  });

  constructor() {
    this.checkInitialState();
  }

  private checkInitialState(): void {
    const tokenGuardado = sessionStorage.getItem(this.TOKEN_KEY);
    const usuarioGuardado = sessionStorage.getItem(this.USUARIO_KEY);
    const perfilGuardado = sessionStorage.getItem(this.PERFIL_COMPLETADO_KEY);

    if (tokenGuardado) {
      this.token.set(tokenGuardado);
      this.logged.set(true);
    }

    if (usuarioGuardado) {
      try {
        this.currentUser.set(JSON.parse(usuarioGuardado));
      } catch {
        sessionStorage.removeItem(this.USUARIO_KEY);
        this.currentUser.set(null);
      }
    }

    if (perfilGuardado !== null) {
      this.perfilCompletado.set(perfilGuardado === 'true');
    }
  }

  getToken(): string | null {
    return this.token();
  }

  logIn(data: LoginResponse): void {
    const completado = Boolean(data.perfilCompletado);

    sessionStorage.setItem(this.TOKEN_KEY, data.token);
    sessionStorage.setItem(this.USUARIO_KEY, JSON.stringify(data.usuario));
    sessionStorage.setItem(this.PERFIL_COMPLETADO_KEY, String(completado));

    this.token.set(data.token);
    this.logged.set(true);
    this.currentUser.set(data.usuario);
    this.perfilCompletado.set(completado);
  }

  setPerfilCompletado(completado: boolean): void {
    sessionStorage.setItem(this.PERFIL_COMPLETADO_KEY, String(completado));
    this.perfilCompletado.set(completado);
  }

  logOut(): void {
    sessionStorage.removeItem(this.TOKEN_KEY);
    sessionStorage.removeItem(this.USUARIO_KEY);
    sessionStorage.removeItem(this.PERFIL_COMPLETADO_KEY);

    this.token.set(null);
    this.logged.set(false);
    this.currentUser.set(null);
    this.perfilCompletado.set(false);
  }
}