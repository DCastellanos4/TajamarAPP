import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertaSosModalComponent } from './alerta-sos-modal-component';

describe('AlertaSosModalComponent', () => {
  let component: AlertaSosModalComponent;
  let fixture: ComponentFixture<AlertaSosModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AlertaSosModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertaSosModalComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
