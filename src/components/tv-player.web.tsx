import { createElement, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = { videoId: string; reloadKey: number };

/** YouTube embed iframe for web. */
export function TvPlayer({ videoId, reloadKey }: Props) {
  const src = useMemo(
    () =>
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?playsinline=1&autoplay=1&rel=0&modestbranding=1`,
    [videoId],
  );

  return (
    <View style={styles.box}>
      {createElement('iframe', {
        key: `${videoId}-${reloadKey}`,
        src,
        title: 'YouTube player',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
        allowFullScreen: true,
        referrerPolicy: 'strict-origin-when-cross-origin',
        style: { border: 0, width: '100%', height: '100%', background: '#000' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', maxHeight: 560 },
});
