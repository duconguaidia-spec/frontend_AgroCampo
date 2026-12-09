import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';

import { routes } from '../../app.routes';
import { AutenticacionService } from '../../services/autenticacion';

describe('Navegación desde Más información', () => {
  let router: Router;
  let http: HttpTestingController;
  const usuario = { id: 1, nombre: 'Cuenta', apellido: 'Prueba', correo: 'usuario@example.invalid', rol: 'usuario' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
    const autenticacion = TestBed.inject(AutenticacionService);
    vi.spyOn(autenticacion, 'verificarSesion').mockImplementation(() => of(autenticacion.autenticado()));
  });

  afterEach(() => http.verify());

  function esperarNavegacion(): Promise<NavigationEnd> {
    return firstValueFrom(router.events.pipe(filter((evento) => evento instanceof NavigationEnd)));
  }

  async function abrirModulo(harness: RouterTestingHarness, titulo: string): Promise<void> {
    const vista = harness.routeNativeElement!;
    const enlace = [...vista.querySelectorAll<HTMLAnchorElement>('a.modulo-card')].find(
      (elemento) => elemento.querySelector('h3')?.textContent?.trim() === titulo,
    );
    expect(enlace).toBeDefined();

    const navegacion = esperarNavegacion();
    enlace!.click();
    await navegacion;
    harness.detectChanges();
  }

  it('abre Más información desde la portada y muestra las opciones de visitante sin esperar la sesión', async () => {
    vi.mocked(TestBed.inject(AutenticacionService).verificarSesion).mockRestore();
    const harness = await RouterTestingHarness.create('/pagina-de-inicio');
    const vista = harness.routeNativeElement!;
    const boton = [...vista.querySelectorAll('button')].find(
      (elemento) => elemento.textContent?.trim() === 'Más información',
    );
    expect(boton).toBeDefined();

    const navegacion = esperarNavegacion();
    boton!.click();
    await navegacion;
    harness.detectChanges();

    expect(router.url).toBe('/mas-informacion');
    const pagina = harness.routeNativeElement!;
    expect(pagina.querySelectorAll('.modulo-card')).toHaveLength(6);
    expect(pagina.querySelector('header .account-trigger')).toBeNull();
    for (const selector of ['header .account-actions a', 'footer .footer-access a']) {
      const enlaces = [...pagina.querySelectorAll(selector)].map(
        (enlace) => [enlace.textContent?.trim(), enlace.getAttribute('href')],
      );
      expect(enlaces).toEqual([['Iniciar sesión', '/login'], ['Regístrate', '/register']]);
    }

    http.expectOne({ method: 'GET', url: '/api/v1/cuenta/sesion' }).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    harness.detectChanges();
    expect(pagina.querySelector('footer .footer-access')).not.toBeNull();
  });

  it('recupera una sesión activa al abrir Más información y muestra el menú de usuario', async () => {
    vi.mocked(TestBed.inject(AutenticacionService).verificarSesion).mockRestore();
    const harness = await RouterTestingHarness.create('/mas-informacion');
    http.expectOne({ method: 'GET', url: '/api/v1/cuenta/sesion' }).flush({ data: usuario });
    harness.detectChanges();

    const pagina = harness.routeNativeElement!;
    expect(pagina.querySelector('header .account-trigger')).not.toBeNull();
    expect(pagina.querySelector('header .account-actions')).toBeNull();
    expect(pagina.querySelector('footer .footer-access')).toBeNull();
  });

  it.each([
    ['Roles y usuarios', '/perfil'],
    ['Gestión Agropecuaria', '/estadisticas'],
    ['Veterinarias', '/veterinarias'],
    ['Contenido Educativo', '/foro'],
    ['Reportes y Análisis', '/estadisticas'],
    ['Soporte y Mantenimiento', '/ayuda-soporte'],
  ])('pide iniciar sesión para %s y guarda el destino', async (titulo, destino) => {
    const harness = await RouterTestingHarness.create('/mas-informacion');
    await abrirModulo(harness, titulo);

    const url = router.parseUrl(router.url);
    expect(url.root.children['primary'].segments.map((segmento) => segmento.path)).toEqual(['login']);
    expect(url.queryParamMap.get('retorno')).toBe(destino);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Inicio de sesión');
  });

  it('abre Gestión Agropecuaria después de iniciar sesión', async () => {
    const harness = await RouterTestingHarness.create('/mas-informacion');
    await abrirModulo(harness, 'Gestión Agropecuaria');

    const vista = harness.routeNativeElement!;
    for (const [selector, valor] of [
      ['#correo', 'usuario@example.invalid'],
      ['#contrasena', 'clave-de-prueba'],
    ]) {
      const campo = vista.querySelector<HTMLInputElement>(selector)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }

    const navegacion = esperarNavegacion();
    vista.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    http.expectOne({ method: 'POST', url: '/api/v1/cuenta/login' }).flush({ data: usuario });
    await navegacion;
    harness.detectChanges();

    expect(router.url).toBe('/estadisticas');
    http.expectOne('/api/v1/modulos/estadisticas-ganado').flush({
      data: { ultima_carga: null, revision: '', categorias: [], subastas: [], cotizaciones: [] },
    });
  });
});
