export interface MangaloreArea {
  id: string;
  name: string;
  kannadaName: string;
  lat: number;
  lng: number;
}

export const MANGALORE_DEFAULT_CENTER = {
  lat: 12.8738,
  lng: 74.8426,
  area: 'Kadri, Mangalore',
};

export const MANGALORE_AREAS: readonly MangaloreArea[] = [
  { id: 'kadri', name: 'Kadri', kannadaName: 'ಕದ್ರಿ', lat: 12.8886, lng: 74.856 },
  { id: 'hampankatta', name: 'Hampankatta', kannadaName: 'ಹಂಪನಕಟ್ಟೆ', lat: 12.8698, lng: 74.843 },
  { id: 'bunder', name: 'Bunder Harbour', kannadaName: 'ಬಂದರ್ ಬಂದರು', lat: 12.8615, lng: 74.8325 },
  { id: 'bejai', name: 'Bejai', kannadaName: 'ಬಿಜೈ', lat: 12.8878, lng: 74.8412 },
  { id: 'kankanady', name: 'Kankanady', kannadaName: 'ಕಂಕನಾಡಿ', lat: 12.8712, lng: 74.8588 },
  { id: 'mangaladevi', name: 'Mangaladevi', kannadaName: 'ಮಂಗಳಾದೇವಿ', lat: 12.8529, lng: 74.8384 },
  { id: 'panambur', name: 'Panambur Harbour', kannadaName: 'ಪಣಂಬೂರು', lat: 12.9502, lng: 74.8058 },
  { id: 'ullal', name: 'Ullal Coast', kannadaName: 'ಉಳ್ಳಾಲ', lat: 12.8056, lng: 74.8561 },
  { id: 'surathkal', name: 'Surathkal', kannadaName: 'ಸುರತ್ಕಲ್', lat: 12.9906, lng: 74.7927 },
  { id: 'derebail', name: 'Derebail', kannadaName: 'ದೇರೆಬೈಲ್', lat: 12.9095, lng: 74.8403 },
];

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle distance between two coordinates in kilometers using the Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
