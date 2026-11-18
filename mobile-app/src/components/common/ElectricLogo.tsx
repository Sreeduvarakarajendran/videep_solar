import React, { useMemo } from 'react';
import { View, StyleSheet, Platform, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { ELECTRIC_LOGO_BUNDLE } from './electric-logo/bundleSource';
import { VIDEEP_EMBLEM_DATA_URI } from './electric-logo/emblemBase64';
import { colors } from '../../config/theme';

export interface ElectricLogoProps {
  /** Logo source as a data URI, local asset, or URL. Defaults to the Videep Solar emblem mark. */
  src?: string;
  /** Primary electric strand color. Defaults to root theme amber500 (#F59E0B) */
  color?: string;
  /** Ambient electrical aura/glow color. Defaults to theme amber200 (#FDE68A) */
  glowColor?: string;
  /** Relative scale of the logo inside the canvas (0.1 - 1.0). Default: 0.65 */
  scale?: number;
  /** Number of electrical filaments tracing the outline (1 - 6). Default: 3 */
  strands?: number;
  /** Large wave distortion amplitude (0.0 - 2.0). Default: 0.4 */
  bend?: number;
  /** Fine crackle / jitter detail (0.0 - 3.0). Default: 0.8 */
  crackle?: number;
  /** Frequency of leaping electrical arcs (0.0 - 2.0). Default: 0.5 */
  arcs?: number;
  /** Animation flow speed multiplier. Default: 1.5 */
  speed?: number;
  /** Whether the animation responds to touch/pointer interactions. Default: false */
  interactive?: boolean;
  /** Overall pulse brightness intensity. Default: 0.8 */
  intensity?: number;
  /** Bloom/glow power. Default: 0.8 */
  glow?: number;
  /** Line width of the core electric strand. Default: 1.3 */
  thickness?: number;
  /** Shimmer / flicker amplitude (0.0 - 1.0). Default: 0.25 */
  flicker?: number;
  /** Interior fill glow intensity. Default: 0 */
  fill?: number;
  /** Touch interaction charging intensity. Default: 0 */
  cursorIntensity?: number;
  /** Touch interaction charging radius in pixels. Default: 80 */
  cursorRadius?: number;
  /** Light background ink mode vs dark glow mode. Default: 'light' */
  theme?: 'light' | 'dark';
  /** Width of the component container. Default: 220 */
  width?: number | string;
  /** Height of the component container. Default: 170 */
  height?: number | string;
  /** Optional container style overrides */
  style?: ViewStyle;
}

const generateHtml = (config: Record<string, any>): string => {
  const configJson = JSON.stringify(config);
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100%;
      height: 100%;
      background: transparent !important;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }
    #container {
      width: 100%;
      height: 100%;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent !important;
    }
    canvas {
      display: block;
      width: 100% !important;
      height: 100% !important;
      background: transparent !important;
    }
    /* Hardware-Accelerated Resilient Fallback */
    .electric-fallback {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .fallback-halo {
      position: absolute;
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(245, 158, 11, 0.45) 0%, rgba(253, 230, 138, 0.2) 60%, transparent 75%);
      animation: fallbackPulse 1.8s ease-in-out infinite;
    }
    .fallback-img {
      width: 84px;
      height: 84px;
      object-fit: contain;
      filter: drop-shadow(0 0 12px rgba(245, 158, 11, 0.75));
    }
    @keyframes fallbackPulse {
      0%, 100% { transform: scale(0.92); opacity: 0.65; }
      50% { transform: scale(1.15); opacity: 1.0; }
    }
  </style>
</head>
<body>
  <div id="container"></div>
  <script>
${ELECTRIC_LOGO_BUNDLE}
  </script>
  <script>
    (function() {
      var container = document.getElementById('container');
      var cfg = ${configJson};

      function renderFallback() {
        container.innerHTML = '<div class="electric-fallback"><div class="fallback-halo"></div><img class="fallback-img" src="' + cfg.src + '" alt="Videep Solar" /></div>';
      }

      try {
        if (window.createElectricLogo) {
          window._electricInstance = window.createElectricLogo(container, {
            src: cfg.src,
            color: cfg.color,
            glowColor: cfg.glowColor,
            scale: cfg.scale,
            strands: cfg.strands,
            bend: cfg.bend,
            crackle: cfg.crackle,
            arcs: cfg.arcs,
            speed: cfg.speed,
            interactive: cfg.interactive,
            intensity: cfg.intensity,
            glow: cfg.glow,
            thickness: cfg.thickness,
            flicker: cfg.flicker,
            fill: cfg.fill,
            cursorIntensity: cfg.cursorIntensity,
            cursorRadius: cfg.cursorRadius,
            theme: cfg.theme,
            onFallback: renderFallback
          });
        } else {
          renderFallback();
        }
      } catch (e) {
        console.warn('ElectricLogo fallback triggered:', e);
        renderFallback();
      }
    })();
  </script>
</body>
</html>`;
};

const ElectricLogoComponent: React.FC<ElectricLogoProps> = ({
  src = VIDEEP_EMBLEM_DATA_URI,
  color = colors.brand.amber500,
  glowColor = colors.brand.amber200,
  scale = 0.65,
  strands = 3,
  bend = 0.4,
  crackle = 0.8,
  arcs = 0.5,
  speed = 1.5,
  interactive = false,
  intensity = 0.8,
  glow = 0.8,
  thickness = 1.3,
  flicker = 0.25,
  fill = 0,
  cursorIntensity = 0,
  cursorRadius = 80,
  theme = 'light',
  width = 220,
  height = 170,
  style
}) => {
  const html = useMemo(() => {
    return generateHtml({
      src,
      color,
      glowColor,
      scale,
      strands,
      bend,
      crackle,
      arcs,
      speed,
      interactive,
      intensity,
      glow,
      thickness,
      flicker,
      fill,
      cursorIntensity,
      cursorRadius,
      theme
    });
  }, [
    src,
    color,
    glowColor,
    scale,
    strands,
    bend,
    crackle,
    arcs,
    speed,
    interactive,
    intensity,
    glow,
    thickness,
    flicker,
    fill,
    cursorIntensity,
    cursorRadius,
    theme
  ]);

  const webViewSource = useMemo(() => ({ html }), [html]);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { width, height }, style]}>
        <iframe
          srcDoc={html}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: 'transparent',
            pointerEvents: interactive ? 'auto' : 'none'
          } as any}
          title="ElectricLogo"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { width, height }, style]}>
      <WebView
        originWhitelist={['*']}
        source={webViewSource}
        style={styles.webView}
        containerStyle={styles.webViewContainer}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        javaScriptEnabled={true}
        domStorageEnabled={true}
        androidHardwareAccelerationDisabled={false}
        scalesPageToFit={false}
        pointerEvents={interactive ? 'auto' : 'none'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  webView: {
    backgroundColor: 'transparent',
    width: '100%',
    height: '100%'
  },
  webViewContainer: {
    backgroundColor: 'transparent',
    width: '100%',
    height: '100%'
  }
});

export const ElectricLogo = React.memo(ElectricLogoComponent);
export default ElectricLogo;
