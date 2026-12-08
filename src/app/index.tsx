import { router, Stack } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorldMap } from '@/components/world-map';
import { palette } from '@/constants/palette';
import { channels, countries } from '@/data';
import { flagOf } from '@/data/flags';

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const dismissInput = useCallback(() => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const openCountry = useCallback((slug: string) => {
    setSelected(slug);
    setQuery('');
    inputRef.current?.blur();
    Keyboard.dismiss();
    router.push({ pathname: '/country/[country]', params: { country: slug } });
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return [];
    return countries.filter(
      (c) => c.nameJa.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q),
    );
  }, [q]);

  const searching = q.length > 0;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder="国名で検索（例: 日本, France）"
          placeholderTextColor={palette.textDim}
          style={styles.search}
          clearButtonMode="while-editing"
          returnKeyType="search"
          onSubmitEditing={dismissInput}
          // IME（日本語入力）を妨げないよう autoCorrect / autoCapitalize は触らない
        />
      </View>

      <View
        style={styles.mapWrap}
        onStartShouldSetResponderCapture={() => {
          dismissInput();
          return false;
        }}>
        <WorldMap selected={selected} onSelect={openCountry} />
        <View pointerEvents="none" style={styles.mapHint}>
          <Text style={styles.mapHintText}>
            {countries.length}か国・{channels.length}チャンネル ｜ ピンチで拡大・国をタップ
          </Text>
        </View>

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
        ) : null}
      </View>
    </View>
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
