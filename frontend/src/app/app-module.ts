import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { LoginComponent } from './components/login-component/login-component';
import { HomeComponent } from './components/home-component/home-component';
import { provideHttpClient } from '@angular/common/http';
import { ServiceLogin } from './services/service.login';
import { AuthGuard } from './guards/auth-guard';
import { MenuComponent } from './components/menu-component/menu-component';
import { MiActividadComponent } from './components/mi-actividad-component/mi-actividad-component';
import { TrayectosComponent } from './components/trayectos-component/trayectos-component';
import { CrearEventoComponent } from './components/crear-evento-component/crear-evento-component';
import { PerfilComponent } from './components/perfil-component/perfil-component';
import { CrearTrayectosComponent } from './components/crear-trayectos-component/crear-trayectos-component';
import { CrearUsuarioComponent } from './components/crear-usuario-component/crear-usuario-component';
import { EventosComponent } from './components/eventos-component/eventos-component';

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
    CrearUsuarioComponent,
    EventosComponent,
  ],
  imports: [BrowserModule, AppRoutingModule],
  providers: [provideBrowserGlobalErrorListeners(), provideHttpClient(), ServiceLogin, AuthGuard],
  bootstrap: [App],
})
export class AppModule {}
