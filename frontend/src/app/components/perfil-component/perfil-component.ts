import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ServiceAuth } from '../../services/service.auth';
import { ServicePerfil } from '../../services/perfil';
import { ValoracionesService } from '../../services/valoraciones';
import { UsuarioSesion } from '../../models/usuarioSession';
import { PerfilApp, PerfilMeResponse } from '../../models/perfil';
import { ResumenResenasConductor } from '../../models/resumen-resenas';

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

  public readonly estrellas = [5, 4, 3, 2, 1];

  constructor(
    private authService: ServiceAuth,
    private perfilService: ServicePerfil,
    private valoracionesService: ValoracionesService,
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

    } catch (error) {
      console.error('Error al cargar el perfil:', error);
      this.errorPerfil =
        'No se ha podido cargar tu perfil. Inténtalo de nuevo.';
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

      this.authService.perfilCompletado.set(true);

      this.editandoPerfil = false;
      this.mensajePerfil = '¡Tu perfil se ha guardado correctamente!';

      if (perfilGuardado.esConductor && this.usuario) {
        this.cargarOpiniones(this.usuario.idUsuario);
      } else {
        this.resumenResenas = null;
      }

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

    return (cantidad / this.resumenResenas.totalResenas) * 100;
  }

  obtenerEstrellasMedias(): number {
    return Math.round(
      this.resumenResenas?.puntuacionMedia ?? 0
    );
  }
}