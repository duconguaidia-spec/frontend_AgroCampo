import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AgregarVeterinariaComponent } from './veterinaria_registrar';

describe('Registro de veterinarias', () => {
  const url = '/api/v1/veterinarias';
  let fixture: ComponentFixture<AgregarVeterinariaComponent>;
  let vista: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AgregarVeterinariaComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(AgregarVeterinariaComponent);
    vista = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();

    escribir('[name="nombre"]', 'Clínica del Llano');
    escribir('[name="ubicacion"]', 'Carrera 12');
    escribir('[name="ciudad"]', 'Yopal');
    escribir('[name="telefono"]', '3001234567');
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function escribir(selector: string, texto: string): void {
    const campo = vista.querySelector<HTMLInputElement>(selector)!;
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
  }

  function guardar(): HTMLButtonElement {
    return vista.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  }

  async function agregarHorario(): Promise<void> {
    vista.querySelector<HTMLButtonElement>('.schedule > button')!.click();
    await fixture.whenStable();
  }

  it('envía los horarios seleccionados y muestra la confirmación al terminar el guardado', async () => {
    await agregarHorario();
    const dias = vista.querySelectorAll<HTMLInputElement>('.schedule-days input');
    dias[0].click();
    dias[2].click();
    escribir('.schedule input[type="time"]:first-of-type', '08:00');
    escribir('.schedule .field:nth-child(2) input', '12:00');

    await agregarHorario();
    vista.querySelectorAll<HTMLInputElement>('.schedule-days input')[11].click();
    escribir('.schedule-block:nth-of-type(2) .field:first-child input', '22:00');
    escribir('.schedule-block:nth-of-type(2) .field:nth-child(2) input', '06:00');

    guardar().click();
    await fixture.whenStable();
    expect(guardar().textContent).toContain('Guardando');
    expect(guardar().disabled).toBe(true);
    guardar().click();

    const peticion = http.expectOne(url);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body.horario_atencion).toBe('Lunes, Miércoles · 08:00–12:00\nViernes · 22:00–06:00 (día siguiente)');
    peticion.flush({ success: true, data: { veterinaria: { id: 7, ...peticion.request.body }, productos: [] } });

    await fixture.whenStable();
    expect(guardar().textContent).toContain('Guardar veterinaria');
    expect(vista.querySelector('[role="dialog"]')?.textContent).toContain('Clínica del Llano');
  });

  it('rechaza un horario incompleto y permite guardar sin horario', async () => {
    await agregarHorario();
    guardar().click();
    await fixture.whenStable();
    expect(vista.querySelector('[role="alert"]')?.textContent).toContain('elige al menos un día');
    http.expectNone(url);

    vista.querySelector<HTMLButtonElement>('.schedule-block button')!.click();
    await fixture.whenStable();
    guardar().click();

    const peticion = http.expectOne(url);
    expect(peticion.request.body.horario_atencion).toBe('');
    peticion.flush({ message: 'No fue posible crear la veterinaria' }, { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();

    expect(vista.querySelector('[role="alert"]')?.textContent).toContain('No fue posible crear');
    expect(guardar().disabled).toBe(false);
    expect(vista.querySelector<HTMLInputElement>('[name="nombre"]')?.value).toBe('Clínica del Llano');
  });

  it('enlaza al registro existente si el servidor confirma que quedó guardado parcialmente', async () => {
    guardar().click();
    http.expectOne(url).flush({
      message: 'La veterinaria se creó, pero falló la creación de uno de sus productos',
      data: { veterinaria: { id: 7 } },
    }, { status: 502, statusText: 'Bad Gateway' });

    await fixture.whenStable();
    expect(vista.querySelector('[role="alert"]')?.textContent).toContain('falló la creación');
    expect(vista.querySelector('.actions-bottom-row a')?.getAttribute('href')).toBe('/veterinarias/7');
    expect(guardar()).toBeNull();
  });
});
