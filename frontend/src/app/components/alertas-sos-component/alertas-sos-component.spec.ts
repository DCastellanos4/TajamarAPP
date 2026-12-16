import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { AlertaSosModalComponent } from '../alerta-sos-modal-component/alerta-sos-modal-component';
import { AlertasSosComponent } from './alertas-sos-component';

describe('AlertasSosComponent', () => {
  let component: AlertasSosComponent;
  let fixture: ComponentFixture<AlertasSosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AlertasSosComponent, AlertaSosModalComponent],
      imports: [ReactiveFormsModule],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertasSosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});