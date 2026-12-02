import { useEffect, useRef } from 'react';
import { handleKeyboardDown, handleKeyboardUp } from '../data/keyboardShortcuts.js';

export function useKeyboard(actions) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  useEffect(() => {
    const down = (event) => handleKeyboardDown(event, actionsRef.current);
    const up = (event) => handleKeyboardUp(event, actionsRef.current);
    const blur = () => actionsRef.current.releaseAllKeys();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);
}
