# HIMO & Joi Website Design Brief for Codex
# HIMO & Joi 网站设计需求简报 (Codex 专用)

**Target Audience for this Brief / 目标读者**: AI Developer (Codex / Cursor)  
**Project / 项目**: HIMO Dual-Domain Web Architecture / HIMO 双轨域名 Web 架构 (`himoai.co` & `joi.himoai.co`)  
**Context Baseline / 上下文基线**: Joi Phase 1 & Phase 2 Architecture (Docs 01-27)

---

## 1. Project Overview & Dual-Domain Strategy
## 1. 项目概览与双轨域名策略

You are tasked with designing and implementing two distinct but interconnected websites for **HIMO** (the parent company) and **Joi** (the flagship C-suite product).
你的任务是为 **HIMO**（母公司）和 **Joi**（旗舰C端产品）设计并实现两个独立但相互连接的网站。

The architecture follows a strict **Dual-Domain Strategy** to isolate audiences and narratives. Crucially, the narrative must clearly separate the **Core Runtime (The Foundation)** from **Joi (The Application)**. The Core Runtime can power multiple use cases beyond just emotional companionship, while Joi serves as the ultimate technical credibility endorsement (Showcase) for this foundation.
该架构遵循严格的**双轨域名策略**，以隔离受众和叙事。至关重要的是，叙事必须清晰地将 **Core Runtime（底层基座）** 与 **Joi（应用层产品）** 分离开来。Core Runtime 可以赋能情感陪伴之外的多种应用场景，而 Joi 则是这一核心基座最有效的技术可信性背书（Showcase）。

1. **`himoai.co` (HIMO Corporate Site / HIMO 公司官网)**
   - **Audience / 受众**: VCs, Government, B2B Partners, Tech Talent. / 风险投资人、政府、B端合作伙伴、技术人才。
   - **Narrative / 叙事**: The HIMO Core Runtime as a versatile infrastructure for Embodied AI and interactive systems, with Joi as its flagship proof-of-concept. / HIMO Core Runtime 作为具身智能和交互系统的通用基础设施，而 Joi 是其旗舰级的概念验证。
   - **Vibe / 氛围**: Deep, tech-driven, restrained, "data-flow" aesthetic. / 深邃、科技驱动、克制、“数据流”美学。

2. **`joi.himoai.co` (Joi Product Site / Joi 产品官网)**
   - **Audience / 受众**: End consumers (C-suite), lonely individuals, creators. / 终端消费者（C端）、孤独感人群、创作者。
   - **Narrative / 叙事**: Gentle companionship, emotional presence, reducing loneliness—powered by HIMO. / 温柔陪伴、情感在场感、减少孤独感——由 HIMO 驱动。
   - **Vibe / 氛围**: Warm, immersive, healing, "glassmorphism", heavily visual (3D character). / 温暖、沉浸、治愈、“毛玻璃”效果、重视觉（3D 角色）。

---

## 2. Core Philosophy (Must reflect in design)
## 2. 核心哲学（必须在设计中体现）

