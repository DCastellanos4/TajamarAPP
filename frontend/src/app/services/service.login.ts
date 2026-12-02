import { Injectable } from "@angular/core";
import { environment } from "../../environments/environment.development";
import { HttpClient, HttpContext, HttpHeaders } from "@angular/common/http";
import { ServiceAuth } from "./service.auth";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { Usuario } from "../models/usuario";
import { SKIP_TOKEN } from "../utils/token.context";

@Injectable()
export class ServiceLogin {
    urlAlumnos = environment.apiAlumnos
    url = environment.apiPropia
    constructor(
        private _http: HttpClient,
        private _authState: ServiceAuth,
        private _router: Router
    ){}

    async logIn(usu: Usuario): Promise<any> {
        let request = "api/auth/login   "
        let json = JSON.stringify(usu)
        let header = new HttpHeaders()
            .set("content-type", "application/json")
        let response = await firstValueFrom(
            this._http.post<any>(this.url+request, json, {
                headers: header,
                context: new HttpContext().set(SKIP_TOKEN, true)
            })
        )
        if(response && response.token) {
            this._authState.logIn(response)
        }
        console.log(response.usuario.imagen)
        return response
    }
}