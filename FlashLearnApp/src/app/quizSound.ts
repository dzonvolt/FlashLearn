let audio: AudioContext | undefined;

export function unlockQuizSound(onReady?: () => void) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'running') onReady?.();
    else void audio.resume().then(() => onReady?.()).catch(() => {});
  } catch { /* Audio is optional. */ }
}

const notes = { tap: [440], correct: [520, 680], wrong: [290, 210], timeout: [250, 250], finish: [520, 660, 790], defeat: [440, 330, 220] };

export function playQuizSound(event: keyof typeof notes) {
  const context = audio;
  if (!context || context.state !== 'running') return;
  notes[event].forEach((frequency, index) => {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + index * 0.09;
    tone.type = 'sine';
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(event === 'tap' ? 0.045 : 0.115, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + (event === 'tap' ? 0.045 : 0.12));
    tone.connect(gain).connect(context.destination);
    tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    tone.start(start);
    tone.stop(start + 0.13);
  });
}
