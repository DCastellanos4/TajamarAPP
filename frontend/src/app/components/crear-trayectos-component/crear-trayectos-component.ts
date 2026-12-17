import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventosService } from '../../services/eventos';
import { ServicePerfil } from '../../services/perfil';
import { TrayectosService } from '../../services/trayectos';
import {
  CrearTrayectoDto,
  DIAS_SEMANA_OPCIONES,
  EstimacionCosteDto,
  TIPO_TRAYECTO_OPCIONES,
  TURNO_OPCIONES
} from '../../models/trayecto';
import { Evento } from '../../models/evento';

@Component({
  selector: 'app-crear-trayectos-component',
  standalone: false,
  styleUrl: './crear-trayectos-component.css',
  templateUrl: './crear-trayectos-component.html',
})
export class CrearTrayectosComponent implements OnInit {

  eventoId: number | null = null;
  eventos: Evento[] = [];
  eventoSeleccionado: number | null = null;

  origen = '';
  destino = 'Tajamar';
  fechaHoraSalida = '';
  fechaMinima = '';

  plazasTotales = 1;
  plazasMaximas = 9;
  modalidad = 'SoloIda';

  tipoTrayecto = 'Puntual';
  turno = 'Manana';

  diasSemanaOpciones = DIAS_SEMANA_OPCIONES;
  diasSemanaSeleccionados: string[] = [];
  tipoTrayectoOpciones = TIPO_TRAYECTO_OPCIONES;
  turnoOpciones = TURNO_OPCIONES;

  esConductor = false;
  perfilCargado = false;
  perfilValido = false;

  publicando = false;
  cargandoEventos = false;
  calculandoCoste = false;

  mensaje = '';
  error = '';
  errorPerfil = '';

  estimacionCoste: EstimacionCosteDto | null = null;
  errorCoste = '';

