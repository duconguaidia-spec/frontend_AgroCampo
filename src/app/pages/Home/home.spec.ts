import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home';
describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/home').flush({
      Contadores: { Foros: 0, Noticias: 3, Veterinarias: 2 },
      Noticias: [],
    });
    http.expectOne('/api/v1/modulos/estadisticas-ganado').flush({
      data: {
        cotizaciones: [
          { subasta_id: 1, categoria_id: 1, precio: 7400 },
          { subasta_id: 1, categoria_id: 2, precio: 7600 },
          { subasta_id: 2, categoria_id: 1, precio: null },
          { subasta_id: 3, categoria_id: 1, precio: 8100 },
        ],
      },
    });
    http.expectOne('/api/v1/modulos/videos').flush({
      data: [
        { id: 1, activo: true },
        { id: 2, activo: true },
        { id: 3, activo: false },
      ],
    });
    http.verify();
    fixture.detectChanges();
  });

  it('muestra conteos separados de foros y noticias, incluido el cero', () => {
    const indicadores = (fixture.nativeElement as HTMLElement).querySelectorAll('.hero-indicadores .indicador');
    expect(indicadores).toHaveLength(5);
    expect(indicadores[0].querySelector(':scope > div > span')?.textContent).toBe('Foros');
    expect(indicadores[0].querySelector('strong')?.textContent).toBe('0');
    expect(indicadores[1].querySelector(':scope > div > span')?.textContent).toBe('Noticias');
    expect(indicadores[1].querySelector('strong')?.textContent).toBe('3');
  });

  it('enlaza todas las tarjetas de indicadores con sus secciones', () => {
    const enlaces = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('.hero-indicadores a');
    expect(Array.from(enlaces, (enlace) => [
      enlace.querySelector(':scope > div > span')?.textContent,
      enlace.getAttribute('href'),
    ])).toEqual([
      ['Foros', '/foro'],
      ['Noticias', '/noticias'],
      ['Videos educativos', '/videos-explicativos'],
      ['Veterinarias', '/veterinarias'],
      ['Ultimas Subastas', '/estadisticas'],
    ]);
  });

  it('cuenta Subastas con precios una vez por subasta', () => {
    const indicador = (fixture.nativeElement as HTMLElement).querySelector('.hero-indicadores a[href="/estadisticas"] strong');
    expect(indicador?.textContent).toBe('2');
  });

  it('cuenta solo los videos educativos activos', () => {
    const indicador = (fixture.nativeElement as HTMLElement).querySelector(
      '.hero-indicadores a[href="/videos-explicativos"] strong',
    );
    expect(indicador?.textContent).toBe('2');
  });

  it('debería crearse el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería mostrar la marca "AgroCampo" en el navbar', () => {
    const marca = fixture.debugElement.query(By.css('app-site-header .brand-text'));
    expect(marca.nativeElement.textContent).toContain('AgroCampo');
  });

  it('debería mostrar los enlaces del menú de navegación', () => {
    const links = fixture.debugElement.queryAll(By.css('app-site-header .main-navigation a'));
    expect(links.map((link) => link.nativeElement.textContent.trim())).toEqual([
      'Inicio', 'Estadísticas', 'Veterinarias', 'Noticias', 'Foro', 'Contenido',
    ]);
  });

  it('debería mostrar el título principal del hero', () => {
    const titulo = fixture.debugElement.query(By.css('.hero h1'));
    expect(titulo.nativeElement.textContent).toContain('Plataforma integral');
  });

  it('debería mostrar el título "Todo lo que necesitas..."', () => {
    const titulo = fixture.debugElement.query(By.css('.modulos h2'));
    expect(titulo.nativeElement.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Todo lo que necesitas para el sector agropecuario',
    );
  });

  it('debería renderizar las 4 tarjetas de características', () => {
    const cards = fixture.debugElement.queryAll(By.css('.modulo-card'));
    expect(cards.length).toBe(4);
  });

  it('debería mostrar el título de los perfiles de usuario', () => {
    const titulo = fixture.debugElement.query(By.css('.perfiles h2'));
    expect(titulo.nativeElement.textContent).toContain('Una plataforma para todos');
  });

  it('debería renderizar las 3 tarjetas de perfiles de usuario', () => {
    const cards = fixture.debugElement.queryAll(By.css('.perfil-card'));
    expect(cards.length).toBe(3);
  });

  it('debería mostrar el pie de página con AgroCampo', () => {
    const footer = fixture.debugElement.query(By.css('app-site-footer .footer-brand'));
    expect(footer.nativeElement.textContent).toContain('AgroCampo');
  });
});
