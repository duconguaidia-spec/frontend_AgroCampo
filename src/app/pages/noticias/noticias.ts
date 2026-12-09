import { Component, ElementRef, Injector, OnInit, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PortadaPublicacionComponent } from '../../shared/portada-publicacion/portada-publicacion';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { IconoComponent } from '../../shared/icono';
import { AutenticacionService } from '../../services/autenticacion';
import { CategoriaApi, ModulosService, NoticiaApi, mensajeApi } from '../../services/modulos';
import { ImagenesService } from '../../services/imagenes';

interface Noticia extends NoticiaApi {
  categoria: string;
  fecha: string;
}

interface FormularioNoticia {
  categoriaId: number | null;
  fecha: string;
  titulo: string;
  resumen: string;
  cuerpo: string;
  fuente: string;
  imagen: string;
}

@Component({
  selector: 'app-noticias',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PortadaPublicacionComponent,
    SiteHeaderComponent,
    SiteFooterComponent,
    IconoComponent,
  ],
  templateUrl: './noticias.html',
  styleUrl: './noticias.css',
})
export class NoticiasComponent implements OnInit {
  private readonly api = inject(ModulosService);
  private readonly imagenes = inject(ImagenesService);
  private readonly injector = inject(Injector);
  private readonly tituloNoticia = viewChild<ElementRef<HTMLInputElement>>('tituloNoticia');
  protected catalogo: CategoriaApi[] = [];
  protected categorias: string[] = [];
  protected readonly seleccionadas = new Set(this.categorias);
  protected termino = '';
  protected formularioVisible = false;
  protected mensajeFormulario = '';
  protected readonly subiendo = signal(false);
  protected readonly guardando = signal(false);
  protected readonly eliminando = signal<number | null>(null);
  protected readonly ocupado = computed(() => this.subiendo() || this.guardando() || this.eliminando() !== null);
  protected readonly errorCarga = signal('');
  protected readonly errorEliminacion = signal<{ id: number; mensaje: string } | null>(null);
  protected readonly mensajeGestion = signal('');
  protected formulario = this.crearFormularioVacio();
  protected editando: Noticia | null = null;

  protected readonly noticias = signal<Noticia[]>([]);

  constructor(protected readonly autenticacion: AutenticacionService) {}

  ngOnInit(): void {
    this.cargarNoticias();
  }

  protected get noticiasFiltradas(): Noticia[] {
    const termino = this.normalizar(this.termino);
    return this.noticias().filter((noticia) => this.seleccionadas.has(noticia.categoria) && (!termino || this.normalizar(`${noticia.titulo} ${noticia.resumen} ${noticia.categoria}`).includes(termino)));
  }

  protected toggleCategoria(categoria: string): void {
    this.seleccionadas.has(categoria) ? this.seleccionadas.delete(categoria) : this.seleccionadas.add(categoria);
  }

  protected actualizarBusqueda(event: Event): void {
    this.termino = (event.target as HTMLInputElement).value;
  }

  protected abrirFormulario(noticia: Noticia | null = null): void {
    if (this.ocupado() || !this.autenticacion.esAdministrador()) return;
    this.editando = noticia;
    this.formulario = noticia ? {
      categoriaId: this.catalogo.find((categoria) => categoria.id === noticia.categoria_id)?.id ?? null,
      fecha: this.fechaFormulario(noticia.publicada_en),
      titulo: noticia.titulo,
      resumen: noticia.resumen,
      cuerpo: noticia.cuerpo ?? '',
      fuente: noticia.fuente ?? '',
      imagen: noticia.imagen_url ?? '',
    } : this.crearFormularioVacio();
    this.formularioVisible = true;
    this.mensajeFormulario = '';
    this.mensajeGestion.set('');
    afterNextRender(() => this.tituloNoticia()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cancelarFormulario(): void {
    if (this.ocupado()) return;
    this.cerrarFormulario();
  }

  private cerrarFormulario(): void {
    this.formularioVisible = false;
    this.editando = null;
    this.formulario = this.crearFormularioVacio();
  }

  protected cargarImagen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || this.ocupado() || !this.autenticacion.esAdministrador()) return;
    this.subiendo.set(true);
    this.mensajeFormulario = '';
    this.imagenes.subir(archivo).pipe(finalize(() => this.subiendo.set(false))).subscribe({
      next: (url) => this.formulario.imagen = url,
      error: (error) => this.mensajeFormulario = error.message,
    });
  }

