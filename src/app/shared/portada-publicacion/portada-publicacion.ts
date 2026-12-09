import { Component, computed, input, signal } from '@angular/core';
import { IconoComponent, NombreIcono } from '../icono';

@Component({
  selector: 'app-portada-publicacion',
  imports: [IconoComponent],
  template: `
    <img
      [src]="origen()"
      (error)="cargarAlternativa($event)"
      alt=""
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
    />
    @if (accion() || iconoAccion()) {
      <span class="accion" aria-hidden="true">
        {{ accion() }}
        @if (iconoAccion(); as icono) {
          <app-icono [nombre]="icono" />
        }
      </span>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 16 / 9;
      overflow: hidden;
      border-radius: 12px;
      background: #294d3b;
    }

    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .accion {
      position: absolute;
      right: 10px;
      bottom: 10px;
      display: inline-flex;
      min-width: 32px;
      min-height: 29px;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 4px 8px;
      border-radius: 7px;
      color: #fff;
      background: rgb(3 21 46 / 88%);
      font-size: 0.75rem;
      font-weight: 800;
    }
  `,
})
export class PortadaPublicacionComponent {
  readonly imagen = input('');
  readonly alternativa = input('');
  readonly accion = input('');
  readonly iconoAccion = input<NombreIcono>();
  private readonly imagenesFallidas = signal<ReadonlySet<string>>(new Set());
  protected readonly origen = computed(() =>
    [this.imagen().trim(), this.alternativa().trim()]
      .find((imagen) => imagen && !this.imagenesFallidas().has(imagen)) ?? 'assets/images/campo_verde.jpg',
  );

  protected cargarAlternativa(evento: Event): void {
    const cargada = (evento.target as HTMLImageElement).getAttribute('src');
    const origen = this.origen();
    if (cargada === origen || cargada === `unsafe:${origen}`) {
      this.imagenesFallidas.update((imagenes) => new Set([...imagenes, origen]));
    }
  }
}
