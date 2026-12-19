import { type Page } from '@playwright/test';
import { test as base } from './classic';
import { once } from 'node:events';
import { createServer } from 'node:http';

// A silent 40-second WAV makes timing, seeking and the media controls testable
// without fetching or playing any Quran recitations during the suite.
const sampleRate = 8000;
export const fixture = Buffer.alloc(44 + sampleRate * 40 * 2);
fixture.write('RIFF', 0);
fixture.writeUInt32LE(fixture.length - 8, 4);
fixture.write('WAVEfmt ', 8);
fixture.writeUInt32LE(16, 16);
fixture.writeUInt16LE(1, 20);
fixture.writeUInt16LE(1, 22);
fixture.writeUInt32LE(sampleRate, 24);
fixture.writeUInt32LE(sampleRate * 2, 28);
fixture.writeUInt16LE(2, 32);
fixture.writeUInt16LE(16, 34);
fixture.write('data', 36);
fixture.writeUInt32LE(fixture.length - 44, 40);

export const test = base.extend<{ silentUrl: string }>({
  silentUrl: async ({}, use) => {
    const server = createServer((request, response) => {
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
      const start = range ? Number(range[1]) : 0;
      const end = range?.[2] ? Math.min(Number(range[2]), fixture.length - 1) : fixture.length - 1;
      response.writeHead(range ? 206 : 200, {
        'Content-Type': 'audio/wav',
        'Content-Length': end - start + 1,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        ...(range ? { 'Content-Range': `bytes ${start}-${end}/${fixture.length}` } : {}),
      });
      response.end(request.method === 'HEAD' ? undefined : fixture.subarray(start, end + 1));
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address() as { port: number };
    try {
      await use(`http://127.0.0.1:${address.port}/silent.wav`);
    } finally {
      server.close();
      server.closeAllConnections();
    }
  },
});

/** Sends every full-surah recording on the page to the silent fixture. */
export async function useSilentRecitations(page: Page, silentUrl: string) {
  // The native WebKit media loader can bypass browser request interception.
  await page.addInitScript((sampleUrl) => {
    const { get, set } = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      configurable: true,
      get(this: HTMLMediaElement) { return this.dataset.testRecording ?? get!.call(this); },
      set(this: HTMLMediaElement, url: string) {
        if (url.startsWith('https://download.quranicaudio.com/')) {
          this.dataset.testRecording = url;
          set!.call(this, `${sampleUrl}?recording=${encodeURIComponent(url)}`);
        } else {
          delete this.dataset.testRecording;
          set!.call(this, url);
        }
      },
    });
  }, silentUrl);
}
