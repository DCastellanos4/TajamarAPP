import {
  Injectable
} from '@angular/core';

import {
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  MaybeAsync,
  GuardResult
} from '@angular/router';

@Injectable()
export class AuthGuard implements CanActivate {

  constructor(private router: Router) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): MaybeAsync<GuardResult> {

    const token = sessionStorage.getItem('Token');

    // Si no hay sesión, volvemos al login
    // conservando la dirección a la que quería entrar.
    if (!token) {
      return this.router.createUrlTree(
        ['/login'],
        {
          queryParams: {
            returnUrl: state.url
          }
        }
      );
    }

    const perfilCompletado =
      sessionStorage.getItem('PerfilCompletado') === 'true';

    // El perfil siempre debe poder abrirse para completarlo.
    if (state.url.startsWith('/perfil')) {
      return true;
    }

    // Si falta completar el perfil, dirigimos al usuario allí.
    if (!perfilCompletado) {
      return this.router.createUrlTree(['/perfil']);
    }

    return true;
  }
}