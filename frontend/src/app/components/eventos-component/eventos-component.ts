import { Component, OnInit } from '@angular/core';
import { Evento } from '../../models/evento';
import { EventosService } from '../../services/eventos';

@Component({
  selector: 'app-eventos-component',
  standalone: false,
  templateUrl: './eventos-component.html',
  styleUrl: './eventos-component.css',
})
export class EventosComponent implements OnInit {

  eventos: Evento[] = [];
  cargando = true;
  error = '';

  constructor(private eventosService: EventosService) {}

  ngOnInit(): void {
    this.eventosService.getEventos().subscribe({
      next: (datos) => {
        this.eventos = datos;
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al cargar los eventos:', error);
        this.error = 'No se han podido cargar los eventos.';
        this.cargando = false;
      }
    });
  }
}