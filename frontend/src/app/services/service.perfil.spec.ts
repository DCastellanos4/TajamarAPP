import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { environment } from '../../environments/environment';
import { PerfilApp, PerfilMeResponse } from '../models/perfil';
import { UsuarioSesion } from '../models/usuarioSession';
import { ServiceAuth } from './service.auth';
import { ServicePerfil } from './service.perfil';

describe('ServicePerfil', () => {
  let service: ServicePerfil;
  let httpMock: HttpTestingController;
  let authService: ServiceAuth;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ServicePerfil);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(ServiceAuth);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should fetch profile and sync perfilCompletado in ServiceAuth', async () => {
    const mockResponse: PerfilMeResponse = {
      usuario: new UsuarioSesion(1, 'Ana', 'López', 'ana@tajamar365.com', '', 'Alumno'),
      perfilCompletado: true,
      perfilApp: {
        telefono: '600112233',
        esConductor: false,
        marcaCoche: null,
        modeloCoche: null,
        colorCoche: null,
        matricula: null,
        plazasCoche: 0,
        bio: 'Pasajera',
      },
    };

    const promise = service.getMiPerfil();
    const req = httpMock.expectOne(`${environment.apiPropia}api/perfil/me`);
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);

    const result = await promise;
    expect(result).toEqual(mockResponse);
    expect(authService.perfilCompletado()).toBe(true);
  });

  it('should post profile and set perfilCompletado to true', async () => {
    const payload: PerfilApp = {
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234XYZ',
      plazasCoche: 4,
      bio: 'Desde Vallecas',
    };

    const promise = service.guardarPerfil(payload);
    const req = httpMock.expectOne(`${environment.apiPropia}api/perfil`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBe(JSON.stringify(payload));
    req.flush(payload);

    const saved = await promise;
    expect(saved).toEqual(payload);
    expect(authService.perfilCompletado()).toBe(true);
    expect(sessionStorage.getItem('PerfilCompletado')).toBe('true');
  });
});
