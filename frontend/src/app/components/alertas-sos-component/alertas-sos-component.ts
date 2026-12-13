import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { AlertasService } from '../../services/alertas';
import { AlertaSos } from '../../models/alertas/alerta-sos';
import { RescateSos } from '../../models/alertas/rescate-sos';

@Component({
  selector: 'app-alertas-sos-component',
  standalone: false,
  styleUrl: './alertas-sos-component.css',
  templateUrl: './alertas-sos-component.html',
})
export class AlertasSosComponent implements OnInit {

  public alertas: AlertaSos[] = [];
  public cargando = true;
  public error = '';
  public mensaje = '';
  public rescateEnCurso: string | null = null;

  constructor(
    private alertasService: AlertasService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarAlertas();
  }

  cargarAlertas(): void {
    this.cargando = true;
    this.error = '';
    this.cdr.detectChanges();

    this.alertasService.getAlertasActivas().subscribe({
      next: (datos) => {
        this.alertas = datos;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje
          || 'No se han podido cargar las alertas S.O.S.';
        this.cdr.detectChanges();
      }
    });
  }

  rescatarAlerta(alertaId: number, trayectoId: number): void {
    this.error = '';
    this.mensaje = '';
    this.rescateEnCurso = `${alertaId}-${trayectoId}`;
    this.cdr.detectChanges();

    this.alertasService.rescatarAlerta(alertaId, trayectoId).subscribe({
      next: (resultado: RescateSos) => {
        this.rescateEnCurso = null;
        this.mensaje = `¡Rescate confirmado! Se ha creado la reserva ${resultado.reservaId}.`;
        this.cargarAlertas();
      },
      error: (err) => {
        this.rescateEnCurso = null;
        this.error = err.error?.mensaje
          || 'No se ha podido completar el rescate. Actualiza las alertas e inténtalo de nuevo.';
        this.cdr.detectChanges();
      }
    });
  }
}