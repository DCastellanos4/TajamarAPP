import { Component, signal } from '@angular/core';
import { NotificacionesService } from './services/notificaciones';

@Component({
  selector: 'app-root',
  standalone: false,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('tajamarAPP');

  constructor(
    private notificaciones: NotificacionesService
  ) {}
}
