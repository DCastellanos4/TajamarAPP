import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TrayectosComponent } from './trayectos-component';

describe('TrayectosComponent', () => {
  let component: TrayectosComponent;
  let fixture: ComponentFixture<TrayectosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TrayectosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TrayectosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
