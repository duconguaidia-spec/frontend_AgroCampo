export const documentosLegales = {
  terminos: {
    tipo: 'terminos',
    ruta: 'terminos-y-condiciones',
    titulo: 'Términos y condiciones',
    version: '1.2',
    actualizado: '2 de diciembre de 2026',
  },
  privacidad: {
    tipo: 'privacidad',
    ruta: 'politica-de-privacidad',
    titulo: 'Política de tratamiento de datos personales',
    version: '1.1',
    actualizado: '2 de diciembre de 2026',
  },
  cookies: {
    tipo: 'cookies',
    ruta: 'politica-de-cookies',
    titulo: 'Política de cookies',
    version: '1.1',
    actualizado: '2 de diciembre de 2026',
  },
} as const;

export type DocumentoLegal = (typeof documentosLegales)[keyof typeof documentosLegales];
