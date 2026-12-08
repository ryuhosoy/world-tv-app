import { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { palette } from '@/constants/palette';
import { countryBySlug, map } from '@/data';

type ViewBox = { x: number; y: number; w: number; h: number };

const MAX_ZOOM = 12;
const MARKER_PX = 9;

type Props = {
  selected?: string | null;
  onSelect: (slug: string) => void;
};

/** Width (in map units) that shows the whole world vs. fills the container with no empty bands. */
function zoomBounds(width: number, height: number) {
  const byHeight = (map.height * width) / height;
  return { contain: Math.max(map.width, byHeight), cover: Math.min(map.width, byHeight) };
}

/** Start filled to the container (pannable sideways on a phone), centred on Europe/Africa. */
function initialViewBox(width: number, height: number): ViewBox {
  const w = zoomBounds(width, height).cover;
  const h = (w * height) / width;
  return { x: map.width * 0.53 - w / 2, y: (map.height - h) / 2, w, h };
}

function clampViewBox(vb: ViewBox, width: number, height: number): ViewBox {
  const { contain, cover } = zoomBounds(width, height);
  const w = Math.min(contain, Math.max(cover / MAX_ZOOM, vb.w));
  const h = (w * height) / width;
  const clampAxis = (pos: number, size: number, total: number) =>
    size >= total ? (total - size) / 2 : Math.min(total - size, Math.max(0, pos));
  // keep the zoom centred where the gesture left it
  const cx = vb.x + vb.w / 2;
  const cy = vb.y + vb.h / 2;
  return {
    w,
    h,
    x: clampAxis(cx - w / 2, w, map.width),
    y: clampAxis(cy - h / 2, h, map.height),
  };
}

const Countries = memo(function Countries({
  selected,
  onSelect,
}: {
  selected?: string | null;
  onSelect: (slug: string) => void;
}) {
  return (
    <G>
      {map.countries.map((c, i) => {
        const has = countryBySlug.has(c.slug);
        const fill = c.slug === selected ? palette.landSelected : has ? palette.landActive : palette.land;
        return (
          <Path
            key={`${c.slug}-${i}`}
            d={c.d}
            fill={fill}
            stroke={palette.ocean}
            strokeWidth={0.4}
            onPress={has ? () => onSelect(c.slug) : undefined}
          />
        );
      })}
    </G>
  );
});

export function WorldMap({ selected, onSelect }: Props) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [vb, setVb] = useState<ViewBox | null>(null);

  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!width || !height) return;
    setSize({ width, height });
    setVb((prev) => clampViewBox(prev ?? initialViewBox(width, height), width, height));
  };

  // After React commits the new viewBox, drop the temporary view transform so the map stays crisp.
  useLayoutEffect(() => {
    scale.set(1);
    tx.set(0);
    ty.set(0);
  }, [vb, scale, tx, ty]);

  const commit = useCallback(
    (s: number, x: number, y: number) => {
      if (!size) return;
      setVb((prev) => {
        if (!prev) return prev;
        const k = prev.w / size.width; // map units per screen px
        return clampViewBox(
          { x: prev.x + (-x / s) * k, y: prev.y + (-y / s) * k, w: prev.w / s, h: prev.h / s },
          size.width,
          size.height,
        );
      });
    },
    [size],
  );

  const pan = usePanGesture({
    minDistance: 8,
    onUpdate: (e) => {
      tx.set(tx.get() + e.changeX);
      ty.set(ty.get() + e.changeY);
    },
    onDeactivate: () => {
      scheduleOnRN(commit, scale.get(), tx.get(), ty.get());
    },
  });

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      const prev = scale.get();
      const next = prev * e.scaleChange;
      // zoom around the focal point
      tx.set(e.focalX - (e.focalX - tx.get()) * (next / prev));
      ty.set(e.focalY - (e.focalY - ty.get()) * (next / prev));
      scale.set(next);
    },
    onDeactivate: () => {
      scheduleOnRN(commit, scale.get(), tx.get(), ty.get());
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }],
  }));

  const markers = useMemo(() => {
    const byCountry = new Map(map.countries.map((c) => [c.slug, c]));
    return [...countryBySlug.values()]
      .map((c) => ({ country: c, shape: byCountry.get(c.slug) }))
      .filter((m) => m.shape);
  }, []);

  const unit = vb && size ? vb.w / size.width : 1;
  const r = MARKER_PX * unit;

  return (
    <View style={styles.container} onLayout={onLayout}>
      {size && vb ? (
        <GestureDetector gesture={gesture}>
          <Animated.View style={[styles.layer, { transformOrigin: 'top left' }, animatedStyle]}>
            <Svg width={size.width} height={size.height} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}>
              <Rect x={-map.width} y={-map.height} width={map.width * 3} height={map.height * 3} fill={palette.ocean} />
              <Countries selected={selected} onSelect={onSelect} />
              {markers.map(({ country, shape }) => (
                <G key={country.slug} onPress={() => onSelect(country.slug)}>
                  {/* larger transparent hit area for small countries */}
                  <Circle cx={shape!.cx} cy={shape!.cy} r={r * 1.8} fill="transparent" />
                  <Circle
                    cx={shape!.cx}
                    cy={shape!.cy}
                    r={r}
                    fill={country.slug === selected ? palette.text : palette.live}
                    stroke={palette.bg}
                    strokeWidth={1.2 * unit}
                  />
                  <SvgText
                    x={shape!.cx}
                    y={shape!.cy + r * 0.38}
                    fontSize={r * (country.count >= 100 ? 0.85 : 1.05)}
                    fontWeight="700"
                    fill={country.slug === selected ? palette.bg : '#fff'}
                    textAnchor="middle">
                    {country.count}
                  </SvgText>
                </G>
              ))}
            </Svg>
          </Animated.View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden', backgroundColor: palette.ocean },
  layer: { flex: 1 },
});
