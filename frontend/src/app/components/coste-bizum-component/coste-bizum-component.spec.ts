import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { EstimacionCosteDto } from '../../models/trayecto';
import { ToastService } from '../../services/service.toast';
import { CosteBizumComponent } from './coste-bizum-component';

describe('CosteBizumComponent', () => {
  let fixture: ComponentFixture<CosteBizumComponent>;
  let component: CosteBizumComponent;
  let toastService: ToastService;
  let writeTextMock: ReturnType<typeof vi.fn>;

  const sampleCoste: EstimacionCosteDto = {
    distanciaKm: 12.4,
    costeTotalTrayecto: 3.6,
    plazasOcupadas: 2,
    costePorPlaza: 1.2,
    conceptoBizum: 'TajamarApp Atocha - 15/12',
    telefonoBizum: '611 22 33 44',
    ahorroEstimadoVsTaxi: 18.5,
    co2AhorradoKg: 2.1,
  };

  beforeEach(async () => {
    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    await TestBed.configureTestingModule({
      declarations: [CosteBizumComponent],
    }).compileComponents();

    toastService = TestBed.inject(ToastService);
    fixture = TestBed.createComponent(CosteBizumComponent);
    component = fixture.componentInstance;
  });

  it('should render transparent breakdown with protagonist amount and full-car pill when plazasOcupadas is 0', () => {
    fixture.componentRef.setInput('estimacionCoste', {
      ...sampleCoste,
      plazasOcupadas: 0,
      costePorPlaza: 3.6,
      costeTotalTrayecto: 3.6,
    });
    fixture.componentRef.setInput('plazasTotales', 2);
    fixture.componentRef.setInput('puedePagarBizum', false);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Aportación estimada · Gasolina');
    expect(text).toContain('3,60 €');
    expect(text).toContain('/ persona');
    expect(text).toContain('Reparto actual entre 1 persona · 12,4 km (3,60 € total)');
    expect(text).toContain('Baja hasta 1,20 € si se llenan las 2 plazas');
    expect(text).not.toContain('Pagar con Bizum');
    expect(text).not.toContain('611223344');
  });

  it('should hide Bizum button when trip is Cancelado', () => {
    fixture.componentRef.setInput('estimacionCoste', sampleCoste);
    fixture.componentRef.setInput('estadoTrayecto', 'Cancelado');
    fixture.componentRef.setInput('puedePagarBizum', true);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('1,20 €');
    expect(text).not.toContain('Pagar con Bizum');
  });

  it('should copy phone once, open modal with copied badge without competing toast, and copy clean numeric amount and short concept', async () => {
    const toastSuccessSpy = vi.spyOn(toastService, 'success');
    fixture.componentRef.setInput('estimacionCoste', {
      ...sampleCoste,
      conceptoBizum: 'TajamarApp San Sebastián de los Reyes - 15/12',
    });
    fixture.componentRef.setInput('destino', 'Tajamar');
    fixture.componentRef.setInput('fechaHoraSalida', '2026-12-15T08:00:00');
    fixture.componentRef.setInput('puedePagarBizum', true);
    fixture.componentRef.setInput('conductorNombre', 'David Castellanos');
    fixture.detectChanges();

    await component.abrirPagoBizum();
    fixture.detectChanges();

    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock).toHaveBeenCalledWith('611223344');
    expect(toastSuccessSpy).not.toHaveBeenCalled();
    expect(component.modalAbierto()).toBe(true);

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Teléfono copiado al portapapeles');
    expect(text).toContain('1. Abre Bizum en tu banco y pega el teléfono');
    expect(text).toContain('2. Introduce el importe y el concepto');
    expect(component.conceptoCorto().length).toBeLessThanOrEqual(35);

    await component.copiarCampo('importe');
    expect(writeTextMock).toHaveBeenLastCalledWith('1,20');

    await component.copiarCampo('concepto');
    expect(writeTextMock).toHaveBeenLastCalledWith(component.conceptoCorto());
  });

  it('should close modal and warn on live cancellation, and show live update pill when a teammate joins', async () => {
    const toastWarningSpy = vi.spyOn(toastService, 'warning');
    fixture.componentRef.setInput('estimacionCoste', {
      ...sampleCoste,
      plazasOcupadas: 1,
      costePorPlaza: 1.8,
    });
    fixture.componentRef.setInput('estadoTrayecto', 'Activo');
    fixture.componentRef.setInput('puedePagarBizum', true);
    fixture.detectChanges();

    await component.abrirPagoBizum();
    fixture.detectChanges();
    expect(component.modalAbierto()).toBe(true);

    // Entra otro pasajero y baja el importe
    fixture.componentRef.setInput('estimacionCoste', {
      ...sampleCoste,
      plazasOcupadas: 2,
      costePorPlaza: 1.2,
    });
    fixture.detectChanges();

    expect(component.modalAbierto()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'Importe actualizado al unirse un compañero'
    );

    // Se cancela el viaje mientras el modal sigue abierto
    fixture.componentRef.setInput('estadoTrayecto', 'Cancelado');
    fixture.detectChanges();

    expect(component.modalAbierto()).toBe(false);
    expect(toastWarningSpy).toHaveBeenCalledWith(
      'El viaje ha sido cancelado, no realices el envío.',
      'Trayecto cancelado'
    );
  });
});