import { Component, inject } from '@angular/core';
import { ServiceAuth } from '../../services/service.auth';

@Component({
  selector: 'app-home-component',
  standalone: false,
  styleUrl: './home-component.css',
  templateUrl: './home-component.html',
})
export class HomeComponent {
  public readonly auth = inject(ServiceAuth);
}
