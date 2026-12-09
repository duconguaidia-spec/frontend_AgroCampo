import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { type DocumentoLegal, documentosLegales } from '../../shared/documentos-legales';
import { EnlacesLegalesComponent } from '../../shared/enlaces-legales';

@Component({
  selector: 'app-documento-legal',
  imports: [RouterLink, EnlacesLegalesComponent],
  templateUrl: './documento-legal.html',
  styleUrl: './documento-legal.css',
})
export class DocumentoLegalComponent {
  protected readonly documento = inject(ActivatedRoute).snapshot.data['documento'] as DocumentoLegal;
  protected readonly documentos = documentosLegales;
}
