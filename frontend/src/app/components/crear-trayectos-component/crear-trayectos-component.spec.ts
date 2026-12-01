import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CrearTrayectosComponent } from './crear-trayectos-component';

describe('CrearTrayectosComponent', () => {
  let component: CrearTrayectosComponent;
  let fixture: ComponentFixture<CrearTrayectosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CrearTrayectosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CrearTrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
