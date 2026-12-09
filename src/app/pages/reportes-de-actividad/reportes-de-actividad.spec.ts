import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ReportesDeActividad } from './reportes-de-actividad';

describe('ReportesDeActividad', () => {
  let component: ReportesDeActividad;
  let fixture: ComponentFixture<ReportesDeActividad>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReportesDeActividad],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportesDeActividad);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/modulos/reportes').flush({ data: [] });
    http.verify();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
