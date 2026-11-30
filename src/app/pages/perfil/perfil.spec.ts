import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PerfilComponent } from './perfil';

describe('PerfilComponent', () => {
  let fixture: ComponentFixture<PerfilComponent>;
  let http: HttpTestingController;
  let vista: HTMLElement;
  const rutaPerfil = '/api/v1/cuenta/perfil';
  const perfil = {
    id: 1,
    nombre: 'Angel',
    apellido: 'Ducon',
    correo: 'angel@example.com',
    rol: 'administrador',
    telefono: '3001234567',
    ubicacion: 'Yopal, Casanare',
    foto: '/avatar.jpg',
    intereses: ['Maíz'],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PerfilComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PerfilComponent);
    vista = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url: rutaPerfil }).flush({ success: true, data: perfil });
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  async function abrirEdicion(): Promise<void> {
    vista.querySelector<HTMLButtonElement>('.profile-summary .profile-action')!.click();
    await fixture.whenStable();
  }

  function cambiarCampo(nombre: string, valor: string): void {
    const campo = vista.querySelector<HTMLInputElement>(`input[name="${nombre}"]`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  function pulsarGuardar(): void {
    vista.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
  }

  it('muestra la tarjeta al entrar y vuelve a ella con los datos guardados', async () => {
    expect(vista.querySelector('.profile-form')).toBeNull();
    expect(vista.querySelector('.location')?.textContent).toContain('Yopal, Casanare');
    expect(vista.querySelector('.summary-note + .profile-action')?.textContent).toContain('Actualizar información');

    await abrirEdicion();
    expect(vista.querySelector('.profile-summary')).toBeNull();
    expect(vista.querySelector<HTMLInputElement>('input[name="nombre"]')?.value).toBe('Angel');
    cambiarCampo('nombre', 'Angel Santiago');
    cambiarCampo('ubicacion', 'Aguazul, Casanare');
    vista.querySelector<HTMLButtonElement>('.interests button:nth-child(2)')!.click();
    pulsarGuardar();

    const solicitud = http.expectOne({ method: 'PUT', url: rutaPerfil });
    expect(solicitud.request.body).toMatchObject({
      nombre: 'Angel Santiago', ubicacion: 'Aguazul, Casanare', intereses: ['Maíz', 'Trigo'],
    });
    expect(vista.querySelector('.profile-form')).not.toBeNull();
    solicitud.flush({ success: true });
    await fixture.whenStable();

    expect(vista.querySelector('.profile-form')).toBeNull();
    expect(vista.querySelector('.profile-summary h1')?.textContent).toContain('Angel Santiago');
    expect(vista.querySelector('.location')?.textContent).toContain('Aguazul, Casanare');
    expect(vista.querySelector('.profile-summary [role="status"]')?.textContent).toContain('Cambios guardados');
  });

  it('mantiene el formulario y los cambios cuando falla el guardado', async () => {
    await abrirEdicion();
    cambiarCampo('nombre', 'Angel Santiago');
    pulsarGuardar();
    http.expectOne({ method: 'PUT', url: rutaPerfil }).flush(
      { message: 'No fue posible guardar' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    await fixture.whenStable();

    expect(vista.querySelector('.profile-summary')).toBeNull();
    expect(vista.querySelector('[role="alert"]')?.textContent).toContain('No fue posible guardar');
    expect(vista.querySelector<HTMLInputElement>('input[name="nombre"]')?.value).toBe('Angel Santiago');

    pulsarGuardar();
    http.expectOne({ method: 'PUT', url: rutaPerfil }).flush({ success: true });
    await fixture.whenStable();
    expect(vista.querySelector('.profile-summary h1')?.textContent).toContain('Angel Santiago');
  });

  it('descarta los cambios al cancelar', async () => {
    await abrirEdicion();
    cambiarCampo('nombre', 'Nombre temporal');
    vista.querySelector<HTMLButtonElement>('.profile-action.secondary')!.click();
    await fixture.whenStable();
    expect(vista.querySelector('.profile-summary h1')?.textContent).toBe('AngelDucon');

    await abrirEdicion();
    expect(vista.querySelector<HTMLInputElement>('input[name="nombre"]')?.value).toBe('Angel');
  });

  it('guarda la foto desde la tarjeta sin abrir el formulario', async () => {
    const input = vista.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [new File(['foto'], 'foto.png', { type: 'image/png' })] });
    input.dispatchEvent(new Event('change'));
    http.expectOne({ method: 'POST', url: '/api/v1/imagenes' }).flush({
      success: true, data: { url: '/avatar-nuevo.png' },
    });

    const solicitud = http.expectOne({ method: 'PUT', url: rutaPerfil });
    expect(solicitud.request.body.foto).toBe('/avatar-nuevo.png');
    expect(vista.querySelector('.portrait-img')?.getAttribute('src')).toBe('/avatar.jpg');
    solicitud.flush({ success: true });
    await fixture.whenStable();

    expect(vista.querySelector('.profile-form')).toBeNull();
    expect(vista.querySelector('.portrait-img')?.getAttribute('src')).toBe('/avatar-nuevo.png');
  });
});
