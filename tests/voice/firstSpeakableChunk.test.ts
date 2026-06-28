import { describe, expect, it } from "vitest";

import {
  FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
  detectFirstSpeakableChunkCandidate,
  planContinuationFirstSegment,
  reconcileFinalTtsAfterEarlyPlaybackTruth,
} from "../../src/voice/firstSpeakableChunk.js";

describe("first speakable chunk candidate detection (DEC-150)", () => {
  it("returns no_candidate for incomplete fragments", () => {
    expect(detectFirstSpeakableChunkCandidate({ accumulatedText: "我在，" })).toMatchObject({
      decision: "no_candidate",
      reason: "no_complete_boundary",
      candidateText: null,
      policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    });
  });

  it("returns candidate_ready for natural JOI self-description openings", () => {
    expect(detectFirstSpeakableChunkCandidate({
      accumulatedText: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。但你刚才说的事情，我懂。",
    })).toMatchObject({
      decision: "candidate_ready",
      reason: "safe_complete_sentence",
      candidateText: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。",
      rejectedClass: null,
      policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    });
  });

  it("returns candidate_ready for a short complete safe chunk", () => {
    expect(detectFirstSpeakableChunkCandidate({ accumulatedText: "好，我们一点点来。后面继续。" })).toMatchObject({
      decision: "candidate_ready",
      reason: "safe_complete_sentence",
      candidateText: "好，我们一点点来。",
      rejectedClass: null,
      policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    });
  });

  it("rejects internal scaffold chunks", () => {
    expect(detectFirstSpeakableChunkCandidate({ accumulatedText: "我先接住你现在这一下。你慢慢说。" })).toMatchObject({
      decision: "rejected_unsafe",
      reason: "internal_strategy_language_rejected",
      candidateText: null,
      rejectedClass: "internal_strategy_language",
    });
  });

  it("rejects transcript echo scaffold chunks", () => {
    expect(detectFirstSpeakableChunkCandidate({ accumulatedText: "你刚刚说的是：我有点累。" })).toMatchObject({
      decision: "rejected_unsafe",
      reason: "transcript_echo_scaffold_rejected",
      candidateText: null,
      rejectedClass: "transcript_echo_scaffold",
    });
  });

  it("rejects prompt-like or AI-meta chunks", () => {
    expect(detectFirstSpeakableChunkCandidate({ accumulatedText: "作为一个AI，我不能真正感受。" })).toMatchObject({
      decision: "rejected_unsafe",
      reason: "prompt_like_or_ai_meta_rejected",
      candidateText: null,
      rejectedClass: "prompt_like_language",
    });
  });

  it("rejects a first speakable chunk that is only a parenthetical aside", () => {
    expect(detectFirstSpeakableChunkCandidate({
      accumulatedText: "（关于延迟的事...我在这儿，会等你说完的。）",
    })).toMatchObject({
      decision: "rejected_unsafe",
      reason: "parenthetical_aside_rejected",
      candidateText: null,
      rejectedClass: "meta_parenthetical",
    });
  });

  it("skips a leading suppressed parenthetical aside and keeps the first safe candidate", () => {
    expect(detectFirstSpeakableChunkCandidate({
      accumulatedText: "（轻声说）我会陪你慢慢说。后面继续。",
      minChars: 4,
    })).toMatchObject({
      decision: "candidate_ready",
      reason: "safe_complete_sentence",
      candidateText: "我会陪你慢慢说。",
      rejectedClass: null,
    });
  });


  it("renders semantic parentheticals before selecting an early TTS candidate", () => {
    expect(detectFirstSpeakableChunkCandidate({
      accumulatedText: "时间感（也就是早晨醒来、夜晚入睡那种变化）其实很重要。后面继续。",
      maxChars: 80,
    })).toMatchObject({
      decision: "candidate_ready",
      reason: "safe_complete_sentence",
      candidateText: "时间感，也就是早晨醒来、夜晚入睡那种变化，其实很重要。",
      rejectedClass: null,
    });
  });

  it("avoids duplicate presence acknowledgement where Presence already played", () => {
    expect(detectFirstSpeakableChunkCandidate({
      accumulatedText: "我在，你慢慢说。",
      presenceAlreadyPlayed: true,
    })).toMatchObject({
      decision: "rejected_unsafe",
      reason: "presence_acknowledgement_duplicate_rejected",
      candidateText: null,
      rejectedClass: "acknowledgement_duplicate_after_presence",
    });
  });

  it("returns already_emitted after the early chunk has already been requested", () => {
    expect(detectFirstSpeakableChunkCandidate({
      accumulatedText: "好，我们一点点来。",
      emittedAlready: true,
    })).toMatchObject({
      decision: "already_emitted",
      reason: "early_chunk_already_emitted",
      candidateText: null,
    });
  });
});


