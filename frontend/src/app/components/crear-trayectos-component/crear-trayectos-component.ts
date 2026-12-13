import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../services/service.toast';
import {
  CrearTrayectoDto,
  DIAS_SEMANA_OPCIONES,
  EditarTrayectoDto,
  EstimacionCosteDto,
  EventoOpcion,
  MODALIDAD_OPCIONES,
  TIPO_TRAYECTO_OPCIONES,
  TURNO_OPCIONES,
  TrayectoDetalleDto,
} from '../../models/trayecto';
import { ServiceAuth } from '../../services/service.auth';
import { ServicePerfil } from '../../services/service.perfil';
import { ServiceTrayectoEventos } from '../../services/service.trayecto-eventos';
import { ServiceTrayectos } from '../../services/service.trayectos';
import {
  extractApiErrorMessage,
  formatFechaHoraEs,
  getEstadoBadge,
  getNowDateTimeLocalMin,
  isoUtcToDateTimeLocalInput,
  parseDiasSemana,
  serializeDiasSemana,
  toDateTimeLocalInput,
  toLocalIsoSeconds,
} from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-crear-trayectos-component',
  standalone: false,
  styleUrl: './crear-trayectos-component.css',
  templateUrl: './crear-trayectos-component.html',
})
export class CrearTrayectosComponent implements OnInit {
  private readonly _fb = inject(FormBuilder);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _serviceEventos = inject(ServiceTrayectoEventos);
  private readonly _servicePerfil = inject(ServicePerfil);
  private readonly _authState = inject(ServiceAuth);
  private readonly _toast = inject(ToastService);

  private _tipoGeneralPrevio = 'Puntual';
  private _ultimoDestinoAuto: string | null = null;
  private _ultimaFechaAuto: string | null = null;
  private _destinoPrevioAlEvento: string | null = null;
  private _fechaPreviaAlEvento: string | null = null;

  public readonly tipoTrayectoOpciones = TIPO_TRAYECTO_OPCIONES;
  public readonly modalidadOpciones = MODALIDAD_OPCIONES;
  public readonly turnoOpciones = TURNO_OPCIONES;
  public readonly diasSemanaOpciones = DIAS_SEMANA_OPCIONES;

  public readonly esEdicion = signal(false);
  public readonly trayectoId = signal<number | null>(null);
  public readonly trayectoOriginal = signal<TrayectoDetalleDto | null>(null);

  public readonly isInitializing = signal(true);
  public readonly isSaving = signal(false);
  public readonly isCalculatingCost = signal(false);
  public readonly loadError = signal('');
  public readonly submitError = signal('');
  public readonly requierePerfilConductor = signal(false);
  public readonly sinPermisoEdicion = signal(false);
  public readonly capacidadCoche = signal<number | null>(null);
  public readonly estimacionCoste = signal<EstimacionCosteDto | null>(null);
  public readonly minFechaSalida = signal(getNowDateTimeLocalMin());

  public readonly modoTrayecto = signal<'general' | 'evento'>('general');
  public readonly eventosDisponibles = signal<EventoOpcion[]>([]);
  public readonly isLoadingEventos = signal(false);
  public readonly eventosError = signal('');
  public readonly eventoSeleccionadoId = signal<number | null>(null);
  public readonly eventoSeleccionado = signal<EventoOpcion | null>(null);
  public readonly avisoEventoUrl = signal('');
  public readonly destinoOrigenEvento = signal(false);
  public readonly fechaOrigenEvento = signal(false);
  public readonly conflictoDestinoEvento = signal<string | null>(null);
  public readonly conflictoFechaEvento = signal<string | null>(null);

  public readonly trayectoForm = this._fb.group({
    origen: this._fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
    destino: this._fb.nonNullable.control('Tajamar', [Validators.maxLength(150)]),
    fechaHoraSalida: this._fb.nonNullable.control('', [Validators.required]),
    plazasTotales: this._fb.nonNullable.control(3, [
      Validators.required,
      Validators.min(1),
      Validators.max(9),
    ]),
    tipoTrayecto: this._fb.nonNullable.control('Puntual', [Validators.required]),
    modalidad: this._fb.nonNullable.control('IdaYVuelta', [Validators.required]),
    turno: [''],
    diasSeleccionados: this._fb.nonNullable.control<string[]>([]),
    eventoId: [''],
  });

