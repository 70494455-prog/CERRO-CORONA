export interface LocalidadRef {
  nombre: string;
  lat: number;
  lng: number;
  tipo: 'mina' | 'comunidad' | 'ciudad';
}

export interface DistritoRef {
  nombre: string;
  lat: number;
  lng: number;
  localidades: LocalidadRef[];
}

export interface ProvinciaRef {
  nombre: string;
  lat: number;
  lng: number;
  distritos: DistritoRef[];
}

export interface RegionRef {
  nombre: string;
  lat: number;
  lng: number;
  provincias: ProvinciaRef[];
}

export const CERRO_CORONA_CENTER = {
  lat: -6.7575,
  lng: -78.6175,
  nombre: 'Mina Cerro Corona (Operación)',
};

export const LOCALIDADES_INFLUENCIA_CERRO_CORONA: LocalidadRef[] = [
  { nombre: 'Dentro de Cerro Corona (Tajo / Planta / Garita)', lat: -6.7575, lng: -78.6175, tipo: 'mina' },
  { nombre: 'C.P. Hualgayoc', lat: -6.7629, lng: -78.6143, tipo: 'comunidad' },
  { nombre: 'Caserío El Tingo', lat: -6.7445, lng: -78.6328, tipo: 'comunidad' },
  { nombre: 'Caserío Pilancones', lat: -6.7742, lng: -78.6410, tipo: 'comunidad' },
  { nombre: 'Caserío Coymolache', lat: -6.7695, lng: -78.5980, tipo: 'comunidad' },
  { nombre: 'Caserío La Cuadratura', lat: -6.7490, lng: -78.5950, tipo: 'comunidad' },
  { nombre: 'Caserío Predio La Colpa', lat: -6.7370, lng: -78.6095, tipo: 'comunidad' },
];

export const REGIONES_PERU: RegionRef[] = [
  {
    nombre: 'Cajamarca',
    lat: -7.1617,
    lng: -78.5128,
    provincias: [
      {
        nombre: 'Hualgayoc',
        lat: -6.758,
        lng: -78.615,
        distritos: [
          {
            nombre: 'Hualgayoc',
            lat: -6.7629,
            lng: -78.6143,
            localidades: LOCALIDADES_INFLUENCIA_CERRO_CORONA,
          },
          {
            nombre: 'Bambamarca',
            lat: -6.6808,
            lng: -78.5236,
            localidades: [
              { nombre: 'Bambamarca (Ciudad)', lat: -6.6808, lng: -78.5236, tipo: 'ciudad' },
              { nombre: 'Sector Llaucán', lat: -6.7115, lng: -78.5370, tipo: 'comunidad' },
              { nombre: 'Caserío Huangamarca', lat: -6.6650, lng: -78.5450, tipo: 'comunidad' },
            ],
          },
          {
            nombre: 'Chugur',
            lat: -6.6712,
            lng: -78.7380,
            localidades: [
              { nombre: 'Chugur (Capital)', lat: -6.6712, lng: -78.7380, tipo: 'ciudad' },
              { nombre: 'Caserío Tacamache', lat: -6.6840, lng: -78.7150, tipo: 'comunidad' },
            ],
          },
        ],
      },
      {
        nombre: 'Cajamarca',
        lat: -7.1617,
        lng: -78.5128,
        distritos: [
          {
            nombre: 'Cajamarca',
            lat: -7.1617,
            lng: -78.5128,
            localidades: [
              { nombre: 'Cajamarca (Ciudad)', lat: -7.1617, lng: -78.5128, tipo: 'ciudad' },
            ],
          },
          {
            nombre: 'La Encañada',
            lat: -7.0870,
            lng: -78.3440,
            localidades: [
              { nombre: 'La Encañada', lat: -7.0870, lng: -78.3440, tipo: 'ciudad' },
            ],
          },
        ],
      },
      {
        nombre: 'Celendín',
        lat: -6.8686,
        lng: -78.1464,
        distritos: [
          {
            nombre: 'Celendín',
            lat: -6.8686,
            lng: -78.1464,
            localidades: [{ nombre: 'Celendín', lat: -6.8686, lng: -78.1464, tipo: 'ciudad' }],
          },
        ],
      },
    ],
  },
  {
    nombre: 'Arequipa',
    lat: -16.4090,
    lng: -71.5375,
    provincias: [
      {
        nombre: 'Arequipa',
        lat: -16.4090,
        lng: -71.5375,
        distritos: [
          { nombre: 'Arequipa', lat: -16.4090, lng: -71.5375, localidades: [{ nombre: 'Arequipa Centro', lat: -16.4090, lng: -71.5375, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Cusco',
    lat: -13.5319,
    lng: -71.9675,
    provincias: [
      {
        nombre: 'Cusco',
        lat: -13.5319,
        lng: -71.9675,
        distritos: [
          { nombre: 'Cusco', lat: -13.5319, lng: -71.9675, localidades: [{ nombre: 'Cusco Centro', lat: -13.5319, lng: -71.9675, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Junín',
    lat: -12.0651,
    lng: -75.2049,
    provincias: [
      {
        nombre: 'Huancayo',
        lat: -12.0651,
        lng: -75.2049,
        distritos: [
          { nombre: 'Huancayo', lat: -12.0651, lng: -75.2049, localidades: [{ nombre: 'Huancayo', lat: -12.0651, lng: -75.2049, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Lima',
    lat: -12.0464,
    lng: -77.0428,
    provincias: [
      {
        nombre: 'Lima',
        lat: -12.0464,
        lng: -77.0428,
        distritos: [
          { nombre: 'Lima', lat: -12.0464, lng: -77.0428, localidades: [{ nombre: 'Lima Metropolitana', lat: -12.0464, lng: -77.0428, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Loreto',
    lat: -3.7491,
    lng: -73.2538,
    provincias: [
      {
        nombre: 'Maynas',
        lat: -3.7491,
        lng: -73.2538,
        distritos: [
          { nombre: 'Iquitos', lat: -3.7491, lng: -73.2538, localidades: [{ nombre: 'Iquitos', lat: -3.7491, lng: -73.2538, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Piura',
    lat: -5.1945,
    lng: -80.6328,
    provincias: [
      {
        nombre: 'Piura',
        lat: -5.1945,
        lng: -80.6328,
        distritos: [
          { nombre: 'Piura', lat: -5.1945, lng: -80.6328, localidades: [{ nombre: 'Piura', lat: -5.1945, lng: -80.6328, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Puno',
    lat: -15.8402,
    lng: -70.0219,
    provincias: [
      {
        nombre: 'Puno',
        lat: -15.8402,
        lng: -70.0219,
        distritos: [
          { nombre: 'Puno', lat: -15.8402, lng: -70.0219, localidades: [{ nombre: 'Puno', lat: -15.8402, lng: -70.0219, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
  {
    nombre: 'Ucayali',
    lat: -8.3791,
    lng: -74.5539,
    provincias: [
      {
        nombre: 'Coronel Portillo',
        lat: -8.3791,
        lng: -74.5539,
        distritos: [
          { nombre: 'Callería', lat: -8.3791, lng: -74.5539, localidades: [{ nombre: 'Pucallpa', lat: -8.3791, lng: -74.5539, tipo: 'ciudad' }] },
        ],
      },
    ],
  },
];
