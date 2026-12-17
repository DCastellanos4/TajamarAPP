import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Evento } from '../../models/evento';
import { EventosService } from '../../services/eventos';
import { ServiceAuth } from '../../services/service.auth';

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

  // Filtros del catálogo.
  busqueda = '';
  fechaSeleccionada = '';

  // Control de imágenes que no se pueden cargar.
  imagenesConError: Record<number, boolean> = {};

  constructor(
    private eventosService: EventosService,
    private auth: ServiceAuth,
    private cdr: ChangeDetectorRef
  ) {}

  // Solo gestores y administradores pueden publicar eventos.
  get puedeCrearEventos(): boolean {
    const rol = this.auth.currentUser()?.rol;

    return rol === 'GestorEventos' || rol === 'Administrador';
  }

  // Comprueba si hay algún filtro activo.
  get hayFiltrosActivos(): boolean {
    return Boolean(
      this.busqueda.trim() || this.fechaSeleccionada
    );
  }

  ngOnInit(): void {
    this.cargarEventos();
  }

  // Carga los eventos desde nuestra API.
  cargarEventos(): void {
    this.cargando = true;
    this.error = '';

    this.eventosService.getEventos().subscribe({
      next: (datos) => {
        this.eventos = Array.isArray(datos) ? datos : [];
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cargar los eventos:', error);
        this.error = 'No se han podido cargar los eventos.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  // Eventos que cumplen los filtros seleccionados.
  get eventosFiltrados(): Evento[] {
    const termino = this.busqueda.trim().toLowerCase();
    const fechaFiltro = this.fechaSeleccionada;

    return this.eventos.filter((evento) => {

      const coincideNombre =
        !termino ||
        evento.nombre.toLowerCase().includes(termino) ||
        evento.lugar.toLowerCase().includes(termino);

      if (!coincideNombre) {
        return false;
      }

      if (!fechaFiltro) {
        return true;
      }

      const fechaEvento = new Date(evento.inicio);

      if (Number.isNaN(fechaEvento.getTime())) {
        return false;
      }

      const fechaLocal = [
        fechaEvento.getFullYear(),
        String(fechaEvento.getMonth() + 1).padStart(2, '0'),
        String(fechaEvento.getDate()).padStart(2, '0')
      ].join('-');

      return fechaLocal === fechaFiltro;
    });
  }

  // Limpia los filtros de búsqueda.
  limpiarFiltros(): void {
    this.busqueda = '';
    this.fechaSeleccionada = '';
  }

  // Marca una imagen para mostrar el contenido alternativo.
  marcarImagenError(eventoId: number): void {
    this.imagenesConError[eventoId] = true;
  }
}