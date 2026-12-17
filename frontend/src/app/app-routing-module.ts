import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login-component/login-component';
import { HomeComponent } from './components/home-component/home-component';
import { MiActividadComponent } from './components/mi-actividad-component/mi-actividad-component';
import { AuthGuard } from './guards/auth-guard';
import { TrayectosComponent } from './components/trayectos-component/trayectos-component';
import { CrearEventoComponent } from './components/crear-evento-component/crear-evento-component';
import { PerfilComponent } from './components/perfil-component/perfil-component';
import { CrearUsuarioComponent } from './components/crear-usuario-component/crear-usuario-component';
import { CrearTrayectosComponent } from './components/crear-trayectos-component/crear-trayectos-component';
import { EventosComponent } from './components/eventos-component/eventos-component';
import { EventoDetalleComponent } from './components/evento-detalle-component/evento-detalle-component';
import { AlertasSosComponent } from './components/alertas-sos-component/alertas-sos-component';
import { RankingComponent } from './components/ranking-component/ranking-component';

import { PublicarComponent } from './components/publicar-component/publicar-component';
import { TrayectoDetalleComponent } from './components/trayecto-detalle-component/trayecto-detalle-component';

const routes: Routes = [
  { path: '', component: HomeComponent },

  { path: 'login', component: LoginComponent },
  { path: 'crear-usuario', component: CrearUsuarioComponent },

  { path: 'eventos', component: EventosComponent },
  { path: 'eventos/:id', component: EventoDetalleComponent },

  { path: 'trayectos', component: TrayectosComponent },

  {
    path: 'crear-trayecto',
    component: CrearTrayectosComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'trayectos/nuevo',
    component: CrearTrayectosComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'trayectos/:id/editar',
    component: CrearTrayectosComponent,
    canActivate: [AuthGuard]
  },
  { path: 'trayectos/:id', component: TrayectoDetalleComponent },
  {
    path: 'publicar',
    component: PublicarComponent,
    canActivate: [AuthGuard]
  },

  {
    path: 'mi-actividad',
    component: MiActividadComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'perfil',
    component: PerfilComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'crear-evento',
    component: CrearEventoComponent,
    canActivate: [AuthGuard]
  },

  { path: 'ranking', component: RankingComponent },

  {
    path: 'alertas-sos',
    component: AlertasSosComponent,
    canActivate: [AuthGuard]
  },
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
export class AppRoutingModule {}