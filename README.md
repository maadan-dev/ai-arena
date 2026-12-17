# AI Arena

A competitive, installable mobile-first PWA game built for mastering AI Engineering — designed with the tension of ranked head-to-head esports matches and anchored directly on the **AI Engineering Lab** curriculum (Modules 1–6).

**Play & Install on Phone:** https://maadan-dev.github.io/ai-arena/

## Install on Your Phone (Works Offline!)
- **Android (Chrome):** Open https://maadan-dev.github.io/ai-arena/ in Chrome and tap **Install App** (or Chrome `⋮` → *Add to Home screen*).
- **iPhone (Safari):** Open the link in Safari → tap **Share** → **Add to Home Screen**.

## Game Modes & Mechanics
- **Ranked 1v1 Duels (ELO & Divisions):** Race named AI rivals (*Tolu_NumPy*, *Zara_ReAct*, *Devon_Eval*, *KarpathyBot*) across 7-round matches with live System Integrity (`100 HP`), First-Strike Crits, streaks, and tactical stances (**Balanced**, **Aggressive**, **Defensive**).
- **4 Challenge Types:**
  - **Bug Hunter:** Tap the exact buggy line inside real Python snippets (softmax overflow, autograd `=` vs `+=`, raw `eval()`, runaway agent loops, missing `optimizer.zero_grad()`).
  - **Math & Tensor Sprint:** Fast matrix shapes (`(48, 384) @ (384,)`), cross-entropy, cosine similarity, and LoRA parameter math.
  - **Architect Call:** Production AI engineering decisions (ReAct stop sequences, Pydantic error recovery, workflows vs agents, LangGraph, MCP, Hybrid RAG).
  - **Intuition Blitz:** Rapid-fire True/False traps.
- **60-Second Blitz:** Chain combos up to `5×` (+2s per hit, -3s per miss) for high scores.
- **Daily Gauntlet:** A fresh seeded 6-round match every day with daily streaks and bonus ELO.
- **Spaced-Repetition Film Room & Module Drills:** Every missed play queues into **Weak-Spot Repair** and expands automatically in the post-match Film Room.
- **Mod 1–2 Focus Toggle:** Defaults to Modules 1 & 2 (*Math, Transformers & AI Agents*) and lets you unlock Modules 3–6 (*Hybrid RAG, PyTorch, Mini-GPT, LoRA*) anytime.

## Run Locally & Verify
```bash
node tests/verify-arena.mjs
python3 -m http.server 8092
```
