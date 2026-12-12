import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ServiceAuth } from './services/service.auth';
import { ServiceSignalR } from './services/service.signalr';

@Component({
  selector: 'app-root',
  standalone: false,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly _auth = inject(ServiceAuth);
  private readonly _signalr = inject(ServiceSignalR);

  protected readonly title = signal('tajamarAPP');

  constructor() {
    effect(() => {
      const logged = this._auth.logged();
      const token = this._auth.token();

      untracked(() => {
        if (logged && token) {
          void this._signalr.iniciarConexion();
        } else {
          void this._signalr.detenerConexion();
        }
      });
    });
  }
}