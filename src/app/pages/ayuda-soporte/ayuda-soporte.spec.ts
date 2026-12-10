import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AutenticacionService } from '../../services/autenticacion';

import { AyudaSoporteComponent } from './ayuda-soporte';

describe('AyudaSoporteComponent', () => {
  let fixture: ComponentFixture<AyudaSoporteComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AyudaSoporteComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AyudaSoporteComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function responderPreguntas(): void {
    http.expectOne('/api/v1/modulos/preguntas').flush({
      data: [
        { id: 1, pregunta: '¿Cómo veo mi perfil?', respuesta: 'Abre el menú de tu cuenta.', activo: true },
        { id: 2, pregunta: '¿Cómo veo los videos?', respuesta: 'Entra a contenido educativo.', activo: true },
        { id: 3, pregunta: 'Pregunta retirada', respuesta: 'Respuesta retirada.', activo: false },
      ],
    });
    fixture.detectChanges();
  }

  it('despliega y filtra las preguntas en una sección independiente de soporte', () => {
    responderPreguntas();
    const vista: HTMLElement = fixture.nativeElement;
    const preguntas = vista.querySelector<HTMLElement>('section[aria-labelledby="preguntas-frecuentes"]')!;
    const soporte = vista.querySelector<HTMLElement>('section[aria-labelledby="soporte"]')!;
    const tarjetas = preguntas.querySelectorAll<HTMLDetailsElement>('details');

    expect(tarjetas.length).toBeGreaterThan(2);
    expect(Array.from(tarjetas).every((tarjeta) => tarjeta.getAttribute('name') === 'preguntas-frecuentes')).toBe(true);
    expect(preguntas.textContent).toContain('¿Cómo recupero mi contraseña?');
    expect(preguntas.textContent).not.toContain('Pregunta retirada');
    expect(preguntas.querySelector('.faq-add')).toBeNull();
    tarjetas[0].querySelector('summary')!.click();
    expect(tarjetas[0].open).toBe(true);
    expect(tarjetas[0].querySelector('.faq-answer')?.textContent).toContain('Abre el menú de tu cuenta.');
    tarjetas[0].querySelector('summary')!.click();
    expect(tarjetas[0].open).toBe(false);
    expect(preguntas.querySelector('.incident')).toBeNull();
    expect(soporte.querySelector('.incident')).not.toBeNull();
    expect(soporte.querySelector('details')).toBeNull();

    const campo = preguntas.querySelector<HTMLInputElement>('input[type="search"]')!;
    campo.value = 'contenido educativo';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(preguntas.querySelectorAll('details')).toHaveLength(1);
    expect(preguntas.querySelector('summary')?.textContent).toContain('¿Cómo veo los videos?');
  });

  it('mantiene las preguntas de ayuda tras un error y permite recuperar las publicadas', () => {
    http.expectOne('/api/v1/modulos/preguntas').flush(null, { status: 502, statusText: 'Bad Gateway' });
    fixture.detectChanges();

    const vista: HTMLElement = fixture.nativeElement;
    expect(vista.querySelector('.faq-list')?.textContent).toContain('¿Cómo recupero mi contraseña?');
    expect(vista.querySelector('.faq-recovery [role="alert"]')?.textContent).toContain('No fue posible cargar');
    vista.querySelector<HTMLButtonElement>('.faq-recovery button')!.click();
    responderPreguntas();

    expect(vista.querySelector('.faq-recovery')).toBeNull();
    expect(vista.querySelector('.faq-list')?.textContent).toContain('¿Cómo veo mi perfil?');
  });

  it('permite al administrador publicar una pregunta y muestra la respuesta guardada', async () => {
    responderPreguntas();
    const autenticacion = TestBed.inject(AutenticacionService);
    autenticacion.iniciarSesion('prueba@example.invalid', 'prueba').subscribe();
    http.expectOne('/api/v1/cuenta/login').flush({
      data: { id: 1, nombre: 'Admin', apellido: 'Prueba', correo: 'prueba@example.invalid', rol: 'administrador' },
    });
    fixture.detectChanges();

    const vista: HTMLElement = fixture.nativeElement;
    vista.querySelector<HTMLButtonElement>('.faq-add')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const pregunta = '¿Dónde se guardan mis temas?';
    const respuesta = 'Consulta la sección de temas guardados en el perfil.';
    const titulo = vista.querySelector<HTMLInputElement>('.faq-form input')!;
    const detalle = vista.querySelector<HTMLTextAreaElement>('.faq-form textarea')!;
    titulo.value = ` ${pregunta} `;
    titulo.dispatchEvent(new Event('input'));
    detalle.value = respuesta;
    detalle.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    vista.querySelector<HTMLButtonElement>('.faq-form button')!.click();

    const solicitud = http.expectOne({ method: 'POST', url: '/api/v1/modulos/preguntas' });
    expect(solicitud.request.body).toEqual({ pregunta, respuesta });
    solicitud.flush({ data: { id: 40, pregunta, respuesta, activo: true } });
    fixture.detectChanges();

    expect(vista.querySelector('.faq-list details summary')?.textContent).toContain(pregunta);
    expect(vista.querySelector('.faq-list .faq-answer')?.textContent).toContain(respuesta);
    expect(vista.querySelector('.faq-form')).toBeNull();
  });

  it('exige un tipo de solicitud, muestra la indicación y guarda el reporte con su tipo', async () => {
    responderPreguntas();
    const vista: HTMLElement = fixture.nativeElement;
    vista.querySelector<HTMLButtonElement>('.incident button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const descripcion = 'En el foro, la publicación Trámites falsos promociona una estafa.';
    const campo = vista.querySelector<HTMLTextAreaElement>('textarea')!;
    campo.value = descripcion;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const boton = vista.querySelector<HTMLButtonElement>('.report-form button')!;
    expect(boton.disabled).toBe(true);
    const tipo = vista.querySelector<HTMLSelectElement>('.report-form select')!;
    expect(Array.from(tipo.options, (opcion) => opcion.text)).toEqual([
      'Selecciona una opción', 'Sugerencia', 'Queja', 'Reclamo', 'Felicitación o agradecimiento',
      'Solicitud de Información', 'Derecho de petición', 'Denuncia',
    ]);
    tipo.value = 'denuncia';
    tipo.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(vista.querySelector('.report-guidance')?.textContent).toContain('título o enlace');
    expect(boton.disabled).toBe(false);
    boton.click();

    const solicitud = http.expectOne({ method: 'POST', url: '/api/v1/modulos/tickets' });
    expect(solicitud.request.body).toEqual({ tipo: 'denuncia', descripcion });
    solicitud.flush({ data: null });
    fixture.detectChanges();
    expect(vista.querySelector('.success')).toBeNull();
    expect(vista.querySelector('.support-section [role="alert"]')?.textContent).toContain('no confirmó el número');

    const alternar = vista.querySelector<HTMLButtonElement>('.incident button')!;
    alternar.click();
    fixture.detectChanges();
    expect(vista.querySelector('.support-section [role="alert"]')).toBeNull();
    alternar.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(vista.querySelector<HTMLTextAreaElement>('.report-form textarea')?.value).toBe(descripcion);
    vista.querySelector<HTMLButtonElement>('.report-form button')!.click();
    const reenvio = http.expectOne({ method: 'POST', url: '/api/v1/modulos/tickets' });
    expect(reenvio.request.body).toEqual({ tipo: 'denuncia', descripcion });
    reenvio.flush({ data: { id: 42 } });
    fixture.detectChanges();
    expect(vista.querySelector('.success')?.textContent).toContain('reporte #42');
    expect(vista.querySelector('.success')?.textContent).toContain('disponible para el administrador');
  });
});
