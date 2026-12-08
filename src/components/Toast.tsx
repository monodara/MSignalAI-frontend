// frontend/src/components/Toast.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from './Toast.module.css';

const TOAST_DURATION_MS = 2500;

/** A small non-blocking notification, used instead of window.alert(). */
export const useToast = () => {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setMessage(text);
    timerRef.current = setTimeout(() => setMessage(null), TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  // The live region is always rendered so screen readers announce new messages.
  const toast = (
    <div className={styles.region} role="status" aria-live="polite">
      {message && <div className={styles.toast}>{message}</div>}
    </div>
  );

  return { showToast, toast };
};