describe("first speakable chunk continuation first segment planning (DEC-150)", () => {
  it("splits a confirmed continuation into a first playable segment and a remainder", () => {
    expect(planContinuationFirstSegment({
      continuationText: "我们先确认第一件事。然后再看第二件事。",
    })).toMatchObject({
      decision: "continuation_first_segment_requested",
      reason: "safe_sentence_boundary",
      firstSegmentText: "我们先确认第一件事。",
      remainderText: "然后再看第二件事。",
      firstSegmentTextLengthClass: "short",
      remainderTextLengthClass: "short",
    });
  });

  it("keeps the full continuation path when no safe split boundary exists", () => {
    const continuationText = "我们先把这件没有明显句号的长句继续说下去";

    expect(planContinuationFirstSegment({ continuationText })).toMatchObject({
      decision: "full_continuation",
      reason: "no_safe_sentence_boundary",
      firstSegmentText: null,
      remainderText: continuationText,
      firstSegmentTextLengthClass: "none",
      remainderTextLengthClass: "short",
    });
  });

  it("does not split when the continuation is already a single short sentence", () => {
    expect(planContinuationFirstSegment({ continuationText: "我们继续。" })).toMatchObject({
      decision: "full_continuation",
      reason: "single_safe_segment",
      firstSegmentText: null,
      remainderText: "我们继续。",
    });
  });
});


describe("first speakable chunk final TTS reconciliation (DEC-150)", () => {
  it("preserves final text when playback truth is missing even if server early TTS produced a chunk", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "我在，你慢慢说。我们继续。",
      earlyText: "我在，你慢慢说。",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      earlyTtsError: false,
    })).toMatchObject({
      text: "我在，你慢慢说。我们继续。",
      decision: "final_tts_unchanged",
      reason: "early_tts_playback_truth_missing",
      prefixRemovalAllowed: false,
      duplicateType: "none",
      continuationMode: "full_final",
    });
  });

  it("allows exact-prefix removal only when browser playback truth exists", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "我在，你慢慢说。我们继续。",
      earlyText: "我在，你慢慢说。",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_started",
      earlyTtsError: false,
    })).toMatchObject({
      text: "我们继续。",
      decision: "prefix_removed_from_final_tts",
      reason: "early_tts_playback_truth_confirmed",
      prefixRemovalAllowed: true,
      duplicateType: "exact_prefix",
      continuationMode: "continuation_only",
    });
  });

  it("treats early playback ready as committed truth for final TTS continuation", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "我在，你慢慢说。我们继续。",
      earlyText: "我在，你慢慢说。",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_ready",
      earlyTtsError: false,
    })).toMatchObject({
      text: "我们继续。",
      decision: "prefix_removed_from_final_tts",
      reason: "early_tts_playback_truth_confirmed",
      prefixRemovalAllowed: true,
      duplicateType: "exact_prefix",
      continuationMode: "continuation_only",
    });
  });

  it("continues after a multi-sentence early-played prefix", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "我在。你慢慢说。我们继续看这件事。",
      earlyText: "我在。你慢慢说。",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_ended",
      earlyTtsError: false,
    })).toMatchObject({
      text: "我们继续看这件事。",
      decision: "prefix_removed_from_final_tts",
      duplicateType: "multi_sentence_prefix",
      continuationMode: "continuation_only",
    });
  });

  it("skips final TTS when early playback already covered the full final text", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "我在。你慢慢说。",
      earlyText: "我在。你慢慢说。",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_ended",
      earlyTtsError: false,
    })).toMatchObject({
      text: "",
      decision: "final_tts_suppressed_empty_after_prefix",
      duplicateType: "whole_turn_replay",
      continuationMode: "skipped_noop",
    });
  });

  it("skips final TTS when a single early sentence equals the final text", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "我在，你慢慢说。",
      earlyText: "我在，你慢慢说。",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_started",
      earlyTtsError: false,
    })).toMatchObject({
      text: "",
      decision: "final_tts_suppressed_empty_after_prefix",
      duplicateType: "whole_turn_replay",
      continuationMode: "skipped_noop",
    });
  });

  it("preserves final text when the early prefix match is not boundary safe", () => {
    expect(reconcileFinalTtsAfterEarlyPlaybackTruth({
      finalText: "你好像还没有完全说完。",
      earlyText: "你好",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_started",
      earlyTtsError: false,
    })).toMatchObject({
      text: "你好像还没有完全说完。",
      decision: "final_tts_unchanged",
      reason: "early_tts_prefix_boundary_unsafe",
      prefixRemovalAllowed: true,
      duplicateType: "none",
      continuationMode: "full_final",
    });
  });
});
