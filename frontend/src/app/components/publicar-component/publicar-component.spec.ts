import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { CrearEventoComponent } from '../crear-evento-component/crear-evento-component';
import { CrearTrayectosComponent } from '../crear-trayectos-component/crear-trayectos-component';
import { EventoSelectorComponent } from '../evento-selector-component/evento-selector-component';
import { PublicarComponent } from './publicar-component';

describe('PublicarComponent', () => {
  let component: PublicarComponent;
  let fixture: ComponentFixture<PublicarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        PublicarComponent,
        CrearTrayectosComponent,
        CrearEventoComponent,
        EventoSelectorComponent,
      ],
      imports: [ReactiveFormsModule],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PublicarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});