import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LoginComponent } from './login';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    await fixture.whenStable();
  });

  it('muestra el formulario de acceso y conserva los enlaces de registro y recuperación', async () => {
    const vista: HTMLElement = fixture.nativeElement;
    expect(vista.querySelector('.access-card h1')?.textContent).toBe('Inicio de sesión');
    const enlacesCabecera = vista.querySelectorAll('.access-header a');
    expect(enlacesCabecera).toHaveLength(1);
    expect(enlacesCabecera[0].getAttribute('href')).toBe('/pagina-de-inicio');
    expect(vista.querySelector('.access-switch a')?.getAttribute('href')).toBe('/register');
    expect(vista.querySelector('.forgot-password')?.getAttribute('href')).toBe('/recuperacion-contrasena');
    const clave = vista.querySelector<HTMLInputElement>('#contrasena')!;
    expect(clave.type).toBe('password');

    vista.querySelector<HTMLButtonElement>('.password-button')!.click();
    await fixture.whenStable();
    expect(clave.type).toBe('text');
  });
});
