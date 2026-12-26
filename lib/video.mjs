import { paint } from './paint.mjs';
import { ratios } from './story.mjs';

// A single, constant-rate AVC video track. No edit list, audio or reordered frames.
export function mp4Track({ width, height, fps, frames, keys, avcc }) {
  const bytes = (...args) => Uint8Array.of(...args);
  const u16 = n => bytes(n >>> 8, n);
  const u32 = n => bytes(n >>> 24, n >>> 16, n >>> 8, n);
  const zero = n => new Uint8Array(n);
  const ascii = s => new TextEncoder().encode(s);
  const box = (type, ...parts) => {
    const contents = new Blob(parts);
    return new Blob([u32(contents.size + 8), ascii(type), contents]);
  };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
  const matrix = new Blob([u32(65536), zero(12), u32(65536), zero(12), u32(1 << 30)]);
  const count = frames.length;
  if (!avcc || !count || keys[0] !== 1) throw new Error('Missing AVC configuration or initial keyframe.');
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'));
  const mdat = box('mdat', ...frames);
  const mvhd = full('mvhd', 0, zero(8), u32(fps), u32(count), u32(65536), u16(256), zero(10), matrix, zero(24), u32(2));
  const tkhd = full('tkhd', 7, zero(8), u32(1), zero(4), u32(count), zero(16), matrix, u32(width * 65536), u32(height * 65536));
  const mdhd = full('mdhd', 0, zero(8), u32(fps), u32(count), u16(0x55c4), zero(2));
  const hdlr = full('hdlr', 0, zero(4), ascii('vide'), zero(12), ascii('DiffStage\0'));
  const vmhd = full('vmhd', 1, zero(8));
  const dinf = box('dinf', full('dref', 0, u32(1), full('url ', 1)));
  const avc1 = box('avc1', zero(6), u16(1), zero(16), u16(width), u16(height),
    u32(72 << 16), u32(72 << 16), zero(4), u16(1), zero(32), u16(24), u16(65535), box('avcC', avcc));
  const stbl = box('stbl',
    full('stsd', 0, u32(1), avc1),
    full('stts', 0, u32(1), u32(count), u32(1)),
    full('stss', 0, u32(keys.length), ...keys.map(u32)),
    full('stsc', 0, u32(1), u32(1), u32(count), u32(1)),
    full('stsz', 0, u32(0), u32(count), ...frames.map(frame => u32(frame.byteLength))),
    full('stco', 0, u32(1), u32(ftyp.size + 8)));
  const minf = box('minf', vmhd, dinf, stbl);
  const trak = box('trak', tkhd, box('mdia', mdhd, hdlr, minf));
  return new Blob([ftyp, mdat, box('moov', mvhd, trak)], { type: 'video/mp4' });
}

export async function encodeVideo(movie, progress, signal) {
  const [width, height] = ratios[movie.ratio];
  const fps = 24;
  const frameCount = movie.duration * fps;
  if (movie.duration > 120) throw new Error('MP4 clips are limited to 120 seconds.');
  const config = {
    codec: 'avc1.420028', width, height, framerate: fps,
    bitrate: 5500000, latencyMode: 'quality', avc: { format: 'avc' }
  };
  if (!globalThis.VideoEncoder || !(await VideoEncoder.isConfigSupported(config)).supported) {
    throw new Error('H.264 encoding is unavailable. Open in desktop Chrome or Edge, or export an HTML player.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const frames = [], keys = [];
  let avcc, failure;
  const stamp = i => Math.round(i * 1e6 / fps);
  const encoder = new VideoEncoder({
    error: e => { failure = e; },
    output(chunk, metadata) {
      if (chunk.timestamp !== stamp(frames.length)) {
        failure = new Error('The encoder skipped or reordered frames. Try the HTML export.');
      }
      if (metadata?.decoderConfig?.description) avcc = metadata.decoderConfig.description;
      if (chunk.type === 'key') keys.push(frames.length + 1);
      const frame = new Uint8Array(chunk.byteLength);
      chunk.copyTo(frame);
      frames.push(frame);
    }
  });
  try {
    encoder.configure(config);
    let nextCut = 0, part = 0;
    for (let i = 0; i < frameCount; i++) {
      signal.throwIfAborted();
      if (failure) throw failure;
      const atCut = i === nextCut;
      if (atCut) nextCut += movie.scenes[part++].seconds * fps;
      paint(canvas, movie, i / fps);
      const frame = new VideoFrame(canvas, { timestamp: stamp(i), duration: stamp(i + 1) - stamp(i) });
      try {
        encoder.encode(frame, { keyFrame: atCut || i % (2 * fps) === 0 });
      } finally {
        frame.close();
      }
      if (i % 6 === 0) {
        progress(i / frameCount);
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      while (encoder.encodeQueueSize > 10 && !failure) {
        signal.throwIfAborted();
        await new Promise(resolve => setTimeout(resolve, 5));
      }
    }
    await encoder.flush();
    signal.throwIfAborted();
    if (failure) throw failure;
    if (frames.length !== frameCount) throw new Error('The video encoder returned an incomplete sequence.');
    progress(1);
    return mp4Track({ width, height, fps, frames, keys, avcc });
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}
