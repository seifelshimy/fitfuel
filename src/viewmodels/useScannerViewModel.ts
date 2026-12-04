// Mohamed Salim: Barcode Scanner screen state, camera permission and scan history.
// Phase 2: the screen now scans with the real camera (expo-camera), so the camera
// permission, the "scan once" lock and the pause/resume state live here in the view
// model. The screen only renders what this hook returns (MVVM).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCameraPermissions } from 'expo-camera';
import { Linking, Platform } from 'react-native';
import { ScannedSupplement } from '@/models/fitness';
import {
  clearScanHistory,
  getScanHistory,
  lookupSupplementBarcode,
} from '@/services/scannerService';
import { haptics } from '@/utils/haptics';

export interface SampleBarcode {
  label: string;
  barcode: string;
}

export const SAMPLE_BARCODES: SampleBarcode[] = [
  { label: 'ON Gold Standard Whey', barcode: '0748927028669' },
  { label: 'Dymatize ISO100', barcode: '0705016353103' },
  { label: 'MuscleAdd Creatine', barcode: '6224001234567' },
];

/** The camera only exists on a phone; web and the emulator use manual entry. */
export const CAMERA_SUPPORTED = Platform.OS === 'ios' || Platform.OS === 'android';

export type CameraStage = 'unsupported' | 'loading' | 'needsPermission' | 'blocked' | 'ready';

export function useScannerViewModel() {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [activeScan, setActiveScan] = useState<ScannedSupplement | null>(null);
  const [history, setHistory] = useState<ScannedSupplement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraPaused, setIsCameraPaused] = useState(false);

  const [permission, requestPermission] = useCameraPermissions();

  // The camera fires onBarcodeScanned many times a second while a code is in frame.
  // This lock makes sure one barcode is handled once, until the user scans again.
  const scanLock = useRef(false);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setHistory(await getScanHistory());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your scan history.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const scan = useCallback(async (barcode: string) => {
    setIsScanning(true);
    setScanError(null);
    try {
      const result = await lookupSupplementBarcode(barcode);
      setActiveScan(result);
      setHistory((current) =>
        [result, ...current.filter((item) => item.barcode !== result.barcode)].slice(0, 20),
      );
      haptics.success();
      return true;
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to look up this barcode.');
      haptics.error();
      return false;
    } finally {
      setIsScanning(false);
    }
  }, []);

  /**
   * Called by CameraView for every frame that holds a barcode. The lock is taken
   * synchronously so one tub is looked up once, and the camera is paused until the
   * user asks for another scan.
   */
  const handleBarcodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (scanLock.current) return;
      scanLock.current = true;
      setIsCameraPaused(true);
      setBarcodeInput(data.replace(/\D/g, ''));
      void scan(data);
    },
    [scan],
  );

  /** Unlocks the camera for the next tub. */
  const scanAgain = useCallback(() => {
    scanLock.current = false;
    setIsCameraPaused(false);
    setActiveScan(null);
    setScanError(null);
  }, []);

  const verifyInput = useCallback(async () => {
    scanLock.current = true; // keep the camera quiet while a manual lookup runs
    setIsCameraPaused(true);
    await scan(barcodeInput);
  }, [scan, barcodeInput]);

  const quickScan = useCallback(
    (barcode: string) => {
      scanLock.current = true;
      setIsCameraPaused(true);
      setBarcodeInput(barcode);
      return scan(barcode);
    },
    [scan],
  );

  const clearHistory = useCallback(async () => {
    setScanError(null);
    try {
      await clearScanHistory();
      setHistory([]);
      setActiveScan(null);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to clear your scan history.');
    }
  }, []);

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  // One value the screen can switch on, instead of four separate booleans.
  const cameraStage: CameraStage = useMemo(() => {
    if (!CAMERA_SUPPORTED) return 'unsupported';
    if (!permission) return 'loading';
    if (permission.granted) return 'ready';
    return permission.canAskAgain ? 'needsPermission' : 'blocked';
  }, [permission]);

  return {
    barcodeInput,
    setBarcodeInput: (value: string) => setBarcodeInput(value.replace(/\D/g, '')),
    activeScan,
    selectScan: setActiveScan,
    history,
    samples: SAMPLE_BARCODES,
    isLoading,
    isScanning,
    error,
    scanError,
    isEmpty: !isLoading && !error && history.length === 0 && !activeScan,
    verifyInput,
    quickScan,
    clearHistory,
    reload: loadHistory,
    // Camera
    cameraStage,
    isCameraPaused,
    handleBarcodeScanned,
    requestPermission,
    openSettings,
    scanAgain,
  };
}
