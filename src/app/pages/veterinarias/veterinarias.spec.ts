import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { VeterinariasComponent } from './veterinarias';

describe('VeterinariasComponent', () => {
  let component: VeterinariasComponent;
  let fixture: ComponentFixture<VeterinariasComponent>;
  const selectorScriptMapa = 'script[src^="https://maps.googleapis.com/maps/api/js"]';
  const solicitarUbicacion = vi.fn<Geolocation['getCurrentPosition']>();
  const geolocalizacionOriginal = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VeterinariasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    solicitarUbicacion.mockReset();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true, value: { getCurrentPosition: solicitarUbicacion },
    });
    window.AGROCAMPO_GOOGLE_MAPS_API_KEY = 'clave-de-prueba';
    fixture = TestBed.createComponent(VeterinariasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    if (geolocalizacionOriginal) Object.defineProperty(navigator, 'geolocation', geolocalizacionOriginal);
    else Reflect.deleteProperty(navigator, 'geolocation');
    delete window.AGROCAMPO_GOOGLE_MAPS_API_KEY;
    delete window.google;
    document.head.querySelector(selectorScriptMapa)?.remove();
    TestBed.inject(HttpTestingController).verify();
  });

  it('should create', () => {
    TestBed.inject(HttpTestingController).expectOne('/api/v1/veterinarias').flush({ success: true, data: [] });
    expect(component).toBeTruthy();
  });

  it('solo solicita el mapa a Google después de una elección explícita', async () => {
    TestBed.inject(HttpTestingController).expectOne('/api/v1/veterinarias').flush({ success: true, data: [] });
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

  it('encuadra las veterinarias y, con permiso, muestra las más cercanas a la ubicación', async () => {
    const posiciones: { lat: number; lng: number }[] = [];
    const mapa = { fitBounds: vi.fn(), setCenter: vi.fn(), setZoom: vi.fn() };
    const ventana = { close: vi.fn(), setContent: vi.fn(), open: vi.fn() };
    const evento = { remove: vi.fn() };
    const setMap = vi.fn();
    const seleccionar = vi.fn();
    window.google = { maps: {
      SymbolPath: { CIRCLE: 0 },
      Map: class { constructor() { return mapa; } },
      InfoWindow: class { constructor() { return ventana; } },
      Marker: class {
        constructor(opciones: { position: { lat: number; lng: number } }) {
          posiciones.push(opciones.position);
        }
        setMap = setMap;
        addListener = seleccionar.mockReturnValue(evento);
      },
      LatLngBounds: class {
        puntos: typeof posiciones = [];
        extend(punto: (typeof posiciones)[number]) { this.puntos.push(punto); }
        isEmpty() { return this.puntos.length === 0; }
        getNorthEast() { return { equals: () => this.puntos.length === 1 }; }
        getSouthWest() { return this.puntos[0]; }
        getCenter() { return this.puntos[0]; }
      },
    } };

    const vista: HTMLElement = fixture.nativeElement;
    vista.querySelector<HTMLButtonElement>('.map-fallback button')!.click();
    await fixture.whenStable();
    const datos = { ciudad: 'Yopal', direccion: 'Calle 1', telefono: '123' };
    TestBed.inject(HttpTestingController).expectOne('/api/v1/veterinarias').flush({ success: true, data: [
      { ...datos, id: 1, nombre: 'Clínica Uno', latitud: 5.34, longitud: -72.39 },
      { ...datos, id: 2, nombre: 'Clínica Dos', latitud: 5.24, longitud: -72.32 },
      { ...datos, id: 3, nombre: 'Clínica sin coordenadas' },
    ] });
    await fixture.whenStable();

    expect(posiciones).toEqual([{ lat: 5.34, lng: -72.39 }, { lat: 5.24, lng: -72.32 }]);
    expect(mapa.fitBounds).toHaveBeenCalledWith(expect.objectContaining({ puntos: posiciones }), 52);
    expect(vista.querySelector('.map-status')?.textContent).toContain('2 de 3');
    seleccionar.mock.calls[0][1]();
    expect(ventana.setContent.mock.calls[0][0].textContent).toContain('Clínica Uno');
    expect(ventana.open).toHaveBeenCalledOnce();

    const busqueda = vista.querySelector<HTMLInputElement>('input[type="search"]')!;
    busqueda.value = 'Clínica Dos';
    busqueda.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(setMap).toHaveBeenCalledTimes(2);
    expect(mapa.setCenter).toHaveBeenCalledWith({ lat: 5.24, lng: -72.32 });
    expect(mapa.setZoom).toHaveBeenCalledWith(16);

    busqueda.value = '';
    busqueda.dispatchEvent(new Event('input'));
    const botonUbicacion = vista.querySelector<HTMLButtonElement>('.location-controls button')!;
    expect(solicitarUbicacion).not.toHaveBeenCalled();
    botonUbicacion.click();
    const [usarUbicacion] = solicitarUbicacion.mock.calls[0];
    usarUbicacion({ coords: { latitude: 5.245, longitude: -72.32 } } as GeolocationPosition);
    await fixture.whenStable();

    const nombres = () => Array.from(vista.querySelectorAll('.vet-card h3'), (elemento) => elemento.textContent);
    expect(nombres()).toEqual(['Clínica Dos', 'Clínica Uno', 'Clínica sin coordenadas']);
    expect(vista.querySelector('.vet-distance')?.textContent).toBe('556 m');
    expect(mapa.fitBounds).toHaveBeenLastCalledWith(expect.objectContaining({ puntos: [
      { lat: 5.245, lng: -72.32 }, { lat: 5.24, lng: -72.32 },
    ] }), 52);

    botonUbicacion.click();
    await fixture.whenStable();
    expect(nombres()).toEqual(['Clínica Uno', 'Clínica Dos', 'Clínica sin coordenadas']);
    expect(vista.querySelector('.vet-distance')).toBeNull();
  });

  it('permite volver a solicitar la ubicación si el navegador deniega el permiso', async () => {
    TestBed.inject(HttpTestingController).expectOne('/api/v1/veterinarias').flush({ success: true, data: [] });
    const vista: HTMLElement = fixture.nativeElement;
    const boton = vista.querySelector<HTMLButtonElement>('.location-controls button')!;

    boton.click();
    await fixture.whenStable();
    expect(boton.disabled).toBe(true);
    const [, informarError] = solicitarUbicacion.mock.calls[0];
    informarError?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError);
    await fixture.whenStable();

    expect(boton.disabled).toBe(false);
    expect(vista.querySelector('.location-controls [role="alert"]')?.textContent).toContain('Permite el acceso');
    expect(document.head.querySelector(selectorScriptMapa)).toBeNull();
  });
});
