import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';
import { App } from './app';
import { ServiceSignalR } from './services/service.signalr';

describe('App', () => {
  const mockSignalR = {
    iniciarConexion: () => Promise.resolve(),
    detenerConexion: () => Promise.resolve(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [App],
      imports: [RouterModule],
      providers: [
        provideRouter([]),
        { provide: ServiceSignalR, useValue: mockSignalR },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render layout shell', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-menu-component')).toBeTruthy();
    expect(compiled.querySelector('app-toast-container-component')).toBeTruthy();
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });
});