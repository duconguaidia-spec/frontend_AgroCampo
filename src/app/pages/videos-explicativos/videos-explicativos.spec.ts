import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AutenticacionService } from '../../services/autenticacion';
import { VideosExplicativosComponent } from './videos-explicativos';

describe('VideosExplicativosComponent', () => {
  let fixture: ComponentFixture<VideosExplicativosComponent>;
  let http: HttpTestingController;
  let vista: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VideosExplicativosComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(VideosExplicativosComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    vista = fixture.nativeElement;
    http.expectOne('/api/v1/modulos/categorias-contenido').flush({
      data: [{ id: 1, nombre: 'Cultivos', tipo: 'video', activo: true }],
    });
  });

  afterEach(() => http.verify());

  function boton(etiqueta: string): HTMLButtonElement {
    return vista.querySelector<HTMLButtonElement>(`button[aria-label="${etiqueta}"]`)!;
  }

  function prepararVisor(): HTMLDialogElement {
    const visor = vista.querySelector('dialog')!;
    // El DOM de pruebas no implementa el ciclo de vida del diálogo modal.
    visor.showModal = () => { visor.open = true; };
    visor.close = () => { visor.open = false; visor.dispatchEvent(new Event('close')); };
    return visor;
  }

  it('muestra la portada guardada, luego la miniatura de YouTube y una portada local si ambas fallan', () => {
    http.expectOne('/api/v1/modulos/videos').flush({
      data: [
        { id: 1, titulo: 'Preparación del suelo', url_video: 'https://youtu.be/AbCdEf12345', activo: true },
        { id: 2, titulo: 'Riego', url_video: 'https://www.youtube.com/shorts/AbCdEf12345', activo: true },
        { id: 3, titulo: 'Semillas', url_video: 'https://www.youtube.com/watch?v=AbCdEf12345', imagen_url: 'assets/semillas.jpg', activo: true },
        { id: 4, titulo: 'Cosecha', url_video: 'https://youtube.com.example.invalid/watch?v=AbCdEf12345', activo: true },
      ],
    });
    fixture.detectChanges();

    const portada = (titulo: string) => boton(`Ver video: ${titulo}`).querySelector('img')!;
    const miniatura = 'https://i.ytimg.com/vi/AbCdEf12345/hqdefault.jpg';
    const alternativa = 'assets/images/campo_verde.jpg';
    expect(vista.querySelectorAll('.video-card')).toHaveLength(4);
    expect(portada('Preparación del suelo').getAttribute('src')).toBe(miniatura);
    expect(portada('Riego').getAttribute('src')).toBe(miniatura);
    expect(portada('Semillas').getAttribute('src')).toBe('assets/semillas.jpg');
    expect(portada('Cosecha').getAttribute('src')).toBe(alternativa);
    portada('Semillas').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(portada('Semillas').getAttribute('src')).toBe(miniatura);
    portada('Semillas').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(portada('Semillas').getAttribute('src')).toBe(alternativa);
  });

  it('muestra únicamente el listado de videos en Contenido', () => {
    http.expectOne('/api/v1/modulos/videos').flush({ data: [] });
    fixture.detectChanges();
    expect(vista.querySelector('#titulo-videos')).toBeTruthy();
    expect(vista.querySelector('#titulo-noticias')).toBeNull();
    expect(vista.querySelector('[aria-label="Tipo de contenido"]')).toBeNull();
    http.expectNone('/api/v1/modulos/noticias');
  });

  it('abre los videos compatibles en el visor y conserva el enlace original para otros sitios', () => {
    http.expectOne('/api/v1/modulos/videos').flush({
      data: [
        { id: 1, titulo: 'Suelo', url_video: 'https://youtu.be/AbCdEf12345', activo: true },
        { id: 2, titulo: 'Riego', url_video: 'https://media.example.invalid/riego.mp4', activo: true },
        { id: 3, titulo: 'Cosecha', url_video: 'https://youtube.com.example.invalid/watch?v=AbCdEf12345', activo: true },
      ],
    });
    fixture.detectChanges();

    const visor = prepararVisor();
    boton('Ver video: Suelo').click();
    fixture.detectChanges();
    expect(visor.open).toBe(true);
    expect(visor.querySelector('iframe')?.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/AbCdEf12345');
    visor.close();
    fixture.detectChanges();
    expect(visor.querySelector('iframe')).toBeNull();

    boton('Ver video: Riego').click();
    fixture.detectChanges();
    expect(visor.querySelector('video')?.getAttribute('src')).toBe('https://media.example.invalid/riego.mp4');
    visor.close();
    fixture.detectChanges();

    boton('Ver video: Cosecha').click();
    fixture.detectChanges();
    expect(visor.querySelector('iframe')).toBeNull();
    expect(visor.querySelector('.original-link')?.getAttribute('href')).toBe('https://youtube.com.example.invalid/watch?v=AbCdEf12345');
  });

  it('muestra el video recién publicado aunque se estuviera filtrando el listado', async () => {
    http.expectOne('/api/v1/modulos/videos').flush({ data: [] });
    TestBed.inject(AutenticacionService).iniciarSesion('prueba@example.invalid', 'prueba').subscribe();
    http.expectOne('/api/v1/cuenta/login').flush({ data: { id: 1, nombre: 'Admin', rol: 'administrador' } });
    fixture.detectChanges();

    const buscador = vista.querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'otro resultado';
    buscador.dispatchEvent(new Event('input'));
    vista.querySelector<HTMLButtonElement>('.section-panel-action')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const formulario = vista.querySelector('form.video-form')!;
    const datos = { titulo: 'Video recién publicado', descripcion: 'Guía práctica', enlace: 'https://youtu.be/AbCdEf12345' };
    for (const [nombre, valor] of Object.entries(datos)) {
      const campo = formulario.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${nombre}"]`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }
    formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    vista.querySelector<HTMLButtonElement>('.confirmation-card .submit-video')!.click();
    const publicar = http.expectOne({ method: 'POST', url: '/api/v1/modulos/videos' });
    expect(publicar.request.body).toEqual({ titulo: datos.titulo, descripcion: datos.descripcion, url_video: datos.enlace, categoria_id: 1 });
    publicar.flush({ data: { id: 8, ...publicar.request.body, activo: true } });
    fixture.detectChanges();
    expect(buscador.value).toBe('');
    expect(boton('Ver video: Video recién publicado')).toBeTruthy();
  });
});