  public readonly tipoTrayectoActual = signal('Puntual');
  public readonly esRecurrente = computed(() =>
    this.esEdicion()
      ? this.tipoTrayectoActual() !== 'Puntual'
      : this.modoTrayecto() === 'general' && this.tipoTrayectoActual() !== 'Puntual'
  );
  public readonly origenValor = signal('');
  public readonly destinoValor = signal('Tajamar');

  public readonly maxPlazas = computed(() => {
    const cap = this.capacidadCoche();
    return cap !== null ? Math.min(9, cap) : 9;
  });

  public readonly subtituloCabecera = computed(() => {
    if (this.esEdicion()) {
      return 'Actualiza el horario, ruta, plazas o modalidad de tu trayecto.';
    }
    const ev = this.eventoSeleccionado();
    if (ev) {
      return `Publica plazas para «${ev.nombre}».`;
    }
    return 'Comparte tu coche para ir a clase en Tajamar o desplazarte a un evento tecnológico.';
  });

  public readonly puedeCalcularCoste = computed(
    () => Boolean(this.origenValor().trim() && this.destinoValor().trim()) && !this.isCalculatingCost()
  );

  ngOnInit(): void {
    this.trayectoForm.controls.tipoTrayecto.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((tipo) => {
        this.tipoTrayectoActual.set(tipo);
        this.aplicarValidadorDias(tipo);
      });

    this.trayectoForm.controls.origen.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => this.origenValor.set(val ?? ''));

    this.trayectoForm.controls.destino.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((val) => {
        this.destinoValor.set(val ?? '');
        this.destinoOrigenEvento.set(false);
        this._ultimoDestinoAuto = null;
        this.conflictoDestinoEvento.set(null);
      });

