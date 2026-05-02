import { describe, it, expect, beforeEach } from "vitest";
import { DuplexStateMachine } from "../../src/duplex/stateMachine.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { allowedTransitions } from "../../src/duplex/transitions.js";
import type { DuplexStateName } from "../../src/types.js";

const ALL_STATES: DuplexStateName[] = ["listening", "thinking", "speaking", "speaking_yielding", "backchannel", "yield", "fallback", "interrupted", "recovering", "silent_presence"];

describe("DuplexStateMachine", () => {
  let sessions: SessionManager;
  let sm: DuplexStateMachine;
  const sid = "test-session";

  beforeEach(() => {
    sessions = new SessionManager();
    sm = new DuplexStateMachine(sessions);
    sessions.ensure(sid);
  });

  it("initializes to listening", () => {
    expect(sm.getState(sid)).toBe("listening");
  });

  it("transitions through valid paths", () => {
    const result = sm.transition(sid, "thinking", "asr_final");
    expect(result.changed).toBe(true);
    expect(result.from).toBe("listening");
    expect(result.to).toBe("thinking");
  });

  it("allows same-state transition without error", () => {
    const result = sm.transition(sid, "listening", "user_speech");
    expect(result.changed).toBe(false);
  });

  it("throws on truly invalid transitions", () => {
    // speaking -> thinking is not in allowedTransitions
    sm.transition(sid, "thinking", "asr_final");
    sm.transition(sid, "speaking", "tts_started");
    expect(() => sm.transition(sid, "thinking", "user_speech")).toThrow(/invalid_transition/);
  });

  describe("full transition matrix", () => {
    for (const from of ALL_STATES) {
      for (const to of ALL_STATES) {
        const allowed = allowedTransitions[from].includes(to);
        if (from === to) continue;
        it(`${from} -> ${to}: ${allowed ? "allowed" : "blocked"}`, () => {
          const freshSid = `matrix-${from}-${to}`;
          sessions.ensure(freshSid);
          if (from !== "listening") {
            forceState(sm, sessions, freshSid, from);
          }
          if (allowed) {
            expect(() => sm.transition(freshSid, to, "test_reason")).not.toThrow();
          } else {
            expect(() => sm.transition(freshSid, to, "test_reason")).toThrow(/invalid_transition/);
          }
        });
      }
    }
  });
});

function forceState(sm: DuplexStateMachine, sessions: SessionManager, sid: string, target: DuplexStateName): void {
  const paths: Record<DuplexStateName, DuplexStateName[]> = {
    listening: [],
    thinking: ["thinking"],
    speaking: ["thinking", "speaking"],
    speaking_yielding: ["thinking", "speaking", "speaking_yielding"],
    backchannel: ["backchannel"],
    yield: ["yield"],
    fallback: ["fallback"],
    interrupted: ["thinking", "speaking", "interrupted"],
    recovering: ["thinking", "speaking", "interrupted", "recovering"],
    silent_presence: ["silent_presence"],
  };
  for (const step of paths[target]) {
    sm.transition(sid, step, "test_force");
  }
}
