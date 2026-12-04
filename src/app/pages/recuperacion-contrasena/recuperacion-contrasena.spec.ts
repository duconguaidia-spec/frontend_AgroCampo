import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { routes } from '../../app.routes';
import { RestablecerContrasenaComponent } from '../restablecer-contrasena/restablecer-contrasena';

import { RecuperacionContrasenaComponent } from './recuperacion-contrasena';

describe('RecuperacionContrasenaComponent', () => {
  it('solicita un código y lo envía junto con el correo y la nueva contraseña', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    const harness = await RouterTestingHarness.create();
    const recuperacion = await harness.navigateByUrl('/recuperacion-contrasena', RecuperacionContrasenaComponent);
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const navegacion = firstValueFrom(router.events.pipe(filter((evento) => evento instanceof NavigationEnd)));
    recuperacion.formularioRecuperacion.controls.email.setValue('prueba@example.invalid');
    recuperacion.onSubmitEmail();
    const solicitar = http.expectOne({ method: 'POST', url: '/api/v1/cuenta/recuperar' });
    expect(solicitar.request.body).toEqual({ correo: 'prueba@example.invalid' });
    solicitar.flush({ success: true });
    await navegacion;

    const restablecer = harness.routeDebugElement!.componentInstance as RestablecerContrasenaComponent;
    expect(router.url).toBe('/restablecer-contrasena');
    expect(restablecer.formularioReset.controls.correo.value).toBe('prueba@example.invalid');
    restablecer.formularioReset.patchValue({
      codigo: '012345', nuevaContrasena: 'NuevaClave123', confirmarContrasena: 'NuevaClave123',
    });
    restablecer.onSubmitPassword();
    const guardar = http.expectOne({ method: 'POST', url: '/api/v1/cuenta/restablecer' });
    expect(guardar.request.body).toEqual({
      correo: 'prueba@example.invalid', codigo: '012345', contrasena: 'NuevaClave123',
    });
    guardar.flush({ success: true, message: 'Contraseña actualizada' });
    expect(restablecer.mensajeExito()).toBe('Contraseña actualizada');
    http.verify();
  });
});
