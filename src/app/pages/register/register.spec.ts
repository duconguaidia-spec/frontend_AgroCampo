import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RegisterComponent } from './register';

describe('RegisterComponent', () => {
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    await fixture.whenStable();
  });

  it('muestra la ayuda del tipo de usuario y el enlace para iniciar sesión', async () => {
    const vista: HTMLElement = fixture.nativeElement;
    expect(vista.querySelector('h1')?.textContent).toBe('Regístrate');
    expect(vista.querySelector('.access-switch a')?.getAttribute('href')).toBe('/login');
    expect(vista.querySelector('.account-description')).toBeNull();

    const tipoUsuario = vista.querySelector<HTMLSelectElement>('#tipoUsuario')!;
    tipoUsuario.value = 'Veterinario Registrado';
    tipoUsuario.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(vista.querySelector('.account-description')?.textContent).toContain('publicar contenido');
  });
});
