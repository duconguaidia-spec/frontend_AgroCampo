import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotificacionesSoporteComponent } from './notificaciones-soporte';

describe('NotificacionesSoporteComponent', () => {
  const url = '/api/v1/modulos/tickets';
  const ticket = {
    id: 42, usuario_id: 7, nombre: 'María Pérez', rol: 'veterinario', asunto: 'Queja',
    descripcion: 'Detalle del reporte', fecha_creacion: '2026-12-10T18:30:00Z',
  };

  beforeEach(() => TestBed.configureTestingModule({
    imports: [NotificacionesSoporteComponent],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  }));

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el reporte y permite consultar páginas anteriores con el cursor del servidor', () => {
    const fixture = TestBed.createComponent(NotificacionesSoporteComponent);
    const http = TestBed.inject(HttpTestingController);
    const vista: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url }).flush({ data: { tickets: [ticket], siguiente_antes_de: 42 } });
    fixture.detectChanges();

    const reporte = vista.querySelector('details')!;
    reporte.querySelector('summary')!.click();
    expect(reporte.open).toBe(true);
    expect(reporte.textContent).toContain('María Pérez · veterinario');
    expect(reporte.textContent).toContain('Detalle del reporte');
    expect(reporte.querySelector('time')?.textContent).toContain('10/12/2026, 13:30');

    vista.querySelector<HTMLButtonElement>('.inbox-navigation button')!.click();
    http.expectOne({ method: 'GET', url: `${url}?antes_de=42` }).flush({
      data: { tickets: [{ ...ticket, id: 41, nombre: '', rol: '', fecha_creacion: undefined }], siguiente_antes_de: null },
    });
    fixture.detectChanges();
    expect(vista.querySelector('details')?.textContent).toContain('Reporte #41');
    expect(vista.querySelector('details')?.textContent).toContain('Cuenta #7');
    expect(vista.querySelector('.inbox-navigation button')?.textContent).toContain('Volver a los recientes');
  });

  it('recibe reportes nuevos de forma automática y cancela la actualización al salir', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const fixture = TestBed.createComponent(NotificacionesSoporteComponent);
    const http = TestBed.inject(HttpTestingController);
    try {
      fixture.detectChanges();
      http.expectOne(url).flush({ data: { tickets: [], siguiente_antes_de: null } });
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Todavía no hay reportes');

      vi.advanceTimersByTime(20000);
      http.expectOne(url).flush({ data: { tickets: [ticket], siguiente_antes_de: null } });
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Reporte #42');
    } finally {
      fixture.destroy();
      vi.advanceTimersByTime(20000);
      vi.useRealTimers();
    }
    http.expectNone(url);
  });
});
