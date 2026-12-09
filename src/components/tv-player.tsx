import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { palette } from '@/constants/palette';

type Props = { videoId: string; reloadKey: number };

function playerHtml(videoId: string) {
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?playsinline=1&autoplay=1&rel=0&modestbranding=1`;
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    html, body { margin: 0; padding: 0; background: #000; width: 100%; height: 100%; overflow: hidden; }
    iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  </style>
</head>
<body>
  <iframe
    src="${src}"
    title="YouTube player"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
    allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin"
  ></iframe>
</body>
</html>`;
}

export function TvPlayer({ videoId, reloadKey }: Props) {
  const html = useMemo(() => playerHtml(videoId), [videoId]);

  return (
    <View style={styles.box}>
      <WebView
        key={`${videoId}-${reloadKey}`}
        source={{ html, baseUrl: 'https://www.youtube-nocookie.com' }}
        style={styles.web}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        setSupportMultipleWindows={false}
        scrollEnabled={false}
        bounces={false}
        // YouTube blocks bare WebView loads without a document Referer (Error 153).
        // HTML + baseUrl supplies one; do not intercept navigations inside the player.
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  web: { flex: 1, backgroundColor: palette.bg },
});
