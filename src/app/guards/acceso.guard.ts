import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AutenticacionService, RolUsuario } from '../services/autenticacion';
import { map } from 'rxjs';

function verificarAcceso(ruta: ActivatedRouteSnapshot, retorno?: string) {
  const autenticacion = inject(AutenticacionService);
  const router = inject(Router);
  const roles = ruta.data?.['roles'] as RolUsuario[] | undefined;
  const destinoSinPermiso = ruta.data?.['destinoSinPermiso'] as string | undefined;

  return autenticacion.verificarSesion().pipe(map((autenticado) => {
    if (!autenticado) {
      return router.createUrlTree(['/login'], retorno ? { queryParams: { retorno } } : undefined);
    }
    return !roles || autenticacion.tieneRol(roles) ? true : router.createUrlTree([destinoSinPermiso ?? '/inicio']);
  }));
}

export const accesoGuard: CanActivateFn = (ruta, estado) => verificarAcceso(ruta, estado.url);
export const rolGuard: CanActivateFn = (ruta) => verificarAcceso(ruta);
