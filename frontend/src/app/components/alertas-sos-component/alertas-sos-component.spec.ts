import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertasSosComponent } from './alertas-sos-component';

describe('AlertasSosComponent', () => {
  let component: AlertasSosComponent;
  let fixture: ComponentFixture<AlertasSosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AlertasSosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertasSosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
