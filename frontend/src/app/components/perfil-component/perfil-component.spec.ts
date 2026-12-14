import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ToastService } from '../../services/service.toast';
import { vi } from 'vitest';
import { PerfilApp, PerfilMeResponse } from '../../models/perfil';
import { UsuarioSesion } from '../../models/usuarioSession';
import { ServiceAuth } from '../../services/service.auth';
import { ServicePerfil } from '../../services/service.perfil';
import { PerfilComponent } from './perfil-component';
import { MedallaDto } from '../../models/ranking';
import { ServiceRanking } from '../../services/service.ranking';

describe('PerfilComponent', () => {
  let mockServiceRanking: {
    getMisMedallas: ReturnType<typeof vi.fn>;
  };
  let component: PerfilComponent;
  let fixture: ComponentFixture<PerfilComponent>;
  let mockServicePerfil: {
    getMiPerfil: ReturnType<typeof vi.fn>;
    guardarPerfil: ReturnType<typeof vi.fn>;
  };
  let authService: ServiceAuth;
  let toastService: ToastService;
  let completarParam: string | null;

  const mockUser = new UsuarioSesion(212, 'David', 'Castellanos', 'david@tajamar365.com', '', 'Alumno');

  beforeEach(async () => {
    mockServiceRanking = {
      getMisMedallas: vi.fn().mockResolvedValue([]),
    };
    sessionStorage.clear();
    completarParam = null;
    mockServicePerfil = {
      getMiPerfil: vi.fn(),
      guardarPerfil: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [PerfilComponent],
      providers: [
        { provide: ServicePerfil, useValue: mockServicePerfil },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: (key: string) => (key === 'completar' ? completarParam : null),
              },
            },
          },
        },
        { provide: ServiceRanking, useValue: mockServiceRanking },
      ],
    }).compileComponents();

    authService = TestBed.inject(ServiceAuth);
    toastService = TestBed.inject(ToastService);
    authService.currentUser.set(mockUser);
    authService.logged.set(true);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should show onboarding welcome when perfilCompletado is false (404)', async () => {
    mockServicePerfil.getMiPerfil.mockRejectedValue(new HttpErrorResponse({ status: 404 }));

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.perfilCompletado()).toBe(false);
    expect(component.showOnboardingForm()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Completa tu registro en RutaTech');
  });

  it('should load and display completed profile data', async () => {
    const perfilApp: PerfilApp = {
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234XYZ',
      plazasCoche: 4,
      bio: 'Voy desde Vallecas.',
    };
    const response: PerfilMeResponse = {
      usuario: mockUser,
      perfilCompletado: true,
      perfilApp,
    };
    mockServicePerfil.getMiPerfil.mockResolvedValue(response);
    authService.setPerfilCompletado(true);

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.perfilCompletado()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Seat Ibiza');
    expect(fixture.nativeElement.textContent).toContain('1234XYZ');
  });

  it('should toggle vehicle required validators based on esConductor', async () => {
    mockServicePerfil.getMiPerfil.mockRejectedValue(new HttpErrorResponse({ status: 404 }));

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    component.perfilForm.controls.telefono.setValue('611223344');
    component.perfilForm.controls.esConductor.setValue(false);
    expect(component.perfilForm.valid).toBe(true);

    component.perfilForm.controls.esConductor.setValue(true);
    expect(component.perfilForm.controls.marcaCoche.hasError('required')).toBe(true);
    expect(component.perfilForm.controls.matricula.hasError('required')).toBe(true);
    expect(component.perfilForm.valid).toBe(false);
  });

  it('should submit exact payload and switch to completed view', async () => {
    mockServicePerfil.getMiPerfil.mockRejectedValue(new HttpErrorResponse({ status: 404 }));
    const savedPerfil: PerfilApp = {
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234XYZ',
      plazasCoche: 4,
      bio: 'Estudiante',
    };
    mockServicePerfil.guardarPerfil.mockImplementation(async (payload: PerfilApp) => {
      authService.setPerfilCompletado(true);
      return payload;
    });
    const successSpy = vi.spyOn(toastService, 'success');

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    component.iniciarOnboarding();
    component.perfilForm.setValue({
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      marcaCochePersonalizada: '',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234xyz',
      plazasCoche: 4,
      bio: 'Estudiante',
    });

    await component.guardarPerfil();
    await fixture.whenStable();

    expect(mockServicePerfil.guardarPerfil).toHaveBeenCalledWith(savedPerfil);
    expect(component.perfilCompletado()).toBe(true);
    expect(component.showOnboardingForm()).toBe(false);
    expect(successSpy).toHaveBeenCalled();
  });

  it('should display updated data immediately even if POST returns null/message only', async () => {
    const initialPerfil: PerfilApp = {
      telefono: '600000000',
      esConductor: false,
      marcaCoche: null,
      modeloCoche: null,
      colorCoche: null,
      matricula: null,
      plazasCoche: 0,
      bio: 'Inicial',
    };
    const updatedPerfil: PerfilApp = {
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234XYZ',
      plazasCoche: 4,
      bio: 'Actualizado',
    };
    mockServicePerfil.getMiPerfil
      .mockResolvedValueOnce({
        usuario: mockUser,
        perfilCompletado: true,
        perfilApp: initialPerfil,
      })
      .mockResolvedValueOnce({
        usuario: mockUser,
        perfilCompletado: true,
        perfilApp: updatedPerfil,
      });
    mockServicePerfil.guardarPerfil.mockResolvedValue(null);
    authService.setPerfilCompletado(true);

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    component.activarEdicion();
    component.perfilForm.setValue({
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Seat',
      marcaCochePersonalizada: '',
      modeloCoche: 'Ibiza',
      colorCoche: 'Gris',
      matricula: '1234xyz',
      plazasCoche: 4,
      bio: 'Actualizado',
    });

    await component.guardarPerfil();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.isEditing()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('611223344');
    expect(fixture.nativeElement.textContent).toContain('Seat Ibiza');
    expect(fixture.nativeElement.textContent).toContain('1234XYZ');
  });

  it('should support "OTRO" car brand with custom text input and preload uncommon brands', async () => {
    const customPerfil: PerfilApp = {
      telefono: '611223344',
      esConductor: true,
      marcaCoche: 'Alfa Romeo',
      modeloCoche: 'Giulia',
      colorCoche: 'Rojo',
      matricula: '5678ABC',
      plazasCoche: 4,
      bio: 'Desde Getafe',
    };
    mockServicePerfil.getMiPerfil.mockResolvedValue({
      usuario: mockUser,
      perfilCompletado: true,
      perfilApp: customPerfil,
    });
    mockServicePerfil.guardarPerfil.mockResolvedValue(customPerfil);
    authService.setPerfilCompletado(true);

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.perfilForm.controls.marcaCoche.value).toBe(component.MARCA_OTRA);
    expect(component.perfilForm.controls.marcaCochePersonalizada.value).toBe('Alfa Romeo');

    component.activarEdicion();
    component.perfilForm.controls.marcaCochePersonalizada.setValue('');
    expect(component.perfilForm.controls.marcaCochePersonalizada.hasError('required')).toBe(true);

    component.perfilForm.controls.marcaCochePersonalizada.setValue('Polestar');
    await component.guardarPerfil();

    expect(mockServicePerfil.guardarPerfil).toHaveBeenCalledWith({
      ...customPerfil,
      marcaCoche: 'Polestar',
    });
  });

  it('should render earned medals in color and pending medals in grayscale with progress bar', async () => {
    const medallasMock: MedallaDto[] = [
      {
        codigo: 'SALVADOR_EXAMENES',
        nombre: 'Salvador de Exámenes',
        conseguida: true,
        progreso: 1,
        objetivo: 1,
        otorgadaUtc: '2026-12-10T12:00:00+00:00',
      },
      {
        codigo: 'PUNTUALIDAD_SUIZA',
        nombre: 'Puntualidad Suiza',
        conseguida: false,
        progreso: 1,
        objetivo: 3,
        otorgadaUtc: null,
      },
    ];
    mockServicePerfil.getMiPerfil.mockResolvedValue({
      usuario: mockUser,
      perfilCompletado: true,
      perfilApp: {
        telefono: '611223344',
        esConductor: true,
        marcaCoche: 'Seat',
        modeloCoche: 'Ibiza',
        colorCoche: 'Gris',
        matricula: '1234XYZ',
        plazasCoche: 4,
        bio: 'Conductor habitual',
      },
    });
    mockServiceRanking.getMisMedallas.mockResolvedValue(medallasMock);
    authService.setPerfilCompletado(true);

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('article');
    expect(cards.length).toBe(2);
    expect(cards[0].className).not.toContain('grayscale');
    expect(cards[1].className).toContain('grayscale');
    expect(fixture.nativeElement.textContent).toContain('1 / 2 conseguidas');
    expect(fixture.nativeElement.textContent).toContain('1 / 3');
  });

});
