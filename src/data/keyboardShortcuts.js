import { LIVE_KEYS, LIVE_NOTES, STEPS_PER_PAGE } from './music.js';
export function isEditingField(target) {
  return Boolean(target && (
    (target.tagName === 'INPUT' && !['range', 'checkbox', 'radio'].includes(target.type)) ||
    ['TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable
  ));
}

export function handleKeyboardDown(event, action) {
  if (event.code === 'Escape') {
    action.closeEditor();
    return 'escape';
  }
  if (event.altKey || event.ctrlKey || event.metaKey || isEditingField(event.target)) return null;
  const i = LIVE_KEYS.indexOf(event.code);
  if (i !== -1) {
    event.preventDefault();
    if (!event.repeat) {
      const selected = action.selectedStep;
      const voice = selected?.voice ?? (event.shiftKey ? (action.liveVoice === 'glass' ? 'pearl' : 'glass') : action.liveVoice);
      const baseNote = LIVE_NOTES[voice][i];
      const octave = Math.min(7, Math.max(2, Number(action.octave ?? 4)));
      const originalOctave = Number(baseNote.slice(-1));
      const note = `${baseNote.slice(0, -1)}${Math.min(7, Math.max(1, originalOctave + octave - 4))}`;
      if (selected) action.writeStepNote(voice, selected.index, note, event.shiftKey);
      action.noteOn(event.code, voice, note);
    }
    return 'note';
  }
  if (event.code === 'KeyZ' || event.code === 'KeyX') {
    event.preventDefault();
    if (!event.repeat) action.adjustOctave(event.code === 'KeyZ' ? -1 : 1);
    return 'octave';
  }
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) action.togglePlay();
    return 'transport';
  }
  if (/^Digit[1-8]$/.test(event.code)) {
    event.preventDefault();
    if (!event.repeat) {
      const voice = event.shiftKey ? 'glass' : 'pearl';
      action.toggleStep(voice, action.page * STEPS_PER_PAGE + Number(event.code.slice(-1)) - 1);
    }
    return 'step';
  }
  if (event.code === 'KeyR') {
    event.preventDefault();
    if (!event.repeat) {
      const voice = event.shiftKey ? (action.liveVoice === 'glass' ? 'pearl' : 'glass') : action.liveVoice;
      action.randomize(voice);
    }
    return 'random';
  }
  if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
    if (event.target?.tagName === 'INPUT' && event.target.type === 'range') return null;
    event.preventDefault();
    if (!event.repeat) action.adjustBpm(event.code === 'ArrowUp' ? 2 : -2);
    return 'tempo';
  }
  return null;
}

export function handleKeyboardUp(event, action) {
  if (LIVE_KEYS.includes(event.code)) action.noteOff(event.code);
}
