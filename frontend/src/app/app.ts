import { Component, effect, inject, signal } from '@angular/core';

import { ServiceAuth } from './services/service.auth';
import { ServiceSignalR } from './services/service.signalr';

@Component({
  selector: 'app-root',
  standalone: false,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {

  protected readonly title = signal('tajamarAPP');

  private readonly _auth = inject(ServiceAuth);
  private readonly _signalR = inject(ServiceSignalR);

  constructor() {
    effect(() => {
      const autenticado = this._auth.logged();

      if (autenticado) {
        void this._signalR.iniciarConexion();
      } else {
        void this._signalR.detenerConexion();
      }
    });
  }
}