import { Preferences } from '@capacitor/preferences';

const SOUND_STORAGE_KEY = 'settings:celebration_sound_enabled';
let cachedSoundEnabled: boolean | null = null;

export async function isCelebrationSoundEnabled(): Promise<boolean> {
  if (cachedSoundEnabled !== null) {
    return cachedSoundEnabled;
  }

  try {
    const { value } = await Preferences.get({ key: SOUND_STORAGE_KEY });
    cachedSoundEnabled = value === null ? true : value === 'true';
    return cachedSoundEnabled;
  } catch {
    return true;
  }
}

export async function setCelebrationSoundEnabled(enabled: boolean): Promise<void> {
  cachedSoundEnabled = enabled;
  try {
    await Preferences.set({
      key: SOUND_STORAGE_KEY,
      value: String(enabled),
    });
  } catch {
    // Falha ao persistir preferência nunca deve interromper o fluxo
  }
}

export function useCelebrationSound() {
  let audioCtx: AudioContext | null = null;

  void isCelebrationSoundEnabled();

  const getAudioContext = (): AudioContext | null => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioContextClass) return null;

      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }

      if (audioCtx.state === 'suspended') {
        void audioCtx.resume();
      }

      return audioCtx;
    } catch {
      return null;
    }
  };

  const playCelebrationSound = () => {
    if (cachedSoundEnabled === false) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Arpejo triunfal e harmonioso (C5, E5, G5, C6) com fade suave
    const notes = [
      { freq: 523.25, start: 0, duration: 0.25 },
      { freq: 659.25, start: 0.08, duration: 0.28 },
      { freq: 783.99, start: 0.16, duration: 0.32 },
      { freq: 1046.5, start: 0.24, duration: 0.65 },
    ];

    notes.forEach(({ freq, start, duration }) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);

        gain.gain.setValueAtTime(0, now + start);
        gain.gain.linearRampToValueAtTime(0.2, now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + start);
        osc.stop(now + start + duration);
      } catch {
        // Fallback defensivo silencioso
      }
    });
  };

  return {
    playCelebrationSound,
    isCelebrationSoundEnabled,
    setCelebrationSoundEnabled,
  };
}
