import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import { RecuperacionContrasenaService } from './recuperacion-contrasena';

describe('RecuperacionContrasenaService', () => {
  let service: RecuperacionContrasenaService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(RecuperacionContrasenaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
