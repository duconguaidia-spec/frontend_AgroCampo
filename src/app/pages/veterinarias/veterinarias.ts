import { Component, computed, ElementRef, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { IconoComponent } from '../../shared/icono';
import { RouterLink } from '@angular/router';
import { AutenticacionService } from '../../services/autenticacion';
import { posicionVeterinaria, Veterinaria, VeterinariasService } from '../../services/veterinarias';

type Posicion = { lat: number; lng: number };
const CENTRO_INICIAL = { lat: 5.3378, lng: -72.3959 };
const ZOOM_INICIAL = 11;

function distanciaEnKilometros(origen: Posicion, destino: Posicion): number {
  const radianes = Math.PI / 180;
  const diferenciaLatitud = (destino.lat - origen.lat) * radianes;
  const diferenciaLongitud = (destino.lng - origen.lng) * radianes;
  const haversine = Math.sin(diferenciaLatitud / 2) ** 2
    + Math.cos(origen.lat * radianes) * Math.cos(destino.lat * radianes)
    * Math.sin(diferenciaLongitud / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

declare global {
  interface Window {
    AGROCAMPO_GOOGLE_MAPS_API_KEY?: string;
    google?: any;
  }
}

@Component({
  selector: 'app-veterinarias',
  standalone: true,
  imports: [CommonModule, RouterLink, SiteHeaderComponent, SiteFooterComponent, IconoComponent],
  templateUrl: './veterinarias.html',
  styleUrl: './veterinarias.css',
})
export class VeterinariasComponent implements OnInit, OnDestroy {
  @ViewChild('mapaGoogle') private mapaGoogle?: ElementRef<HTMLDivElement>;
  protected readonly busqueda = signal('');
  protected readonly servicio = signal('Todos los servicios');
  private readonly claveMapa = window.AGROCAMPO_GOOGLE_MAPS_API_KEY
    || document.querySelector('meta[name="google-maps-api-key"]')?.getAttribute('content');
  protected readonly mapaDisponible = Boolean(this.claveMapa || window.google?.maps);
  protected readonly mapaActivo = signal(false);
  protected readonly cargandoMapa = signal(false);
  protected readonly errorMapa = signal('');
  protected readonly totalMarcadores = signal(0);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal('');
  protected readonly ubicacion = signal<Posicion | null>(null);
  protected readonly buscandoUbicacion = signal(false);
  protected readonly errorUbicacion = signal('');
  private readonly formatoKilometros = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  private mapa?: any;
  private ventanaMapa?: any;
  private marcadores: { marcador: any; evento?: { remove(): void } }[] = [];
  private destruido = false;
  protected readonly servicios = ['Todos los servicios', 'Consulta general', 'Vacunación', 'Laboratorio', 'Urgencias'];

  constructor(protected readonly autenticacion: AutenticacionService, private readonly veterinariasService: VeterinariasService) {}

  ngOnInit(): void {
    this.veterinariasService.listar().subscribe({
      next: () => { this.cargando.set(false); this.actualizarMarcadores(); },
      error: (error: { error?: { message?: string }; message?: string }) => {
        this.cargando.set(false);
        this.errorCarga.set(error.error?.message || error.message || 'No fue posible cargar las veterinarias desde el MID.');
      },
    });
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.limpiarMarcadores();
  }

  protected readonly resultados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    const servicio = this.servicio();
    const ubicacion = this.ubicacion();
    const resultados = this.veterinariasService.veterinarias().filter((veterinaria) =>
      (servicio === 'Todos los servicios' || veterinaria.servicios.includes(servicio))
      && (!termino || `${veterinaria.nombre} ${veterinaria.ciudad} ${veterinaria.servicios.join(' ')}`.toLowerCase().includes(termino)),
    ).map((veterinaria) => {
      const posicion = posicionVeterinaria(veterinaria.latitud, veterinaria.longitud);
      const distanciaKm = ubicacion && posicion ? distanciaEnKilometros(ubicacion, posicion) : null;
      return { ...veterinaria, posicion, distanciaKm };
    });

    return ubicacion ? resultados.sort((a, b) =>
      (a.distanciaKm ?? Number.MAX_VALUE) - (b.distanciaKm ?? Number.MAX_VALUE),
    ) : resultados;
  });

  protected buscar(event: Event): void { this.busqueda.set((event.target as HTMLInputElement).value); this.actualizarMarcadores(); }
  protected filtrar(event: Event): void { this.servicio.set((event.target as HTMLSelectElement).value); this.actualizarMarcadores(); }

  protected mostrarDistancia(distanciaKm: number): string {
    if (distanciaKm < 0.01) return 'Menos de 10 m';
    if (distanciaKm < 1) return `${Math.round(distanciaKm * 1000)} m`;
    return `${this.formatoKilometros.format(distanciaKm)} km`;
  }

  protected alternarUbicacion(): void {
    if (this.buscandoUbicacion()) return;
    this.errorUbicacion.set('');
    if (this.ubicacion()) {
      this.ubicacion.set(null);
      this.actualizarMarcadores();
      return;
    }
    if (!navigator.geolocation || window.isSecureContext === false) {
      this.errorUbicacion.set('La ubicación requiere un navegador compatible y una conexión HTTPS o localhost.');
      return;
    }

    this.buscandoUbicacion.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (this.destruido) return;
        this.buscandoUbicacion.set(false);
        const posicion = posicionVeterinaria(coords.latitude, coords.longitude);
        if (!posicion) {
          this.errorUbicacion.set('El navegador no pudo determinar tu ubicación. Intenta de nuevo.');
          return;
        }
        this.ubicacion.set(posicion);
        this.actualizarMarcadores();
      },
      (error) => {
        if (this.destruido) return;
        this.buscandoUbicacion.set(false);
        this.errorUbicacion.set(error.code === error.PERMISSION_DENIED
          ? 'Permite el acceso a la ubicación en tu navegador y vuelve a intentarlo.'
          : 'El navegador no pudo determinar tu ubicación. Intenta de nuevo.');
      },
      { timeout: 12000, maximumAge: 60000 },
    );
  }

  protected abrirEnGoogleMaps(): void {
    window.open('https://www.google.com/maps/search/?api=1&query=Veterinarias+Yopal+Casanare', '_blank', 'noopener,noreferrer');
  }

  protected async inicializarMapa(): Promise<void> {
    if (!this.mapaDisponible || this.cargandoMapa() || this.mapaActivo()) return;

    this.cargandoMapa.set(true);
    this.errorMapa.set('');
    try {
      const google = await this.cargarGoogleMaps();
      if (this.destruido || !this.mapaGoogle) return;

      this.mapa = new google.maps.Map(this.mapaGoogle.nativeElement, {
        center: CENTRO_INICIAL,
        zoom: ZOOM_INICIAL,
        mapTypeControl: false,
        clickableIcons: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
      this.ventanaMapa = new google.maps.InfoWindow({ maxWidth: 260 });
      this.actualizarMarcadores();
      this.mapaActivo.set(true);
    } catch {
      this.limpiarMarcadores();
      this.errorMapa.set('No se pudo cargar el mapa. Puedes intentarlo de nuevo o abrir Google Maps.');
    } finally {
      this.cargandoMapa.set(false);
    }
  }

  private actualizarMarcadores(): void {
    const mapas = window.google?.maps;
    if (this.destruido || !this.mapa || !mapas) return;

    this.limpiarMarcadores();
    const limites = new mapas.LatLngBounds();
    const ubicacion = this.ubicacion();
    let posicionMasCercana: Posicion | undefined;
    for (const veterinaria of this.resultados()) {
      const position = veterinaria.posicion;
      if (!position) continue;

      const marcador = new mapas.Marker({
        map: this.mapa, position,
        title: veterinaria.nombre,
      });
      const evento = marcador.addListener('click', () => this.mostrarVeterinaria(veterinaria, marcador));
      this.marcadores.push({ marcador, evento });
      posicionMasCercana ??= position;
      if (!ubicacion) limites.extend(position);
    }

    this.totalMarcadores.set(this.marcadores.length);
    if (ubicacion) {
      const marcador = new mapas.Marker({
        map: this.mapa,
        position: ubicacion,
        title: 'Tu ubicación',
        zIndex: 1000,
        icon: { path: mapas.SymbolPath.CIRCLE, scale: 8, fillColor: '#1769c2', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 3 },
      });
      this.marcadores.push({ marcador });
      limites.extend(ubicacion);
      if (posicionMasCercana) limites.extend(posicionMasCercana);
    }
    if (limites.isEmpty()) {
      this.mapa.setCenter(CENTRO_INICIAL);
      this.mapa.setZoom(ZOOM_INICIAL);
    } else if (limites.getNorthEast().equals(limites.getSouthWest())) {
      this.mapa.setCenter(limites.getCenter());
      this.mapa.setZoom(16);
    } else {
      this.mapa.fitBounds(limites, 52);
    }
  }

  private limpiarMarcadores(): void {
    this.ventanaMapa?.close();
    for (const { marcador, evento } of this.marcadores) {
      evento?.remove();
      marcador.setMap(null);
    }
    this.marcadores = [];
  }

  private mostrarVeterinaria(veterinaria: Veterinaria, marcador: any): void {
    const contenido = document.createElement('div');
    const nombre = document.createElement('strong');
    nombre.textContent = veterinaria.nombre;
    const ubicacion = document.createElement('div');
    ubicacion.textContent = [veterinaria.direccion, veterinaria.ciudad].filter(Boolean).join(', ');
    contenido.append(nombre, ubicacion);
    this.ventanaMapa.setContent(contenido);
    this.ventanaMapa.open({ map: this.mapa, anchor: marcador });
  }

  private cargarGoogleMaps(): Promise<any> {
    if (window.google?.maps) return Promise.resolve(window.google);
    const clave = this.claveMapa;
    if (!clave) return Promise.reject(new Error('Google Maps no está disponible.'));

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(clave)}`;
      script.async = true;
      const informarError = () => {
        script.remove();
        reject(new Error('No fue posible cargar Google Maps.'));
      };
      script.onload = () => window.google?.maps ? resolve(window.google) : informarError();
      script.onerror = informarError;
      document.head.appendChild(script);
    });
  }
}
