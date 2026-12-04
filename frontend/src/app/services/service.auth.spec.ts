import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { LoginResponse } from '../models/loginResponse';
import { UsuarioSesion } from '../models/usuarioSession';
import { ServiceAuth } from './service.auth';

describe('ServiceAuth', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
    });
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should persist and clear perfilCompletado in sessionStorage', () => {
    const auth = TestBed.inject(ServiceAuth);
    const user = new UsuarioSesion(212, 'David', 'Castellanos', 'david@tajamar365.com', '', 'Alumno');

    auth.logIn(new LoginResponse('token-abc', true, user));

    expect(sessionStorage.getItem('Token')).toBe('token-abc');
    expect(sessionStorage.getItem('PerfilCompletado')).toBe('true');
    expect(auth.logged()).toBe(true);
    expect(auth.perfilCompletado()).toBe(true);

    auth.setPerfilCompletado(false);
    expect(sessionStorage.getItem('PerfilCompletado')).toBe('false');
    expect(auth.perfilCompletado()).toBe(false);

    auth.logOut();
    expect(sessionStorage.getItem('Token')).toBeNull();
    expect(sessionStorage.getItem('Usuario')).toBeNull();
    expect(sessionStorage.getItem('PerfilCompletado')).toBeNull();
    expect(auth.logged()).toBe(false);
    expect(auth.perfilCompletado()).toBe(false);
  });

  it('should restore perfilCompletado from sessionStorage on initialization', () => {
    const user = new UsuarioSesion(212, 'David', 'Castellanos', 'david@tajamar365.com', '', 'Alumno');
    sessionStorage.setItem('Token', 'token-xyz');
    sessionStorage.setItem('Usuario', JSON.stringify(user));
    sessionStorage.setItem('PerfilCompletado', 'true');

    const auth = TestBed.inject(ServiceAuth);

    expect(auth.logged()).toBe(true);
    expect(auth.currentUser()?.idUsuario).toBe(212);
    expect(auth.perfilCompletado()).toBe(true);
  });
});
