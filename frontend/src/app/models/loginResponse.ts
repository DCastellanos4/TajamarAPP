import { UsuarioSesion } from "./usuarioSession";

export class LoginResponse {
    constructor(
        public token: string,
        public perfilCompletado: boolean,
        public usuario: UsuarioSesion
    ){}
}