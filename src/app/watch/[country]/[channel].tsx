import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TvPlayer } from '@/components/tv-player';
import { palette } from '@/constants/palette';
import { countryBySlug, thumbUrl, youtubeUrl } from '@/data';
import { flagOf } from '@/data/flags';
import { useChannel, useChannelsByCountry } from '@/hooks/use-channels';
import { countryName, genreLabel, langLabel, t } from '@/i18n';

function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function WatchScreen() {
  const params = useLocalSearchParams<{ country: string; channel: string }>();
  const country = param(params.country) ?? '';
  const channel = param(params.channel) ?? '';
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { channel: ch, loading: loadingChannel } = useChannel(country || undefined, channel || undefined);
  const { channels: countryChannels, loading: loadingList } = useChannelsByCountry(country || undefined);
  const info = countryBySlug.get(country);
  const [reloadKey, setReloadKey] = useState(0);
  const others = useMemo(
    () => countryChannels.filter((c) => c.slug !== channel),
    [countryChannels, channel],
  );

  if (loadingChannel) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.accent} />
      </View>
    );
  }

  if (!ch || !info) {
    return (
      <View style={styles.center}>
        <Text style={styles.dim}>{t('channelNotFound')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: ch.name }} />
      <FlatList
        data={loadingList ? [] : others}
        keyExtractor={(c) => c.slug}
        contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: insets.bottom + 16 }}
        ListHeaderComponent={
          <View>
            <TvPlayer videoId={ch.yt} reloadKey={reloadKey} />
            <View style={styles.info}>
              <Text style={styles.title}>{ch.name}</Text>
              <Text style={styles.meta}>
                {flagOf(country)} {countryName(info)} ・ {genreLabel(ch.genre)}
                {ch.lang ? ` ・ ${langLabel(ch.lang)}` : ''}
              </Text>
              <View style={styles.actions}>
                <Action label={t('reload')} onPress={() => setReloadKey((k) => k + 1)} />
                <Action label={t('openYoutube')} onPress={() => Linking.openURL(youtubeUrl(ch))} />
              </View>
              <Text style={styles.note}>{t('playbackNote')}</Text>
              {!loadingList && others.length > 0 && (
                <Text style={styles.section}>{t('otherChannels', { country: countryName(info) })}</Text>
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.replace({
                pathname: '/watch/[country]/[channel]',
                params: { country: item.country, channel: item.slug },
              })
            }
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
            <Image source={{ uri: thumbUrl(item) }} style={styles.thumb} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.rowMeta}>{genreLabel(item.genre)}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg },
  dim: { color: palette.textDim },
  info: { padding: 16, gap: 6 },
  title: { color: palette.text, fontSize: 20, fontWeight: '700' },
  meta: { color: palette.textDim, fontSize: 13 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  actionText: { color: palette.text, fontSize: 13, fontWeight: '600' },
  note: { color: palette.textDim, fontSize: 11, marginTop: 4 },
  section: { color: palette.text, fontSize: 15, fontWeight: '700', marginTop: 16 },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 6, alignItems: 'center' },
  thumb: { width: 112, aspectRatio: 16 / 9, borderRadius: 6, backgroundColor: palette.surface },
  rowName: { color: palette.text, fontSize: 14, fontWeight: '600' },
  rowMeta: { color: palette.textDim, fontSize: 12, marginTop: 2 },
});
