/** Looks at the file itself to say, in plain words, why a video could not be used. */
const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));

export const isVideoName = (name: string) => /\.(mp4|m4v|mov|webm)$/i.test(name);

/** Videos that can be stored as they are. Anything else (iPhone .mov, .m4v) is converted to MP4 first. */
export const isReadyToStore = (name: string, type: string) =>
  /^video\/(mp4|webm)$/.test(type) && /\.(mp4|webm)$/i.test(name);

/** `head` is the first few dozen bytes of a file that could not be opened. */
export function unreadableReason(head: Uint8Array): string {
  if (head.length < 12) return 'This file is empty or almost empty. Copy the video again and retry.';
  if (head.every((byte) => byte === 0))
    return 'This file has no content yet. It may still be downloading or syncing from the cloud. Download it fully, then retry.';
  if (ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 11) === 'AVI')
    return 'This is an AVI video. Save or convert it as MP4, then upload it.';
  if (head[0] === 0x30 && head[1] === 0x26 && head[2] === 0xb2)
    return 'This is a Windows Media (WMV) video. Convert it to MP4, then upload it.';
  if (ascii(head, 0, 3) === 'FLV') return 'This is a Flash (FLV) video. Convert it to MP4, then upload it.';
  const mp4 = ascii(head, 4, 8) === 'ftyp';
  const webm = head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  if (mp4 || webm)
    return 'This video file is incomplete or damaged. It may not have finished copying or downloading. Check that it plays from start to end on your device, copy it again, and retry.';
  return 'This file is not a video the website can read, despite its name. Open it on your device to check, or convert it to MP4.';
}

export const unsupportedCodec = (codec: string | null | undefined) =>
  codec === 'hevc'
    ? 'This browser cannot convert this iPhone-style (HEVC) video. Upload it from the iPhone itself, or on the iPhone choose Settings > Camera > Formats > Most Compatible, or paste a YouTube link.'
    : 'This browser cannot convert this type of video. Convert it to a normal MP4 (H.264), or paste a YouTube or Vimeo link.';
