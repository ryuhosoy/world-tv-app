import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { G, Image as SvgImage, Path, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { palette } from '@/constants/palette';
import { countryBySlug, map } from '@/data';
import { iso2Of } from '@/data/flags';

type ViewBox = { x: number; y: number; w: number; h: number };

const MAX_ZOOM = 12;
const BORDER_PX = 0.9;
/** Label size on screen (px) grows as the map is zoomed in. */
function labelScreenPx(zoom: number) {
  return Math.min(22, Math.max(8, 7 + 4.2 * Math.log2(Math.max(1, zoom))));
}

type Props = {
  selected?: string | null;
  onSelect: (slug: string) => void;
  onPressEmpty?: () => void;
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
  onPressEmpty,
  strokeWidth,
}: {
  selected?: string | null;
  onSelect: (slug: string) => void;
  onPressEmpty?: () => void;
  strokeWidth: number;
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
            stroke={palette.border}
            strokeWidth={strokeWidth}
            onPress={has ? () => onSelect(c.slug) : onPressEmpty}
          />
        );
      })}
    </G>
  );
});

export function WorldMapSvg({ selected, onSelect, onPressEmpty }: Props) {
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

  // Pan to the selected country without changing zoom (above the bottom panel).
  useEffect(() => {
    if (!selected || !size) return;
    const shape = map.countries.find((c) => c.slug === selected);
    if (!shape) return;
    setVb((prev) => {
      if (!prev) return prev;
      return clampViewBox(
        {
          x: shape.cx - prev.w / 2,
          y: shape.cy - prev.h * 0.28,
          w: prev.w,
          h: prev.h,
        },
        size.width,
        size.height,
      );
    });
  }, [selected, size]);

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

  const labels = useMemo(() => {
    const byCountry = new Map(map.countries.map((c) => [c.slug, c]));
    return [...countryBySlug.values()]
      .map((c) => ({ country: c, shape: byCountry.get(c.slug) }))
      .filter((m) => m.shape);
  }, []);

  const unit = vb && size ? vb.w / size.width : 1;
  const cover = size ? zoomBounds(size.width, size.height).cover : 1;
  const zoom = vb ? cover / vb.w : 1;
  const fontSize = labelScreenPx(zoom) * unit;
  const strokeWidth = BORDER_PX * unit;

  return (
    <View style={styles.container} onLayout={onLayout}>
      {size && vb ? (
        <GestureDetector gesture={gesture}>
          <Animated.View style={[styles.layer, { transformOrigin: 'top left' }, animatedStyle]}>
            <Svg width={size.width} height={size.height} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}>
              <Rect
                x={-map.width}
                y={-map.height}
                width={map.width * 3}
                height={map.height * 3}
                fill={palette.ocean}
                onPress={onPressEmpty}
              />
              <Countries
                selected={selected}
                onSelect={onSelect}
                onPressEmpty={onPressEmpty}
                strokeWidth={strokeWidth}
              />
              {labels.map(({ country, shape }) => {
                const iso = iso2Of(country.slug);
                if (!iso) return null;
                const flagW = fontSize * 1.7;
                const flagH = fontSize * 1.15;
                return (
                  <G key={country.slug} onPress={() => onSelect(country.slug)}>
                    <SvgImage
                      x={shape!.cx - flagW / 2}
                      y={shape!.cy - flagH / 2}
                      width={flagW}
                      height={flagH}
                      href={{ uri: `https://flagcdn.com/w80/${iso.toLowerCase()}.png` }}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </G>
                );
              })}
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
