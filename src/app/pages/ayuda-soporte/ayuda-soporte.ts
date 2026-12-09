import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { IconoComponent } from '../../shared/icono';
import { AutenticacionService } from '../../services/autenticacion';
import { ModulosService, mensajeApi } from '../../services/modulos';
import { preguntasDeAyuda, tiposReporte } from './ayuda-soporte.datos';

interface PreguntaApi { id: number; pregunta: string; respuesta: string; activo: boolean; }

@Component({
  selector: 'app-ayuda-soporte',
  imports: [FormsModule, SiteHeaderComponent, SiteFooterComponent, IconoComponent],
  templateUrl: './ayuda-soporte.html',
  styleUrl: './ayuda-soporte.css',
})
export class AyudaSoporteComponent implements OnInit {
  private readonly api = inject(ModulosService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly autenticacion = inject(AutenticacionService);
  protected readonly tiposReporte = tiposReporte;
  protected busqueda = '';
  protected preguntaAbierta = false;
  protected nuevaPregunta = '';
  protected nuevaRespuesta = '';
  protected reporteAbierto = false;
  protected tipoReporte = '';
  protected descripcion = '';
  protected readonly cargandoPreguntas = signal(false);
  protected readonly errorPreguntas = signal('');
  protected readonly publicandoPregunta = signal(false);
  protected readonly resultadoPregunta = signal('');
  protected readonly errorPublicacion = signal('');
  protected readonly enviando = signal(false);
  protected readonly numeroReporte = signal<number | null>(null);
  protected readonly errorApi = signal('');
  private readonly preguntas = signal<PreguntaApi[]>([]);
  private readonly preguntasDisponibles = computed(() => {
    const publicadas = this.preguntas();
    const titulos = new Set(publicadas.map((item) => this.normalizar(item.pregunta)));
    return [
      ...publicadas.filter((item) => item.activo),
      ...preguntasDeAyuda.filter((item) => !titulos.has(this.normalizar(item.pregunta))),
    ];
  });

  ngOnInit(): void {
    this.cargarPreguntas();
  }

  protected cargarPreguntas(): void {
    if (this.cargandoPreguntas() || this.publicandoPregunta()) return;

    this.cargandoPreguntas.set(true);
    this.errorPreguntas.set('');
    this.api.listar<PreguntaApi>('preguntas').pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cargandoPreguntas.set(false)),
    ).subscribe({
      next: (items) => this.preguntas.set(items ?? []),
      error: () => this.errorPreguntas.set('No fue posible cargar todas las preguntas publicadas.'),
    });
  }

  protected get preguntasFiltradas() {
    const termino = this.normalizar(this.busqueda);
    return this.preguntasDisponibles().filter((item) => this.normalizar(`${item.pregunta} ${item.respuesta}`).includes(termino));
  }

  protected get tipoSeleccionado() {
    return this.tiposReporte.find((tipo) => tipo.id === this.tipoReporte);
  }

  protected buscar(event: Event): void {
    this.busqueda = (event.target as HTMLInputElement).value;
  }

  protected alternarPregunta(): void {
    this.preguntaAbierta = !this.preguntaAbierta;
    this.errorPublicacion.set('');
    this.resultadoPregunta.set('');
  }

  protected publicarPregunta(): void {
    const pregunta = this.nuevaPregunta.trim();
    const respuesta = this.nuevaRespuesta.trim();
    if (!this.autenticacion.esAdministrador() || this.cargandoPreguntas() || this.publicandoPregunta() || !pregunta || !respuesta) return;

    this.publicandoPregunta.set(true);
    this.errorPublicacion.set('');
    this.api.crear<PreguntaApi>('preguntas', { pregunta, respuesta }).pipe(
      finalize(() => this.publicandoPregunta.set(false)),
    ).subscribe({
      next: (publicada) => {
        this.preguntas.update((items) => [publicada, ...items.filter((item) => item.id !== publicada.id)]);
        this.busqueda = '';
        this.nuevaPregunta = '';
        this.nuevaRespuesta = '';
        this.preguntaAbierta = false;
        this.resultadoPregunta.set('La pregunta se publicó correctamente.');
      },
      error: (error) => this.errorPublicacion.set(mensajeApi(error, 'No fue posible publicar la pregunta.')),
    });
  }

  protected alternarReporte(): void {
    if (this.enviando()) return;

    this.reporteAbierto = !this.reporteAbierto;
    this.errorApi.set('');
    if (this.reporteAbierto) this.numeroReporte.set(null);
  }

  protected enviarReporte(): void {
    const tipo = this.tipoSeleccionado;
    const descripcion = this.descripcion.trim();
    if (this.enviando() || !tipo || !descripcion) return;

    this.enviando.set(true);
    this.errorApi.set('');
    this.numeroReporte.set(null);
    this.api.crear<{ id: number } | null>('tickets', { tipo: tipo.id, descripcion }).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: (reporte) => {
        if (!reporte || !Number.isSafeInteger(reporte.id) || reporte.id <= 0) {
          this.errorApi.set('El servidor no confirmó el número de reporte.');
          return;
        }
        this.numeroReporte.set(reporte.id);
        this.reporteAbierto = false;
        this.tipoReporte = '';
        this.descripcion = '';
      },
      error: (error) => this.errorApi.set(mensajeApi(error, 'No fue posible enviar el reporte.')),
    });
  }

  private normalizar(texto: string): string {
    return texto.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  }
}
