import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule, convertToParamMap } from '@angular/router';
import { provideToastService } from 'ngx-yet-another-toast-library';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { TrayectoResumenDtoResultadoPaginadoDto } from '../../models/trayecto';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { TrayectosComponent } from './trayectos-component';

describe('TrayectosComponent', () => {
  let component: TrayectosComponent;
  let fixture: ComponentFixture<TrayectosComponent>;
  let queryParams$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let mockService: { buscarTrayectos: ReturnType<typeof vi.fn> };
  let router: Router;

  const sampleResult: TrayectoResumenDtoResultadoPaginadoDto = {
    elementos: [
      {
        id: 10,
        conductorNombre: 'David Castellanos',
        conductorImagen: null,
        coche: 'Seat Ibiza',
        origen: 'Atocha',
        destino: 'Tajamar',
        fechaHoraSalida: '2026-12-14T16:20:00',
        plazasDisponibles: 3,
        plazasTotales: 4,
        tipoTrayecto: 'Puntual',
        modalidad: 'IdaYVuelta',
        turno: 'Tarde',
        diasSemana: null,
        estado: 'Activo',
        eventoId: 7,
        conductorPuntuacionMedia: 4.5,
        conductorTotalResenas: 2,
      },
      {
        id: 11,
        conductorNombre: 'Laura Gómez',
        conductorImagen: null,
        coche: 'Renault Clio',
        origen: 'Getafe',
        destino: 'Tajamar',
        fechaHoraSalida: '2026-12-15T08:00:00',
        plazasDisponibles: 0,
        plazasTotales: 3,
        tipoTrayecto: 'Recurrente',
        modalidad: 'SoloIda',
        turno: 'Mañana',
        diasSemana: 'L,M,X',
        estado: 'Completo',
        eventoId: null,
        conductorPuntuacionMedia: null,
        conductorTotalResenas: 0,
      },
    ],
    totalRegistros: 2,
    paginaActual: 1,
    totalPaginas: 1,
    tienePaginaAnterior: false,
    tienePaginaSiguiente: false,
  };

  beforeEach(async () => {
    queryParams$ = new BehaviorSubject(convertToParamMap({ Origen: 'Atocha', Turno: 'Tarde' }));
    mockService = {
      buscarTrayectos: vi.fn().mockResolvedValue(sampleResult),
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [TrayectosComponent],
      providers: [
        provideToastService(),
        { provide: ServiceTrayectos, useValue: mockService },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParams$.asObservable() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TrayectosComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should hydrate filters from queryParams and render cards without edit/delete actions', () => {
    expect(component.filtrosForm.controls.Origen.value).toBe('Atocha');
    expect(component.filtrosForm.controls.Turno.value).toBe('Tarde');
    expect(component.filtrosAvanzadosActivos()).toBe(1);
    expect(component.mostrarMasFiltros()).toBe(true);
    expect(mockService.buscarTrayectos).toHaveBeenCalledWith(
      expect.objectContaining({
        Origen: 'Atocha',
        Turno: 'Tarde',
        Pagina: 1,
        TamanoPagina: 9,
      })
    );

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Atocha');
    expect(text).toContain('4.5');
    expect(text).not.toContain('Editar');
    expect(text).not.toContain('Eliminar');
  });

  it('should navigate with updated queryParams when applying filters', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.filtrosForm.patchValue({
      Origen: 'Vallecas',
      SoloConPlazas: true,
    });

    component.aplicarFiltros();

    expect(navSpy).toHaveBeenCalledWith([], {
      relativeTo: expect.anything(),
      queryParams: expect.objectContaining({
        Origen: 'Vallecas',
        SoloConPlazas: 'true',
      }),
    });
  });
});
