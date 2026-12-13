import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { PerfilMeResponse } from '../../models/perfil';
import { EventoOpcion, TrayectoDetalleDto } from '../../models/trayecto';
import { UsuarioSesion } from '../../models/usuarioSession';
import { ServiceAuth } from '../../services/service.auth';
import { ServicePerfil } from '../../services/service.perfil';
import { ServiceTrayectoEventos } from '../../services/service.trayecto-eventos';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ToastService } from '../../services/service.toast';
import { isoUtcToDateTimeLocalInput } from '../../utils/trayecto.helpers';
import { CrearTrayectosComponent } from './crear-trayectos-component';
import { EventoSelectorComponent } from '../evento-selector-component/evento-selector-component';

describe('CrearTrayectosComponent', () => {
  let component: CrearTrayectosComponent;
  let fixture: ComponentFixture<CrearTrayectosComponent>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let queryParams: Record<string, string>;
  let mockTrayectos: {
    getTrayectoPorId: ReturnType<typeof vi.fn>;
    calcularCoste: ReturnType<typeof vi.fn>;
    crearTrayecto: ReturnType<typeof vi.fn>;
    editarTrayecto: ReturnType<typeof vi.fn>;
  };
  let mockEventos: { getEventosDisponibles: ReturnType<typeof vi.fn> };
  let mockPerfil: { getMiPerfil: ReturnType<typeof vi.fn> };
  let authService: ServiceAuth;
  let toastService: ToastService;
  let router: Router;

  const eventosMock: EventoOpcion[] = [
    {
      id: 7,
      nombre: 'Charla Clean .NET 10',
      inicio: '2027-01-20T17:00:00Z',
      lugar: 'Aula Magna Tajamar',
      imagen: null,
      activo: true,
      totalAsistentes: 3,
    },
    {
      id: 8,
      nombre: 'Feria de Empleo',
      inicio: '2027-01-25T09:00:00Z',
      lugar: 'Edificio Central Tajamar',
      imagen: null,
      activo: true,
      totalAsistentes: 5,
    },
  ];

  const conductorUser = new UsuarioSesion(
    212,
    'David',
    'Castellanos',
    'david@tajamar365.com',
    '',
    'Alumno'
  );

  const driverProfile: PerfilMeResponse = {
    usuario: conductorUser,
    perfilCompletado: true,
    perfilApp: {
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234XYZ',
      plazasCoche: 4,
      bio: 'Conductor',
    },
  };

  beforeEach(async () => {
    sessionStorage.clear();
    paramMap$ = new BehaviorSubject(convertToParamMap({}));
    queryParams = {};
    mockTrayectos = {
      getTrayectoPorId: vi.fn(),
      calcularCoste: vi.fn().mockResolvedValue({
        distanciaKm: 5,
        costeTotalTrayecto: 0.8,
        plazasOcupadas: 4,
        costePorPlaza: 0.2,
        conceptoBizum: 'TajamarApp Atocha',
        telefonoBizum: '611223344',
        ahorroEstimadoVsTaxi: 12,
        co2AhorradoKg: 1.1,
      }),
      crearTrayecto: vi.fn().mockResolvedValue({ id: 25 }),
      editarTrayecto: vi.fn().mockResolvedValue({ id: 10 }),
    };
    mockEventos = {
      getEventosDisponibles: vi.fn().mockResolvedValue(eventosMock),
    };
    mockPerfil = {
      getMiPerfil: vi.fn().mockResolvedValue(driverProfile),
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [CrearTrayectosComponent, EventoSelectorComponent],
      providers: [
        { provide: ServiceTrayectos, useValue: mockTrayectos },
        { provide: ServiceTrayectoEventos, useValue: mockEventos },
        { provide: ServicePerfil, useValue: mockPerfil },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            get snapshot() {
              return { queryParamMap: convertToParamMap(queryParams) };
            },
          },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(ServiceAuth);
    toastService = TestBed.inject(ToastService);
    router = TestBed.inject(Router);
    authService.logged.set(true);
    authService.currentUser.set(conductorUser);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should block creation form when user is not a driver', async () => {
    mockPerfil.getMiPerfil.mockResolvedValue({
      usuario: conductorUser,
      perfilCompletado: true,
      perfilApp: { ...driverProfile.perfilApp!, esConductor: false },
    });

    fixture = TestBed.createComponent(CrearTrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.requierePerfilConductor()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Necesitas un perfil de conductor activo');
  });

  it('should create recurrent trip with L,M,X format, local ISO without Z and navigate to detail', async () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(toastService, 'success');

    fixture = TestBed.createComponent(CrearTrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.trayectoForm.controls.plazasTotales.value).toBe(4);

    component.trayectoForm.patchValue({
      origen: 'Atocha',
      destino: 'Tajamar',
      fechaHoraSalida: '2027-01-15T08:15',
      tipoTrayecto: 'Recurrente',
      modalidad: 'IdaYVuelta',
      turno: 'Mañana',
    });

    expect(component.trayectoForm.invalid).toBe(true);

    component.toggleDia('X');
    component.toggleDia('L');
    component.toggleDia('V');

    await component.calcularCosteEstimado();
    expect(mockTrayectos.calcularCoste).toHaveBeenCalledWith('Atocha', 'Tajamar', 4);

    await component.guardar();

    expect(mockTrayectos.crearTrayecto).toHaveBeenCalledWith({
      origen: 'Atocha',
      destino: 'Tajamar',
      fechaHoraSalida: '2027-01-15T08:15:00',
      plazasTotales: 4,
      tipoTrayecto: 'Recurrente',
      modalidad: 'IdaYVuelta',
      diasSemana: 'L,X,V',
      turno: 'Mañana',
      eventoId: null,
    });
    expect(navSpy).toHaveBeenCalledWith(['/trayectos', 25]);
  });

  it('should autocomplete destination and local date from selected event and respect manual edits', async () => {
    fixture = TestBed.createComponent(CrearTrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    component.cambiarModoTrayecto('evento');
    component.onEventoSeleccionado(eventosMock[0]);

    const esperadaFecha = isoUtcToDateTimeLocalInput(eventosMock[0].inicio);
    expect(component.trayectoForm.controls.destino.value).toBe('Aula Magna Tajamar');
    expect(component.trayectoForm.controls.fechaHoraSalida.value).toBe(esperadaFecha);
    expect(component.destinoOrigenEvento()).toBe(true);
    expect(component.fechaOrigenEvento()).toBe(true);

    // Edición manual del destino: no debe sobrescribirse al cambiar de evento
    component.trayectoForm.controls.destino.setValue('Puerta Sur');
    component.trayectoForm.controls.destino.markAsDirty();
    component.onEventoSeleccionado(eventosMock[1]);

    expect(component.trayectoForm.controls.destino.value).toBe('Puerta Sur');
    expect(component.conflictoDestinoEvento()).toBe('Edificio Central Tajamar');

    component.trayectoForm.controls.origen.setValue('Atocha');
    await component.guardar();
    expect(mockTrayectos.crearTrayecto).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoTrayecto: 'Puntual',
        eventoId: 8,
        destino: 'Puerta Sur',
      })
    );
  });

  it('should preselect event from ?eventoId query param and fallback cleanly if missing', async () => {
    queryParams = { eventoId: '7' };
    fixture = TestBed.createComponent(CrearTrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.modoTrayecto()).toBe('evento');
    expect(component.eventoSeleccionadoId()).toBe(7);

    queryParams = { eventoId: '999' };
    await component.inicializarCreacion('999');
    await fixture.whenStable();

    expect(component.modoTrayecto()).toBe('general');
    expect(component.avisoEventoUrl()).toContain('#999');
  });

  it('should load existing trip in edit mode, require destino, and call PUT without locked fields', async () => {
    const detalle: TrayectoDetalleDto = {
      id: 10,
      origen: 'Vallecas',
      destino: 'Tajamar',
      fechaHoraSalida: '2027-01-20T08:00:00',
      plazasTotales: 3,
      plazasDisponibles: 2,
      tipoTrayecto: 'Puntual',
      modalidad: 'SoloIda',
      diasSemana: null,
      turno: 'Mañana',
      estado: 'Activo',
      eventoId: 7,
      eventoTitulo: 'Evento Tech',
      fechaCreacion: '2026-12-01T10:00:00',
      conductorPuntuacionMedia: null,
      conductorTotalResenas: 0,
      conductor: {
        idPerfil: 1,
        idUsuario: 212,
        nombre: 'David',
        apellidos: 'Castellanos',
        imagen: null,
        telefono: '611223344',
        marcaCoche: 'Seat',
        modeloCoche: 'Ibiza',
        colorCoche: 'Gris',
        matricula: '1234XYZ',
        bio: null,
        puntuacionMedia: null,
        totalResenas: 0,
      },
      estimacionCoste: null,
    };
    mockTrayectos.getTrayectoPorId.mockResolvedValue(detalle);
    paramMap$.next(convertToParamMap({ id: '10' }));
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(CrearTrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.esEdicion()).toBe(true);
    component.trayectoForm.controls.destino.setValue('');
    expect(component.trayectoForm.controls.destino.hasError('required')).toBe(true);

    component.trayectoForm.controls.destino.setValue('Tajamar Campus');
    await component.guardar();

    expect(mockTrayectos.editarTrayecto).toHaveBeenCalledWith(10, {
      origen: 'Vallecas',
      destino: 'Tajamar Campus',
      fechaHoraSalida: '2027-01-20T08:00:00',
      plazasTotales: 3,
      modalidad: 'SoloIda',
      diasSemana: null,
      turno: 'Mañana',
    });
    expect(navSpy).toHaveBeenCalledWith(['/trayectos', 10]);
  });
});