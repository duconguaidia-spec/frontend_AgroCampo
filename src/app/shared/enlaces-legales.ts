import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { documentosLegales } from './documentos-legales';

@Component({
  selector: 'app-enlaces-legales',
  imports: [RouterLink],
  template: `
    <nav aria-label="Información legal">
      @for (documento of documentos; track documento.ruta) {
        <a [routerLink]="['/', documento.ruta]">{{ documento.titulo }}</a>
      }
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 4px 16px;
    }

    a {
      padding-block: 4px;
      color: inherit;
      font-size: 0.82rem;
      text-underline-offset: 3px;
    }

    a:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 2px;
    }
  `,
})
export class EnlacesLegalesComponent {
  protected readonly documentos = Object.values(documentosLegales);
}
