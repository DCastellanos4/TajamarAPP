import { Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { LoginResponse } from "../models/loginResponse";
import { UsuarioSesion } from "../models/usuarioSession";

@Injectable({providedIn: 'root'})
export class ServiceAuth {
    private readonly TOKEN_KEY = 'Token';
    private readonly USUARIO_KEY = 'Usuario';
    private readonly PERFIL_COMPLETADO_KEY = 'PerfilCompletado';

    public logged = signal<boolean>(false);
    public token = signal<string | null>(null);
    public currentUser = signal<UsuarioSesion | null>(null);
    public perfilCompletado = signal<boolean>(false);

    constructor(
        private _router: Router
    ){
        this.checkInitialState();
    }

    private checkInitialState(): void {
        const token = sessionStorage.getItem(this.TOKEN_KEY);
        const usuarioRaw = sessionStorage.getItem(this.USUARIO_KEY);
        const perfilCompletadoRaw = sessionStorage.getItem(this.PERFIL_COMPLETADO_KEY);

        if (token) {
            this.token.set(token);
            this.logged.set(true);
        }
        if (usuarioRaw) {
            try {
                this.currentUser.set(JSON.parse(usuarioRaw));
            } catch {
                sessionStorage.removeItem(this.USUARIO_KEY);
            }
        }
        if (perfilCompletadoRaw !== null) {
            this.perfilCompletado.set(perfilCompletadoRaw === 'true');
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