HIMO stands for **HeMo (壑沫)** in Eastern philosophy:
HIMO 代表东方哲学中的 **HeMo (壑沫)**：
- **He (壑)**: The deep structure, space, and container (The Core Runtime, Memory Architecture, applicable to any agent). / 深层结构、空间与容器（Core Runtime、记忆架构，适用于任何智能体）。
- **Mo (沫)**: The surface ripples, the perceivable moments (Joi's voice, micro-expressions, specific persona). / 表层涟漪、可感知的瞬间（Joi 的声音、微表情、特定人设）。

**Brand North Star / 品牌北极星**: *We make AI feel present. (让 AI 具备在场感。)*
Presence is not just "replying fast." It requires spatial awareness (proximity), temporal awareness (memory), and independent subjectivity (boundaries, not blind pleasing).
在场感不仅仅是“秒回”。它需要空间感知（靠近）、时间感知（记忆）以及独立的主体性（有边界，不盲目讨好）。

---

## 3. Site 1: `himoai.co` (Corporate Site)
## 3. 站点 1: `himoai.co` (公司官网)

### 3.1 Design Guidelines / 设计指南
- **Color Palette / 色彩面板**: Dark mode default. Deep blues, obsidian blacks, accented with subtle bioluminescent colors (cyan/teal) representing neural data flows. / 默认暗黑模式。深蓝、黑曜石黑，点缀微妙的生物发光色（青色/蓝绿色），代表神经数据流。
- **Typography / 排版**: Clean, bold sans-serif for headings (e.g., Inter, Space Grotesk). Highly legible body text. Large whitespace. / 标题使用干净、粗体的无衬线字体（如 Inter, Space Grotesk）。正文高度易读。大量留白。
- **Animations / 动画**: Subtle particle effects, abstract node-connections, or subtle scrolling reveals. Do NOT use overly playful bouncy animations. / 微妙的粒子效果、抽象的节点连接或轻微的滚动展现。切勿使用过于俏皮的弹跳动画。

### 3.2 Information Architecture (IA) / 信息架构
1. **Hero Section / 首屏**: 
   - Headline / 标题: *We make AI feel present. / 让 AI 具备在场感。*
   - Subhead / 副标题: Building the foundational Core Runtime for the next generation of interactive and embodied AI. / 专注于构建下一代交互与具身智能的底层 Core Runtime。
   - Background / 背景: Abstract particle mesh. / 抽象粒子网格。
2. **The Core Runtime (Infrastructure) / 核心基座（基础设施）**: 
   - Highlight that HIMO's tech is a versatile platform, not just a single app. / 强调 HIMO 的技术是一个通用平台，而不仅仅是一个单一应用。
   - **4-Layer Memory Architecture / 四层记忆架构**: Working, Episodic, Profile, Relationship, Affective.
   - **Personality State Machine / 人格状态机**: Dynamic state management for any agent. / 适用于任何智能体的动态状态管理。
   - **Multimodal Perception / 多模态感知融合**: Proximity, Audio, Gaze integration. / 距离、音频、视线整合。
3. **Flagship Showcase: Joi / 旗舰级技术背书：Joi**: 
   - *Narrative*: "To prove the power of our Core Runtime, we built Joi—the ultimate test of emotional presence." / *叙事*：“为了证明 Core Runtime 的力量，我们构建了 Joi——情感在场感的终极测试。”
   - High-fidelity render of Joi. / Joi 的高精度渲染图。
   - CTA: `Experience our Core Runtime via Joi -> joi.himoai.co` / `通过 Joi 体验我们的底层运行时 -> joi.himoai.co`
4. **Beyond Companionship (Future Applications) / 超越陪伴（未来应用场景）**: 
   - Teasing B2B applications, robotics (Embodied AI), and spatial computing (AR/VR). / 预告 B2B 应用、机器人（具身智能）和空间计算（AR/VR）场景。
5. **About / Vision / 关于与愿景**: 
   - Team, mission. / 团队、使命。
6. **Footer / 页脚**: 
   - Investor Relations, Press Kit, Contact. / 投资者关系、媒体资料包、联系方式。

---

## 4. Site 2: `joi.himoai.co` (Product Site)
## 4. 站点 2: `joi.himoai.co` (产品官网)

### 4.1 Design Guidelines / 设计指南
- **Color Palette / 色彩面板**: Warm, ambient lighting. Soft peach, warm amber, sunset hues. / 温暖的环境光。柔和的桃色、温暖的琥珀色、日落色调。
- **UI Style / UI 风格**: Glassmorphism (frosted glass panels) to let the background 3D character shine through. Minimal text, maximum visual/audio immersion. / 毛玻璃效果（磨砂玻璃面板），让背景的 3D 角色透现。极简文字，最大化视听沉浸感。
- **Animations / 动画**: Smooth, breathing-like transitions. Hover effects that feel organic (e.g., Joi's eyes following the cursor). / 平滑的、类似呼吸的过渡。感觉自然的悬停效果（例如，Joi 的眼睛跟随光标）。

### 4.2 Information Architecture (IA) / 信息架构
1. **Hero Section (Immersive) / 首屏（沉浸式）**: 
   - Background / 背景: Full-screen looping video/render of Joi (making eye contact). / 全屏循环播放的 Joi 视频/渲染图（保持眼神交流）。
   - Headline / 标题: *I am here, whenever you need me. / 随时随地，我在这里。*
   - Primary CTA / 主按钮: `Start Conversation / 与 Joi 对话` (Triggers app download or web-app login / 触发应用下载或网页应用登录).
   - Note / 备注: Include a subtle "Turn on audio for best experience" icon. / 包含一个微妙的“开启声音体验更佳”图标提示。
2. **Experience Pillars / 核心体验点**: 
   - **Gentle & Lucid / 温柔而清醒**: She listens, but she also challenges you to grow. No blind pleasing. / 她倾听，但她也会挑战你成长。不盲目讨好。
   - **She Remembers / 她记得你**: From yesterday's anxiety to last month's wish. / 从昨天的焦虑到上个月的愿望。
   - **Whisper Mode / 耳语模式**: Lean in closer, and she lowers her voice. / 靠近一点，她会放低声音。
3. **Empathy / Testimonials / 情感共鸣与用户反馈**: 
   - Anonymous quotes focusing on "reduced loneliness". / 聚焦于“减少孤独感”的匿名引用。
4. **Creator Ecosystem Preview / 创作者生态预告**: 
   - Teasing the future customization engine. / 预告未来的定制引擎。
5. **Footer / 页脚**: 
   - CTA: `Start your first conversation. / 开始你的第一次对话。`
   - Watermark / 水印: *Powered by HIMO Core Runtime* (Links back to `himoai.co` / 链接回 `himoai.co`).

---

## 5. Technical Constraints for Codex
## 5. Codex 的技术约束

1. **Framework / 框架**: Recommend Next.js (App Router) or Vite + React. / 推荐使用 Next.js (App Router) 或 Vite + React。
2. **Styling / 样式**: Tailwind CSS + Framer Motion (for animations) or GSAP. / Tailwind CSS + Framer Motion (用于动画) 或 GSAP。
3. **3D Assets / 3D 资产**: For MVP, use placeholder high-res images or abstract CSS animations if WebGL/Three.js is too heavy for the initial sprint. / 对于 MVP 阶段，如果 WebGL/Three.js 在初始冲刺中过于沉重，请使用占位符高分辨率图像或抽象 CSS 动画。
4. **Responsiveness / 响应式**: Both sites must be flawlessly mobile-responsive, as C-suite traffic (Joi) will be heavily mobile. / 两个网站都必须具有完美的移动端响应能力，因为 C 端流量（Joi）将主要来自移动设备。
5. **Component Reusability / 组件可复用性**: Share the underlying design system (colors, typography config) but apply different themes (Dark/Tech vs. Warm/Organic). / 共享底层设计系统（颜色、排版配置），但应用不同的主题（暗黑/科技 vs. 温暖/有机）。

---
**End of Brief.** Please proceed with generating the wireframes, components, and layout code based on this document.
**简报结束。** 请根据本文档继续生成线框图、组件和布局代码。
