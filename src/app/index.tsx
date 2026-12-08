import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorldMap } from '@/components/world-map';
import { palette } from '@/constants/palette';
import { channels, countries } from '@/data';
import { flagOf } from '@/data/flags';

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const openCountry = useCallback((slug: string) => {
    setSelected(slug);
    router.push({ pathname: '/country/[country]', params: { country: slug } });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) => c.nameJa.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <View style={styles.screen}>
      <View style={styles.mapWrap}>
        <WorldMap selected={selected} onSelect={openCountry} />
        <View pointerEvents="none" style={styles.mapHint}>
          <Text style={styles.mapHintText}>
            {countries.length}か国・{channels.length}チャンネル ｜ ピンチで拡大・国をタップ
          </Text>
        </View>
      </View>

      <View style={styles.listHeader}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="国名で検索（例: 日本, France）"
          placeholderTextColor={palette.textDim}
          style={styles.search}
          clearButtonMode="while-editing"
          autoCorrect={false}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.slug}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openCountry(item.slug)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
            <Text style={styles.flag}>{flagOf(item.slug)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{item.nameJa}</Text>
              <Text style={styles.rowSub}>{item.nameEn}</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.count}</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.empty}>該当する国がありません</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  mapWrap: { height: '48%', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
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
  listHeader: { padding: 12 },
  search: {
    backgroundColor: palette.surface,
    color: palette.text,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  row: {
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
});
