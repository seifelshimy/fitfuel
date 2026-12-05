// Mohamed Salim: Screen 3 — Barcode Scanner (the "Scan" tab).
// Phase 2 device feature: a real camera scan with expo-camera. The camera is only
// mounted on iOS and Android; on web and in the emulator the screen falls back to
// manual entry, so no platform shows a blank screen.
// All camera state (permission, scan lock, pause) comes from useScannerViewModel.

import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScannedProductCard } from '@/components/ScannedProductCard';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import { colors, fonts, spacing, typography } from '@/theme';
import { useScannerViewModel } from '@/viewmodels/useScannerViewModel';

const VIEWFINDER_HEIGHT = 260;
const CORNER = 30;

/** The lime line that sweeps the viewfinder while the camera is live. */
function ScanLine() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [spacing.xl, VIEWFINDER_HEIGHT - spacing.xl],
  });

  return <Animated.View style={[styles.scanLine, { transform: [{ translateY }] }]} />;
}

/** The lime brackets drawn over the camera, like a game targeting reticle. */
function Brackets() {
  return (
    <>
      <View style={[styles.corner, styles.topLeft]} />
      <View style={[styles.corner, styles.topRight]} />
      <View style={[styles.corner, styles.bottomLeft]} />
      <View style={[styles.corner, styles.bottomRight]} />
    </>
  );
}

/** Shown inside the viewfinder frame when there is no live camera to show. */
function ViewfinderMessage({
  icon,
  title,
  message,
  children,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.message}>
      <Ionicons name={icon} size={40} color={colors.violetSoft} />
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={[typography.body, styles.centered]}>{message}</Text>
      {children ? <View style={styles.messageAction}>{children}</View> : null}
    </View>
  );
}

