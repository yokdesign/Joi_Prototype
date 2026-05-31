# 68_CosyVoice_Builtin_Speaker_Inventory_Baseline_Decision_zh.md

> 本文是 CosyVoice-300M-SFT built-in speaker inventory 的 baseline decision memo，用于记录当前 inventory 中没有可进入 JOI baseline generation WP 的 speaker candidate。

> This document is a baseline decision memo for the CosyVoice-300M-SFT built-in speaker inventory. It records that the current inventory has no speaker candidate eligible for a JOI baseline generation WP.

## 1. 文档状态 / Document Status

| 字段 / Field | 值 / Value |
| --- | --- |
| Status | Governance decision memo · Non-frozen |
| WP | `WP-COSYVOICE-BUILTIN-SPEAKER-INVENTORY-BASELINE-DECISION-01` |
| Baseline | `e2e9d16` (`docs(voice): record CosyVoice speaker inventory discovery`) |
| Date | 2026-05-31 |
| Execution side | Win11 / Codex → SSH → HIMO-KL-JOI |
| Repo | HIMO-KL-JOI `/home/agent/Joi_Prototype` |
| Decision class | docs-only governance decision memo · NOT DEC · NOT generation authorization · NOT download authorization · NOT runtime authorization · NOT commercial-use approval |
| Canonical source | HIMO-KL-JOI canonical repo; Doc 67 inventory evidence |
| Frozen impact | none |
| Does NOT change | runtime, model files, generated audio, source code, tests, frozen docs, OPC files |

本文只记录一个 docs-only baseline candidate decision：基于 Doc 67 已归档的 CosyVoice-300M-SFT built-in speaker inventory，当前 inventory 中没有可继续进入 JOI baseline generation WP 的 speaker candidate。

This document records one docs-only baseline candidate decision: based on the CosyVoice-300M-SFT built-in speaker inventory archived in Doc 67, the current inventory has no speaker candidate that should proceed into a JOI baseline generation WP.

本文不是 DEC，不授权下载模型，不授权生成音频，不授权 OPC inference/training，不授权 runtime integration，不授权 public demo，也不授权 commercial use。

This document is not a DEC and does not authorize model download, audio generation, OPC inference/training, runtime integration, public demo use, or commercial use.

## 2. 目的 / Purpose

本文用于落实 Owner 对 JOI baseline voice 的纠正：JOI baseline voice 目标是普通话中文女性，并且应当 gentle / soft / presence-first。

This document records the Owner correction for JOI baseline voice: the target JOI baseline voice is a Mandarin Chinese female voice and should be gentle, soft, and presence-first.

本文同时关闭基于当前 CosyVoice-300M-SFT built-in speaker inventory 的 generation action。它取消 `WP-COSYVOICE-CHINESE-FEMALE-FALLBACK-PROBE-01`，并取消所有基于该 inventory 的 generation probe。

This document also closes generation actions based on the current CosyVoice-300M-SFT built-in speaker inventory. It cancels `WP-COSYVOICE-CHINESE-FEMALE-FALLBACK-PROBE-01` and cancels all generation probes based on this inventory.

## 3. 适用范围 / Applicable Scope

本文适用于 Doc 67 中归档的 CosyVoice-300M-SFT built-in / SFT speaker inventory：`中文女`、`中文男`、`日语男`、`粤语女`、`英文女`、`英文男`、`韩语女`。

This document applies to the CosyVoice-300M-SFT built-in / SFT speaker inventory archived in Doc 67: `中文女`, `中文男`, `日语男`, `粤语女`, `英文女`, `英文男`, and `韩语女`.

本文不评价其它模型，不评价未发现的 speaker，不评价 reference route，不覆盖 `prompt_wav`、reference audio、real user voice、clone、adaptation、fine-tune 或 runtime provider wiring。

This document does not evaluate other models, undiscovered speakers, the reference route, `prompt_wav`, reference audio, real user voice, clone, adaptation, fine-tune, or runtime provider wiring.

## 4. 当前 Inventory / Current Inventory

Doc 67 确认 OPC 上已有 `/data/joi-voice-lab/models/CosyVoice-300M-SFT/spk2info.pt`，并使用 `torch.load(path, map_location="cpu", weights_only=True)` 安全读取 speaker metadata。

Doc 67 confirmed the existing OPC file `/data/joi-voice-lab/models/CosyVoice-300M-SFT/spk2info.pt` and safely read speaker metadata using `torch.load(path, map_location="cpu", weights_only=True)`.

当前 inventory 共有 7 个 speaker id：`中文女`、`中文男`、`日语男`、`粤语女`、`英文女`、`英文男`、`韩语女`。

The current inventory contains seven speaker IDs: `中文女`, `中文男`, `日语男`, `粤语女`, `英文女`, `英文男`, and `韩语女`.

## 5. JOI 基线声音要求 / JOI Baseline Voice Requirement

JOI baseline voice requirement 是普通话中文女性。声音应当 gentle / soft / presence-first，并避免播音腔、客服腔、机械腔、性感化、夸张表演和过度亲密边界。

The JOI baseline voice requirement is a Mandarin Chinese female voice. The voice should be gentle, soft, and presence-first, while avoiding an announcer tone, customer-service tone, machine-like tone, sexualization, exaggerated acting, and excessive intimacy.

JOI baseline route 仍然禁止 reference audio、`prompt_wav`、真实用户声音、voice clone、speaker adaptation 与 fine-tune。任何未来候选都必须在 synthetic-only 和 governance-first 边界下重新评估。

