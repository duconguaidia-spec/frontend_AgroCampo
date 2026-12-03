import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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
    http.expectOne('/api/v1/modulos/preguntas').flush({ data: [] });
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('permite reportar contenido y muestra el número de ticket recibido', async () => {
    const vista: HTMLElement = fixture.nativeElement;
    expect(vista.querySelector('.incident h3')?.textContent).toContain('contenido inapropiado');
    vista.querySelector<HTMLButtonElement>('.incident button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const descripcion = 'En el foro, la publicación Trámites falsos promociona una estafa.';
    const campo = vista.querySelector<HTMLTextAreaElement>('textarea')!;
    campo.value = descripcion;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    vista.querySelector<HTMLButtonElement>('.report-form button')!.click();

    const solicitud = http.expectOne({ method: 'POST', url: '/api/v1/modulos/tickets' });
    expect(solicitud.request.body).toEqual({ descripcion });
    solicitud.flush({ data: { id: 42 } });
    fixture.detectChanges();
    expect(vista.querySelector('.success')?.textContent).toContain('reporte #42');
  });
});
