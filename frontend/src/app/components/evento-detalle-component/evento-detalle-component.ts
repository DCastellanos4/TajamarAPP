import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { EventoDetalle } from '../../models/evento-detalle';
import { EventosService } from '../../services/eventos';

@Component({
  selector: 'app-evento-detalle-component',
  standalone: false,
  templateUrl: './evento-detalle-component.html',
  styleUrl: './evento-detalle-component.css',
})
export class EventoDetalleComponent implements OnInit {

  evento: EventoDetalle | null = null;
  cargando = true;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private eventosService: EventosService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.error = 'El identificador del evento no es válido.';
      this.cargando = false;
      this.cdr.markForCheck();
      return;
    }

    this.eventosService.getEventoPorId(id).subscribe({
      next: (datos) => {
        this.evento = datos;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cargar el detalle del evento:', error);
        this.error = 'No se ha podido cargar la información del evento.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }
}