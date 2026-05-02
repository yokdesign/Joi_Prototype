import { describe, it, expect, beforeEach, vi } from "vitest";
import { EmotionStateMachine } from "../../src/emotion/emotionStateMachine.js";
import { allowedEmotionTransitions } from "../../src/emotion/emotionTransitions.js";
import type { EmotionStateName } from "../../src/emotion/emotionTypes.js";

const ALL_EMOTIONS: EmotionStateName[] = [
  "warm_neutral", "soothing", "playful", "concerned", "warmly_bounded", "silent_companion"
];

describe("EmotionStateMachine", () => {
  let emitter: ReturnType<typeof vi.fn>;
  let machine: EmotionStateMachine;
  const sid = "emo-test";

  beforeEach(() => {
    emitter = vi.fn();
    machine = new EmotionStateMachine(emitter, { dampingMs: 0 });
  });

  it("initializes to warm_neutral", () => {
    expect(machine.getState(sid)).toBe("warm_neutral");
  });

  it("transitions to allowed states", () => {
    const result = machine.transition(sid, "soothing", "user_emotion_shift");
    expect(result.changed).toBe(true);
    expect(result.to).toBe("soothing");
    expect(emitter).toHaveBeenCalledWith(sid, "emotion_changed", expect.any(Object));
  });

  it("blocks illegal transitions", () => {
    machine.transition(sid, "playful", "user_emotion_shift");
    expect(() => machine.transition(sid, "warmly_bounded", "authority_ruling")).toThrow(
      /invalid_emotion_transition/
    );
  });

  it("applies damping correctly", () => {
    const dampedMachine = new EmotionStateMachine(emitter, { dampingMs: 50000 });
    dampedMachine.transition(sid, "soothing", "user_emotion_shift");
    const result = dampedMachine.transition(sid, "warm_neutral", "authority_ruling");
    expect(result.changed).toBe(false);
    expect(emitter).toHaveBeenCalledWith(sid, "emotion_damped", expect.any(Object));
  });

  it("forceTransition bypasses damping", () => {
    const dampedMachine = new EmotionStateMachine(emitter, { dampingMs: 50000 });
    dampedMachine.transition(sid, "soothing", "user_emotion_shift");
    const result = dampedMachine.forceTransition(sid, "warm_neutral", "safety_mode_deactivated");
    expect(result.changed).toBe(true);
  });

  describe("full emotion transition matrix", () => {
    for (const from of ALL_EMOTIONS) {
      for (const to of ALL_EMOTIONS) {
        if (from === to) continue;
        const allowed = allowedEmotionTransitions[from].includes(to);
        it(`${from} -> ${to}: ${allowed ? "allowed" : "blocked"}`, () => {
          const freshSid = `m-${from}-${to}`;
          if (from !== "warm_neutral") {
            machine.transition(freshSid, from, "user_emotion_shift");
          }
          if (allowed) {
            expect(() => machine.transition(freshSid, to, "user_emotion_shift")).not.toThrow();
          } else {
            expect(() => machine.transition(freshSid, to, "user_emotion_shift")).toThrow(
              /invalid_emotion_transition/
            );
          }
        });
      }
    }
  });
});
