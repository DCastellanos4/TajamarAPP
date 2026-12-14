import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ToastService } from '../../services/service.toast';
import { PerfilApp, PerfilMeResponse } from '../../models/perfil';
import { ServiceAuth } from '../../services/service.auth';
import { ServicePerfil } from '../../services/service.perfil';
import { MEDALLA_DESCRIPCIONES, MedallaDto } from '../../models/ranking';
import { ServiceRanking } from '../../services/service.ranking';

@Component({
  selector: 'app-perfil-component',
  standalone: false,
  styleUrl: './perfil-component.css',
  templateUrl: './perfil-component.html',
})
export class PerfilComponent implements OnInit {
  private readonly _fb = inject(FormBuilder);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _servicePerfil = inject(ServicePerfil);
  private readonly _authState = inject(ServiceAuth);
  private readonly _toast = inject(ToastService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _serviceRanking = inject(ServiceRanking);

  public readonly isLoading = signal(true);
  public readonly isSaving = signal(false);
  public readonly isEditing = signal(false);
  public readonly showOnboardingForm = signal(false);
  public readonly loadError = signal('');
  public readonly imageError = signal(false);
  public readonly perfilData = signal<PerfilMeResponse | null>(null);
  public readonly perfilCompletado = this._authState.perfilCompletado;

  public readonly usuarioResumen = computed(
    () => this.perfilData()?.usuario ?? this._authState.currentUser()
  );

  public readonly MARCA_OTRA = 'OTRO';
  public readonly marcasComunes: readonly string[] = [
    'Audi',
    'BMW',
    'Citroën',
    'Cupra',
    'Dacia',
    'Fiat',
    'Ford',
    'Honda',
    'Hyundai',
    'Kia',
    'Mazda',
    'Mercedes-Benz',
    'MG',
    'Mini',
    'Nissan',
    'Opel',
    'Peugeot',
    'Renault',
    'Seat',
    'Škoda',
    'Suzuki',
    'Tesla',
    'Toyota',
    'Volkswagen',
    'Volvo',
  ];

  public readonly perfilForm = this._fb.group({
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+\s()-]{7,20}$/)]],
    esConductor: this._fb.nonNullable.control(false),
    marcaCoche: [''],
    marcaCochePersonalizada: [''],
    modeloCoche: [''],
    colorCoche: [''],
    matricula: [''],
    plazasCoche: this._fb.nonNullable.control(4),
    bio: ['', [Validators.maxLength(500)]],
  });

  public readonly medallas = signal<MedallaDto[]>([]);
  public readonly isLoadingMedallas = signal(false);
  public readonly medallasError = signal('');
  public readonly medallasConseguidasCount = computed(
    () => this.medallas().filter((m) => m.conseguida).length
  );

  ngOnInit(): void {
    this.perfilForm.controls.esConductor.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((esConductor) => {
        this.applyConductorValidators(esConductor);
      });

    this.perfilForm.controls.marcaCoche.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        this.applyMarcaPersonalizadaValidator(this.perfilForm.controls.esConductor.value);
      });

    this.applyConductorValidators(this.perfilForm.controls.esConductor.value);

    const abrirFormulario = this._route.snapshot.queryParamMap.get('completar') === '1';
    if (abrirFormulario) {
      this.showOnboardingForm.set(true);
    }

    void this.cargarPerfil();
  }

  async cargarPerfil(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set('');

    try {
      const response = await this._servicePerfil.getMiPerfil();
      this.perfilData.set(response);
      if (response.perfilApp) {
        this.patchFormFromPerfil(response.perfilApp);
        if (response.perfilCompletado) {
          void this.cargarMedallas();
        }
      }
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this._authState.setPerfilCompletado(false);
        const currentUser = this._authState.currentUser();
        if (currentUser) {
          this.perfilData.set({
            usuario: currentUser,
            perfilCompletado: false,
            perfilApp: null,
          });
        }
      } else {
        const msg = this.extractErrorMessage(error, 'No se pudo cargar tu perfil.');
        this.loadError.set(msg);
        this._toast.error(msg, 'Error al cargar perfil');
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  iniciarOnboarding(): void {
    this.showOnboardingForm.set(true);
  }

  activarEdicion(): void {
    const perfil = this.perfilData()?.perfilApp;
    if (perfil) {
      this.patchFormFromPerfil(perfil);
    }
    this.isEditing.set(true);
  }

  cancelarEdicion(): void {
    const perfil = this.perfilData()?.perfilApp;
    if (perfil) {
      this.patchFormFromPerfil(perfil);
    }
    this.isEditing.set(false);
    this.showOnboardingForm.set(false);
  }

  async guardarPerfil(): Promise<void> {
    if (this.isSaving()) {
      return;
    }

    this.perfilForm.markAllAsTouched();
    if (this.perfilForm.invalid) {
      this._toast.warning('Revisa los campos obligatorios antes de guardar.', 'Formulario incompleto');
      return;
    }

    const raw = this.perfilForm.getRawValue();
    const esConductor = raw.esConductor;
    const marcaFinal = esConductor
      ? raw.marcaCoche === this.MARCA_OTRA
        ? raw.marcaCochePersonalizada?.trim() || null
        : raw.marcaCoche?.trim() || null
      : null;

    const payload: PerfilApp = {
      telefono: raw.telefono?.trim() || null,
      esConductor,
      marcaCoche: marcaFinal,
      modeloCoche: esConductor ? raw.modeloCoche?.trim() || null : null,
      colorCoche: esConductor ? raw.colorCoche?.trim() || null : null,
      matricula: esConductor ? raw.matricula?.trim().toUpperCase() || null : null,
      plazasCoche: esConductor ? Number(raw.plazasCoche) : 0,
      bio: raw.bio?.trim() || null,
    };

    this.isSaving.set(true);

    try {
      const saved = await this._servicePerfil.guardarPerfil(payload);
      const perfilActualizado = saved ?? payload;
      const user = this.usuarioResumen();
      if (user) {
        this.perfilData.set({
          usuario: user,
          perfilCompletado: true,
          perfilApp: perfilActualizado,
        });
      }
      this.patchFormFromPerfil(perfilActualizado);
      this.isEditing.set(false);
      this.showOnboardingForm.set(false);
      this._toast.success('Tu perfil se ha guardado correctamente.', 'Perfil actualizado');
      void this.cargarMedallas();
      // Sincroniza silenciosamente con GET /api/perfil/me para reflejar exactamente el estado del servidor
      try {
        const fresh = await this._servicePerfil.getMiPerfil();
        this.perfilData.set(fresh);
        if (fresh.perfilApp) {
          this.patchFormFromPerfil(fresh.perfilApp);
        }
      } catch {
        // Si falla la resincronización, ya mostramos los datos recién guardados
      }
    } catch (error: unknown) {
      const msg = this.extractErrorMessage(error, 'No se pudo guardar el perfil.');
      this._toast.error(msg, 'Error al guardar');
    } finally {
      this.isSaving.set(false);
    }
  }

  async cargarMedallas(): Promise<void> {
    this.isLoadingMedallas.set(true);
    this.medallasError.set('');

    try {
      const lista = await this._serviceRanking.getMisMedallas();
      this.medallas.set(Array.isArray(lista) ? lista : []);
    } catch (error: unknown) {
      const msg = this.extractErrorMessage(error, 'No se pudieron cargar tus medallas.');
      this.medallasError.set(msg);
    } finally {
      this.isLoadingMedallas.set(false);
    }
  }

  getMedallaDescripcion(codigo: string): string {
    return (
      MEDALLA_DESCRIPCIONES[codigo] ??
      'Completa este reto como conductor en RutaTech para desbloquearla.'
    );
  }

  getMedallaProgresoPct(medalla: MedallaDto): number {
    if (medalla.conseguida) {
      return 100;
    }
    if (!medalla.objetivo || medalla.objetivo <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, Math.round((medalla.progreso / medalla.objetivo) * 100)));
  }

  getMedallaAccentClass(codigo: string): string {
    switch (codigo) {
      case 'SALVADOR_EXAMENES':
        return 'from-amber-500/20 via-orange-500/10 to-slate-900/80 border-amber-400/50 shadow-amber-500/15';
      case 'PUNTUALIDAD_SUIZA':
        return 'from-emerald-500/20 via-cyan-500/10 to-slate-900/80 border-emerald-400/50 shadow-emerald-500/15';
      case 'COCHE_ESCOBA':
        return 'from-indigo-500/20 via-purple-500/10 to-slate-900/80 border-indigo-400/50 shadow-indigo-500/15';
      default:
        return 'from-purple-500/20 via-indigo-500/10 to-slate-900/80 border-purple-400/50 shadow-purple-500/15';
    }
  }

  getMedallaIconBgClass(codigo: string): string {
    switch (codigo) {
      case 'SALVADOR_EXAMENES':
        return 'from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/30';
      case 'PUNTUALIDAD_SUIZA':
        return 'from-emerald-400 to-cyan-500 text-slate-950 shadow-emerald-500/30';
      case 'COCHE_ESCOBA':
        return 'from-indigo-400 to-purple-500 text-white shadow-indigo-500/30';
      default:
        return 'from-purple-400 to-indigo-500 text-white shadow-purple-500/30';
    }
  }

  formatFechaMedalla(isoString: string | null): string {
    if (!isoString) {
      return '';
    }
    const fecha = new Date(isoString);
    if (Number.isNaN(fecha.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(fecha);
  }

  hasFieldError(controlName: keyof typeof this.perfilForm.controls): boolean {
    const control = this.perfilForm.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  private patchFormFromPerfil(perfil: PerfilApp): void {
    const marcaGuardada = perfil.marcaCoche?.trim() ?? '';
    const marcaCoincidente = this.marcasComunes.find(
      (marca) => marca.toLowerCase() === marcaGuardada.toLowerCase()
    );

    const marcaSelect = !marcaGuardada
      ? ''
      : marcaCoincidente
        ? marcaCoincidente
        : this.MARCA_OTRA;
    const marcaPersonalizada = marcaSelect === this.MARCA_OTRA ? marcaGuardada : '';

    this.perfilForm.patchValue({
      telefono: perfil.telefono ?? '',
      esConductor: perfil.esConductor,
      marcaCoche: marcaSelect,
      marcaCochePersonalizada: marcaPersonalizada,
      modeloCoche: perfil.modeloCoche ?? '',
      colorCoche: perfil.colorCoche ?? '',
      matricula: perfil.matricula ?? '',
      plazasCoche: perfil.esConductor ? Math.max(1, perfil.plazasCoche || 4) : 4,
      bio: perfil.bio ?? '',
    });
    this.applyConductorValidators(perfil.esConductor);
  }

  private applyConductorValidators(esConductor: boolean): void {
    const vehicleTextControls = [
      this.perfilForm.controls.marcaCoche,
      this.perfilForm.controls.modeloCoche,
      this.perfilForm.controls.colorCoche,
      this.perfilForm.controls.matricula,
    ];
    const plazasControl = this.perfilForm.controls.plazasCoche;

    if (esConductor) {
      for (const control of vehicleTextControls) {
        control.setValidators([Validators.required, Validators.maxLength(50)]);
        control.updateValueAndValidity({ emitEvent: false });
      }
      if (!plazasControl.value || plazasControl.value < 1) {
        plazasControl.setValue(4, { emitEvent: false });
      }
      plazasControl.setValidators([Validators.required, Validators.min(1), Validators.max(9)]);
      plazasControl.updateValueAndValidity({ emitEvent: false });
    } else {
      for (const control of vehicleTextControls) {
        control.clearValidators();
        control.updateValueAndValidity({ emitEvent: false });
      }
      plazasControl.clearValidators();
      plazasControl.updateValueAndValidity({ emitEvent: false });
    }

    this.applyMarcaPersonalizadaValidator(esConductor);
  }

  private applyMarcaPersonalizadaValidator(esConductor: boolean): void {
    const customControl = this.perfilForm.controls.marcaCochePersonalizada;
    const usaOtraMarca = esConductor && this.perfilForm.controls.marcaCoche.value === this.MARCA_OTRA;

    if (usaOtraMarca) {
      customControl.setValidators([Validators.required, Validators.maxLength(50)]);
    } else {
      customControl.clearValidators();
      if (this.perfilForm.controls.marcaCoche.value !== this.MARCA_OTRA && customControl.value) {
        customControl.setValue('', { emitEvent: false });
      }
    }
    customControl.updateValueAndValidity({ emitEvent: false });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }
      if (error.error && typeof error.error === 'object') {
        const body = error.error as Record<string, unknown>;
        const msg = body['mensaje'] ?? body['message'] ?? body['detail'] ?? body['title'];
        if (typeof msg === 'string' && msg.trim()) {
          return msg;
        }
      }
      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Comprueba que la API esté activa.';
      }
    }
    return fallback;
  }
}
