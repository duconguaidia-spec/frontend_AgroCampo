import { Component, computed, input } from '@angular/core';

interface Figura {
  trazo: string;
  detalle?: string;
}

const figuras = {
  foro: {
    trazo: 'M16 12a2 2 0 0 1-2 2H7l-4 3V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2zM19 8h1a2 2 0 0 1 2 2v10l-3-2h-5a2 2 0 0 1-2-2',
    detalle: 'M7 8h5m-5 3h3',
  },
  noticias: {
    trazo: 'M20 20H5a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v13a2 2 0 0 0 4 0v-7a1 1 0 0 0-1-1h-3',
    detalle: 'M7 8h7m-7 4h7m-7 4h4',
  },
  productor: {
    trazo: 'm8 8 1.5-4h5L16 8M8.5 11v.5a3.5 3.5 0 0 0 7 0V11M5 21v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1',
    detalle: 'M5 8h14m-9 8v3m4-3v3',
  },
  veterinaria: {
    trazo: 'M5 3v2m6-2v2M5 4H3v5a5 5 0 0 0 10 0V4h-2m-3 10v2a5 5 0 0 0 10 0v-2',
    detalle: 'M20.5 11.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  },
  estadisticas: {
    trazo: 'M4 4v16h16M8 16v-4m4 4V9m4 7v-5',
    detalle: 'm16 8 4-4m-3 0h3v3',
  },
  brote: {
    trazo: 'M12 21v-8m0 0C6 13 3 9 3 4c5 0 9 3 9 9Zm0 1c0-5 4-8 9-8 0 5-4 8-9 8Z',
    detalle: 'M8 21h8',
  },
  cultivos: {
    trazo: 'm5 21 12-12m-7 7c-5 0-7-2-7-6 4 0 6 2 7 6Zm4-4c-5 0-7-2-7-6 4 0 6 2 7 6Zm0 0c4 1 7 0 8-4-4-1-7 1-8 4Z',
    detalle: 'M17 9c-1-4 1-6 4-7 1 3-1 6-4 7Z',
  },
  ganado: {
    trazo: 'M7 8C4 8 2 6 2 4c2 1 3 1 5 1h10c2 0 3 0 5-1 0 2-2 4-5 4m-9 0-2 4 1 5a3 3 0 0 0 3 2h4a3 3 0 0 0 3-2l1-5-2-4',
    detalle: 'M9 12h.1m5.9 0h.1M9 16h6',
  },
  usuario: {
    trazo: 'M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
    detalle: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  },
  libro: {
    trazo: 'M12 7a7 7 0 0 0-5-2H3v13h4a7 7 0 0 1 5 2 7 7 0 0 1 5-2h4V5h-4a7 7 0 0 0-5 2Zm0 0v13',
    detalle: 'M6 9h2m-2 4h2m8-4h2m-2 4h2',
  },
  soporte: {
    trazo: 'M4 12v-1a8 8 0 0 1 16 0v1m0 6v1a2 2 0 0 1-2 2h-4',
    detalle: 'M4 11h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2Zm15 0h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2Z',
  },
  comunidad: {
    trazo: 'M2.5 20v-1.5a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V20m3-5.5a4 4 0 0 1 4 4V20',
    detalle: 'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm4-3a3 3 0 0 1 0 6',
  },
  objetivo: {
    trazo: 'M20.4 9a9 9 0 1 1-5.4-5.4m2 7.7a5.3 5.3 0 1 1-4.4-4.4',
    detalle: 'm12 12 8-8m0 0h-3m3 0v3',
  },
  cohete: {
    trazo: 'M9 15c0-5.5 4-10.5 11-11 0 7-5.5 11.5-11 11Zm0 0-4-1 2-4 3-1m-1 6 1 4 4-2 1-3',
    detalle: 'M16.5 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM7 17l-3 3',
  },
  buscar: {
    trazo: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
    detalle: 'm15 15 5 5',
  },
  cerrar: { trazo: 'm6 6 12 12M18 6 6 18' },
  reproducir: { trazo: 'M8 5v14l11-7Z' },
  ojo: {
    trazo: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z',
    detalle: 'M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  },
  'ojo-oculto': {
    trazo: 'M4.5 9C3 10.5 2 12 2 12s4 6 10 6c1 0 2.1-.2 3-.5M9.5 6.4A9 9 0 0 1 12 6c6 0 10 6 10 6s-1 1.5-2.5 3',
    detalle: 'm3 3 18 18',
  },
  confirmacion: { trazo: 'm5 12 4 4 10-9' },
  'confirmacion-circulo': {
    trazo: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    detalle: 'm8 12 3 3 5-6',
  },
  'sol-nube': {
    trazo: 'M7.5 18H18a3 3 0 0 0 .3-6 4.5 4.5 0 0 0-8.7 1.1A2.8 2.8 0 1 0 7.5 18Z',
    detalle: 'M6 12a3.5 3.5 0 0 1 5-4.6M7 3v2M2 7l1.5 1M12 3.5 11 5',
  },
  'sol-lluvia': {
    trazo: 'M7.5 16H18a3 3 0 0 0 .3-6 4.5 4.5 0 0 0-8.7 1.1A2.8 2.8 0 1 0 7.5 16Z',
    detalle: 'M6 10a3.5 3.5 0 0 1 5-4.6M7 2v1.5M2 5l1.5 1m8.5-4L11 3m-1 16-1 2m6-2-1 2',
  },
  sol: {
    trazo: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    detalle: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  },
  lluvia: {
    trazo: 'M6 14h12a3 3 0 0 0 0-6h-1a5 5 0 0 0-9.5 1h-1a2.5 2.5 0 0 0-.5 5Z',
    detalle: 'm8 17-1 3m5-3-1 3m5-3-1 3',
  },
  ubicacion: {
    trazo: 'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0Z',
    detalle: 'M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  },
  ciudad: {
    trazo: 'M3 21h18M4 21V9h5m0 12V3h8v18m0-9h3v9',
    detalle: 'M12 7h2m-2 4h2m-2 4h2m-7-2v1m0 3v1',
  },
  reloj: {
    trazo: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    detalle: 'M12 7v5l3 2',
  },
  telefono: {
    trazo: 'M7 3H5a2 2 0 0 0-2 2c0 9 7 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 2a12 12 0 0 1-7-7l2-2-2-5Z',
  },
  perro: {
    trazo: 'M7 8 4 5 2 9l3 4 2-1m10-4 3-3 2 4-3 4-2-1M7 7h10v9a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4Z',
    detalle: 'M9.5 12h.1m4.8 0h.1m-3.5 4h2l-1 1Z',
  },
  paquete: {
    trazo: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z',
    detalle: 'm4 7.5 8 4.5 8-4.5M12 12v9M8 5.3l8 4.5',
  },
  carpeta: {
    trazo: 'M3 18V6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
    detalle: 'M3 10h18',
  },
  menu: { trazo: 'M4 6h16M4 12h16M4 18h16' },
  mas: { trazo: 'M12 5v14M5 12h14' },
  avanzar: { trazo: 'M4 12h15m-6-6 6 6-6 6' },
  volver: { trazo: 'M20 12H5m6 6-6-6 6-6' },
  opciones: { trazo: 'M5 12h.1m6.9 0h.1m6.9 0h.1' },
} as const satisfies Record<string, Figura>;

export type NombreIcono = keyof typeof figuras;

@Component({
  selector: 'app-icono',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path [attr.d]="figura().trazo" />
      @if (figura().detalle; as detalle) {
        <path class="detalle" [attr.d]="detalle" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      width: var(--tamano-icono, 1.15em);
      height: var(--tamano-icono, 1.15em);
      line-height: 0;
      vertical-align: -.18em;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.65;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .detalle {
      stroke: var(--detalle-icono, currentColor);
    }
  `,
})
export class IconoComponent {
  readonly nombre = input.required<NombreIcono>();
  protected readonly figura = computed<Figura>(() => figuras[this.nombre()]);
}
