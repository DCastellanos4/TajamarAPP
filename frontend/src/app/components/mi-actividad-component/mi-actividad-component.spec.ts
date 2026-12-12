import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { EMPTY } from 'rxjs';
import { ServiceReservas } from '../../services/service.reservas';
import { ServiceSignalR } from '../../services/service.signalr';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ConfirmModalComponent } from '../confirm-modal-component/confirm-modal-component';
import { MiActividadComponent } from './mi-actividad-component';

describe('MiActividadComponent', () => {
  let component: MiActividadComponent;
  let fixture: ComponentFixture<MiActividadComponent>;

  const mockServiceReservas = {
    getMisReservas: () => Promise.resolve([]),
    cancelarReserva: () => Promise.resolve(null),
    salirDeCola: () => Promise.resolve({ mensaje: '' }),
  };

  const mockServiceTrayectos = {
    getMisViajes: () => Promise.resolve([]),
    getPasajerosTrayecto: () => Promise.resolve(null),
    eliminarTrayecto: () => Promise.resolve(null),
  };

  const mockSignalR = {
    onPlazasActualizadas: EMPTY,
    onNuevaReserva: EMPTY,
    onPromocionCola: EMPTY,
    onTrayectoCancelado: EMPTY,
    unirseATrayecto: () => Promise.resolve(),
    salirDeTrayecto: () => Promise.resolve(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MiActividadComponent, ConfirmModalComponent],
      imports: [CommonModule, RouterModule],
      providers: [
        provideRouter([]),
        { provide: ServiceReservas, useValue: mockServiceReservas },
        { provide: ServiceTrayectos, useValue: mockServiceTrayectos },
        { provide: ServiceSignalR, useValue: mockSignalR },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MiActividadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});