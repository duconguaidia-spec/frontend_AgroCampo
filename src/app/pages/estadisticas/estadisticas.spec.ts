import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EstadisticasComponent } from './estadisticas';

describe('EstadisticasComponent', () => {
  it('muestra los indicadores y la gráfica en el panel debajo del encabezado', async () => {
    await TestBed.configureTestingModule({
      imports: [EstadisticasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const fixture = TestBed.createComponent(EstadisticasComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/modulos/estadisticas-ganado').flush({
      data: { ultima_carga: null, revision: '', categorias: [], subastas: [], cotizaciones: [] },
    });
    fixture.detectChanges();

    const vista: HTMLElement = fixture.nativeElement;
    const panel = vista.querySelector('.section-hero + .section-panel');
    expect(panel?.querySelector('.metrics')).toBeTruthy();
    expect(panel?.querySelector('.chart-scroll')).toBeTruthy();
    http.verify();
  });
});
