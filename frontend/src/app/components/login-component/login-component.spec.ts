import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ToastService, provideToastService } from 'ngx-yet-another-toast-library';
import { vi } from 'vitest';
import { LoginResponse } from '../../models/loginResponse';
import { UsuarioSesion } from '../../models/usuarioSession';
import { ServiceLogin } from '../../services/service.login';
import { LoginComponent } from './login-component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let mockServiceLogin: { logIn: ReturnType<typeof vi.fn> };
  let router: Router;
  let toastService: ToastService;
  let returnUrlParam: string | null;

  beforeEach(async () => {
    returnUrlParam = null;
    mockServiceLogin = {
      logIn: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [LoginComponent],
      providers: [
        provideToastService(),
        { provide: ServiceLogin, useValue: mockServiceLogin },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: (key: string) => (key === 'returnUrl' ? returnUrlParam : null),
              },
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    toastService = TestBed.inject(ToastService);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle password visibility', async () => {
    const passwordInput = component.cajaContraseña.nativeElement;
    expect(component.showPassword()).toBe(false);
    expect(passwordInput.type).toBe('password');

    component.togglePasswordVisibility();
    await fixture.whenStable();

    expect(component.showPassword()).toBe(true);
    expect(passwordInput.type).toBe('text');
  });

  it('should warn and skip login call when inputs are empty', async () => {
    const warnSpy = vi.spyOn(toastService, 'warning');
    component.cajaUser.nativeElement.value = '   ';
    component.cajaContraseña.nativeElement.value = '';

    await component.logIn();

    expect(mockServiceLogin.logIn).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    expect(component.mensaje()).toBe('Introduce tu usuario y contraseña para continuar.');
  });

  it('should navigate to returnUrl when login succeeds', async () => {
    returnUrlParam = '/trayectos';
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const successSpy = vi.spyOn(toastService, 'success');
    const mockUser = new UsuarioSesion(1, 'Ana', 'García', 'ana@tajamar365.com', '', 'Alumno');
    mockServiceLogin.logIn.mockResolvedValue(new LoginResponse('jwt-123', false, mockUser));

    component.cajaUser.nativeElement.value = 'ana@tajamar365.com';
    component.cajaContraseña.nativeElement.value = 'secret';

    await component.logIn();

    expect(mockServiceLogin.logIn).toHaveBeenCalledTimes(1);
    expect(successSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith('/trayectos');
  });

  it('should show error toast and message when login fails', async () => {
    const errorSpy = vi.spyOn(toastService, 'error');
    mockServiceLogin.logIn.mockRejectedValue(
      new HttpErrorResponse({
        status: 401,
        error: { mensaje: 'Credenciales incorrectas.' },
      })
    );

    component.cajaUser.nativeElement.value = 'ana@tajamar365.com';
    component.cajaContraseña.nativeElement.value = 'wrong';

    await component.logIn();

    expect(component.mensaje()).toBe('Credenciales incorrectas.');
    expect(errorSpy).toHaveBeenCalledWith('Credenciales incorrectas.', 'Error al iniciar sesión');
    expect(component.isLoading()).toBe(false);
  });
});
