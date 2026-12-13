import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertaSosModal } from './alerta-sos-modal';

describe('AlertaSosModal', () => {
  let component: AlertaSosModal;
  let fixture: ComponentFixture<AlertaSosModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AlertaSosModal],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertaSosModal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
