import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { Subscription } from 'rxjs';
import { TrayectosService } from '../../services/trayectos';
import { ServiceSignalR } from '../../services/service.signalr';
import {
  TrayectoResumen,
  ResultadoPaginado
} from '../../models/trayecto';

@Component({
  selector: 'app-trayectos-component',
  standalone: false,
  styleUrl: './trayectos-component.css',
  templateUrl: './trayectos-component.html',
})
export class TrayectosComponent implements OnInit, OnDestroy {

  public trayectos: TrayectoResumen[] = [];

  public cargando = false;
  public error = '';

  public paginaActual = 1;
  public totalPaginas = 0;
  public totalRegistros = 0;

  public origen = '';
  public destino = '';
  public fecha = '';
  public tipoTrayecto = '';
  public modalidad = '';
  public turno = '';
  public eventoId = '';
  public soloConPlazas = true;

  private readonly suscripciones = new Subscription();
  private readonly trayectosSuscritos = new Set<number>();

  constructor(
    private trayectosService: TrayectosService,
    private signalR: ServiceSignalR,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.escucharCambiosEnTiempoReal();
    this.buscarTrayectos();
  }

  ngOnDestroy(): void {
    this.suscripciones.unsubscribe();

    for (const id of this.trayectosSuscritos) {
      void this.signalR.salirDeTrayecto(id);
    }

    this.trayectosSuscritos.clear();
  }

  private escucharCambiosEnTiempoReal(): void {

    this.suscripciones.add(
      this.signalR.onPlazasActualizadas.subscribe(evento => {

        const trayecto = this.trayectos.find(
          item => item.id === evento.trayectoId
        );

        if (!trayecto) {
          return;
        }

        trayecto.plazasDisponibles = evento.plazasDisponibles;
        trayecto.estado = evento.estadoTrayecto;

        if (
          this.soloConPlazas &&
          (evento.plazasDisponibles <= 0 ||
            evento.estadoTrayecto === 'Cancelado')
        ) {
          this.trayectos = this.trayectos.filter(
            item => item.id !== evento.trayectoId
          );

          this.actualizarPaginacionLocal();
          this.actualizarSuscripciones();
        }

        this.cdr.detectChanges();
      })
    );

    this.suscripciones.add(
      this.signalR.onTrayectoCancelado.subscribe(notificacion => {

        const id = Number(notificacion.datos?.['trayectoId']);

        if (!Number.isInteger(id) || id <= 0) {
          return;
        }

        const existe = this.trayectos.some(item => item.id === id);

        if (!existe) {
          return;
        }

        this.trayectos = this.trayectos.filter(
          item => item.id !== id
        );

        this.actualizarPaginacionLocal();
        this.actualizarSuscripciones();
        this.cdr.detectChanges();
      })
    );
  }

  buscarTrayectos(pagina: number = 1): void {

    this.cargando = true;
    this.error = '';
    this.paginaActual = pagina;

    this.cdr.detectChanges();

    const filtros: {
      origen?: string;
      destino?: string;
      fecha?: string;
      tipoTrayecto?: string;
      modalidad?: string;
      turno?: string;
      eventoId?: number;
      soloConPlazas?: boolean;
      pagina?: number;
      tamanoPagina?: number;
    } = {
      pagina: this.paginaActual,
      tamanoPagina: 10,
      soloConPlazas: this.soloConPlazas
    };

    if (this.origen.trim()) {
      filtros.origen = this.origen.trim();
    }

    if (this.destino.trim()) {
      filtros.destino = this.destino.trim();
    }

    if (this.fecha) {
      filtros.fecha = this.fecha;
    }

    if (this.tipoTrayecto) {
      filtros.tipoTrayecto = this.tipoTrayecto;
    }

    if (this.modalidad) {
      filtros.modalidad = this.modalidad;
    }

    if (this.turno) {
      filtros.turno = this.turno;
    }

    if (this.eventoId.trim()) {
      const idEvento = Number(this.eventoId);

      if (Number.isInteger(idEvento) && idEvento > 0) {
        filtros.eventoId = idEvento;
      }
    }

    this.trayectosService.buscarTrayectos(filtros).subscribe({

      next: (resultado: ResultadoPaginado<TrayectoResumen>) => {

        this.trayectos = resultado.elementos ?? [];
        this.totalRegistros = resultado.totalRegistros;
        this.totalPaginas = resultado.totalPaginas;
        this.paginaActual = resultado.paginaActual;
        this.cargando = false;

        this.actualizarSuscripciones();
        this.cdr.detectChanges();
      },

      error: (err) => {

        this.trayectos = [];
        this.cargando = false;

        this.error = err.error?.mensaje
          || 'No se han podido cargar los trayectos. Inténtalo de nuevo.';

        this.actualizarSuscripciones();
        this.cdr.detectChanges();
      }
    });
  }

  private actualizarSuscripciones(): void {

    const idsVisibles = new Set(
      this.trayectos.map(trayecto => trayecto.id)
    );

    for (const id of this.trayectosSuscritos) {
      if (!idsVisibles.has(id)) {
        void this.signalR.salirDeTrayecto(id);
        this.trayectosSuscritos.delete(id);
      }
    }

    for (const id of idsVisibles) {
      if (!this.trayectosSuscritos.has(id)) {
        this.trayectosSuscritos.add(id);
        void this.signalR.unirseATrayecto(id);
      }
    }
  }

  private actualizarPaginacionLocal(): void {
    this.totalRegistros = Math.max(
      0,
      this.totalRegistros - 1
    );

    this.totalPaginas = Math.ceil(
      this.totalRegistros / 10
    );

    if (
      this.totalPaginas > 0 &&
      this.paginaActual > this.totalPaginas
    ) {
      this.buscarTrayectos(this.totalPaginas);
    }
  }

  limpiarFiltros(): void {

    this.origen = '';
    this.destino = '';
    this.fecha = '';
    this.tipoTrayecto = '';
    this.modalidad = '';
    this.turno = '';
    this.eventoId = '';
    this.soloConPlazas = true;

    this.buscarTrayectos();
  }

  cambiarPagina(pagina: number): void {

    if (
      pagina < 1 ||
      pagina > this.totalPaginas ||
      this.cargando
    ) {
      return;
    }

    this.buscarTrayectos(pagina);
  }
}