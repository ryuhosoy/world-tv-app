import Mapbox, {
  Atmosphere,
  Camera,
  FillLayer,
  LineLayer,
  MapView,
  ShapeSource,
  StyleURL,
  SymbolLayer,
  VectorSource,
} from '@rnmapbox/maps';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { palette } from '@/constants/palette';
import { countries, countryBySlug, map } from '@/data';
import { flagOf, iso2Of, slugFromIso2 } from '@/data/flags';

type Props = {
  selected?: string | null;
  onSelect: (slug: string) => void;
};

const TOKEN = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ?? '';

const WORLDVIEW_FILTER = [
  'any',
  ['==', 'all', ['get', 'worldview']],
  ['in', 'US', ['get', 'worldview']],
] as const;

function svgToLonLat(cx: number, cy: number): [number, number] {
  const lon = (cx / map.width) * 360 - 180;
  const lat = 90 - (cy / map.height) * 180;
  return [lon, lat];
}

export function WorldMapMapbox({ selected, onSelect }: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!TOKEN) return;
      await Mapbox.setAccessToken(TOKEN);
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isoCodes = useMemo(
    () => countries.map((c) => iso2Of(c.slug)).filter((v): v is string => !!v),
    [],
  );

  const selectedIso = selected ? iso2Of(selected) : null;

  const labelCollection = useMemo(() => {
    const bySlug = new Map(map.countries.map((c) => [c.slug, c]));
    return {
      type: 'FeatureCollection' as const,
      features: countries.flatMap((c) => {
        const shape = bySlug.get(c.slug);
        const iso = iso2Of(c.slug);
        if (!shape || !iso) return [];
        const [lon, lat] = svgToLonLat(shape.cx, shape.cy);
        return [
          {
            type: 'Feature' as const,
            id: c.slug,
            properties: {
              slug: c.slug,
              iso,
              label: `${flagOf(c.slug)} ${c.nameJa}`,
            },
            geometry: { type: 'Point' as const, coordinates: [lon, lat] },
          },
        ];
      }),
    };
  }, []);

  const countryFilter = useMemo(
    () =>
      [
        'all',
        ['==', ['get', 'disputed'], 'false'],
        WORLDVIEW_FILTER,
        ['in', ['get', 'iso_3166_1'], ['literal', isoCodes]],
      ] as unknown[],
    [isoCodes],
  );

  const selectedFilter = useMemo(
    () =>
      [
        'all',
        ['==', ['get', 'disputed'], 'false'],
        WORLDVIEW_FILTER,
        ['==', ['get', 'iso_3166_1'], selectedIso ?? '__none__'],
      ] as unknown[],
    [selectedIso],
  );

  if (!TOKEN) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackTitle}>Mapbox トークンが未設定です</Text>
        <Text style={styles.fallbackBody}>
          プロジェクト直下に `.env` を作り、EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN を設定してください。
        </Text>
      </View>
    );
  }

  if (!ready) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        styleURL={StyleURL.Dark}
        projection="globe"
        compassEnabled={false}
        scaleBarEnabled={false}
        logoEnabled
        attributionEnabled>
        <Camera
          defaultSettings={{
            centerCoordinate: [20, 18],
            zoomLevel: 1.35,
            pitch: 0,
            heading: 0,
          }}
          minZoomLevel={0.8}
          maxZoomLevel={8}
        />
        <Atmosphere
          style={{
            color: 'rgb(14, 23, 48)',
            highColor: 'rgb(36, 92, 160)',
            horizonBlend: 0.04,
            spaceColor: palette.bg,
            starIntensity: 0.45,
          }}
        />

        <VectorSource
          id="country-boundaries"
          url="mapbox://mapbox.country-boundaries-v1"
          onPress={(e) => {
            const iso = e.features?.[0]?.properties?.iso_3166_1 as string | undefined;
            const slug = slugFromIso2(iso);
            if (slug && countryBySlug.has(slug)) onSelect(slug);
          }}>
          <FillLayer
            id="countries-active-fill"
            sourceLayerID="country_boundaries"
            filter={countryFilter as never}
            style={{
              fillColor: palette.landActive,
              fillOpacity: 0.55,
              fillOutlineColor: palette.accent,
            }}
          />
          <FillLayer
            id="countries-selected-fill"
            sourceLayerID="country_boundaries"
            filter={selectedFilter as never}
            style={{
              fillColor: palette.landSelected,
              fillOpacity: 0.8,
            }}
          />
          <LineLayer
            id="countries-active-line"
            sourceLayerID="country_boundaries"
            filter={countryFilter as never}
            style={{
              lineColor: palette.accent,
              lineWidth: 0.8,
              lineOpacity: 0.85,
            }}
          />
        </VectorSource>

        <ShapeSource
          id="country-labels"
          shape={labelCollection}
          hitbox={{ width: 44, height: 44 }}
          onPress={(e) => {
            const slug = e.features?.[0]?.properties?.slug as string | undefined;
            if (slug && countryBySlug.has(slug)) onSelect(slug);
          }}>
          <SymbolLayer
            id="country-label-symbols"
            style={{
              textField: ['get', 'label'],
              textSize: [
                'interpolate',
                ['linear'],
                ['zoom'],
                1.4,
                0,
                2.2,
                11,
                4,
                15,
                6,
                18,
              ],
              textColor: '#FFFFFF',
              textHaloColor: palette.bg,
              textHaloWidth: 1.4,
              textAllowOverlap: false,
              textIgnorePlacement: false,
              textOptional: true,
              textAnchor: 'center',
              textOffset: [0, 0.2],
            }}
          />
        </ShapeSource>
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.ocean, overflow: 'hidden' },
  map: { flex: 1 },
  fallback: {
    flex: 1,
    backgroundColor: palette.ocean,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  fallbackTitle: { color: palette.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  fallbackBody: { color: palette.textDim, fontSize: 13, textAlign: 'center', lineHeight: 20 },
});
