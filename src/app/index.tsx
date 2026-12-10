import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ElementRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { WorldMap } from '@/components/world-map';
import { palette } from '@/constants/palette';
import { Channel, channels, countries, countryBySlug, thumbUrl } from '@/data';
import { flagOf } from '@/data/flags';
import { useChannelsByCountry } from '@/hooks/use-channels';
import { countryName, genreLabel, isJapanese, langLabel, t } from '@/i18n';

const DEFAULT_PANEL_RATIO = 0.46;
const MIN_PANEL_RATIO = 0.22;
const MIN_PANEL_PX = 180;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<ElementRef<typeof TextInput>>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<string | null>(null);
  const [mapH, setMapH] = useState(0);
  const lastPanelH = useRef(0);

  const panelHAnim = useSharedValue(0);
  const dragStartH = useSharedValue(0);
  const mapHShared = useSharedValue(0);

  const dismissInput = useCallback(() => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const selectCountry = useCallback((slug: string) => {
    setSelected(slug);
    setGenre(null);
    setQuery('');
    inputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const clearCountry = useCallback(() => {
    setSelected(null);
    setGenre(null);
  }, []);

  const persistPanelH = useCallback((h: number) => {
    lastPanelH.current = h;
  }, []);

  useEffect(() => {
    mapHShared.set(mapH);
  }, [mapH, mapHShared]);

  useEffect(() => {
    if (!selected || mapH <= 0) return;
    const minH = Math.min(Math.max(MIN_PANEL_PX, mapH * MIN_PANEL_RATIO), mapH);
    const next =
      lastPanelH.current > 0
        ? Math.max(minH, Math.min(mapH, lastPanelH.current))
        : Math.round(mapH * DEFAULT_PANEL_RATIO);
    panelHAnim.set(next);
    lastPanelH.current = next;
  }, [selected, mapH, panelHAnim]);

  const onMapWrapLayout = useCallback((e: LayoutChangeEvent) => {
    setMapH(e.nativeEvent.layout.height);
  }, []);

  const pan = usePanGesture({
    onBegin: () => {
      dragStartH.set(panelHAnim.get());
    },
    onUpdate: (e) => {
      const maxH = mapHShared.get();
      if (maxH <= 0) return;
      const minH = Math.min(Math.max(MIN_PANEL_PX, maxH * MIN_PANEL_RATIO), maxH);
      // Finger up (negative changeY) → taller panel; finger down → shorter
      const next = Math.max(minH, Math.min(maxH, panelHAnim.get() - e.changeY));
      panelHAnim.set(next);
    },
    onDeactivate: () => {
      scheduleOnRN(persistPanelH, panelHAnim.get());
    },
  });

  const panelStyle = useAnimatedStyle(() => ({
    height: panelHAnim.get(),
  }));

  const info = selected ? countryBySlug.get(selected) : undefined;
  const { channels: allChannels, loading: channelsLoading } = useChannelsByCountry(selected ?? undefined);
  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allChannels) counts.set(c.genre, (counts.get(c.genre) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [allChannels]);
  const channelList = genre ? allChannels.filter((c) => c.genre === genre) : allChannels;

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return [];
    return countries.filter(
      (c) => c.nameJa.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q),
    );
  }, [q]);
  const searching = q.length > 0;

  const openChannel = useCallback((item: Channel) => {
    router.push({
      pathname: '/watch/[country]/[channel]',
      params: { country: item.country, channel: item.slug },
    });
  }, []);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={palette.textDim}
          style={styles.search}
          clearButtonMode="while-editing"
          returnKeyType="search"
          onSubmitEditing={dismissInput}
        />
      </View>

      <View
        style={styles.mapWrap}
        onLayout={onMapWrapLayout}
        onStartShouldSetResponderCapture={() => {
          dismissInput();
          return false;
        }}>
        <WorldMap selected={selected} onSelect={selectCountry} onPressEmpty={clearCountry} />
        {!selected ? (
          <View pointerEvents="none" style={styles.mapHint}>
            <Text style={styles.mapHintText}>
              {t('mapHint', { countries: countries.length, channels: channels.length })}
            </Text>
          </View>
        ) : null}

        {searching ? (
          <View
            style={styles.results}
            onStartShouldSetResponderCapture={() => {
              dismissInput();
              return false;
            }}>
            <FlatList
              data={filtered}
              keyExtractor={(c) => c.slug}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{ paddingBottom: insets.bottom + 8 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => selectCountry(item.slug)}
                  style={({ pressed }) => [styles.countryRow, pressed && styles.rowPressed]}>
                  <Text style={styles.flag}>{flagOf(item.slug)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{countryName(item)}</Text>
                    {isJapanese() ? <Text style={styles.rowSub}>{item.nameEn}</Text> : null}
                  </View>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.count}</Text>
                  </View>
                </Pressable>
              )}
              ListEmptyComponent={<Text style={styles.empty}>{t('noCountries')}</Text>}
            />
          </View>
        ) : null}

        {selected && info && !searching ? (
          <Animated.View style={[styles.panel, panelStyle]}>
            <GestureDetector gesture={pan}>
              <Animated.View>
                <View style={styles.dragHandle}>
                  <View style={styles.dragPill} />
                </View>
                <View style={styles.panelHeader}>
                  <Text style={styles.panelTitle}>
                    {flagOf(selected)} {countryName(info)}
                  </Text>
                  <Text style={styles.panelSub}>
                    {isJapanese() ? `${info.nameEn} ・ ` : ''}
                    {channelsLoading ? '…' : t('channelCount', { count: allChannels.length })}
                  </Text>
                </View>
              </Animated.View>
            </GestureDetector>

            {channelsLoading ? (
              <View style={styles.panelLoading}>
                <ActivityIndicator color={palette.accent} />
              </View>
            ) : (
              <>
                {genres.length > 1 ? (
                  <View style={styles.chipsBar}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chips}>
                      <Chip
                        label={t('allGenres', { count: allChannels.length })}
                        active={!genre}
                        onPress={() => setGenre(null)}
                      />
                      {genres.map(([g, n]) => (
                        <Chip
                          key={g}
                          label={`${genreLabel(g)} ${n}`}
                          active={genre === g}
                          onPress={() => setGenre(g)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                <FlatList
                  data={channelList}
                  keyExtractor={(c) => c.slug}
                  style={styles.channelList}
                  contentContainerStyle={{
                    paddingBottom: Math.max(insets.bottom, 8) + 8,
                  }}
                  ListEmptyComponent={
                    <Text style={styles.panelEmpty}>{t('noChannels')}</Text>
                  }
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => openChannel(item)}
                      style={({ pressed }) => [styles.channelRow, pressed && { opacity: 0.6 }]}>
                      <View style={styles.thumbWrap}>
                        <Image
                          source={{ uri: thumbUrl(item) }}
                          style={styles.thumb}
                          contentFit="cover"
                          transition={150}
                        />
                        <View style={styles.liveTag}>
                          <Text style={styles.liveText}>LIVE</Text>
                        </View>
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={styles.channelName} numberOfLines={2}>
                          {item.name}
                        </Text>
                        <Text style={styles.channelMeta} numberOfLines={1}>
                          {genreLabel(item.genre)}
                          {item.lang ? ` ・ ${langLabel(item.lang)}` : ''}
                        </Text>
                      </View>
                    </Pressable>
                  )}
                />
              </>
            )}
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  header: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
    backgroundColor: palette.bg,
  },
  search: {
    backgroundColor: palette.surface,
    color: palette.text,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  mapWrap: { flex: 1 },
  mapHint: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(11,16,32,0.75)',
  },
  mapHintText: { color: palette.textDim, fontSize: 11 },
  results: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(11,16,32,0.94)',
    zIndex: 2,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowPressed: { backgroundColor: palette.surface },
  flag: { fontSize: 26 },
  rowTitle: { color: palette.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: palette.textDim, fontSize: 12, marginTop: 2 },
  badge: {
    minWidth: 36,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: palette.surfaceHigh,
    alignItems: 'center',
  },
  badgeText: { color: palette.accent, fontWeight: '700', fontVariant: ['tabular-nums'] },
  empty: { color: palette.textDim, textAlign: 'center', marginTop: 24 },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: palette.bg,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    zIndex: 1,
    overflow: 'hidden',
  },
  dragHandle: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 6,
  },
  dragPill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.textDim,
    opacity: 0.7,
  },
  panelHeader: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 4,
    gap: 2,
  },
  panelTitle: { color: palette.text, fontSize: 18, fontWeight: '700' },
  panelSub: { color: palette.textDim, fontSize: 12 },
  panelLoading: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  panelEmpty: { color: palette.textDim, textAlign: 'center', paddingVertical: 24 },
  chipsBar: { flexGrow: 0, flexShrink: 0 },
  chips: { gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  chipActive: { backgroundColor: palette.accent, borderColor: palette.accent },
  chipText: { color: palette.text, fontSize: 13 },
  chipTextActive: { color: palette.bg, fontWeight: '700' },
  channelList: { flex: 1, backgroundColor: palette.bg },
  channelRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  thumbWrap: {
    width: 128,
    aspectRatio: 16 / 9,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: palette.surface,
  },
  thumb: { width: '100%', height: '100%' },
  liveTag: {
    position: 'absolute',
    left: 6,
    top: 6,
    backgroundColor: palette.live,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  liveText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  channelName: { color: palette.text, fontSize: 15, fontWeight: '600' },
  channelMeta: { color: palette.textDim, fontSize: 12 },
});
