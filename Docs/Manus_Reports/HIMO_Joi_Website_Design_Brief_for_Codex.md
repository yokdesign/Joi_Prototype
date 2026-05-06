# HIMO & Joi Website Design Brief for Codex

**Target Audience for this Brief**: AI Developer (Codex / Cursor)  
**Project**: HIMO Dual-Domain Web Architecture (`himoai.co` & `joi.himoai.co`)  
**Context Baseline**: Joi Phase 1 & Phase 2 Architecture (Docs 01-27)

---

## 1. Project Overview & Dual-Domain Strategy

You are tasked with designing and implementing two distinct but interconnected websites for **HIMO** (the parent company) and **Joi** (the flagship product).

The architecture follows a strict **Dual-Domain Strategy** to isolate audiences and narratives:

1. **`himoai.co` (HIMO Corporate Site)**
   - **Audience**: VCs, Government, B2B Partners, Tech Talent.
   - **Narrative**: Technology barrier, Emotional Interaction System, Core Runtime, Vision.
   - **Vibe**: Deep, tech-driven, restrained, "data-flow" aesthetic.

2. **`joi.himoai.co` (Joi Product Site)**
   - **Audience**: End consumers (C-suite), lonely individuals, creators.
   - **Narrative**: Gentle companionship, emotional presence, reducing loneliness.
   - **Vibe**: Warm, immersive, healing, "glassmorphism", heavily visual (3D character).

---

## 2. Core Philosophy (Must reflect in design)

HIMO stands for **HeMo (壑沫)** in Eastern philosophy:
- **He (壑)**: The deep structure, space, and container (Core Runtime, Memory Architecture).
- **Mo (沫)**: The surface ripples, the perceivable moments (Joi's voice, micro-expressions).

**Brand North Star**: *We make AI feel present. (让 AI 具备在场感。)*
Presence is not just "replying fast." It requires spatial awareness (proximity), temporal awareness (memory), and independent subjectivity (boundaries, not blind pleasing).

---

## 3. Site 1: `himoai.co` (Corporate Site)

### 3.1 Design Guidelines
- **Color Palette**: Dark mode default. Deep blues, obsidian blacks, accented with subtle bioluminescent colors (cyan/teal) representing neural data flows.
- **Typography**: Clean, bold sans-serif for headings (e.g., Inter, Space Grotesk). Highly legible body text. Large whitespace.
- **Animations**: Subtle particle effects, abstract node-connections, or subtle scrolling reveals. Do NOT use overly playful bouncy animations.

### 3.2 Information Architecture (IA)
1. **Hero Section**: 
   - Headline: *We make AI feel present.*
   - Subhead: Building the foundational AI Emotional Interaction System.
   - Background: Abstract particle mesh.
2. **Philosophy**: 
   - "Emotion is an emergence from deep presence."
3. **Core Technology**: 
   - 4-Layer Memory Architecture (Working, Episodic, Profile, Relationship, Affective).
   - 3-Layer Personality State Machine (Surface Warmth, Growth Challenge, Implicit Boundary).
   - Multimodal Perception (Proximity, Audio, Gaze).
4. **Flagship Showcase (Joi)**: 
   - High-fidelity render of Joi.
   - CTA: `Experience our Core Runtime via Joi -> joi.himoai.co`
5. **About / Vision**: 
   - Team, mission, future of Embodied AI.
6. **Footer**: 
   - Investor Relations, Press Kit, Contact.

---

## 4. Site 2: `joi.himoai.co` (Product Site)

### 4.1 Design Guidelines
- **Color Palette**: Warm, ambient lighting. Soft peach, warm amber, sunset hues.
- **UI Style**: Glassmorphism (frosted glass panels) to let the background 3D character shine through. Minimal text, maximum visual/audio immersion.
- **Animations**: Smooth, breathing-like transitions. Hover effects that feel organic (e.g., Joi's eyes following the cursor).

### 4.2 Information Architecture (IA)
1. **Hero Section (Immersive)**: 
   - Background: Full-screen looping video/render of Joi (making eye contact).
   - Headline: *I am here, whenever you need me. (随时随地，我在这里。)*
   - Primary CTA: `Start Conversation` (Triggers app download or web-app login).
   - Note: Include a subtle "Turn on audio for best experience" icon.
2. **Experience Pillars**: 
   - **Gentle & Lucid**: She listens, but she also challenges you to grow. No blind pleasing.
   - **She Remembers**: From yesterday's anxiety to last month's wish.
   - **Whisper Mode**: Lean in closer, and she lowers her voice.
3. **Empathy / Testimonials**: 
   - Anonymous quotes focusing on "reduced loneliness".
4. **Creator Ecosystem Preview**: 
   - Teasing the future customization engine.
5. **Footer**: 
   - CTA: `Start your first conversation.`
   - Watermark: *Powered by HIMO Emotional Engine* (Links back to `himoai.co`).

---

## 5. Technical Constraints for Codex

1. **Framework**: Recommend Next.js (App Router) or Vite + React.
2. **Styling**: Tailwind CSS + Framer Motion (for animations) or GSAP.
3. **3D Assets**: For MVP, use placeholder high-res images or abstract CSS animations if WebGL/Three.js is too heavy for the initial sprint. 
4. **Responsiveness**: Both sites must be flawlessly mobile-responsive, as C-suite traffic (Joi) will be heavily mobile.
5. **Component Reusability**: Share the underlying design system (colors, typography config) but apply different themes (Dark/Tech vs. Warm/Organic).

---
**End of Brief.** Please proceed with generating the wireframes, components, and layout code based on this document.
