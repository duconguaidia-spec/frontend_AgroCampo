import { Routes } from '@angular/router';
import { AyudaSoporteComponent } from './pages/ayuda-soporte/ayuda-soporte';
import { EstadisticasComponent } from './pages/estadisticas/estadisticas';
import { EstadisticasSectorComponent } from './pages/estadisticas-sector/estadisticas-sector';
import { ForoComponent } from './pages/foro/foro';
import { LoginComponent } from './pages/login/login';
import { MasInformacionComponent } from './pages/mas-informacion/mas-informacion';
import { NoticiasComponent } from './pages/noticias/noticias';
import { NoticiaDetalleComponent } from './pages/noticia-detalle/noticia-detalle';
import { PaginaDeInicioComponent } from './pages/pagina-de-inicio/pagina-de-inicio';
import { PerfilComponent } from './pages/perfil/perfil';
import { RegisterComponent } from './pages/register/register';
import { VeterinariasComponent } from './pages/veterinarias/veterinarias';
import { HomeComponent } from './pages/Home/home';
import { VeterinariaDetalleComponent } from './pages/veterinaria-detalle/veterinaria-detalle';
import { AgregarVeterinariaComponent } from './pages/veterinaria_registrar/veterinaria_registrar';
import { VideosExplicativosComponent } from './pages/videos-explicativos/videos-explicativos';
import { RecuperacionContrasenaComponent } from './pages/recuperacion-contrasena/recuperacion-contrasena';
import { RestablecerContrasenaComponent } from './pages/restablecer-contrasena/restablecer-contrasena';
import { accesoGuard, rolGuard } from './guards/acceso.guard';
import { ReportesDeActividad } from './pages/reportes-de-actividad/reportes-de-actividad';
import { documentosLegales } from './shared/documentos-legales';

export const routes: Routes = [
  { path: '', redirectTo: 'pagina-de-inicio', pathMatch: 'full' },
  { path: 'home', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'pagina-de-inicio', component: PaginaDeInicioComponent, title: 'AgroCampo | Bienvenida' },
  { path: 'inicio', component: HomeComponent, canActivate: [accesoGuard], title: 'AgroCampo | Inicio' },
  { path: 'estadisticas', component: EstadisticasComponent, canActivate: [accesoGuard], title: 'AgroCampo | Estadísticas' },
  { path: 'reportes', component: ReportesDeActividad, canActivate: [accesoGuard], title: 'AgroCampo | Reportes' },
  { path: 'reportes-de-actividad', redirectTo: 'reportes', pathMatch: 'full' },
  { path: 'exportacion-de-datos', redirectTo: 'estadisticas', pathMatch: 'full' },
  { path: 'panel-de-visualizacion', redirectTo: 'estadisticas', pathMatch: 'full' },
  { path: 'preguntas-frecuentes', redirectTo: 'ayuda-soporte', pathMatch: 'full' },
  { path: 'reporte-de-incidencias', redirectTo: 'ayuda-soporte', pathMatch: 'full' },
  { path: 'estadisticas-sector', component: EstadisticasSectorComponent, title: 'AgroCampo | Estadísticas del sector' },
  { path: 'veterinarias/registrar', component: AgregarVeterinariaComponent, canActivate: [rolGuard], data: { roles: ['administrador', 'veterinario'] }, title: 'AgroCampo | Agregar Veterinaria' },
  { path: 'veterinarias/:id', component: VeterinariaDetalleComponent, canActivate: [accesoGuard], title: 'AgroCampo | Veterinaria' },
  { path: 'veterinarias', component: VeterinariasComponent, canActivate: [accesoGuard], title: 'AgroCampo | Veterinarias' },
  { path: 'veterinaria', redirectTo: 'veterinarias', pathMatch: 'full' },
  { path: 'noticias', component: NoticiasComponent, canActivate: [accesoGuard], title: 'AgroCampo | Noticias' },
  { path: 'noticias/:id', component: NoticiaDetalleComponent, canActivate: [accesoGuard], title: 'AgroCampo | Noticia' },
  { path: 'foro', component: ForoComponent, canActivate: [accesoGuard], title: 'AgroCampo | Foro' },
  { path: 'videos-explicativos', component: VideosExplicativosComponent, canActivate: [accesoGuard], title: 'AgroCampo | Contenido' },
  { path: 'perfil', component: PerfilComponent, canActivate: [accesoGuard], title: 'AgroCampo | Perfil' },
  {
    path: 'ayuda-soporte',
    component: AyudaSoporteComponent,
    canActivate: [accesoGuard],
    data: { roles: ['usuario', 'veterinario'], destinoSinPermiso: '/notificaciones-soporte' },
    title: 'AgroCampo | Ayuda y soporte',
  },
  {
    path: 'notificaciones-soporte',
    loadComponent: () => import('./pages/notificaciones-soporte/notificaciones-soporte').then((modulo) => modulo.NotificacionesSoporteComponent),
    canActivate: [rolGuard],
    data: { roles: ['administrador'] },
    title: 'AgroCampo | Notificaciones de soporte',
  },
  { path: 'mas-informacion', component: MasInformacionComponent, title: 'AgroCampo | Más información' },
  { path: 'login', component: LoginComponent, title: 'AgroCampo | Iniciar sesión' },
  { path: 'register', component: RegisterComponent, title: 'AgroCampo | Registro' },
  ...Object.values(documentosLegales).map((documento) => ({
    path: documento.ruta,
    title: `AgroCampo | ${documento.titulo}`,
    data: { documento },
    loadComponent: () => import('./pages/documento-legal/documento-legal').then((modulo) => modulo.DocumentoLegalComponent),
  })),
  { path: 'recuperacion-contrasena', component: RecuperacionContrasenaComponent, title: 'AgroCampo | Recuperar contraseña' },
  { path: 'restablecer-contrasena/:token', component: RestablecerContrasenaComponent, title: 'AgroCampo | Restablecer contraseña' },
  { path: 'restablecer-contrasena', component: RestablecerContrasenaComponent, title: 'AgroCampo | Restablecer contraseña' },
  { path: '**', redirectTo: 'pagina-de-inicio' },
];
