import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { TrayectosService } from '../../services/trayectos';
import { ReservasService } from '../../services/reserva';
import { TrayectoResumen } from '../../models/trayecto';
import { MiReserva } from '../../models/reserva';

@Component({
  selector: 'app-mi-actividad-component',
  standalone: false,
  templateUrl: './mi-actividad-component.html',
  styleUrl: './mi-actividad-component.css'
})
export class MiActividadComponent implements OnInit {

  public misViajes: TrayectoResumen[] = [];
  public misReservas: MiReserva[] = [];

  public cargandoViajes = true;
  public cargandoReservas = true;

  public errorViajes = '';
  public errorReservas = '';

  constructor(
    private trayectosService: TrayectosService,
    private reservasService: ReservasService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarMisViajes();
    this.cargarMisReservas();
  }

  cargarMisViajes(): void {
    this.cargandoViajes = true;
    this.errorViajes = '';

    this.trayectosService.getMisViajes().subscribe({
      next: (respuesta) => {
        this.misViajes = respuesta;
        this.cargandoViajes = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al cargar mis trayectos:', error);
        this.errorViajes = 'No se han podido cargar tus trayectos publicados.';
        this.cargandoViajes = false;
        this.cdr.detectChanges();
      }
    });
  }

  cargarMisReservas(): void {
    this.cargandoReservas = true;
    this.errorReservas = '';

    this.reservasService.getMisReservas().subscribe({
      next: (respuesta) => {
        this.misReservas = respuesta;
        this.cargandoReservas = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al cargar mis reservas:', error);
        this.errorReservas = 'No se han podido cargar tus reservas.';
        this.cargandoReservas = false;
        this.cdr.detectChanges();
      }
    });
  }
}
