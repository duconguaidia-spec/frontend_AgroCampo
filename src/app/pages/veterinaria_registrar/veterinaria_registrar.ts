import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { posicionVeterinaria, VeterinariasService } from '../../services/veterinarias';

interface ProductoServicio {
  id: number;
  nombre: string;
  descripcion?: string;
  imagen?: string;
}

interface FranjaAtencion {
  dias: boolean[];
  apertura: string;
  cierre: string;
}

@Component({
  selector: 'app-agregar-veterinaria',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    SiteHeaderComponent,
    SiteFooterComponent,
    IconoComponent,
  ],
  templateUrl: './veterinaria_registrar.html',
  styleUrl: './veterinaria_registrar.css',
})
export class AgregarVeterinariaComponent {
  // Campos del formulario
  nombre = '';
  ubicacion = '';
  latitud: number | null = null;
  longitud: number | null = null;
  readonly diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  franjas: FranjaAtencion[] = [];
  telefono = '';
  descripcion = '';
  especialidad = '';
  ciudad = '';
  // Campos para nuevo producto
  nuevoTitulo = '';
  nuevaDescripcion = '';
  nuevaImagen: string | null = null;

  // Estado de feedback
  mensajeExito = '';
  mostrarModal = false;
  veterinariaRegistradaId = '';
  guardando = false;
  subiendoImagen = false;
  mensajeError = '';

  productos = signal<ProductoServicio[]>([]);

  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly veterinariasService = inject(VeterinariasService);

  abrirGoogleMaps(): void {
    const query = [this.ubicacion.trim(), this.ciudad.trim()].filter(Boolean).join(', ') || 'Veterinarias Casanare';
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  agregarFranja(): void {
    this.franjas.push({ dias: this.diasSemana.map(() => false), apertura: '', cierre: '' });
  }

  quitarFranja(indice: number): void {
    this.franjas.splice(indice, 1);
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || this.subiendoImagen) return;
    if (!['image/png', 'image/jpeg', 'image/gif'].includes(archivo.type) || archivo.size > 2 * 1024 * 1024) {
      this.mensajeError = 'Selecciona una imagen PNG, JPG o GIF de máximo 2 MB.';
      return;
    }
    this.subiendoImagen = true;
    this.mensajeError = '';
    this.veterinariasService.subirImagen(archivo).pipe(finalize(() => {
      this.subiendoImagen = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (url) => { this.nuevaImagen = url; },
      error: (error) => { this.mensajeError = error.error?.message || error.message || 'No fue posible subir la imagen.'; },
    });
  }

  agregarProducto(): void {
    if (this.subiendoImagen || this.guardando) return;
    const titulo = this.nuevoTitulo.trim();
    if (!titulo) {
      alert('Por favor escribe el título del producto antes de agregarlo.');
      return;
    }

    const nuevo: ProductoServicio = {
      id: Date.now(),
      nombre: titulo,
      descripcion: this.nuevaDescripcion.trim(),
      imagen: this.nuevaImagen || undefined,
    };

    this.productos.update((items) => [...items, nuevo]);

    // Limpiar formulario de producto
    this.nuevoTitulo = '';
    this.nuevaDescripcion = '';
    this.nuevaImagen = null;
  }

  eliminarProducto(id: number): void {
    this.productos.update((items) => items.filter((p) => p.id !== id));
  }

  guardarVeterinaria(): void {
    if (this.guardando || this.subiendoImagen || this.veterinariaRegistradaId) return;
    if (!this.nombre.trim() || !this.ubicacion.trim() || !this.ciudad.trim() || !this.telefono.trim()) {
      this.mensajeError = 'Completa el nombre, la dirección, la ciudad y el teléfono.';
      return;
    }
    const posicion = posicionVeterinaria(this.latitud, this.longitud);
    if ((this.latitud !== null || this.longitud !== null) && !posicion) {
      this.mensajeError = 'Ingresa latitud entre −90 y 90 y longitud entre −180 y 180, o deja ambos campos vacíos.';
      return;
    }

    const horarios: string[] = [];
    for (const [indice, franja] of this.franjas.entries()) {
      const dias = this.diasSemana.filter((_, dia) => franja.dias[dia]);
      if (!dias.length || !franja.apertura || !franja.cierre || franja.apertura === franja.cierre) {
        this.mensajeError = `En el horario ${indice + 1}, elige al menos un día y dos horas distintas.`;
        return;
      }
      const diasAtencion = dias.length === this.diasSemana.length ? 'Todos los días' : dias.join(', ');
      const diaSiguiente = franja.cierre < franja.apertura ? ' (día siguiente)' : '';
      horarios.push(`${diasAtencion} · ${franja.apertura}–${franja.cierre}${diaSiguiente}`);
    }

    this.guardando = true;
    this.mensajeError = '';
    this.veterinariasService.crear({
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim(),
      direccion: this.ubicacion.trim(),
      ciudad: this.ciudad.trim(),
      telefono: this.telefono.trim(),
      horario_atencion: horarios.join('\n'),
      latitud: posicion?.lat,
      longitud: posicion?.lng,
      productos: this.productos().map((producto) => ({
        nombre: producto.nombre.trim(),
        descripcion: producto.descripcion?.trim(),
        imagen_url: producto.imagen,
        precio: 0,
      })),
    }).pipe(finalize(() => {
      this.guardando = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (veterinaria) => {
        this.veterinariaRegistradaId = veterinaria.id;
        this.mensajeExito = `¡La veterinaria "${veterinaria.nombre}" se ha registrado con éxito!`;
        this.mostrarModal = true;
      },
      error: (error: { error?: { message?: string; data?: { veterinaria?: { id: number } } }; message?: string }) => {
        const idGuardado = error.error?.data?.veterinaria?.id;
        if (idGuardado && idGuardado > 0) {
          this.veterinariaRegistradaId = String(idGuardado);
        }
        this.mensajeError = error.error?.message || error.message || 'No fue posible guardar la veterinaria.';
      },
    });
  }

  cerrarModalYVolver(): void {
    this.mostrarModal = false;
    this.router.navigate(['/veterinarias']);
  }

  abrirVeterinariaRegistrada(): void {
    this.mostrarModal = false;
    void this.router.navigate(['/veterinarias', this.veterinariaRegistradaId]);
  }

}
