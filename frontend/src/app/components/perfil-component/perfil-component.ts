import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { ServiceAuth } from '../../services/service.auth';
import { ServicePerfil } from '../../services/perfil';
import { ValoracionesService } from '../../services/valoraciones';
import { RankingService } from '../../services/ranking';

import { UsuarioSesion } from '../../models/usuarioSession';
import { PerfilApp, PerfilMeResponse } from '../../models/perfil';
import { ResumenResenasConductor } from '../../models/resumen-resenas';

import {
  MedallaDto,
  MEDALLA_DESCRIPCIONES
} from '../../models/ranking';

@Component({
  selector: 'app-perfil-component',
  standalone: false,
  styleUrl: './perfil-component.css',
  templateUrl: './perfil-component.html',
})
export class PerfilComponent implements OnInit {

  public usuario: UsuarioSesion | null = null;
  public perfilApp: PerfilApp | null = null;
  public perfilEdicion: PerfilApp = this.crearPerfilVacio();

  public perfilCompletado = false;

  public pestanaActiva: 'perfil' | 'opiniones' = 'perfil';

  public cargandoPerfil = true;
  public guardandoPerfil = false;
  public editandoPerfil = false;

  public errorPerfil = '';
  public mensajePerfil = '';

  public resumenResenas: ResumenResenasConductor | null = null;
  public cargandoOpiniones = false;
  public errorOpiniones = '';

  // MEDALLAS

  public medallas: MedallaDto[] = [];
  public cargandoMedallas = false;
  public errorMedallas = '';

  private readonly catalogoMedallas: Omit<
    MedallaDto,
    'conseguida' | 'progreso' | 'objetivo' | 'otorgadaUtc'
  >[] = [
    {
      codigo: 'SALVADOR_EXAMENES',
      nombre: 'Salvador de Exámenes'
    },
    {
      codigo: 'PUNTUALIDAD_SUIZA',
      nombre: 'Puntualidad Suiza'
    },
    {
      codigo: 'COCHE_ESCOBA',
      nombre: 'Coche Escoba'
    }
  ];

  public readonly estrellas = [5, 4, 3, 2, 1];

  constructor(
    private authService: ServiceAuth,
    private perfilService: ServicePerfil,
    private valoracionesService: ValoracionesService,
    private rankingService: RankingService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarPerfil();
  }

  private crearPerfilVacio(): PerfilApp {
    return {
      telefono: '',
      esConductor: false,
      marcaCoche: '',
      modeloCoche: '',
      colorCoche: '',
      matricula: '',
      plazasCoche: 0,
      bio: ''
    };
  }

  async cargarPerfil(): Promise<void> {
    this.cargandoPerfil = true;
    this.errorPerfil = '';

    // Recuperamos primero los datos de la sesión.
    // Así el usuario aparece aunque todavía no tenga perfil.
    this.usuario = this.authService.currentUser();

    try {
      const respuesta: PerfilMeResponse =
        await this.perfilService.getMiPerfil();

      this.usuario = respuesta.usuario;
      this.perfilApp = respuesta.perfilApp;
      this.perfilCompletado = respuesta.perfilCompletado;

      this.authService.perfilCompletado.set(
        respuesta.perfilCompletado
      );

      this.perfilEdicion = respuesta.perfilApp
        ? { ...respuesta.perfilApp }
        : this.crearPerfilVacio();

      if (this.perfilApp?.esConductor) {
        this.cargarOpiniones(respuesta.usuario.idUsuario);
      }

      if (respuesta.perfilCompletado) {
        void this.cargarMedallas();
      }

    } catch (error) {

      // Un 404 significa que el usuario todavía no tiene
      // un perfil ampliado guardado.
      if (
        error instanceof HttpErrorResponse &&
        error.status === 404
      ) {
        this.perfilApp = null;
        this.perfilCompletado = false;
        this.perfilEdicion = this.crearPerfilVacio();

        this.authService.perfilCompletado.set(false);

        this.errorPerfil = '';
        this.editandoPerfil = false;
        this.resumenResenas = null;
        this.medallas = [];

      } else {
        console.error('Error al cargar el perfil:', error);

        this.errorPerfil =
          'No se ha podido cargar tu perfil. Inténtalo de nuevo.';
      }

    } finally {
      this.cargandoPerfil = false;
      this.cdr.detectChanges();
    }
  }

  cargarOpiniones(conductorId: number): void {
    this.cargandoOpiniones = true;
    this.errorOpiniones = '';

    this.valoracionesService
      .getResenasConductor(conductorId)
      .subscribe({
        next: (respuesta) => {
          this.resumenResenas = respuesta;
          this.cargandoOpiniones = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error al cargar las opiniones:', error);
          this.errorOpiniones =
            'No se han podido cargar las opiniones.';
          this.cargandoOpiniones = false;
          this.cdr.detectChanges();
        }
      });
  }

  // MEDALLAS

