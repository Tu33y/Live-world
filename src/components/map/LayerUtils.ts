import { ScatterplotLayer } from '@deck.gl/layers';

export function createEmptyGhost(id: string): any {
  return new ScatterplotLayer({
    id: `${id}-ghost`,
    data: [],
    getPosition: () => [0, 0],
    visible: false
  });
}

export function createGhostLayer<T>(
  id: string,
  data: T[],
  getPosition: (d: T) => [number, number],
  opts: { radiusMinPixels?: number } = {}
): ScatterplotLayer<T> {
  return new ScatterplotLayer<T>({
    id: `${id}-ghost`,
    data,
    getPosition,
    getRadius: 1,
    radiusMinPixels: opts.radiusMinPixels ?? 12,
    getFillColor: [0, 0, 0, 0],
    pickable: true,
  });
}
