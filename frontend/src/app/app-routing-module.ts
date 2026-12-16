import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login-component/login-component';
import { HomeComponent } from './components/home-component/home-component';
import { MiActividadComponent } from './components/mi-actividad-component/mi-actividad-component';
import { AuthGuard } from './guards/auth-guard';
import { TrayectosComponent } from './components/trayectos-component/trayectos-component';
import { CrearEventoComponent } from './components/crear-evento-component/crear-evento-component';
import { PerfilComponent } from './components/perfil-component/perfil-component';
import { CrearTrayectosComponent } from './components/crear-trayectos-component/crear-trayectos-component';
import { TrayectoDetalleComponent } from './components/trayecto-detalle-component/trayecto-detalle-component';
import { RankingComponent } from './components/ranking-component/ranking-component';
import { AlertasSosComponent } from './components/alertas-sos-component/alertas-sos-component';
import { PublicarComponent } from './components/publicar-component/publicar-component';
import { EventosComponent } from './components/eventos-component/eventos-component';
import { EventoDetalleComponent } from './components/evento-detalle-component/evento-detalle-component';

const routes: Routes = [
  { path: '', component: EventosComponent },
  { path: 'eventos', component: EventosComponent },
  { path: 'eventos/:id', component: EventoDetalleComponent },
  {path: "login", component: LoginComponent},
  { path: 'trayectos', component: TrayectosComponent },
  {
    path: 'trayectos/nuevo',
    component: CrearTrayectosComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'trayectos/:id/editar',
    component: CrearTrayectosComponent,
    canActivate: [AuthGuard],
  },
  { path: 'trayectos/:id', component: TrayectoDetalleComponent },
  {
    path: 'mi-actividad',
    component: MiActividadComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'perfil',
    component: PerfilComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'crear-evento',
    component: CrearEventoComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'publicar',
    component: PublicarComponent,
    canActivate: [AuthGuard],
  },
  { path: 'ranking', component: RankingComponent },
  {
    path: 'alertas',
    component: AlertasSosComponent,
    canActivate: [AuthGuard]
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