The JOI baseline route still prohibits reference audio, `prompt_wav`, real user voice, voice clone, speaker adaptation, and fine-tune. Any future candidate must be evaluated again within synthetic-only and governance-first boundaries.

## 6. Speaker 级判断 / Speaker-level Decision

| speaker_id | decision / 判断 |
| --- | --- |
| `中文女` | 中文：已由 Doc 60 Owner subjective eval 淘汰，不能恢复候选资格。<br>English: rejected by the Owner subjective evaluation in Doc 60 and must not be restored as a candidate. |
| `中文男` | 中文：不符合普通话中文女性 baseline。<br>English: does not meet the Mandarin Chinese female baseline requirement. |
| `日语男` | 中文：不符合中文女性 baseline。<br>English: does not meet the Chinese female baseline requirement. |
| `粤语女` | 中文：女性 + 中文语系，但不是普通话中文女性 baseline；Owner 明确不需要生成，也不作为 fallback probe。<br>English: female and Chinese-language-family, but not a Mandarin Chinese female baseline; Owner explicitly does not need generation and does not treat it as a fallback probe. |
| `英文女` | 中文：不符合中文 baseline。<br>English: does not meet the Chinese baseline requirement. |
| `英文男` | 中文：不符合中文女性 baseline。<br>English: does not meet the Chinese female baseline requirement. |
| `韩语女` | 中文：不符合中文 baseline。<br>English: does not meet the Chinese baseline requirement. |

上述判断只针对当前 inventory 与当前 JOI baseline voice requirement。它不否定这些 speaker 在其它非 JOI baseline、非普通话中文女性场景中的一般用途。

The decisions above apply only to the current inventory and current JOI baseline voice requirement. They do not reject the general use of these speakers in other non-JOI-baseline or non-Mandarin-Chinese-female contexts.

## 7. 结论 / Decision Conclusion

当前 CosyVoice-300M-SFT built-in speaker inventory 中没有可进入 generation WP 的 JOI baseline speaker candidate。

There is no JOI baseline speaker candidate in the current CosyVoice-300M-SFT built-in speaker inventory that should proceed into a generation WP.

`WP-COSYVOICE-CHINESE-FEMALE-FALLBACK-PROBE-01` 取消。所有基于该 inventory 的 generation action 取消，包括把 `粤语女` 当作 fallback probe 的路径。

`WP-COSYVOICE-CHINESE-FEMALE-FALLBACK-PROBE-01` is cancelled. All generation actions based on this inventory are cancelled, including the route that would treat `粤语女` as a fallback probe.

后续应转向新的普通话中文女性 voice source discovery，而不是继续在当前 inventory 内寻找 fallback。

The next direction should be new Mandarin Chinese female voice source discovery, rather than continuing to search for a fallback inside the current inventory.

## 8. 红线 / Redlines

| 红线 / Redline | 确认 / Confirmation |
| --- | --- |
| 不生成音频 / No audio generation | yes |
| 不下载模型 / No model download | yes |
| 不连接 OPC / No OPC connection | yes |
| 不运行 inference/training / No inference or training | yes |
| 不使用 reference audio / No reference audio | yes |
| 不使用 `prompt_wav` / No `prompt_wav` | yes |
| 不使用真实用户声音 / No real user voice | yes |
| 不做 voice clone / No voice clone | yes |
| 不做 speaker adaptation / No speaker adaptation | yes |
| 不做 fine-tune / No fine-tune | yes |
| 不把 `粤语女` 作为 fallback probe / Do not use `粤语女` as fallback probe | yes |
| 不恢复 `中文女` 候选资格 / Do not restore `中文女` candidacy | yes |
| 不修改 runtime / src / tests / public / No runtime, src, tests, or public modification | yes |
| 不修改 frozen docs / No frozen-doc modification | yes |

## 9. 非声明 / Non-claims

本文不是 DEC，不是 model license approval，不是 commercial approval，不是 public demo approval，也不是 runtime integration approval。

This document is not a DEC, not model license approval, not commercial approval, not public demo approval, and not runtime integration approval.

本文不授权任何 CosyVoice 生成，不授权任何 OPC experiment，不授权任何新的 model download，也不授权任何 reference route。

This document does not authorize any CosyVoice generation, any OPC experiment, any new model download, or any reference route.

## 10. 下一步建议 / Next Steps

推荐后续 WP 是 `WP-VOICE-CHINESE-FEMALE-SOURCE-DISCOVERY-01`，目标是寻找新的普通话中文女性 voice source，而不是继续使用当前 CosyVoice-300M-SFT built-in inventory。

The recommended next WP is `WP-VOICE-CHINESE-FEMALE-SOURCE-DISCOVERY-01`, with the goal of finding a new Mandarin Chinese female voice source instead of continuing with the current CosyVoice-300M-SFT built-in inventory.

后续还应规划 `WP-MODEL-LICENSE-VERIFY-CHINESE-FEMALE-TTS-CANDIDATES-01` 与 `WP-VOICE-BASELINE-SPEAKER-SELECTION-GOVERNANCE-01`。这些 WP 仍需单独 Owner authorization。

Future planning should also include `WP-MODEL-LICENSE-VERIFY-CHINESE-FEMALE-TTS-CANDIDATES-01` and `WP-VOICE-BASELINE-SPEAKER-SELECTION-GOVERNANCE-01`. Those WPs still require separate Owner authorization.
