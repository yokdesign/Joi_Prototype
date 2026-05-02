/**
 * lipSync.ts — Phase 1 Stub
 *
 * PHASE 1 LIMITATION: This is a naive character-to-viseme mapper with no timing alignment.
 * Each character maps to a single viseme with no duration or offset information.
 *
 * PHASE 2 INTERFACE (to replace this module):
 * - Input: TTS audio stream + phoneme timestamps from TTS provider
 * - Output: Timed viseme sequence aligned to media clock (mediaTs)
 * - Requirements:
 *   1. Visemes must be aligned to TTS playback position (05_Sync_Clock §11.4)
 *   2. Buffer starvation must pause lip advancement (§11.5)
 *   3. Subtitle text must bind to TTS media time (§11.6)
 *   4. Phoneme-level timing from TTS provider (not character-level heuristic)
 *
 * Phase 2 signature:
 *   export function mapPhonemeStreamToVisemes(
 *     phonemes: Array<{ phoneme: string; startMs: number; durationMs: number }>,
 *     mediaClockMs: number
 *   ): Array<{ viseme: string; startMs: number; durationMs: number }>
 */

export function mapTextToVisemes(text: string): string[] {
  return Array.from(text)
    .map((char) => charToViseme(char))
    .filter(Boolean);
}

function charToViseme(char: string): string {
  if (/[aeiou]/i.test(char)) return "AA";
  if (/[bpm]/i.test(char)) return "BMP";
  if (/[fv]/i.test(char)) return "FV";
  if (/[dtlnr]/i.test(char)) return "DT";
  if (/[kgxhjq]/i.test(char)) return "K";
  if (/[szyc]/i.test(char)) return "S";
  if (/[,，.。!！?？]/.test(char)) return "REST";
  return "MID";
}
