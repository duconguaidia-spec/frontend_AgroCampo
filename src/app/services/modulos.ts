import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, timeout } from 'rxjs';

export interface CategoriaApi { id: number; nombre: string; tipo?: string; activo?: boolean; }
export interface CotizacionGanado { subasta_id: number; categoria_id: number; precio: number | null; }
export interface NoticiaApi {
  id: number; categoria_id: number; titulo: string; resumen: string; cuerpo?: string;
  fuente?: string; imagen_url?: string; publicada_en?: string; fecha_creacion?: string;
}
export interface ReporteApi { id: number; formato: string; estado: string; fecha_creacion: string; archivo_url?: string; }
export interface TicketSoporte {
  id: number;
  usuario_id: number;
  nombre: string;
  rol: string;
  asunto: string;
  descripcion: string;
  fecha_creacion?: string;
}

export interface PaginaTicketsSoporte {
  tickets: TicketSoporte[];
  siguiente_antes_de: number | null;
}

export interface VideoApi {
  id: number;
  categoria_id?: number;
  titulo: string;
  descripcion?: string;
  url_video: string;
  imagen_url?: string;
  activo: boolean;
}

export function mensajeApi(error: { error?: { message?: string } }, alternativa: string): string {
  return error.error?.message || alternativa;
}

@Injectable({ providedIn: 'root' })
export class ModulosService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/modulos';

  listar<T>(recurso: string): Observable<T[]> { return this.obtener<T[]>(recurso); }

  listarVideosActivos(): Observable<VideoApi[]> {
    return this.listar<VideoApi>('videos').pipe(map((videos) => videos.filter((video) => video.activo)));
  }

  listarTicketsSoporte(antesDe: number | null): Observable<PaginaTicketsSoporte> {
    const params = antesDe === null ? undefined : { antes_de: antesDe };
    return this.http.get<{ data: PaginaTicketsSoporte }>(`${this.base}/tickets`, { params })
      .pipe(timeout(12000), map(({ data }) => data));
  }

  obtener<T>(recurso: string, id?: string): Observable<T> {
    const ruta = id === undefined ? recurso : `${recurso}/${encodeURIComponent(id)}`;
    return this.http.get<{ data: T }>(`${this.base}/${ruta}`).pipe(timeout(12000), map(({ data }) => data));
  }

  crear<T>(recurso: string, datos: object, esperaMs = 12000): Observable<T> {
    return this.http.post<{ data: T }>(`${this.base}/${recurso}`, datos).pipe(timeout(esperaMs), map(({ data }) => data));
  }

  actualizar<T>(recurso: string, id: number, datos: object): Observable<T> {
    return this.http.put<{ data: T }>(`${this.base}/${recurso}/${id}`, datos).pipe(timeout(12000), map(({ data }) => data));
  }

  eliminar(recurso: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${recurso}/${id}`).pipe(timeout(12000));
  }
}
