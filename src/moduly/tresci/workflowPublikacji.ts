import type { PublikacjaPlatformowa, StatusTresci, Tresc } from '../../data/siteData';

export function obliczStatusTresci(statusReczny: StatusTresci, publikacje?: PublikacjaPlatformowa[]): StatusTresci {
  if (publikacje && publikacje.length > 0 && publikacje.every(publikacja => publikacja.status === 'published')) return 'published';
  return statusReczny;
}

export function normalizujKategorieTresci<T extends string>(kategoriaGlowna?: T, kategoriePomocnicze: T[] = []) {
  return [...new Set(kategoriePomocnicze.filter(kategoria => kategoria !== kategoriaGlowna))];
}

export function policzMaterialyDoPublikacji(materialy: Pick<Tresc, 'status' | 'publications'>[]) {
  return materialy.filter(material => {
    const status = obliczStatusTresci(material.status, material.publications);
    return status === 'draft' || status === 'scheduled' || status === 'ready';
  }).length;
}