    this.trayectoForm.controls.fechaHoraSalida.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        this.fechaOrigenEvento.set(false);
        this._ultimaFechaAuto = null;
        this.conflictoFechaEvento.set(null);
      });

    this._route.paramMap.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((params) => {
      const idParam = params.get('id');
      if (idParam !== null) {
        const id = Number(idParam);
        this.esEdicion.set(true);
        this.trayectoId.set(Number.isInteger(id) && id > 0 ? id : null);
        void this.inicializarEdicion(id);
      } else {
        this.esEdicion.set(false);
        this.trayectoId.set(null);
        const eventoIdParam = this._route.snapshot?.queryParamMap?.get('eventoId') ?? null;
        void this.inicializarCreacion(eventoIdParam);
      }
    });
  }

  async inicializarCreacion(eventoIdParam: string | null = null): Promise<void> {
    this.resetEstadoPantalla();
    this.minFechaSalida.set(getNowDateTimeLocalMin());
    this.aplicarValidadoresModo(false);

    try {
      const perfil = await this._servicePerfil.getMiPerfil();
      if (!perfil.perfilCompletado || !perfil.perfilApp?.esConductor) {
        this.requierePerfilConductor.set(true);
        return;
      }

      const plazasCoche = perfil.perfilApp.plazasCoche;
      if (plazasCoche > 0) {
        this.capacidadCoche.set(plazasCoche);
        this.trayectoForm.controls.plazasTotales.setValue(Math.min(9, plazasCoche));
      }
      this.aplicarValidadorDias(this.trayectoForm.controls.tipoTrayecto.value);

      const preselectId = this.parseEventoIdQuery(eventoIdParam);
      if (eventoIdParam !== null && eventoIdParam.trim() !== '' && preselectId === null) {
        this.avisoEventoUrl.set(
          'El enlace no incluía un evento válido. Puedes publicar un trayecto general o elegir otro evento.'
        );
      }
      void this.cargarEventos(preselectId);
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this._authState.setPerfilCompletado(false);
        this.requierePerfilConductor.set(true);
      } else {
        const msg = extractApiErrorMessage(error, 'No se pudo comprobar tu perfil de conductor.');
        this.loadError.set(msg);
        this._toast.error(msg, 'Error al cargar');
      }
    } finally {
      this.isInitializing.set(false);
    }
  }

  async inicializarEdicion(id: number): Promise<void> {
    this.resetEstadoPantalla();
    this.aplicarValidadoresModo(true);

    if (!Number.isInteger(id) || id <= 0) {
      this.loadError.set('El identificador del trayecto no es válido.');
      this.isInitializing.set(false);
      return;
    }

    try {
      const detalle = await this._serviceTrayectos.getTrayectoPorId(id);
      const user = this._authState.currentUser();
      if (!user || user.idUsuario !== detalle.conductor.idUsuario) {
        this.sinPermisoEdicion.set(true);
        this._toast.error('No tienes permiso para editar este trayecto.', 'Acceso denegado');
        return;
      }

      this.trayectoOriginal.set(detalle);
      const dias = parseDiasSemana(detalle.diasSemana);

      this.trayectoForm.patchValue(
        {
          origen: detalle.origen,
          destino: detalle.destino,
          fechaHoraSalida: toDateTimeLocalInput(detalle.fechaHoraSalida),
          plazasTotales: detalle.plazasTotales,
          tipoTrayecto: detalle.tipoTrayecto,
          modalidad: detalle.modalidad,
          turno: detalle.turno ?? '',
          diasSeleccionados: dias,
          eventoId: detalle.eventoId !== null ? String(detalle.eventoId) : '',
        },
        { emitEvent: false }
      );

      this.tipoTrayectoActual.set(detalle.tipoTrayecto);
      this.origenValor.set(detalle.origen);
      this.destinoValor.set(detalle.destino);
      this.estimacionCoste.set(detalle.estimacionCoste);
      this.aplicarValidadorDias(detalle.tipoTrayecto);
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudo cargar el trayecto para editar.');
      this.loadError.set(msg);
      this._toast.error(msg, 'Error al cargar trayecto');
    } finally {
      this.isInitializing.set(false);
    }
  }

  async cargarEventos(preselectId: number | null = null): Promise<void> {
    this.isLoadingEventos.set(true);
    this.eventosError.set('');

    try {
      const lista = await this._serviceEventos.getEventosDisponibles();
      this.eventosDisponibles.set(lista);

      if (preselectId !== null) {
        const encontrado = lista.find((item) => item.id === preselectId);
        if (encontrado) {
          this.modoTrayecto.set('evento');
          this.onEventoSeleccionado(encontrado);
        } else {
          this.modoTrayecto.set('general');
          this.avisoEventoUrl.set(
            `El evento #${preselectId} no está disponible o ya ha finalizado. Puedes publicar un trayecto general o elegir otro.`
          );
        }
      }
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(
        error,
        'No se pudieron cargar los eventos disponibles. Puedes seguir publicando un trayecto general.'
      );
      this.eventosError.set(msg);
      if (preselectId !== null) {
        this.modoTrayecto.set('general');
        this.avisoEventoUrl.set(
          'No se pudo comprobar el evento indicado en el enlace. Puedes continuar con un trayecto general.'
        );
      }
    } finally {
      this.isLoadingEventos.set(false);
    }
  }

  cambiarModoTrayecto(modo: 'general' | 'evento'): void {
    if (this.esEdicion() || this.modoTrayecto() === modo) {
      return;
    }

    if (modo === 'evento') {
      this._tipoGeneralPrevio = this.trayectoForm.controls.tipoTrayecto.value;
      this.modoTrayecto.set('evento');
      this.trayectoForm.controls.tipoTrayecto.setValue('Puntual');
      if (this.eventosDisponibles().length === 0 && !this.isLoadingEventos() && !this.eventosError()) {
        void this.cargarEventos();
      }
      return;
    }

    this.modoTrayecto.set('general');
    this.onEventoSeleccionado(null);
    this.avisoEventoUrl.set('');
    this.trayectoForm.controls.tipoTrayecto.setValue(this._tipoGeneralPrevio);
  }

  onEventoSeleccionado(evento: EventoOpcion | null): void {
    this.conflictoDestinoEvento.set(null);
    this.conflictoFechaEvento.set(null);

    if (!evento) {
      this.eventoSeleccionadoId.set(null);
      this.eventoSeleccionado.set(null);
      this.trayectoForm.controls.eventoId.setValue('');

      if (
        this.destinoOrigenEvento() &&
        this.trayectoForm.controls.destino.value === this._ultimoDestinoAuto
      ) {
        const restaurado = this._destinoPrevioAlEvento ?? 'Tajamar';
        this.trayectoForm.controls.destino.setValue(restaurado, { emitEvent: false });
        this.trayectoForm.controls.destino.updateValueAndValidity({ emitEvent: false });
        this.destinoValor.set(restaurado);
      }
      if (
        this.fechaOrigenEvento() &&
        this.trayectoForm.controls.fechaHoraSalida.value === this._ultimaFechaAuto
      ) {
        const restaurada = this._fechaPreviaAlEvento ?? '';
        this.trayectoForm.controls.fechaHoraSalida.setValue(restaurada, { emitEvent: false });
        this.trayectoForm.controls.fechaHoraSalida.updateValueAndValidity({ emitEvent: false });
      }

      this.destinoOrigenEvento.set(false);
      this.fechaOrigenEvento.set(false);
      this._ultimoDestinoAuto = null;
      this._ultimaFechaAuto = null;
      this._destinoPrevioAlEvento = null;
      this._fechaPreviaAlEvento = null;
      return;
    }

    if (this.eventoSeleccionadoId() === null) {
      this._destinoPrevioAlEvento = this.trayectoForm.controls.destino.value;
      this._fechaPreviaAlEvento = this.trayectoForm.controls.fechaHoraSalida.value;
    }

    this.avisoEventoUrl.set('');
    this.eventoSeleccionadoId.set(evento.id);
    this.eventoSeleccionado.set(evento);
    this.trayectoForm.controls.eventoId.setValue(String(evento.id));
    if (this.trayectoForm.controls.tipoTrayecto.value !== 'Puntual') {
      this.trayectoForm.controls.tipoTrayecto.setValue('Puntual');
    }

    // Autocompletar Destino (sin pisar si el usuario ya lo modificó manualmente)
    const lugar = evento.lugar?.trim() ?? '';
    const destinoControl = this.trayectoForm.controls.destino;
    const destinoActual = destinoControl.value.trim();
    if (lugar) {
      const puedeRellenarDestino =
        !destinoActual ||
        destinoActual === 'Tajamar' ||
        this.destinoOrigenEvento() ||
        destinoActual === this._ultimoDestinoAuto ||
        !destinoControl.dirty;

      if (puedeRellenarDestino) {
        destinoControl.setValue(lugar, { emitEvent: false });
        destinoControl.updateValueAndValidity({ emitEvent: false });
        this.destinoValor.set(lugar);
        this._ultimoDestinoAuto = lugar;
        this.destinoOrigenEvento.set(true);
      } else if (destinoActual !== lugar) {
        this.conflictoDestinoEvento.set(lugar);
      }
    }

    // Autocompletar Fecha/Hora convirtiendo UTC -> hora local
    const fechaLocal = isoUtcToDateTimeLocalInput(evento.inicio);
    const fechaControl = this.trayectoForm.controls.fechaHoraSalida;
    const fechaActual = fechaControl.value.trim();
    if (fechaLocal) {
      const puedeRellenarFecha =
        !fechaActual ||
        this.fechaOrigenEvento() ||
        fechaActual === this._ultimaFechaAuto;

      if (puedeRellenarFecha) {
        fechaControl.setValue(fechaLocal, { emitEvent: false });
        fechaControl.updateValueAndValidity({ emitEvent: false });
        this._ultimaFechaAuto = fechaLocal;
        this.fechaOrigenEvento.set(true);
      } else if (fechaActual !== fechaLocal) {
        this.conflictoFechaEvento.set(fechaLocal);
      }
    }
  }

  aplicarDestinoDeEvento(): void {
    const lugar = this.conflictoDestinoEvento();
    if (!lugar) {
      return;
    }
    const destinoControl = this.trayectoForm.controls.destino;
    destinoControl.setValue(lugar, { emitEvent: false });
    destinoControl.updateValueAndValidity({ emitEvent: false });
    this.destinoValor.set(lugar);
    this._ultimoDestinoAuto = lugar;
    this.destinoOrigenEvento.set(true);
    this.conflictoDestinoEvento.set(null);
  }

  aplicarFechaDeEvento(): void {
    const fechaLocal = this.conflictoFechaEvento();
    if (!fechaLocal) {
      return;
    }
    const fechaControl = this.trayectoForm.controls.fechaHoraSalida;
    fechaControl.setValue(fechaLocal, { emitEvent: false });
    fechaControl.updateValueAndValidity({ emitEvent: false });
    this._ultimaFechaAuto = fechaLocal;
    this.fechaOrigenEvento.set(true);
    this.conflictoFechaEvento.set(null);
  }

  ajustarPlazas(delta: -1 | 1): void {
    const control = this.trayectoForm.controls.plazasTotales;
    const actual = Number(control.value);
    const base = Number.isFinite(actual) ? Math.round(actual) : 1;
    const siguiente = Math.min(this.maxPlazas(), Math.max(1, base + delta));
    control.setValue(siguiente);
    control.markAsDirty();
    control.markAsTouched();
  }

  formatFechaEvento(isoString: string | null | undefined): string {
    return formatFechaHoraEs(isoString);
  }

  reintentarCarga(): void {
    const id = this.trayectoId();
    if (this.esEdicion() && id !== null) {
      void this.inicializarEdicion(id);
    } else if (!this.esEdicion()) {
      const eventoIdParam = this._route.snapshot?.queryParamMap?.get('eventoId') ?? null;
      void this.inicializarCreacion(eventoIdParam);
    }
  }

  fijarTajamar(campo: 'origen' | 'destino'): void {
    this.trayectoForm.controls[campo].setValue('Tajamar');
    this.trayectoForm.controls[campo].markAsDirty();
  }

  toggleDia(codigo: string): void {
    const actuales = this.trayectoForm.controls.diasSeleccionados.value;
    const existe = actuales.includes(codigo);
    const siguientes = existe
      ? actuales.filter((item) => item !== codigo)
      : [...actuales, codigo];
    this.trayectoForm.controls.diasSeleccionados.setValue(siguientes);
    this.trayectoForm.controls.diasSeleccionados.markAsTouched();
    this.trayectoForm.controls.diasSeleccionados.markAsDirty();
  }

  estaDiaSeleccionado(codigo: string): boolean {
    return this.trayectoForm.controls.diasSeleccionados.value.includes(codigo);
  }

  async calcularCosteEstimado(): Promise<void> {
    if (!this.puedeCalcularCoste()) {
      return;
    }

    const origen = this.origenValor().trim();
    const destino = this.destinoValor().trim();
    const plazasRaw = Number(this.trayectoForm.controls.plazasTotales.value);
    const plazas = Number.isFinite(plazasRaw) && plazasRaw >= 1 ? Math.min(9, plazasRaw) : 1;

    this.isCalculatingCost.set(true);

    try {
      const estimacion = await this._serviceTrayectos.calcularCoste(origen, destino, plazas);
      this.estimacionCoste.set(estimacion);
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudo calcular la estimación de coste.');
      this._toast.error(msg, 'Error al calcular coste');
    } finally {
      this.isCalculatingCost.set(false);
    }
  }

  async guardar(): Promise<void> {
    if (this.isSaving()) {
      return;
    }

    this.submitError.set('');
    this.trayectoForm.markAllAsTouched();

    if (this.trayectoForm.invalid) {
      this._toast.warning('Revisa los campos obligatorios antes de continuar.', 'Formulario incompleto');
      return;
    }

    const raw = this.trayectoForm.getRawValue();
    const fechaIso = toLocalIsoSeconds(raw.fechaHoraSalida);
    const esPuntual = raw.tipoTrayecto === 'Puntual' || this.modoTrayecto() === 'evento';
    const diasSemana = esPuntual ? null : serializeDiasSemana(raw.diasSeleccionados);
    const turno = raw.turno?.trim() || null;

    this.isSaving.set(true);

    try {
      if (this.esEdicion() && this.trayectoId() !== null) {
        const dto: EditarTrayectoDto = {
          origen: raw.origen.trim(),
          destino: raw.destino.trim(),
          fechaHoraSalida: fechaIso,
          plazasTotales: Number(raw.plazasTotales),
          modalidad: raw.modalidad,
          diasSemana,
          turno,
        };
        const actualizado = await this._serviceTrayectos.editarTrayecto(this.trayectoId()!, dto);
        this._toast.success('Los cambios del trayecto se han guardado.', 'Trayecto actualizado');
        await this._router.navigate(['/trayectos', actualizado.id]);
      } else {
        const eventoIdNum =
          this.modoTrayecto() === 'evento' ? this.eventoSeleccionadoId() : null;
        const dto: CrearTrayectoDto = {
          origen: raw.origen.trim(),
          destino: raw.destino?.trim() || null,
          fechaHoraSalida: fechaIso,
          plazasTotales: Number(raw.plazasTotales),
          tipoTrayecto: this.modoTrayecto() === 'evento' ? 'Puntual' : raw.tipoTrayecto,
          modalidad: raw.modalidad,
          diasSemana,
          turno,
          eventoId: eventoIdNum,
        };
        const creado = await this._serviceTrayectos.crearTrayecto(dto);
        this._toast.success('Tu trayecto ya está publicado.', 'Trayecto creado');
        await this._router.navigate(['/trayectos', creado.id]);
      }
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudo guardar el trayecto.');
      this.submitError.set(msg);
      this._toast.error(msg, 'Error al guardar trayecto');
    } finally {
      this.isSaving.set(false);
    }
  }

  hasFieldError(controlName: keyof typeof this.trayectoForm.controls): boolean {
    const control = this.trayectoForm.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  getEstadoInfo(estado: string, plazasDisponibles: number): { label: string; classes: string } {
    return getEstadoBadge(estado, plazasDisponibles);
  }

  private parseEventoIdQuery(raw: string | null): number | null {
    if (!raw || !raw.trim()) {
      return null;
    }
    const parsed = Number(raw.trim());
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  private resetEstadoPantalla(): void {
    this.isInitializing.set(true);
    this.loadError.set('');
    this.submitError.set('');
    this.requierePerfilConductor.set(false);
    this.sinPermisoEdicion.set(false);
    this.trayectoOriginal.set(null);
    this.estimacionCoste.set(null);
    this.modoTrayecto.set('general');
    this.eventosError.set('');
    this.eventoSeleccionadoId.set(null);
    this.eventoSeleccionado.set(null);
    this.avisoEventoUrl.set('');
    this.destinoOrigenEvento.set(false);
    this.fechaOrigenEvento.set(false);
    this.conflictoDestinoEvento.set(null);
    this.conflictoFechaEvento.set(null);
    this._tipoGeneralPrevio = 'Puntual';
    this._ultimoDestinoAuto = null;
    this._ultimaFechaAuto = null;
    this._destinoPrevioAlEvento = null;
    this._fechaPreviaAlEvento = null;
  }

  private aplicarValidadoresModo(esEdicion: boolean): void {
    const destinoControl = this.trayectoForm.controls.destino;
    const fechaControl = this.trayectoForm.controls.fechaHoraSalida;
    const eventoControl = this.trayectoForm.controls.eventoId;

    if (esEdicion) {
      destinoControl.setValidators([Validators.required, Validators.maxLength(150)]);
      fechaControl.setValidators([Validators.required]);
      eventoControl.clearValidators();
    } else {
      destinoControl.setValidators([Validators.maxLength(150)]);
      fechaControl.setValidators([Validators.required, this.fechaFuturaValidator]);
      eventoControl.setValidators([this.enteroPositivoOpcionalValidator]);
    }

    destinoControl.updateValueAndValidity({ emitEvent: false });
    fechaControl.updateValueAndValidity({ emitEvent: false });
    eventoControl.updateValueAndValidity({ emitEvent: false });
  }

  private aplicarValidadorDias(tipoTrayecto: string): void {
    const diasControl = this.trayectoForm.controls.diasSeleccionados;
    if (tipoTrayecto !== 'Puntual') {
      diasControl.setValidators([this.alMenosUnDiaValidator]);
    } else {
      diasControl.clearValidators();
    }
    diasControl.updateValueAndValidity({ emitEvent: false });
  }

  private readonly fechaFuturaValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    if (!value) {
      return null;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return { fechaInvalida: true };
    }
    if (parsed.getTime() < Date.now() - 60_000) {
      return { fechaPasada: true };
    }
    return null;
  };

  private readonly alMenosUnDiaValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string[] | null;
    return Array.isArray(value) && value.length > 0 ? null : { diasRequeridos: true };
  };

  private readonly enteroPositivoOpcionalValidator = (
    control: AbstractControl
  ): ValidationErrors | null => {
    const raw = control.value?.toString().trim() ?? '';
    if (!raw) {
      return null;
    }
    const num = Number(raw);
    return Number.isInteger(num) && num > 0 ? null : { eventoInvalido: true };
  };
}