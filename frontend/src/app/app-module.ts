import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { LoginComponent } from './components/login-component/login-component';
import { HomeComponent } from './components/home-component/home-component';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideToastService } from 'ngx-yet-another-toast-library';
import { authInterceptor } from './interceptors/auth.interceptor';
import { ServiceLogin } from './services/service.login';
import { AuthGuard } from './guards/auth-guard';
import { MenuComponent } from './components/menu-component/menu-component';
import { MiActividadComponent } from './components/mi-actividad-component/mi-actividad-component';
import { TrayectosComponent } from './components/trayectos-component/trayectos-component';
import { CrearEventoComponent } from './components/crear-evento-component/crear-evento-component';
import { PerfilComponent } from './components/perfil-component/perfil-component';
import { CrearTrayectosComponent } from './components/crear-trayectos-component/crear-trayectos-component';
import { TrayectoDetalleComponent } from './components/trayecto-detalle-component/trayecto-detalle-component';
import { ConfirmModalComponent } from './components/confirm-modal-component/confirm-modal-component';
@NgModule({
  declarations: [
    App,
    LoginComponent,
    HomeComponent,
    MenuComponent,
    MiActividadComponent,
    TrayectosComponent,
    CrearEventoComponent,
    PerfilComponent,
    CrearTrayectosComponent,
    TrayectoDetalleComponent,
    ConfirmModalComponent,
  ],
  imports: [BrowserModule, AppRoutingModule, ReactiveFormsModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideToastService({
      position: 'top-right',
      offsetY: '5rem',
      defaultOptions: {
        duration: 4000,
        progressBar: true,
      },
    }),
    ServiceLogin,
    AuthGuard,
  ],
  bootstrap: [App],
})
export class AppModule {}
