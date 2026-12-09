import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { VeterinariasComponent } from './veterinarias';

describe('VeterinariasComponent', () => {
  let component: VeterinariasComponent;
  let fixture: ComponentFixture<VeterinariasComponent>;
  const selectorScriptMapa = 'script[src^="https://maps.googleapis.com/maps/api/js"]';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VeterinariasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    window.AGROCAMPO_GOOGLE_MAPS_API_KEY = 'clave-de-prueba';
    fixture = TestBed.createComponent(VeterinariasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/v1/veterinarias').flush({ success: true, data: [] });
    await fixture.whenStable();
  });

  afterEach(() => {
    delete window.AGROCAMPO_GOOGLE_MAPS_API_KEY;
    document.head.querySelector(selectorScriptMapa)?.remove();
    TestBed.inject(HttpTestingController).verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('solo solicita el mapa a Google después de una elección explícita', async () => {
    const vista: HTMLElement = fixture.nativeElement;
    const boton = vista.querySelector<HTMLButtonElement>('.map-fallback button')!;
    expect(boton.textContent?.trim()).toBe('Cargar mapa de Google');
    expect(document.head.querySelector(selectorScriptMapa)).toBeNull();
    expect(vista.querySelector('.directory-heading h2')?.textContent).toBe('Veterinarias registradas');

    boton.click();
    fixture.detectChanges();
    const script = document.head.querySelector(selectorScriptMapa);
    expect(script).not.toBeNull();
    expect(boton.disabled).toBe(true);

    script!.dispatchEvent(new Event('error'));
    await Promise.resolve();
    fixture.detectChanges();
    expect(document.head.querySelector(selectorScriptMapa)).toBeNull();
    expect(vista.querySelector('.map-fallback [role="alert"]')?.textContent).toContain('No se pudo cargar');
    expect(boton.disabled).toBe(false);
  });
});
