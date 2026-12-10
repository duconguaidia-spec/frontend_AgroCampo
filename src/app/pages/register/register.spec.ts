import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { routes } from '../../app.routes';
import { documentosLegales } from '../../shared/documentos-legales';
import { RegisterComponent } from './register';

describe('Documentos y aceptaciones del registro', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('deja la portada sin enlaces legales y conserva los tres documentos en Más información', async () => {
    const harness = await RouterTestingHarness.create('/pagina-de-inicio');
    expect(harness.routeNativeElement!.querySelector('footer a')).toBeNull();

    await harness.navigateByUrl('/mas-informacion');
    TestBed.inject(HttpTestingController).expectOne('/api/v1/cuenta/sesion').flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    harness.detectChanges();
    const enlaces = [...harness.routeNativeElement!.querySelectorAll('footer app-enlaces-legales a')];
    expect(enlaces.map((enlace) => enlace.getAttribute('href'))).toEqual(
      Object.values(documentosLegales).map((documento) => '/' + documento.ruta),
    );

    for (const documento of Object.values(documentosLegales)) {
      await harness.navigateByUrl('/' + documento.ruta);
      expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toBe(documento.titulo);
    }
  });

  it('requiere ambas casillas y envía las versiones de los documentos aceptados', async () => {
    const harness = await RouterTestingHarness.create();
    const registro = await harness.navigateByUrl('/register', RegisterComponent);
    const vista = harness.routeNativeElement!;
    const http = TestBed.inject(HttpTestingController);
    const boton = vista.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const terminos = vista.querySelector<HTMLInputElement>('#acepta-terminos')!;
    const privacidad = vista.querySelector<HTMLInputElement>('#autoriza-datos')!;
    const enlaces = [...vista.querySelectorAll('.register-consents a')];
    expect(enlaces.map((enlace) => enlace.getAttribute('href'))).toEqual([
      '/terminos-y-condiciones', '/politica-de-privacidad',
    ]);
    expect(enlaces.every((enlace) => enlace.getAttribute('target') === '_blank')).toBe(true);

    registro.registerForm.patchValue({
      nombre: 'Cuenta',
      apellido: 'Prueba',
      tipoUsuario: 'Usuario General',
      correo: 'prueba@example.invalid',
      password: 'Clave#123',
      confirmarPassword: 'Clave#123',
    });
    harness.detectChanges();
    expect(terminos.checked).toBe(false);
    expect(privacidad.checked).toBe(false);
    expect(boton.disabled).toBe(true);

    terminos.click();
    harness.detectChanges();
    expect(boton.disabled).toBe(true);
    registro.registroUsuario();
    http.expectNone('/api/v1/cuenta/registro');

    privacidad.click();
    harness.detectChanges();
    expect(boton.disabled).toBe(false);
    const router = TestBed.inject(Router);
    const navegacion = firstValueFrom(router.events.pipe(filter((evento) => evento instanceof NavigationEnd)));
    boton.click();
    const correo = http.expectOne({ method: 'POST', url: '/api/v1/cuenta/codigo-registro' });
    expect(correo.request.body).toEqual({ correo: 'prueba@example.invalid' });
    http.expectNone('/api/v1/cuenta/registro');
    correo.flush({ message: 'Ingresa el código de verificación.' });
    registro.codigo.setValue('012345');
    harness.detectChanges();
    vista.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    const solicitud = http.expectOne({ method: 'POST', url: '/api/v1/cuenta/registro' });
    expect(solicitud.request.body.codigo).toBe('012345');
    expect(solicitud.request.body.aceptaciones).toEqual({
      terminos: true,
      privacidad: true,
      version_terminos: documentosLegales.terminos.version,
      version_privacidad: documentosLegales.privacidad.version,
    });
    solicitud.flush({ data: { id: 1 } }, { status: 201, statusText: 'Created' });
    await navegacion;
    expect(router.url).toBe('/login');
  });
});
