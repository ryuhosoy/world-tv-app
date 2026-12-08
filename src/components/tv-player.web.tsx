import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = { url: string; reloadKey: number };

/** On web the embed page is used as-is in an iframe (it's built for that). */
export function TvPlayer({ url, reloadKey }: Props) {
  return (
    <View style={styles.box}>
      {createElement('iframe', {
        key: reloadKey,
        src: url,
        title: 'TV player',
        allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
        allowFullScreen: true,
        style: { border: 0, width: '100%', height: '100%', background: '#000' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', maxHeight: 560 },
});
