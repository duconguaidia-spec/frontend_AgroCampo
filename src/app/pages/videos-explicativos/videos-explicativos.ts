import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { finalize } from 'rxjs';
import { PortadaPublicacionComponent } from '../../shared/portada-publicacion/portada-publicacion';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { AutenticacionService } from '../../services/autenticacion';
import { CategoriaApi, ModulosService, mensajeApi } from '../../services/modulos';

interface VideoApi {
  id: number;
  categoria_id?: number;
  titulo: string;
  descripcion?: string;
  url_video: string;
  imagen_url?: string;
  activo: boolean;
}

interface VistaVideo {
  titulo: string;
  enlace: string;
  youtube: SafeResourceUrl | null;
  directo: boolean;
}

function urlWeb(enlace: string): URL | null {
  try {
    const url = new URL(enlace);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

function idYoutube(url: URL | null): string {
  if (!url) return '';

  const dominio = url.hostname.replace(/^(?:www\.|m\.|music\.)/, '');
  const [, ruta, segmento] = url.pathname.split('/');
  let id: string | null | undefined;
  if (dominio === 'youtu.be') {
    id = ruta;
  } else if (dominio === 'youtube.com' || dominio === 'youtube-nocookie.com') {
    if (ruta === 'watch') id = url.searchParams.get('v');
    else if (['shorts', 'live', 'embed', 'v'].includes(ruta)) id = segmento;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
}

function miniaturaYoutube(id: string): string {
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
}

function normalizar(texto: string): string {
  return texto.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

@Component({
  selector: 'app-videos-explicativos',
  imports: [FormsModule, PortadaPublicacionComponent, SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './videos-explicativos.html',
  styleUrl: './videos-explicativos.css',
})
export class VideosExplicativosComponent implements OnInit {
  private readonly api = inject(ModulosService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizador = inject(DomSanitizer);
  protected readonly autenticacion = inject(AutenticacionService);
  protected readonly catalogo = signal<CategoriaApi[]>([]);
  private readonly videos = signal<VideoApi[]>([]);
  protected readonly vista = signal<VistaVideo | null>(null);
  protected readonly errorReproduccion = signal(false);
  private readonly videosConPortada = computed(() =>
    this.videos().map((item) => {
      const youtube = idYoutube(urlWeb(item.url_video));
      return {
        id: item.id,
        titulo: item.titulo,
        descripcion: item.descripcion ?? '',
        enlace: item.url_video,
        imagen: item.imagen_url?.trim() ?? '',
        miniatura: miniaturaYoutube(youtube),
        categoria:
          this.catalogo().find((cat) => cat.id === item.categoria_id)?.nombre ?? 'Sin categoría',
      };
    }),
  );
  protected readonly errorApi = signal('');
  protected readonly errorVideos = signal('');
  protected readonly errorCategorias = signal('');
  protected readonly cargandoVideos = signal(true);
  protected readonly guardando = signal(false);
  protected categoriaActiva = 'Todo';
  protected termino = '';
  protected formularioVisible = false;
  protected confirmacionVisible = false;
  protected nuevoVideo = { categoria: '', titulo: '', descripcion: '', enlace: '' };

  get categorias(): string[] {
    return ['Todo', ...this.catalogo().map((item) => item.nombre)];
  }

  ngOnInit(): void {
    this.api.listar<CategoriaApi>('categorias-contenido').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (categorias) => this.catalogo.set(categorias.filter((item) => item.activo && item.tipo === 'video')),
      error: (error) => this.errorCategorias.set(mensajeApi(error, 'No fue posible cargar las categorías de video.')),
    });
    this.api.listar<VideoApi>('videos').pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cargandoVideos.set(false)),
    ).subscribe({
      next: (videos) => this.videos.set(videos.filter((item) => item.activo).sort((a, b) => b.id - a.id)),
      error: (error) => this.errorVideos.set(mensajeApi(error, 'No fue posible cargar los videos.')),
    });
  }

  get videosFiltrados() {
    const termino = normalizar(this.termino);
    return this.videosConPortada().filter(
      (video) =>
        (this.categoriaActiva === 'Todo' || video.categoria === this.categoriaActiva) &&
        normalizar(`${video.titulo} ${video.descripcion} ${video.categoria}`).includes(termino),
    );
  }

  protected get portadaVideoNuevo(): string {
    return miniaturaYoutube(idYoutube(urlWeb(this.nuevoVideo.enlace)));
  }

  protected abrirVideo(titulo: string, enlace: string, visor: HTMLDialogElement): void {
    const url = urlWeb(enlace);
    const id = idYoutube(url);
    this.errorReproduccion.set(false);
    this.vista.set({
      titulo, enlace,
      youtube: id ? this.sanitizador.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${id}`) : null,
      directo: url !== null && /\.(mp4|m4v|webm|ogv|ogg)$/i.test(url.pathname),
    });
    visor.showModal();
  }

  protected cerrarVisor(): void {
    this.vista.set(null);
  }

  seleccionarCategoria(categoria: string): void {
    this.categoriaActiva = categoria;
  }
  actualizarBusqueda(event: Event): void {
    this.termino = (event.target as HTMLInputElement).value;
  }

  abrirFormulario(): void {
    this.errorApi.set('');
    this.nuevoVideo.categoria ||= this.catalogo()[0]?.nombre ?? '';
    this.formularioVisible = true;
  }

  revisarVideo(): void {
    const { categoria, titulo, descripcion, enlace } = this.nuevoVideo;
    if (
      !categoria ||
      !titulo.trim() ||
      !descripcion.trim() ||
      !urlWeb(enlace)
    ) {
      this.errorApi.set(
        'Selecciona una categoría y completa el título, la descripción y el enlace HTTP o HTTPS.',
      );
      return;
    }
    this.errorApi.set('');
    this.confirmacionVisible = true;
  }

  publicarVideo(): void {
    if (this.guardando()) return;
    const { titulo, descripcion, enlace } = this.nuevoVideo;
    const categoria = this.catalogo().find((item) => item.nombre === this.nuevoVideo.categoria);
    if (!categoria) return;
    this.guardando.set(true);
    this.api
      .crear<VideoApi>('videos', {
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        url_video: enlace.trim(),
        categoria_id: categoria.id,
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (video) => {
          this.videos.update((items) => [video, ...items.filter((item) => item.id !== video.id)]);
          this.categoriaActiva = 'Todo';
          this.termino = '';
          this.nuevoVideo = { categoria: '', titulo: '', descripcion: '', enlace: '' };
          this.cancelarFormulario();
        },
        error: (error) => {
          this.confirmacionVisible = false;
          this.errorApi.set(mensajeApi(error, 'No fue posible publicar el video.'));
        },
      });
  }

  cancelarFormulario(): void {
    this.formularioVisible = false;
    this.confirmacionVisible = false;
    this.errorApi.set('');
  }
}
