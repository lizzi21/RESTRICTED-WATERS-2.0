import { useCallback, useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { SynthEngine } from '../audio/engine.js';
import { runtimeStore } from '../state/runtimeStore.js';

export function useSynth({ settings, sequences, bpm, fishCount, easing = 'soft' }) {
  const engineRef = useRef(null);
  const valuesRef = useRef({ settings, sequences, bpm, fishCount, easing });
  valuesRef.current = { settings, sequences, bpm, fishCount, easing };
  const pressedRef = useRef(new Map());
  const initPromiseRef = useRef(null);
  const mountedRef = useRef(true);
  const wantsPlayRef = useRef(false);

  const ensureEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current;
    if (!initPromiseRef.current) {
      initPromiseRef.current = (async () => {
        await Tone.start();
        if (!mountedRef.current) return null;
        if (!engineRef.current) {
          const initial = valuesRef.current;
          engineRef.current = new SynthEngine({
            settings: initial.settings,
            sequences: initial.sequences,
            bpm: initial.bpm, easing: initial.easing,
            onStep(index) {
              if (mountedRef.current) runtimeStore.patch({ step: index });
            },
            onFishTick(tick) {
              if (!mountedRef.current) return;
              const { bpm: currentBpm, fishCount: count } = valuesRef.current;
              const divider = currentBpm >= 132 ? 1 : currentBpm >= 88 ? 2 : 4;
              if (tick % divider === 0 && count > 0) {
                runtimeStore.patch({
                  fishIndex: (runtimeStore.getSnapshot().fishIndex + 1) % count,
                });
              }
            },
          });
        }
        return engineRef.current;
      })().catch((error) => {
        initPromiseRef.current = null;
        throw error;
      });
    }
    return initPromiseRef.current;
  }, []);

  const report = useCallback((error) => {
    console.error(error);
    runtimeStore.patch({ error: error?.message || 'Не удалось запустить звук.' });
  }, []);

  const play = useCallback(async () => {
    wantsPlayRef.current = true;
    try {
      const engine = await ensureEngine();
      if (!engine || !wantsPlayRef.current) return;
      engine.setEasing(valuesRef.current.easing);
      engine.applySettings(valuesRef.current.settings);
      engine.setSequences(valuesRef.current.sequences);
      engine.setBpm(valuesRef.current.bpm);
      engine.start();
      runtimeStore.patch({ playing: true, error: '', step: -1 });
    } catch (error) {
      wantsPlayRef.current = false;
      report(error);
    }
  }, [ensureEngine, report]);

  const stop = useCallback(() => {
    wantsPlayRef.current = false;
    engineRef.current?.stop();
    runtimeStore.patch({ playing: false, step: -1, activeNote: '' });
  }, []);

  const previewNote = useCallback(async (voice, note) => {
    try {
      const engine = await ensureEngine();
      engine?.previewNote(voice, note);
    } catch (error) { report(error); }
  }, [ensureEngine, report]);

  const noteOn = useCallback(async (key, voice, note) => {
    if (pressedRef.current.has(key)) return;
    pressedRef.current.set(key, { voice, note });
    try {
      const engine = await ensureEngine();
      if (!engine) return;
      if (!pressedRef.current.has(key)) {
        engine.previewNote(voice, note);
        return;
      }
      engine.noteOn(voice, note);
      runtimeStore.patch({ activeNote: `${voice === 'pearl' ? 'CH 01' : 'CH 02'} / ${note}` });
    } catch (error) { report(error); }
  }, [ensureEngine, report]);

  const noteOff = useCallback((key) => {
    const item = pressedRef.current.get(key);
    if (!item) return;
    pressedRef.current.delete(key);
    engineRef.current?.noteOff(item.voice, item.note);
    runtimeStore.patch({ activeNote: '' });
  }, []);

  const releaseAllKeys = useCallback(() => {
    for (const key of pressedRef.current.keys()) noteOff(key);
  }, [noteOff]);

  useEffect(() => {
    engineRef.current?.setSequences(sequences);
  }, [sequences]);
  useEffect(() => {
    engineRef.current?.setBpm(bpm);
  }, [bpm]);
  useEffect(() => {
    engineRef.current?.setEasing(easing);
    engineRef.current?.applySettings(settings);
  }, [easing, settings]);
  useEffect(() => () => {
    mountedRef.current = false;
    pressedRef.current.clear();
    engineRef.current?.dispose();
    engineRef.current = null;
    runtimeStore.patch({ playing: false, step: -1, activeNote: '' });
  }, []);

  return { play, stop, noteOn, noteOff, previewNote, releaseAllKeys };
}
