import { Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { LoginResponse } from "../models/loginResponse";
import { UsuarioSesion } from "../models/usuarioSession";

@Injectable({providedIn: 'root'})
export class ServiceAuth {
    // tipo de valor y el valor que le asignamos
    public logged = signal<boolean>(false)
    public currentUser = signal<UsuarioSesion | null>(null)
    public perfilCompletado = signal<boolean>(false)
    constructor(
        private _router: Router
    ){
        this.checkInitialState()
    }

    private checkInitialState(): void {
        const token = sessionStorage.getItem('Token')
        const usuarioRaw = sessionStorage.getItem('Usuario')
        if (token) {
            this.logged.set(true)
        }
        if (usuarioRaw) {
            this.currentUser.set(JSON.parse(usuarioRaw))
        }
    }

    logIn(data: LoginResponse): void {
        sessionStorage.setItem('Token', data.token);
        sessionStorage.setItem('Usuario', JSON.stringify(data.usuario));
        this.logged.set(true);
        this.currentUser.set(data.usuario);
        this.perfilCompletado.set(data.perfilCompletado)
    }

    logOut(): void {
        sessionStorage.removeItem('Token');
        sessionStorage.removeItem('Usuario');
        this.logged.set(false);
        this.currentUser.set(null);
        this.perfilCompletado.set(false)
    }
}