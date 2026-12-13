import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { TrayectosService } from '../../services/trayectos';
import { TrayectoResumen, ResultadoPaginado } from '../../models/trayecto';

@Component({
  selector: 'app-trayectos-component',
  standalone: false,
  styleUrl: './trayectos-component.css',
  templateUrl: './trayectos-component.html',
})
export class TrayectosComponent implements OnInit {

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
  public soloConPlazas = true;

  constructor(
    private trayectosService: TrayectosService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.buscarTrayectos();
  }

  buscarTrayectos(pagina: number = 1): void {
    this.cargando = true;
    this.error = '';
    this.paginaActual = pagina;
    this.cdr.detectChanges();

    const filtros: any = {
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

    this.trayectosService.buscarTrayectos(filtros).subscribe({
      next: (resultado: ResultadoPaginado<TrayectoResumen>) => {
        this.trayectos = resultado.elementos;
        this.totalRegistros = resultado.totalRegistros;
        this.totalPaginas = resultado.totalPaginas;
        this.paginaActual = resultado.paginaActual;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.trayectos = [];
        this.cargando = false;
        this.error = err.error?.mensaje
          || 'No se han podido cargar los trayectos. Inténtalo de nuevo.';
        this.cdr.detectChanges();
      }
    });
  }

  limpiarFiltros(): void {
    this.origen = '';
    this.destino = '';
    this.fecha = '';
    this.tipoTrayecto = '';
    this.modalidad = '';
    this.turno = '';
    this.soloConPlazas = true;

    this.buscarTrayectos();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas) {
      return;
    }
    this.buscarTrayectos(pagina);
  }
}