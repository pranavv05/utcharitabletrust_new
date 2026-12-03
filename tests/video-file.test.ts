import test from 'node:test';
import assert from 'node:assert/strict';
import {isReadyToStore, isVideoName, unreadableReason, unsupportedCodec} from '../src/lib/admin/video-file';

const bytes = (...parts: (string | number)[]) => {
  const out: number[] = [];
  for (const p of parts)
    typeof p === 'number' ? out.push(p) : out.push(...[...p].map((c) => c.charCodeAt(0)));
  while (out.length < 32) out.push(1);
  return new Uint8Array(out);
};

test('an unreadable video is explained by what the file really is', () => {
  assert.match(unreadableReason(new Uint8Array()), /empty/);
  assert.match(unreadableReason(new Uint8Array(32)), /downloading or syncing/);
  assert.match(unreadableReason(bytes('RIFF', 0, 0, 0, 0, 'AVI ')), /AVI/);
  assert.match(unreadableReason(bytes(0, 0, 0, 24, 'ftypisom')), /incomplete or damaged/);
  assert.match(unreadableReason(bytes(0x1a, 0x45, 0xdf, 0xa3)), /incomplete or damaged/);
  assert.match(unreadableReason(bytes('FLV')), /Flash/);
  assert.match(unreadableReason(bytes('hello, this is text')), /not a video/);
});

test('iPhone .mov files are accepted and converted; ready MP4s are stored as they are', () => {
  assert.ok(isVideoName('IMG_1.MOV') && isVideoName('a.m4v') && !isVideoName('a.avi'));
  assert.ok(isReadyToStore('a.mp4', 'video/mp4'));
  assert.ok(!isReadyToStore('a.mov', 'video/quicktime'));
  assert.ok(!isReadyToStore('a.mp4', ''));
  assert.match(unsupportedCodec('hevc'), /Most Compatible/);
  assert.match(unsupportedCodec('mpeg4'), /H\.264/);
});
