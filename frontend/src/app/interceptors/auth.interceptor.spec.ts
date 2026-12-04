import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SKIP_TOKEN } from '../utils/token.context';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should attach Authorization header when Token exists in sessionStorage', () => {
    sessionStorage.setItem('Token', 'jwt-token-123');

    http.get('/api/perfil/me').subscribe();

    const req = httpMock.expectOne('/api/perfil/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-123');
    req.flush({});
  });

  it('should not attach Authorization header when SKIP_TOKEN is true', () => {
    sessionStorage.setItem('Token', 'jwt-token-123');

    http.post('/api/auth/login', {}, { context: new HttpContext().set(SKIP_TOKEN, true) }).subscribe();

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should not attach Authorization header when no Token exists', () => {
    http.get('/api/trayectos').subscribe();

    const req = httpMock.expectOne('/api/trayectos');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });
});
