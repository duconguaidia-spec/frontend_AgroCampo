import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NoticiasComponent } from './noticias';

describe('NoticiasComponent', () => {
  it('filtra el listado desde el buscador situado al inicio del panel', async () => {
    await TestBed.configureTestingModule({
      imports: [NoticiasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const fixture = TestBed.createComponent(NoticiasComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/modulos/categorias-noticias').flush({ data: [{ id: 1, nombre: 'Cultivos' }] });
    http.expectOne('/api/v1/modulos/noticias').flush({
      data: [{ id: 1, categoria_id: 1, titulo: 'Cosecha de cacao', resumen: 'Noticias de la cosecha', imagen_url: 'assets/cacao.jpg' }],
    });
    fixture.detectChanges();

    const vista: HTMLElement = fixture.nativeElement;
    const panel = vista.querySelector('.section-hero + .section-panel')!;
    const buscador = panel.querySelector<HTMLInputElement>('.section-panel-toolbar input[type="search"]')!;
    expect(panel.querySelector('.news-grid')?.textContent).toContain('Cosecha de cacao');
    expect(panel.querySelector('.news-card')?.getAttribute('href')).toBe('/noticias/1');
    expect(panel.querySelector('.news-card app-portada-publicacion img')?.getAttribute('src')).toBe('assets/cacao.jpg');
    buscador.value = 'ganado';
    buscador.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(panel.querySelector('.news-grid')).toBeNull();
    http.verify();
  });
});
