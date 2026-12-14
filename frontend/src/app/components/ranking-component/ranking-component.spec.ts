import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { vi } from 'vitest';
import { RankingItemDto } from '../../models/ranking';
import { UsuarioSesion } from '../../models/usuarioSession';
import { ServiceAuth } from '../../services/service.auth';
import { ServiceRanking } from '../../services/service.ranking';
import { RankingComponent } from './ranking-component';

describe('RankingComponent', () => {
  let component: RankingComponent;
  let fixture: ComponentFixture<RankingComponent>;
  let mockServiceRanking: {
    getRanking: ReturnType<typeof vi.fn>;
  };
  let authService: ServiceAuth;

  const conductoresMock: RankingItemDto[] = [
    { usuarioId: 10, nombre: 'Ana López', imagen: null, total: 9 },
    { usuarioId: 212, nombre: 'David Castellanos', imagen: null, total: 7 },
    { usuarioId: 30, nombre: 'Luis Pérez', imagen: null, total: 4 },
    { usuarioId: 40, nombre: 'Marta Ruiz', imagen: null, total: 2 },
  ];

  const pasajerosMock: RankingItemDto[] = [
    { usuarioId: 40, nombre: 'Marta Ruiz', imagen: null, total: 6 },
    { usuarioId: 10, nombre: 'Ana López', imagen: null, total: 3 },
  ];

  beforeEach(async () => {
    sessionStorage.clear();
    mockServiceRanking = {
      getRanking: vi.fn().mockResolvedValue(conductoresMock),
    };

    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [RankingComponent],
      providers: [{ provide: ServiceRanking, useValue: mockServiceRanking }],
    }).compileComponents();

    authService = TestBed.inject(ServiceAuth);
    authService.currentUser.set(
      new UsuarioSesion(212, 'David', 'Castellanos', 'david@tajamar365.com', '', 'Alumno')
    );
    authService.logged.set(true);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should render podium and highlight authenticated user position', async () => {
    fixture = TestBed.createComponent(RankingComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();

    expect(mockServiceRanking.getRanking).toHaveBeenCalledWith('conductores');
    expect(component.topTres().primero?.nombre).toBe('Ana López');
    expect(component.miEntrada()?.posicion).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Estás en el puesto nº 2');
    expect(fixture.nativeElement.textContent).toContain('Oro');
    expect(fixture.nativeElement.textContent).toContain('Plata');
    expect(fixture.nativeElement.textContent).toContain('Bronce');
  });

  it('should switch to pasajeros ranking when toggling tab', async () => {
    fixture = TestBed.createComponent(RankingComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();

    mockServiceRanking.getRanking.mockResolvedValueOnce(pasajerosMock);
    component.cambiarTipo('pasajeros');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.tipoActivo()).toBe('pasajeros');
    expect(mockServiceRanking.getRanking).toHaveBeenCalledWith('pasajeros');
    expect(component.topTres().primero?.nombre).toBe('Marta Ruiz');
    expect(component.miEntrada()).toBeNull();
  });
});