export default function ScannerScreen() {
  const vm = useScannerViewModel();

  if (vm.isLoading) {
    return <LoadingState message="Loading scan history…" />;
  }
  if (vm.error) {
    return <ErrorState message={vm.error} onRetry={() => void vm.reload()} />;
  }

  const cameraLive = vm.cameraStage === 'ready' && !vm.isCameraPaused;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <Text style={typography.display}>Scan a tub</Text>
            <Text style={typography.body}>
              Point the camera at the barcode to check what is really inside.
            </Text>
          </View>
          <Tag
            label={cameraLive ? 'LIVE' : 'PAUSED'}
            color={cameraLive ? colors.success : colors.muted}
          />
        </View>

        {/* ---- Viewfinder ---- */}
        <View style={styles.viewfinder}>
          {vm.cameraStage === 'ready' ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              // Only the symbologies printed on supplement tubs.
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
              // Removing the handler stops the camera processing frames while a
              // lookup runs or a result is on screen.
              onBarcodeScanned={cameraLive ? vm.handleBarcodeScanned : undefined}
            />
          ) : null}

          {vm.cameraStage === 'loading' ? (
            <ViewfinderMessage
              icon="camera-outline"
              title="Starting camera"
              message="Checking whether FitFuel can use your camera."
            />
          ) : null}

          {vm.cameraStage === 'needsPermission' ? (
            <ViewfinderMessage
              icon="lock-closed-outline"
              title="Camera is off"
              message="FitFuel needs the camera to read supplement barcodes. You can always type the barcode instead."
            >
              <PrimaryButton
                label="Allow camera"
                icon="camera"
                onPress={() => void vm.requestPermission()}
              />
            </ViewfinderMessage>
          ) : null}

          {vm.cameraStage === 'blocked' ? (
            <ViewfinderMessage
              icon="settings-outline"
              title="Camera blocked"
              message="Camera access was turned off for FitFuel. Turn it back on in your phone settings, or type the barcode below."
            >
              <PrimaryButton label="Open settings" icon="open-outline" onPress={vm.openSettings} />
            </ViewfinderMessage>
          ) : null}

          {vm.cameraStage === 'unsupported' ? (
            <ViewfinderMessage
              icon="desktop-outline"
              title="No camera here"
              message="This device has no camera for FitFuel to use. Type the barcode below instead."
            />
          ) : null}

          {/* Dark scrim + resume button once a code has been read. */}
          {vm.cameraStage === 'ready' && vm.isCameraPaused ? (
            <View style={styles.pauseLayer}>
              <View style={styles.scrim} />
              <View style={styles.pauseContent}>
                {vm.isScanning ? (
                  <>
                    <Ionicons name="hourglass-outline" size={34} color={colors.accent} />
                    <Text style={styles.messageTitle}>Reading…</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={34} color={colors.accent} />
                    <Text style={styles.messageTitle}>Code captured</Text>
                    <View style={styles.messageAction}>
                      <PrimaryButton label="Scan another" icon="scan" onPress={vm.scanAgain} />
                    </View>
                  </>
                )}
              </View>
            </View>
          ) : null}

          {cameraLive ? <ScanLine /> : null}
          <Brackets />
        </View>

        {vm.scanError ? (
          <PixelCard borderColor={colors.danger} backgroundColor={colors.dangerSoft}>
            <View style={styles.errorRow} accessibilityLiveRegion="polite" accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{vm.scanError}</Text>
            </View>
          </PixelCard>
        ) : null}

        {vm.activeScan ? <ScannedProductCard product={vm.activeScan} /> : null}

        {/* ---- Manual entry: the fallback when the camera cannot be used ---- */}
        <PixelCard borderColor={colors.violet}>
          <Text style={typography.label}>Type a barcode instead</Text>
          <TextInput
            value={vm.barcodeInput}
            onChangeText={vm.setBarcodeInput}
            placeholder="e.g. 0748927028669"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            maxLength={14}
            accessibilityLabel="Barcode number"
            style={styles.input}
            onSubmitEditing={() => void vm.verifyInput()}
          />
          <PrimaryButton
            label={vm.isScanning ? 'Checking…' : 'Check barcode'}
            icon="shield-checkmark-outline"
            disabled={vm.isScanning || !vm.barcodeInput}
            onPress={() => void vm.verifyInput()}
          />
        </PixelCard>

        {/* ---- Demo samples, so the feature can be shown without a real tub ---- */}
        <View>
          <SectionHeader title="Verified samples" />
          {vm.samples.map((sample) => (
            <Pressable
              key={sample.barcode}
              onPress={() => void vm.quickScan(sample.barcode)}
              disabled={vm.isScanning}
              accessibilityRole="button"
              accessibilityLabel={`Scan sample ${sample.label}`}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Ionicons name="scan-outline" size={18} color={colors.accent} />
              <View style={styles.rowText}>
                <Text style={typography.subtitle}>{sample.label}</Text>
                <Text style={styles.mono}>{sample.barcode}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>

        {/* ---- History ---- */}
        <View>
          <SectionHeader
            title="Recent scans"
            actionLabel={vm.history.length ? 'Clear' : undefined}
            onAction={vm.history.length ? () => void vm.clearHistory() : undefined}
          />
          {vm.isEmpty ? (
            <EmptyState
              icon="barcode-outline"
              title="No scans yet"
              message="Scan a tub and it lands here so you can compare it later."
            />
          ) : (
            vm.history.map((item) => (
              <Pressable
                key={item.barcode}
                onPress={() => vm.selectScan(item)}
                accessibilityRole="button"
                accessibilityLabel={`Show ${item.name} again`}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <Ionicons
                  name={item.isAuthenticFitFuelPartner ? 'shield-checkmark' : 'globe-outline'}
                  size={18}
                  color={item.isAuthenticFitFuelPartner ? colors.success : colors.muted}
                />
                <View style={styles.rowText}>
                  <Text style={typography.subtitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.mono}>
                    {item.brand} · {item.barcode}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },

  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  titleText: { flex: 1, gap: spacing.xs },

  viewfinder: {
    height: VIEWFINDER_HEIGHT,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanLine: {
    position: 'absolute',
    top: 0,
    left: spacing.xl,
    right: spacing.xl,
    height: 2,
    backgroundColor: colors.accent,
  },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.accent },
  topLeft: { top: spacing.md, left: spacing.md, borderTopWidth: 4, borderLeftWidth: 4 },
  topRight: { top: spacing.md, right: spacing.md, borderTopWidth: 4, borderRightWidth: 4 },
  bottomLeft: { bottom: spacing.md, left: spacing.md, borderBottomWidth: 4, borderLeftWidth: 4 },
  bottomRight: { bottom: spacing.md, right: spacing.md, borderBottomWidth: 4, borderRightWidth: 4 },

  message: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  messageTitle: { fontFamily: fonts.pixel, fontSize: 18, color: colors.ink, textAlign: 'center' },
  messageAction: { marginTop: spacing.md, minWidth: 190 },
  centered: { textAlign: 'center' },

  // A separate opaque layer keeps the scrim out of the content's opacity.
  // The edges are written out instead of spreading StyleSheet.absoluteFill(Object):
  // spreading a registered style is not guaranteed to carry position: 'absolute'
  // through, and if it is dropped the scrim stops covering the camera.
  pauseLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.background,
    opacity: 0.88,
  },
  pauseContent: { alignItems: 'center', gap: spacing.sm },

  errorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  errorText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.danger },

  input: {
    minHeight: 50,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.md,
    fontFamily: fonts.mono,
    fontSize: 17,
    letterSpacing: 1,
    color: colors.ink,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowText: { flex: 1 },
  mono: { fontFamily: fonts.mono, fontSize: 12, color: colors.muted },
  pressed: { opacity: 0.8 },
});