  private origenModificado = false;
  private destinoModificado = false;
  private fechaModificada = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private trayectosService: TrayectosService,
    private eventosService: EventosService,
    private perfilService: ServicePerfil
  ) {}

  ngOnInit(): void {
    this.establecerFechaMinima();

    const id = Number(
      this.route.snapshot.queryParamMap.get('eventoId')
    );

    if (Number.isInteger(id) && id > 0) {
      this.eventoId = id;
      this.eventoSeleccionado = id;
    }

    this.cargarPerfil();
    this.cargarEventos();
  }

  private establecerFechaMinima(): void {
    const ahora = new Date();
    const fechaLocal = new Date(
      ahora.getTime() - ahora.getTimezoneOffset() * 60000
    );

    this.fechaMinima = fechaLocal.toISOString().slice(0, 16);

    if (!this.fechaHoraSalida) {
      this.fechaHoraSalida = this.fechaMinima;
    }
  }

  private cargarPerfil(): void {
    this.perfilService.getMiPerfil()
      .then((respuesta) => {
        const perfil = respuesta.perfilApp;

        this.esConductor = perfil?.esConductor === true;
        this.perfilValido = !!perfil && this.esConductor;

        if (perfil?.plazasCoche && perfil.plazasCoche > 0) {
          this.plazasMaximas = Math.min(9, perfil.plazasCoche);
        } else {
          this.plazasMaximas = 0;
        }

        this.plazasTotales = this.plazasMaximas > 0 ? 1 : 0;

        if (!this.perfilValido) {
          this.errorPerfil =
            'Necesitas completar tu perfil y activar la opción de conductor para publicar viajes.';
        }
      })
      .catch((error) => {
        console.error('Error al consultar el perfil:', error);
        this.errorPerfil =
          'No se ha podido comprobar tu perfil. Vuelve a intentarlo.';
      })
      .finally(() => {
        this.perfilCargado = true;
      });
  }

  private cargarEventos(): void {
    this.cargandoEventos = true;

    this.eventosService.getEventos().subscribe({
      next: (eventos) => {
        this.eventos = eventos.filter((evento) => evento.activo);

        if (this.eventoSeleccionado !== null) {
          const evento = this.eventos.find(
            (item) => item.id === this.eventoSeleccionado
          );

          if (evento) {
            this.seleccionarEvento(evento.id);
          } else {
            this.error =
              'El evento asociado no está disponible. Puedes publicar un viaje general.';
            this.eventoSeleccionado = null;
            this.eventoId = null;
          }
        }
      },
      error: (error) => {
        console.error('Error al cargar eventos:', error);
        this.error = 'No se han podido cargar los eventos.';
      },
      complete: () => {
        this.cargandoEventos = false;
      }
    });
  }

  seleccionarEvento(id: number | null): void {
    this.mensaje = '';
    this.error = '';

    this.eventoSeleccionado = id;
    this.eventoId = id;

    if (id === null) {
      return;
    }

    this.tipoTrayecto = 'Puntual';

    const evento = this.eventos.find((item) => item.id === id);

    if (!evento) {
      return;
    }

    if (!this.destinoModificado) {
      this.destino = evento.lugar || 'Tajamar';
    }

    if (!this.fechaModificada && evento.inicio) {
      this.fechaHoraSalida = this.convertirFechaLocal(evento.inicio);
    }

    this.actualizarCoste();
  }

  private convertirFechaLocal(fecha: string): string {
    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
      return this.fechaHoraSalida;
    }

    const fechaLocal = new Date(
      valor.getTime() - valor.getTimezoneOffset() * 60000
    );

    return fechaLocal.toISOString().slice(0, 16);
  }

  marcarOrigenModificado(): void {
    this.origenModificado = true;
    this.actualizarCoste();
  }

  marcarDestinoModificado(): void {
    this.destinoModificado = true;
    this.actualizarCoste();
  }

  marcarFechaModificada(): void {
    this.fechaModificada = true;
  }

  usarTajamar(campo: 'origen' | 'destino'): void {
    if (campo === 'origen') {
      this.origen = 'Tajamar';
      this.origenModificado = false;
    } else {
      this.destino = 'Tajamar';
      this.destinoModificado = false;
    }

    this.actualizarCoste();
  }

  cambiarTipoTrayecto(tipo: string): void {
    this.tipoTrayecto = tipo;

    if (tipo === 'Recurrente') {
      this.eventoSeleccionado = null;
      this.eventoId = null;
    }

    this.actualizarCoste();
  }

  cambiarDia(dia: string, seleccionado: boolean): void {
    if (seleccionado) {
      if (!this.diasSemanaSeleccionados.includes(dia)) {
        this.diasSemanaSeleccionados = [
          ...this.diasSemanaSeleccionados,
          dia
        ];
      }
    } else {
      this.diasSemanaSeleccionados =
        this.diasSemanaSeleccionados.filter((item) => item !== dia);
    }
  }

  cambiarPlazas(cantidad: number): void {
    const nuevasPlazas = this.plazasTotales + cantidad;

    if (nuevasPlazas < 1 || nuevasPlazas > this.plazasMaximas) {
      return;
    }

    this.plazasTotales = nuevasPlazas;
    this.actualizarCoste();
  }

  actualizarCoste(): void {
    this.estimacionCoste = null;
    this.errorCoste = '';

    if (
      !this.origen.trim() ||
      !this.destino.trim() ||
      this.plazasTotales < 1
    ) {
      return;
    }

    this.calculandoCoste = true;

    this.trayectosService.calcularCoste(
      this.origen,
      this.destino,
      this.plazasTotales
    ).subscribe({
      next: (estimacion) => {
        this.estimacionCoste = estimacion;
        this.calculandoCoste = false;
      },
      error: (error) => {
        console.error('Error al calcular el coste:', error);
        this.calculandoCoste = false;
        this.errorCoste =
          'No se ha podido calcular el coste estimado.';
      }
    });
  }

  publicarTrayecto(): void {
    this.mensaje = '';
    this.error = '';

    if (!this.perfilCargado) {
      this.error = 'Espera a que termine la comprobación de tu perfil.';
      return;
    }

    if (!this.perfilValido) {
      this.error = this.errorPerfil ||
        'Necesitas tener un perfil de conductor válido.';
      return;
    }

    if (!this.origen.trim()) {
      this.error = 'Debes indicar el punto de origen.';
      return;
    }

    if (!this.destino.trim()) {
      this.error = 'Debes indicar el destino.';
      return;
    }

    if (!this.fechaHoraSalida) {
      this.error = 'Debes indicar la fecha y hora de salida.';
      return;
    }

    const fechaSalida = new Date(this.fechaHoraSalida);

    if (fechaSalida.getTime() <= Date.now()) {
      this.error =
        'La fecha de salida debe ser posterior al momento actual.';
      return;
    }

    if (
      this.plazasTotales < 1 ||
      this.plazasTotales > this.plazasMaximas
    ) {
      this.error =
        `El número de plazas debe estar entre 1 y ${this.plazasMaximas}.`;
      return;
    }

    if (
      this.tipoTrayecto === 'Recurrente' &&
      this.diasSemanaSeleccionados.length === 0
    ) {
      this.error = 'Selecciona al menos un día de la semana.';
      return;
    }

    if (
      this.tipoTrayecto === 'Puntual' &&
      this.eventoSeleccionado !== null &&
      !this.eventos.some((evento) => evento.id === this.eventoSeleccionado)
    ) {
      this.error = 'El evento seleccionado no es válido.';
      return;
    }

    const datos: CrearTrayectoDto = {
      origen: this.origen.trim(),
      destino: this.destino.trim(),
      fechaHoraSalida: this.fechaHoraSalida + ':00',
      plazasTotales: this.plazasTotales,
      tipoTrayecto: this.tipoTrayecto,
      modalidad: this.modalidad,
      diasSemana: this.tipoTrayecto === 'Recurrente'
        ? this.diasSemanaSeleccionados.join(',')
        : null,
      turno: this.tipoTrayecto === 'Recurrente'
        ? this.turno
        : null,
      eventoId: this.tipoTrayecto === 'Puntual'
        ? this.eventoSeleccionado
        : null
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