import { ChangeDetectorRef, Component, DestroyRef, Input, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, catchError, forkJoin, from, of, switchMap } from 'rxjs';
import { ServiceAuth } from '../../services/service.auth';
import { extractApiErrorMessage, isoUtcToDateTimeLocalInput, parseDiasSemana, toLocalIsoSeconds } from '../../utils/trayecto.helpers';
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

  @Input() embedded = false;
  edicionId: number | null = null;
  private readonly auth = inject(ServiceAuth);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private peticionCoste?: Subscription;
  errorEventos = '';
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

  private destinoModificado = false;
  private fechaModificada = false;
  private datosAntesDelEvento?: { destino: string; fecha: string };
  destinoSugerido = '';
  fechaSugerida = '';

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

    this.route.paramMap.pipe(
      switchMap(params => {
        const rawId = params.get('id');
        this.edicionId = rawId === null ? null : Number(rawId);
        this.perfilCargado = false;
        this.perfilValido = false;
        this.errorPerfil = '';
        if (this.edicionId !== null && (!Number.isInteger(this.edicionId) || this.edicionId < 1)) {
          return of({ error: 'El identificador del trayecto no es válido.' } as const);
        }
        return forkJoin({
          perfil: from(this.perfilService.getMiPerfil()),
          viaje: this.edicionId === null ? of(null) : this.trayectosService.getTrayectoPorId(this.edicionId)
        }).pipe(catchError(error => of({ error: extractApiErrorMessage(error, 'No se ha podido cargar el formulario.') } as const)));
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resultado => {
      this.perfilCargado = true;
      if ('error' in resultado) {
        this.errorPerfil = resultado.error;
      } else {
        const { perfil, viaje } = resultado;
        this.esConductor = !!perfil.perfilApp?.esConductor;
        this.plazasMaximas = Math.min(9, perfil.perfilApp?.plazasCoche ?? 0);
        if (!this.esConductor || !perfil.perfilCompletado) {
          this.errorPerfil = 'Completa tu perfil de conductor para publicar o editar viajes.';
        } else if (viaje && viaje.conductor.idUsuario !== this.auth.currentUser()?.idUsuario) {
          this.errorPerfil = 'Solo el conductor puede editar este trayecto.';
        } else if (viaje && !['Activo', 'Completo'].includes(viaje.estado)) {
          this.errorPerfil = 'Este trayecto ya no admite cambios.';
        } else {
          this.perfilValido = true;
          if (viaje) {
            this.origen = viaje.origen;
            this.destino = viaje.destino;
            this.fechaHoraSalida = isoUtcToDateTimeLocalInput(viaje.fechaHoraSalida);
            this.plazasTotales = viaje.plazasTotales;
            this.modalidad = viaje.modalidad;
            this.tipoTrayecto = viaje.tipoTrayecto;
            this.turno = viaje.turno ?? 'Manana';
            this.diasSemanaSeleccionados = parseDiasSemana(viaje.diasSemana);
            this.eventoId = viaje.eventoId;
            this.estimacionCoste = viaje.estimacionCoste;
          } else {
            this.cargarEventos();
          }
        }
      }
      this.cdr.markForCheck();
    });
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

  cargarEventos(): void {
    this.errorEventos = '';
    this.cargandoEventos = true;

    this.eventosService.getEventosDisponibles().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (eventos) => {
        this.eventos = eventos;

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
        this.errorEventos = 'No se han podido cargar los eventos.';
        this.cargandoEventos = false;
        this.cdr.markForCheck();
      },
      complete: () => {
        this.cargandoEventos = false;
        this.cdr.markForCheck();
      }
    });
  }

  seleccionarEvento(id: number | null): void {
    this.mensaje = '';
    this.error = '';

    this.eventoSeleccionado = id;
    this.eventoId = id;

    this.destinoSugerido = '';
    this.fechaSugerida = '';
    if (id === null) {
      if (this.datosAntesDelEvento) {
        if (!this.destinoModificado) this.destino = this.datosAntesDelEvento.destino;
        if (!this.fechaModificada) this.fechaHoraSalida = this.datosAntesDelEvento.fecha;
        this.datosAntesDelEvento = undefined;
        this.actualizarCoste();
      }
      return;
    }

    this.tipoTrayecto = 'Puntual';

    const evento = this.eventos.find((item) => item.id === id);

    if (!evento) {
      return;
    }

    this.datosAntesDelEvento ??= { destino: this.destino, fecha: this.fechaHoraSalida };
    if (!this.destinoModificado) {
      this.destino = evento.lugar || 'Tajamar';
    } else if (evento.lugar !== this.destino) {
      this.destinoSugerido = evento.lugar;
    }

    if (!this.fechaModificada && evento.inicio) {
      this.fechaHoraSalida = isoUtcToDateTimeLocalInput(evento.inicio);
    } else if (this.fechaHoraSalida !== isoUtcToDateTimeLocalInput(evento.inicio)) {
      this.fechaSugerida = isoUtcToDateTimeLocalInput(evento.inicio);
    }

    this.actualizarCoste();
  }

  marcarOrigenModificado(): void {
    this.actualizarCoste();
  }

  aplicarDestinoEvento(): void {
    this.destino = this.destinoSugerido;
    this.destinoSugerido = '';
    this.destinoModificado = false;
    this.actualizarCoste();
  }

  aplicarFechaEvento(): void {
    this.fechaHoraSalida = this.fechaSugerida;
    this.fechaSugerida = '';
    this.fechaModificada = false;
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
    } else {
      this.destino = 'Tajamar';
      this.destinoModificado = false;
    }

    this.actualizarCoste();
  }

  cambiarTipoTrayecto(tipo: string): void {
    this.tipoTrayecto = tipo;

    if (tipo === 'Recurrente') {
      this.seleccionarEvento(null);
      return;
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

  get conceptoBizumFormateado(): string {
    const base = this.estimacionCoste?.conceptoBizum ?? '';
    if (!base || !this.fechaHoraSalida) return base;
    const fecha = new Date(this.fechaHoraSalida);
    if (Number.isNaN(fecha.getTime())) return base;
    const dd = String(fecha.getDate()).padStart(2, '0');
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    return base.replace(/\d{2}\/\d{2}$/, `${dd}/${mm}`);
  }

  actualizarCoste(): void {
    this.peticionCoste?.unsubscribe();
    this.calculandoCoste = false;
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

    this.peticionCoste = this.trayectosService.calcularCoste(
      this.origen,
      this.destino,
      this.plazasTotales
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (estimacion) => {
        this.cdr.markForCheck();
        this.estimacionCoste = estimacion;
        this.calculandoCoste = false;
      },
      error: (error) => {
        this.cdr.markForCheck();
        console.error('Error al calcular el coste:', error);
        this.calculandoCoste = false;
        this.errorCoste =
          'No se ha podido calcular el coste estimado.';
      }
    });
  }

  publicarTrayecto(): void {
    if (this.publicando) return;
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

    if (!Number.isFinite(fechaSalida.getTime()) || fechaSalida.getTime() <= Date.now()) {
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
      fechaHoraSalida: toLocalIsoSeconds(this.fechaHoraSalida),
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

    const editarId = this.edicionId;
    const peticion = editarId === null
      ? this.trayectosService.crearTrayecto(datos)
      : this.trayectosService.editarTrayecto(editarId, {
          origen: datos.origen, destino: this.destino.trim(), fechaHoraSalida: fechaSalida.toISOString(),
          plazasTotales: datos.plazasTotales, modalidad: datos.modalidad,
          diasSemana: datos.diasSemana, turno: datos.turno
        });
    peticion.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.publicando = false;
        this.mensaje = '¡Tu viaje se ha publicado correctamente!';

        if (editarId !== null) {
          this.router.navigate(['/trayectos', editarId]);
        } else if (this.eventoId !== null) {
          this.router.navigate(['/eventos', this.eventoId]);
        } else {
          this.router.navigate(['/trayectos']);
        }
      },
      error: (error) => {
        this.cdr.markForCheck();
        console.error('Error al publicar el trayecto:', error);

        this.publicando = false;
        this.error = extractApiErrorMessage(error, 'No se ha podido guardar el viaje.');
      }
    });
  }

  volver(): void {
    if (this.edicionId !== null) {
      this.router.navigate(['/trayectos', this.edicionId]);
    } else if (this.eventoId !== null) {
      this.router.navigate(['/eventos', this.eventoId]);
    } else {
      this.router.navigate(['/trayectos']);
    }
  }
}