  protected guardarNoticia(): void {
    if (this.ocupado() || !this.autenticacion.esAdministrador()) return;
    const original = this.editando;
    const { categoriaId, fecha, titulo, resumen, cuerpo, fuente, imagen } = this.formulario;
    const diaPublicacion = new Date(fecha);
    const fechaRequerida = !original || !!original.publicada_en;
    if (!titulo.trim() || !resumen.trim() || ((fecha || fechaRequerida) && !Number.isFinite(diaPublicacion.getTime())) || (!original && !fuente.trim())) {
      this.mensajeFormulario = original ? 'Completa el título, la descripción y la fecha de publicación.' : 'Completa el título, la descripción, la fecha y la fuente.';
      return;
    }
    if (!original && categoriaId === null) {
      this.mensajeFormulario = 'Selecciona una categoría disponible.';
      return;
    }

    const datos = {
      titulo: titulo.trim(),
      resumen: resumen.trim(),
      ...(original && cuerpo !== (original.cuerpo ?? '') ? { cuerpo: cuerpo.trim() } : {}),
      ...(categoriaId !== null && categoriaId !== original?.categoria_id ? { categoria_id: categoriaId } : {}),
      ...(!original || fuente !== (original.fuente ?? '') ? { fuente: fuente.trim() } : {}),
      ...(!original || imagen !== (original.imagen_url ?? '') ? { imagen_url: imagen } : {}),
      ...(fecha && fecha !== this.fechaFormulario(original?.publicada_en) ? { publicada_en: diaPublicacion.toISOString() } : {}),
    };
    this.mensajeFormulario = '';
    this.guardando.set(true);
    const solicitud = original
      ? this.api.actualizar<NoticiaApi>('noticias', original.id, datos)
      : this.api.crear<NoticiaApi>('noticias', datos);
    solicitud.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (guardada) => {
        const noticia = this.convertir(guardada);
        this.seleccionadas.add(noticia.categoria);
        this.noticias.update((listado) => this.ordenar([noticia, ...listado.filter((item) => item.id !== noticia.id)]));
        this.cerrarFormulario();
        this.mensajeGestion.set(original ? 'Noticia actualizada.' : 'Noticia publicada.');
      },
      error: (error) => this.mensajeFormulario = mensajeApi(error, original ? 'No fue posible guardar los cambios.' : 'No fue posible publicar la noticia.'),
    });
  }

  protected eliminarNoticia(noticia: Noticia): void {
    if (this.ocupado() || !this.autenticacion.esAdministrador()) return;
    if (!window.confirm(`¿Eliminar la noticia «${noticia.titulo}»? Esta acción es permanente.`)) return;

    this.errorEliminacion.set(null);
    this.mensajeGestion.set('');
    this.eliminando.set(noticia.id);
    this.api.eliminar('noticias', noticia.id).pipe(finalize(() => this.eliminando.set(null))).subscribe({
      next: () => {
        this.noticias.update((listado) => listado.filter((item) => item.id !== noticia.id));
        if (this.editando?.id === noticia.id) this.cerrarFormulario();
        this.mensajeGestion.set('Noticia eliminada.');
      },
      error: (error) => this.errorEliminacion.set({ id: noticia.id, mensaje: mensajeApi(error, 'No fue posible eliminar la noticia.') }),
    });
  }

  private crearFormularioVacio(): FormularioNoticia {
    return { categoriaId: this.catalogo[0]?.id ?? null, fecha: '', titulo: '', resumen: '', cuerpo: '', fuente: '', imagen: '' };
  }

  private fechaFormulario(valor?: string): string {
    const fecha = new Date(valor ?? '');
    return Number.isFinite(fecha.getTime()) ? fecha.toISOString().slice(0, 10) : '';
  }

  private ordenar(noticias: Noticia[]): Noticia[] {
    return noticias.sort((a, b) => (Date.parse(b.publicada_en ?? '') || 0) - (Date.parse(a.publicada_en ?? '') || 0) || b.id - a.id);
  }

  private normalizar(valor: string): string {
    return valor.trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  private cargarNoticias(): void {
    forkJoin({ catalogo: this.api.listar<CategoriaApi>('categorias-noticias'), noticias: this.api.listar<NoticiaApi>('noticias') }).subscribe({
      next: ({ catalogo, noticias }) => {
        this.catalogo = catalogo;
        this.categorias = [...new Set([...catalogo.map((item) => item.nombre), 'Sin categoría'])];
        this.categorias.forEach((nombre) => this.seleccionadas.add(nombre));
        this.noticias.set(this.ordenar(noticias.map((item) => this.convertir(item))));
      },
      error: (error) => this.errorCarga.set(mensajeApi(error, 'No fue posible cargar las noticias.')),
    });
  }

  private convertir(item: NoticiaApi): Noticia {
    const fecha = item.publicada_en || item.fecha_creacion;
    return { ...item, categoria: this.catalogo.find((c) => c.id === item.categoria_id)?.nombre ?? 'Sin categoría',
      fecha: fecha ? new Date(fecha).toLocaleDateString('es-CO', { timeZone: 'UTC' }) : '' };
  }
}