  async cargarMedallas(): Promise<void> {
    this.cargandoMedallas = true;
    this.errorMedallas = '';

    try {
      const respuesta = await this.rankingService.getMisMedallas();

      // El backend solo devuelve las medallas conseguidas.
      // Creamos un mapa para identificarlas por su código.
      const medallasObtenidas = Array.isArray(respuesta)
        ? respuesta
        : [];

      const obtenidasPorCodigo = new Map(
        medallasObtenidas.map(medalla => [
          medalla.codigo,
          medalla
        ])
      );

      // Completamos el catálogo con las medallas pendientes.
      this.medallas = this.catalogoMedallas.map(medallaCatalogo => {
        const obtenida = obtenidasPorCodigo.get(
          medallaCatalogo.codigo
        );

        return {
          ...medallaCatalogo,
          conseguida: !!obtenida,
          progreso: obtenida ? 1 : 0,
          objetivo: 1,
          otorgadaUtc: obtenida?.otorgadaUtc ?? null
        };
      });

    } catch (error) {
      console.error('Error al cargar las medallas:', error);
      this.errorMedallas =
        'No se han podido cargar tus medallas. Inténtalo de nuevo.';
    } finally {
      this.cargandoMedallas = false;
      this.cdr.detectChanges();
    }
  }

  get medallasConseguidasCount(): number {
    return this.medallas.filter(
      medalla => medalla.conseguida
    ).length;
  }

  getMedallaDescripcion(codigo: string): string {
    return (
      MEDALLA_DESCRIPCIONES[codigo] ??
      'Completa este reto como conductor en T-Llevo para desbloquearla.'
    );
  }

  getMedallaProgresoPct(medalla: MedallaDto): number {
    if (medalla.conseguida) {
      return 100;
    }

    if (!medalla.objetivo || medalla.objetivo <= 0) {
      return 0;
    }

    return Math.min(
      100,
      Math.max(
        0,
        Math.round(
          (medalla.progreso / medalla.objetivo) * 100
        )
      )
    );
  }

  getMedallaAccentClass(codigo: string): string {
    switch (codigo) {
      case 'SALVADOR_EXAMENES':
        return 'medalla-salvador';

      case 'PUNTUALIDAD_SUIZA':
        return 'medalla-puntualidad';

      case 'COCHE_ESCOBA':
        return 'medalla-escoba';

      default:
        return 'medalla-default';
    }
  }

  getMedallaIconBgClass(codigo: string): string {
    switch (codigo) {
      case 'SALVADOR_EXAMENES':
        return 'icono-salvador';

      case 'PUNTUALIDAD_SUIZA':
        return 'icono-puntualidad';

      case 'COCHE_ESCOBA':
        return 'icono-escoba';

      default:
        return 'icono-default';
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

  abrirEdicion(): void {
    this.perfilEdicion = this.perfilApp
      ? { ...this.perfilApp }
      : this.crearPerfilVacio();

    this.editandoPerfil = true;
    this.mensajePerfil = '';
    this.errorPerfil = '';
  }

  cancelarEdicion(): void {
    this.perfilEdicion = this.perfilApp
      ? { ...this.perfilApp }
      : this.crearPerfilVacio();

    this.editandoPerfil = false;
    this.errorPerfil = '';
  }

  async guardarPerfil(): Promise<void> {
    if (this.guardandoPerfil) {
      return;
    }

    if (
      this.perfilEdicion.telefono &&
      !/^[+]?[\d\s()-]{9,20}$/.test(this.perfilEdicion.telefono)
    ) {
      this.errorPerfil = 'Introduce un teléfono válido.';
      return;
    }

    if (
      this.perfilEdicion.bio &&
      this.perfilEdicion.bio.length > 500
    ) {
      this.errorPerfil =
        'La biografía no puede superar los 500 caracteres.';
      return;
    }

    this.guardandoPerfil = true;
    this.errorPerfil = '';
    this.mensajePerfil = '';

    try {
      const perfilGuardado =
        await this.perfilService.guardarPerfil(this.perfilEdicion);

      this.perfilApp = perfilGuardado;
      this.perfilEdicion = { ...perfilGuardado };
      this.perfilCompletado = true;

      this.authService.setPerfilCompletado(true);

      this.editandoPerfil = false;
      this.mensajePerfil = '¡Tu perfil se ha guardado correctamente!';

      if (perfilGuardado.esConductor && this.usuario) {
        this.cargarOpiniones(this.usuario.idUsuario);
      } else {
        this.resumenResenas = null;
      }

      void this.cargarMedallas();

    } catch (error) {
      console.error('Error al guardar el perfil:', error);
      this.errorPerfil =
        'No se han podido guardar los cambios. Revisa los datos e inténtalo de nuevo.';
    } finally {
      this.guardandoPerfil = false;
      this.cdr.detectChanges();
    }
  }

  cambiarPestana(pestana: 'perfil' | 'opiniones'): void {
    this.pestanaActiva = pestana;
  }

  obtenerPorcentajeEstrellas(estrellas: number): number {
    if (
      !this.resumenResenas ||
      this.resumenResenas.totalResenas === 0
    ) {
      return 0;
    }

    const cantidad =
      this.resumenResenas.desgloseEstrellas[estrellas] || 0;

    return (
      cantidad / this.resumenResenas.totalResenas
    ) * 100;
  }

  obtenerEstrellasMedias(): number {
    return Math.round(
      this.resumenResenas?.puntuacionMedia ?? 0
    );
  }
}