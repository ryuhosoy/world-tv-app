import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette } from '@/constants/palette';
import { countryBySlug, thumbUrl } from '@/data';
import { flagOf } from '@/data/flags';
import { useChannelsByCountry } from '@/hooks/use-channels';
import { countryName, genreLabel, langLabel, t } from '@/i18n';

function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function CountryScreen() {
  const params = useLocalSearchParams<{ country: string }>();
  const country = param(params.country) ?? '';
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const info = countryBySlug.get(country);
  const { channels: all, loading, error } = useChannelsByCountry(country || undefined);
  const [genre, setGenre] = useState<string | null>(null);

  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of all) counts.set(c.genre, (counts.get(c.genre) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const list = genre ? all.filter((c) => c.genre === genre) : all;

  if (!info) {
    return (
      <View style={styles.center}>
        <Text style={styles.dim}>{t('countryNotFound')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: `${flagOf(country)} ${countryName(info)}` }} />
      {loading ? (
        <View style={[styles.center, { paddingTop: headerHeight }]}>
          <ActivityIndicator color={palette.accent} />
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(c) => c.slug}
          contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: insets.bottom + 16 }}
          ListHeaderComponent={
            error ? (
              <Text style={styles.error}>{error}</Text>
            ) : genres.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chips}>
                <Chip
                  label={t('allGenres', { count: all.length })}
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
            ) : (
              <Text style={styles.count}>{t('channelCount', { count: all.length })}</Text>
            )
          }
          ListEmptyComponent={<Text style={styles.empty}>{t('noChannels')}</Text>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/watch/[country]/[channel]',
                  params: { country: item.country, channel: item.slug },
                })
              }
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <View style={styles.thumbWrap}>
                <Image source={{ uri: thumbUrl(item) }} style={styles.thumb} contentFit="cover" transition={150} />
                <View style={styles.liveTag}>
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {genreLabel(item.genre)}
                  {item.lang ? ` ・ ${langLabel(item.lang)}` : ''}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg },
  dim: { color: palette.textDim },
  error: { color: palette.live, paddingHorizontal: 16, paddingVertical: 12 },
  empty: { color: palette.textDim, paddingHorizontal: 16, paddingVertical: 24, textAlign: 'center' },
  count: { color: palette.textDim, paddingHorizontal: 16, paddingVertical: 12 },
  chips: { gap: 8, paddingHorizontal: 12, paddingVertical: 12 },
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
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' },
  thumbWrap: { width: 144, aspectRatio: 16 / 9, borderRadius: 8, overflow: 'hidden', backgroundColor: palette.surface },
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
  name: { color: palette.text, fontSize: 15, fontWeight: '600' },
  meta: { color: palette.textDim, fontSize: 12 },
});
