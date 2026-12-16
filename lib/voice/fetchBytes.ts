import { VoiceError, voiceErrorCode } from "./errors.ts";

const STALL_MS = 30_000;

interface Download {
  /** The known size of the file: a shorter answer is refused, and progress is measured against it. */
  size?: number;
  onProgress?: (fraction: number) => void;
}

async function download(url: string, cache: RequestCache, { size = 1, onProgress }: Download): Promise<Uint8Array> {
  const abort = new AbortController();
  const stalled = () => setTimeout(() => abort.abort(), STALL_MS);
  let timer = stalled();
  try {
    const response = await fetch(url, { cache, signal: abort.signal });
    const isPage = response.headers.get("content-type")?.includes("text/html");
    if (!response.ok || !response.body || isPage) {
      abort.abort();
      throw new VoiceError("model-load", `${url} is missing on the server (status ${response.status})`);
    }

    const chunks: Uint8Array[] = [];
    let received = 0;
    const reader = response.body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      clearTimeout(timer);
      timer = stalled();
      chunks.push(part.value);
      received += part.value.length;
      onProgress?.(Math.min(1, received / size));
    }
    if (received < size) throw new VoiceError("model-load", `${url} is incomplete: ${received} of ${size} bytes`);

    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes;
  } catch (error) {
    throw new VoiceError(voiceErrorCode(error, "network"), String(error));
  } finally {
    clearTimeout(timer);
  }
}

/** Loads a static file. The host answers index.html for a file that is not there, so a web page is an error. */
export async function fetchBytes(url: string, options: Download = {}): Promise<Uint8Array> {
  try {
    return await download(url, "default", options);
  } catch (error) {
    if (voiceErrorCode(error) !== "model-load") throw error;
    // The 1-year cache header also covers that wrong answer, so ask the server itself once.
    return download(url, "reload", options);
  }
}
