import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Evento } from '../../models/evento';
import { ServiceEventos } from '../../services/service.eventos';
import { extractApiErrorMessage } from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-eventos-component',
  standalone: false,
  templateUrl: './eventos-component.html',
})
export class EventosComponent implements OnInit {
  private readonly _serviceEventos = inject(ServiceEventos);

  public readonly eventos = signal<Evento[]>([]);
  public readonly cargando = signal(true);
  public readonly error = signal('');
  public readonly imagenesConError = signal<Record<number, boolean>>({});

  public readonly busqueda = signal('');
  public readonly fechaSeleccionada = signal('');

  public readonly hayFiltrosActivos = computed(() =>
    Boolean(this.busqueda().trim() || this.fechaSeleccionada())
  );

  public readonly eventosFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    const fechaFiltro = this.fechaSeleccionada();

    return this.eventos().filter((evento) => {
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
        String(fechaEvento.getDate()).padStart(2, '0'),
      ].join('-');

      return fechaLocal === fechaFiltro;
    });
  });

  ngOnInit(): void {
    void this.cargarEventos();
  }

  async cargarEventos(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');

    try {
      const datos = await this._serviceEventos.getEventos();
      this.eventos.set(Array.isArray(datos) ? datos : []);
    } catch (err: unknown) {
      this.error.set(
        extractApiErrorMessage(err, 'No se han podido cargar los eventos.')
      );
    } finally {
      this.cargando.set(false);
    }
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.fechaSeleccionada.set('');
  }

  marcarImagenError(eventoId: number): void {
    this.imagenesConError.update((actual) => ({ ...actual, [eventoId]: true }));
  }
}