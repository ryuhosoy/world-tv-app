import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { palette } from '@/constants/palette';

type Props = { url: string; reloadKey: number };

// Trim the embed widget down to the bare player and start playback.
const HIDE_CSS =
  'html,body{background:#000!important;overflow:hidden!important}' +
  '.w{border:0!important;border-radius:0!important;background:#000!important}' +
  '.tvh,.ft,.row,.note,.brand,a[data-embed-more]{display:none!important}' +
  '.tvp{margin:0!important;border-radius:0!important}';

const INJECT_BEFORE = `
(function () {
  var css = document.createElement('style');
  css.textContent = ${JSON.stringify(HIDE_CSS)};
  (document.head || document.documentElement).appendChild(css);
})();
true;
`;

const INJECT = `
(function () {
  var css = document.createElement('style');
  css.textContent = ${JSON.stringify(HIDE_CSS)};
  (document.head || document.documentElement).appendChild(css);
  document.querySelectorAll('.tvh,.ft,.row,.note,.brand,a[data-embed-more]').forEach(function (el) {
    el.remove();
  });
  function play() {
    var b = document.querySelector('[data-yt]');
    if (b && !b.querySelector('iframe')) b.click();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', play); else play();
})();
true;
`;

export function TvPlayer({ url, reloadKey }: Props) {
  return (
    <View style={styles.box}>
      <WebView
        key={reloadKey}
        source={{ uri: url }}
        style={styles.web}
        injectedJavaScriptBeforeContentLoaded={INJECT_BEFORE}
        injectedJavaScript={INJECT}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['https://*']}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(req) => {
          // the player lives in a sub-frame; only the embed page itself may load at top level
          if (req.isTopFrame === false) return true;
          if (req.url.startsWith(url)) return true;
          WebBrowser.openBrowserAsync(req.url);
          return false;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  web: { flex: 1, backgroundColor: palette.bg },
});
