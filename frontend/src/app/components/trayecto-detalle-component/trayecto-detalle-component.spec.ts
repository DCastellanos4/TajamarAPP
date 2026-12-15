import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, RouterModule, convertToParamMap } from '@angular/router';
import { ToastService } from '../../services/service.toast';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { TrayectoDetalleDto } from '../../models/trayecto';
import { UsuarioSesion } from '../../models/usuarioSession';
import { ServiceAuth } from '../../services/service.auth';
import { ServiceReservas } from '../../services/service.reservas';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ConfirmModalComponent } from '../confirm-modal-component/confirm-modal-component';
import { CosteBizumComponent } from '../coste-bizum-component/coste-bizum-component';
import { TrayectoDetalleComponent } from './trayecto-detalle-component';

describe('TrayectoDetalleComponent', () => {
  let component: TrayectoDetalleComponent;
  let fixture: ComponentFixture<TrayectoDetalleComponent>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let mockService: {
    getTrayectoPorId: ReturnType<typeof vi.fn>;
    eliminarTrayecto: ReturnType<typeof vi.fn>;
  };
  let mockReservasService: {
    getMisReservas: ReturnType<typeof vi.fn>;
    reservarPlaza: ReturnType<typeof vi.fn>;
    unirseACola: ReturnType<typeof vi.fn>;
    cancelarReserva: ReturnType<typeof vi.fn>;
    salirDeCola: ReturnType<typeof vi.fn>;
  };
  let authService: ServiceAuth;
  let toastService: ToastService;
  let router: Router;

  const sampleDetalle: TrayectoDetalleDto = {
    id: 10,
    origen: 'Atocha',
    destino: 'Tajamar',
    fechaHoraSalida: '2026-12-14T16:20:00',
    plazasTotales: 4,
    plazasDisponibles: 3,
    tipoTrayecto: 'Puntual',
    modalidad: 'IdaYVuelta',
    diasSemana: null,
    turno: 'Tarde',
    estado: 'Activo',
    eventoId: 7,
    eventoTitulo: 'Charla Cloud',
    fechaCreacion: '2026-12-01T10:00:00',
    conductorPuntuacionMedia: 4.5,
    conductorTotalResenas: 2,
    conductor: {
      idPerfil: 1,
      idUsuario: 212,
      nombre: 'David',
      apellidos: 'Castellanos',
      imagen: null,
      telefono: '611223344',
      marcaCoche: 'Seat',
      modeloCoche: 'Ibiza',
      colorCoche: 'Negro',
      matricula: '1234XYZ',
      bio: 'Estudiante',
      puntuacionMedia: 4.5,
      totalResenas: 2,
    },
    estimacionCoste: {
      distanciaKm: 6.5,
      costeTotalTrayecto: 0.9,
      plazasOcupadas: 1,
      costePorPlaza: 0.45,
      conceptoBizum: 'TajamarApp Atocha - 14/12',
      telefonoBizum: '611223344',
      ahorroEstimadoVsTaxi: 14.5,
      co2AhorradoKg: 1.2,
    },
  };

  beforeEach(async () => {
    sessionStorage.clear();
    paramMap$ = new BehaviorSubject(convertToParamMap({ id: '10' }));
    mockService = {
      getTrayectoPorId: vi.fn().mockResolvedValue(sampleDetalle),
      eliminarTrayecto: vi.fn().mockResolvedValue({ mensaje: 'Eliminado' }),
    };
    mockReservasService = {
      getMisReservas: vi.fn().mockResolvedValue([]),
      reservarPlaza: vi.fn().mockResolvedValue({ id: 26, trayectoId: 10, estado: 'Confirmada' }),
      unirseACola: vi.fn().mockResolvedValue({ trayectoId: 10, posicion: 1, estado: 'EnEspera' }),
      cancelarReserva: vi.fn().mockResolvedValue(undefined),
      salirDeCola: vi.fn().mockResolvedValue({ mensaje: 'Fuera de cola' }),
    };

    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [TrayectoDetalleComponent, ConfirmModalComponent, CosteBizumComponent],
      providers: [
        { provide: ServiceTrayectos, useValue: mockService },
        { provide: ServiceReservas, useValue: mockReservasService },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: paramMap$.asObservable() },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(ServiceAuth);
    toastService = TestBed.inject(ToastService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should show transparent breakdown but hide Bizum button and phone when user is logged out or not confirmed', async () => {
    fixture = TestBed.createComponent(TrayectoDetalleComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Aportación estimada · Gasolina');
    expect(text).toContain('0,45 €');
    expect(text).not.toContain('Pagar con Bizum');
    expect(text).not.toContain('611223344');
    expect(component.esPropietario()).toBe(false);
  });

  it('should show Bizum button only for confirmed passenger and allow owner deletion via modal', async () => {
    authService.logged.set(true);
    authService.currentUser.set(
      new UsuarioSesion(206, 'Harry', 'Floresca', 'harry@tajamar365.com', '', 'Alumno')
    );
    mockReservasService.getMisReservas.mockResolvedValue([
      { idReserva: 55, trayectoId: 10, estado: 'Confirmada' },
    ]);

    fixture = TestBed.createComponent(TrayectoDetalleComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pagar con Bizum');

    // Cambiar a propietario: oculta Bizum y muestra acciones de propietario
    authService.currentUser.set(
      new UsuarioSesion(212, 'David', 'Castellanos', 'david@tajamar365.com', '', 'Alumno')
    );
    fixture.detectChanges();

    expect(component.esPropietario()).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Pagar con Bizum');

    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const toastSpy = vi.spyOn(toastService, 'success');

    component.abrirModal('ELIMINAR_TRAYECTO');
    expect(component.modalAccion()).toBe('ELIMINAR_TRAYECTO');

    await component.confirmarModal();

    expect(mockService.eliminarTrayecto).toHaveBeenCalledWith(10);
    expect(toastSpy).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/trayectos']);
  });

  it('should render 404 state when backend returns 404', async () => {
    mockService.getTrayectoPorId.mockRejectedValue(new HttpErrorResponse({ status: 404 }));

    fixture = TestBed.createComponent(TrayectoDetalleComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.notFound()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Trayecto no encontrado');
  });
});