import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { CrearTrayectoDto, EditarTrayectoDto } from '../models/trayecto';
import { SKIP_TOKEN } from '../utils/token.context';
import { ServiceTrayectos } from './service.trayectos';

describe('ServiceTrayectos', () => {
  let service: ServiceTrayectos;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem('Token', 'jwt-demo');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(ServiceTrayectos);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should call GET /api/trayectos with SKIP_TOKEN and only defined query params', async () => {
    const promise = service.buscarTrayectos({
      Origen: 'Atocha',
      SoloConPlazas: true,
      Turno: 'Mañana',
    });

    const req = httpMock.expectOne((r) => r.url === `${environment.apiPropia}api/trayectos`);
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(SKIP_TOKEN)).toBe(true);
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.params.get('Origen')).toBe('Atocha');
    expect(req.request.params.get('SoloConPlazas')).toBe('true');
    expect(req.request.params.get('Turno')).toBe('Mañana');
    expect(req.request.params.get('Pagina')).toBe('1');
    expect(req.request.params.get('TamanoPagina')).toBe('9');
    expect(req.request.params.has('Destino')).toBe(false);

    req.flush({
      elementos: [],
      totalRegistros: 0,
      paginaActual: 1,
      totalPaginas: 1,
      tienePaginaAnterior: false,
      tienePaginaSiguiente: false,
    });

    const result = await promise;
    expect(result.elementos).toEqual([]);
  });

  it('should call GET /api/trayectos/:id with SKIP_TOKEN', async () => {
    const promise = service.getTrayectoPorId(10);

    const req = httpMock.expectOne(`${environment.apiPropia}api/trayectos/10`);
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(SKIP_TOKEN)).toBe(true);
    req.flush({ id: 10 });

    const detail = await promise;
    expect(detail.id).toBe(10);
  });

  it('should send Authorization header for POST, PUT, DELETE and calcular-coste', async () => {
    const createDto: CrearTrayectoDto = {
      origen: 'Atocha',
      destino: 'Tajamar',
      fechaHoraSalida: '2026-12-20T08:00:00',
      plazasTotales: 3,
      tipoTrayecto: 'Recurrente',
      modalidad: 'IdaYVuelta',
      diasSemana: 'L,M,X,J,V',
      turno: 'Mañana',
      eventoId: null,
    };

    const createPromise = service.crearTrayecto(createDto);
    const postReq = httpMock.expectOne(`${environment.apiPropia}api/trayectos`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.headers.get('Authorization')).toBe('Bearer jwt-demo');
    postReq.flush({ id: 11 });
    expect((await createPromise).id).toBe(11);

    const editDto: EditarTrayectoDto = {
      origen: 'Vallecas',
      destino: 'Tajamar',
      fechaHoraSalida: '2026-12-20T09:00:00',
      plazasTotales: 2,
      modalidad: 'SoloIda',
      diasSemana: null,
      turno: 'Tarde',
    };

    const editPromise = service.editarTrayecto(11, editDto);
    const putReq = httpMock.expectOne(`${environment.apiPropia}api/trayectos/11`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.headers.get('Authorization')).toBe('Bearer jwt-demo');
    putReq.flush({ id: 11 });
    expect((await editPromise).id).toBe(11);

    const costPromise = service.calcularCoste('Vallecas', 'Tajamar', 3);
    const costReq = httpMock.expectOne(
      (r) => r.url === `${environment.apiPropia}api/trayectos/calcular-coste`
    );
    expect(costReq.request.params.get('origen')).toBe('Vallecas');
    expect(costReq.request.params.get('destino')).toBe('Tajamar');
    expect(costReq.request.params.get('plazas')).toBe('3');
    expect(costReq.request.headers.get('Authorization')).toBe('Bearer jwt-demo');
    costReq.flush({ distanciaKm: 4 });
    expect((await costPromise).distanciaKm).toBe(4);

    const deletePromise = service.eliminarTrayecto(11);
    const delReq = httpMock.expectOne(`${environment.apiPropia}api/trayectos/11`);
    expect(delReq.request.method).toBe('DELETE');
    expect(delReq.request.headers.get('Authorization')).toBe('Bearer jwt-demo');
    delReq.flush({ mensaje: 'Trayecto cancelado correctamente.' });
    await deletePromise;
  });
});
