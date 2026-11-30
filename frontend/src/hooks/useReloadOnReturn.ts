import { useIonViewWillEnter } from '@ionic/react';
import { useRef } from 'react';

export function useReloadOnReturn(reload: () => void): void {
  const hasEnteredRef = useRef(false);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useIonViewWillEnter(() => {
    if (hasEnteredRef.current) reloadRef.current();
    hasEnteredRef.current = true;
  });
}
