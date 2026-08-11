export async function consumeAudioTrack(track: MediaStreamTrack, onChunk: (audio: Float32Array) => void, isActive: () => boolean) {
  const Processor = (window as any).MediaStreamTrackProcessor;
  if (!Processor) throw new Error('This browser does not support MediaStreamTrackProcessor. Use an up-to-date Chrome browser.');
  const reader = new Processor({ track }).readable.getReader(); let samples: number[] = []; const target = 48_000 * 12;
  try { while (isActive()) { const { value, done } = await reader.read(); if (done) break; const frame: any = value; try { const plane = new Float32Array(frame.numberOfFrames); frame.copyTo(plane, { planeIndex: 0, format: 'f32-planar' }); samples.push(...plane); if (samples.length >= target) { onChunk(Float32Array.from(samples.splice(0, target))); } } finally { frame.close(); } } }
  finally { reader.releaseLock(); }
}
