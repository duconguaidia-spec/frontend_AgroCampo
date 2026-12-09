import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AutenticacionService, RolUsuario } from '../../services/autenticacion';
import { NoticiasComponent } from './noticias';

describe('NoticiasComponent', () => {
  const ruta = '/api/v1/modulos/noticias';
  const noticia = {
    id: 5, categoria_id: 2, titulo: 'Noticia original', resumen: 'Una descripción', cuerpo: 'Texto original.',
    fuente: 'AgroCampo', imagen_url: '/imagen.jpg', publicada_en: '2026-12-04T14:30:00Z',
  };
  let fixture: ComponentFixture<NoticiasComponent>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NoticiasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NoticiasComponent);
    pagina = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/v1/modulos/categorias-noticias').flush({ data: [{ id: 2, nombre: 'Cultivos' }] });
    http.expectOne(ruta).flush({ data: [noticia] });
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  function iniciarSesion(rol: RolUsuario): void {
    TestBed.inject(AutenticacionService).iniciarSesion('prueba@example.invalid', 'prueba').subscribe();
    http.expectOne('/api/v1/cuenta/login').flush({ data: { id: 1, nombre: 'Cuenta de prueba', rol } });
    fixture.detectChanges();
  }

  function boton(texto: string): HTMLButtonElement | undefined {
    return [...pagina.querySelectorAll('button')].find((item) => item.textContent?.trim() === texto);
  }

  it('mantiene el enlace de lectura y reserva las acciones para el administrador', () => {
    iniciarSesion('veterinario');
    expect(pagina.querySelector('.news-card a')?.getAttribute('href')).toBe('/noticias/5');
    expect(boton('Editar')).toBeUndefined();
    expect(boton('Eliminar')).toBeUndefined();
  });

  it('precarga el formulario y conserva los datos que el administrador no cambia', async () => {
    iniciarSesion('administrador');
    boton('Editar')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const titulo = pagina.querySelector<HTMLInputElement>('input[name="titulo"]')!;
    const cuerpo = pagina.querySelector<HTMLTextAreaElement>('textarea[name="cuerpo"]')!;
    expect(titulo.value).toBe(noticia.titulo);
    expect(cuerpo.value).toBe(noticia.cuerpo);
    expect(pagina.querySelector<HTMLInputElement>('input[name="fecha"]')?.value).toBe('2026-12-04');
    expect(pagina.querySelector<HTMLImageElement>('.form-preview')?.getAttribute('src')).toBe(noticia.imagen_url);
    titulo.value = 'Noticia editada';
    titulo.dispatchEvent(new Event('input'));
    cuerpo.value = 'Texto actualizado.';
    cuerpo.dispatchEvent(new Event('input'));
    boton('Guardar cambios')!.click();

    const solicitud = http.expectOne({ method: 'PUT', url: `${ruta}/5` });
    expect(solicitud.request.body).toEqual({ titulo: 'Noticia editada', resumen: noticia.resumen, cuerpo: 'Texto actualizado.' });
    solicitud.flush({ data: { ...noticia, ...solicitud.request.body } });
    fixture.detectChanges();
    expect(pagina.querySelector('.news-card h3')?.textContent).toContain('Noticia editada');
    expect(pagina.querySelector('.news-form')).toBeNull();
  });

  it('elimina la noticia de ambos listados después de que el servidor confirma', () => {
    iniciarSesion('administrador');
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    boton('Eliminar')!.click();
    http.expectNone({ method: 'DELETE', url: `${ruta}/5` });
    expect(pagina.querySelector('.news-card')).not.toBeNull();

    confirmar.mockReturnValue(true);
    boton('Eliminar')!.click();
    const solicitud = http.expectOne({ method: 'DELETE', url: `${ruta}/5` });
    expect(pagina.querySelector('.news-card')).not.toBeNull();
    solicitud.flush({ data: null });
    fixture.detectChanges();
    expect(pagina.querySelector('.news-card')).toBeNull();
    expect(pagina.querySelector('.latest-panel li')).toBeNull();
  });
});
