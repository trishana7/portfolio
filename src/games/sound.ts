let context: AudioContext | undefined;

/** Call from a click or key press, or the browser will keep the sound off. */
export function unlockSound() {
  context ??= new AudioContext();
  void context.resume();
}

/** Plays a few short notes, given as frequencies, one after another. */
export function playNotes(notes: number[]) {
  if (!context) return;
  const start = context.currentTime;
  notes.forEach((frequency, i) => {
    const at = start + i * 0.085;
    const tone = context!.createOscillator();
    const volume = context!.createGain();
    tone.type = "triangle";
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.12, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    tone.connect(volume).connect(context!.destination);
    tone.start(at);
    tone.stop(at + 0.17);
  });
}
