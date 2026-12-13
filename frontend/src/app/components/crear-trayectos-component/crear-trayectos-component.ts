import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TrayectosService } from '../../services/trayectos';

@Component({
  selector: 'app-crear-trayectos-component',
  standalone: false,
  styleUrl: './crear-trayectos-component.css',
  templateUrl: './crear-trayectos-component.html',
})
export class CrearTrayectosComponent implements OnInit {

  eventoId: number | null = null;

  origen = '';
  destino = 'Tajamar';
  fechaHoraSalida = '';
  plazasTotales = 4;
  modalidad = 'SoloIda';

  tipoTrayecto = 'Puntual';

  publicando = false;
  mensaje = '';
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private trayectosService: TrayectosService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.queryParamMap.get('eventoId'));

    if (Number.isInteger(id) && id > 0) {
      this.eventoId = id;
    }

    // Establecer como fecha mínima el momento actual.
    const ahora = new Date();
    const fechaLocal = new Date(
      ahora.getTime() - ahora.getTimezoneOffset() * 60000
    );

    this.fechaHoraSalida = fechaLocal.toISOString().slice(0, 16);
  }

  publicarTrayecto(): void {
    this.mensaje = '';
    this.error = '';

    if (!this.origen.trim()) {
      this.error = 'Debes indicar el punto de origen.';
      return;
    }

    if (!this.fechaHoraSalida) {
      this.error = 'Debes indicar la fecha y hora de salida.';
      return;
    }

    const fechaSalida = new Date(this.fechaHoraSalida);

    if (fechaSalida.getTime() <= Date.now()) {
      this.error = 'La fecha de salida debe ser posterior al momento actual.';
      return;
    }

    if (this.plazasTotales < 1 || this.plazasTotales > 9) {
      this.error = 'El número de plazas debe estar entre 1 y 9.';
      return;
    }

    const datos = {
      origen: this.origen.trim(),
      destino: this.destino.trim() || 'Tajamar',
      fechaHoraSalida: this.fechaHoraSalida + ':00',
      plazasTotales: this.plazasTotales,
      tipoTrayecto: 'Puntual',
      modalidad: this.modalidad,
      eventoId: this.eventoId
    };

    this.publicando = true;

    this.trayectosService.crearTrayecto(datos).subscribe({
      next: () => {
        this.publicando = false;
        this.mensaje = '¡Tu viaje se ha publicado correctamente!';

        if (this.eventoId !== null) {
          this.router.navigate(['/eventos', this.eventoId]);
        } else {
          this.router.navigate(['/trayectos']);
        }
      },
      error: (error) => {
        console.error('Error al publicar el trayecto:', error);

        this.publicando = false;
        this.error =
          error.error?.message ||
          error.error?.title ||
          'No se ha podido publicar el viaje. Inténtalo de nuevo.';
      }
    });
  }

  volver(): void {
    if (this.eventoId !== null) {
      this.router.navigate(['/eventos', this.eventoId]);
    } else {
      this.router.navigate(['/trayectos']);
    }
  }
}