import { NativeModules } from 'react-native';

import { WorldMapSvg } from '@/components/world-map-svg';

type Props = {
  selected?: string | null;
  onSelect: (slug: string) => void;
  onPressEmpty?: () => void;
};

/** Mapbox needs a custom native build. Expo Go falls back to the SVG map. */
const hasMapboxNative = NativeModules.RNMBXModule != null;

export function WorldMap(props: Props) {
  if (hasMapboxNative) {
    // Lazy require so Expo Go never evaluates @rnmapbox/maps.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { WorldMapMapbox } = require('./world-map.mapbox') as typeof import('./world-map.mapbox');
    return <WorldMapMapbox {...props} />;
  }
  return <WorldMapSvg {...props} />;
}
