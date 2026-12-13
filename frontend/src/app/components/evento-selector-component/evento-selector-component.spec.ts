import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { EventoSelectorComponent } from './evento-selector-component';
import { EventoOpcion } from '../../models/trayecto';

describe('EventoSelectorComponent', () => {
  let component: EventoSelectorComponent;
  let fixture: ComponentFixture<EventoSelectorComponent>;

  const eventosBase: EventoOpcion[] = [
    {
      id: 7,
      nombre: 'Charla Clean Architecture',
      inicio: '2027-01-20T17:00:00Z',
      lugar: 'Aula Magna Tajamar',
      imagen: null,
      totalAsistentes: 3,
    },
    {
      id: 8,
      nombre: 'Torneo Fútbol 7',
      inicio: '2027-01-25T16:00:00Z',
      lugar: 'Polideportivo Tajamar',
      imagen: 'https://example.com/img.jpg',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [EventoSelectorComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EventoSelectorComponent);
    component = fixture.componentInstance;
    component.eventos = eventosBase;
    fixture.detectChanges();
  });

  it('should render resting state and calendar fallback when image is null', () => {
    expect(fixture.nativeElement.textContent).toContain('Vincular un evento...');

    component.openDropdown();
    fixture.detectChanges();

    expect(component.showSearch()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Charla Clean Architecture');
    expect(fixture.nativeElement.textContent).toContain('Ninguno · Trayecto general');
  });

  it('should show search only when more than 6 events and filter by name/place', () => {
    const muchos: EventoOpcion[] = Array.from({ length: 7 }, (_, i) => ({
      id: i + 1,
      nombre: i === 6 ? 'Hackathon Angular' : `Evento ${i + 1}`,
      inicio: `2027-02-0${i + 1}T10:00:00Z`,
      lugar: i === 6 ? 'Edificio Norte' : 'Tajamar',
    }));
    component.eventos = muchos;
    component.openDropdown();
    fixture.detectChanges();

    expect(component.showSearch()).toBe(true);
    component.searchTerm.set('hackathon');
    expect(component.filteredEventos().length).toBe(1);
    expect(component.filteredEventos()[0].id).toBe(7);
  });

  it('should emit selected event with keyboard navigation and allow clearing', () => {
    const emitSpy = vi.spyOn(component.selectedChange, 'emit');

    component.openDropdown();
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    component.onKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(emitSpy).toHaveBeenCalledWith(eventosBase[0]);

    component.selectedId = 7;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cambiar');

    component.quitarSeleccion(new Event('click'));
    expect(emitSpy).toHaveBeenCalledWith(null);
  });

  it('should show error with retry button and empty message', () => {
    const retrySpy = vi.spyOn(component.retry, 'emit');
    fixture.componentRef.setInput('eventos', []);
    fixture.componentRef.setInput('errorMessage', 'Fallo de red');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Fallo de red');
    component.reintentar();
    expect(retrySpy).toHaveBeenCalled();

    fixture.componentRef.setInput('errorMessage', '');
    component.openDropdown();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'No hay eventos próximos disponibles ahora mismo.'
    );
  });
});