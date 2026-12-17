import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ServiceLogin } from './services/service.login';
import { AuthGuard } from './guards/auth-guard';
import { authInterceptor } from './interceptors/auth.interceptor';
import { LoginComponent } from './components/login-component/login-component';
import { HomeComponent } from './components/home-component/home-component';
import { MenuComponent } from './components/menu-component/menu-component';
import { MiActividadComponent } from './components/mi-actividad-component/mi-actividad-component';
import { TrayectosComponent } from './components/trayectos-component/trayectos-component';
import { CrearEventoComponent } from './components/crear-evento-component/crear-evento-component';
import { PerfilComponent } from './components/perfil-component/perfil-component';
import { CrearTrayectosComponent } from './components/crear-trayectos-component/crear-trayectos-component';
import { CrearUsuarioComponent } from './components/crear-usuario-component/crear-usuario-component';
import { EventosComponent } from './components/eventos-component/eventos-component';
import { EventoDetalleComponent } from './components/evento-detalle-component/evento-detalle-component';
import { AlertaSosModal } from './components/alerta-sos-modal/alerta-sos-modal';
import { AlertasSosComponent } from './components/alertas-sos-component/alertas-sos-component';
import { RankingComponent } from './components/ranking-component/ranking-component';
import { ToastContainerComponent } from './components/toast-container-component/toast-container-component';

import { ConfirmModalComponent } from './components/confirm-modal-component/confirm-modal-component';
import { CosteBizumComponent } from './components/coste-bizum-component/coste-bizum-component';
import { EventoSelectorComponent } from './components/evento-selector-component/evento-selector-component';
import { PublicarComponent } from './components/publicar-component/publicar-component';
import { TrayectoDetalleComponent } from './components/trayecto-detalle-component/trayecto-detalle-component';

@NgModule({
  declarations: [
    App,
    ConfirmModalComponent,
    CosteBizumComponent,
    EventoSelectorComponent,
    PublicarComponent,
    TrayectoDetalleComponent,
    LoginComponent,
    HomeComponent,
    MenuComponent,
    MiActividadComponent,
    TrayectosComponent,
    CrearEventoComponent,
    PerfilComponent,
    CrearTrayectosComponent,
    CrearUsuarioComponent,
    EventosComponent,
    EventoDetalleComponent,
    AlertaSosModal,
    AlertasSosComponent,
    RankingComponent,
    ToastContainerComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    ServiceLogin,
    AuthGuard,
  ],
  bootstrap: [App],
})
export class AppModule {}