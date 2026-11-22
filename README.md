# NEXORA AI — Personal Intelligent Assistant

> **Tagline:** Your Personal Intelligent Assistant  
> **Version:** 1.0 Pro Full-Stack AI Platform

---

## 1. System Overview

**NEXORA AI** is a complete, real, advanced personal artificial intelligence platform built with a high-performance Express & Vite architecture, PostgreSQL-compatible relational storage with 16 ACID-compliant tables, vector embeddings (pgvector cosine similarity), long-term semantic memory, autonomous multi-tool agents, document intelligence (RAG), and a voice assistant.

---

## 2. Architecture & Modules

```
                        ┌─────────────────────────────────┐
                        │      NEXORA WEB INTERFACE       │
                        │   (React + TypeScript + Tailwind)│
                        └───────────────┬─────────────────┘
                                        │ (SSE / REST API)
                        ┌───────────────▼─────────────────┐
                        │      EXPRESS BACKEND SERVER     │
                        │        (Node.js / tsx)          │
                        └───────┬─────────────────┬───────┘
                                │                 │
        ┌───────────────────────▼──┐   ┌──────────▼──────────────────────┐
        │     REAL AI ENGINE       │   │     DATABASE & VECTOR ENGINE    │
        │  • Google GenAI SDK      │   │  • 16 Relational Tables         │
        │  • Model: gemini-3.8-flash│   │  • pgvector Cosine Sim Index    │
        │  • Structured Reasoning  │   │  • Memory & Document Chunks     │
        │  • Tool Orchestration    │   │  • ACID WAL Persistence         │
        └──────────────────────────┘   └─────────────────────────────────┘
```

---

## 3. Database Schema (16 Relational Tables)

1. `users`: System user credentials, email, password hashes, and authorization roles.
2. `user_profiles`: Display names, biographies, avatar URLs, and personal preferences.
3. `conversations`: Conversation sessions, pinned states, and model parameters.
4. `messages`: Conversation turns, role, token usage, tool invocations, and cognitive reasoning traces.
5. `user_memories`: Long-term memory facts, preferences, project context, and embeddings.
6. `uploaded_files`: Metadata for uploaded raw documents, sizes, and MIME types.
7. `documents`: Extracted and parsed text corpora.
8. `document_chunks`: Overlapping tokenized chunks for Retrieval-Augmented Generation (RAG).
9. `embeddings`: High-dimensional vector embeddings with cosine similarity distance calculation.
10. `ai_tasks`: Multi-step autonomous goals, decomposition plans, and completion states.
11. `agent_execution_logs`: Step-by-step logs with tool inputs and outputs.
12. `tool_permissions`: Granular permission toggles and human approval checkpoints.
13. `user_settings`: User interface preferences, active language, auto-memorization, and voice audio settings.
14. `model_configurations`: Active model selection, thinking levels (`LOW`, `MEDIUM`, `HIGH`), and system prompts.
15. `usage_statistics`: Token metrics, prompt and candidate token analytics, and request counts.
16. `authentication_sessions`: Active sessions, bearer tokens, IP addresses, and expiration timestamps.

---

## 4. Key Subsystems

### A. Real AI Reasoning Engine
- Server-side invocation via `@google/genai` utilizing `gemini-3.8-flash`.
- Real-time Server-Sent Events (SSE) streaming for continuous token rendering.
- Structured Cognitive Reasoning accordion detailing Objective, Constraints, Decomposition, and Verification.

### B. Global Internet & Worldwide Knowledge Retrieval (Real Live APIs)
- **Live Wikipedia API**: Multilingual search across English, Uzbek (`uz.wikipedia.org`), and Russian (`ru.wikipedia.org`).
- **Live arXiv API**: Real-time preprint discovery and abstracts in quantum mechanics, AI, math, and computer science.
- **Live Crossref API**: Peer-reviewed scholarly literature retrieval with verified DOIs and journal citations.
- **Live World Bank Open Data API**: Real-time retrieval of global GDP, population, and inflation metrics.
- Automatic deduplication, relevance scoring, and citation formatting with real clickable URLs.

### C. 8 Specialized Autonomous AI Agents
1. **Research Agent**: Academic synthesis, peer-reviewed literature discovery, and fact verification.
2. **Coding & Architecture Agent**: Clean code generation, design patterns, security audits (OWASP), and sandbox testing.
3. **Mathematics & STEM Agent**: Calculus derivations, differential equations, and numeric algorithm validation.
4. **Writing & Strategic Agent**: Executive briefs, technical whitepapers, and policy governance documents.
5. **Translation & Polyglot Agent**: High-precision idiom and terminology preservation in Uzbek (Latin & Cyrillic), English, Russian, and Arabic.
6. **Document Analysis Agent**: Table extraction, clause comparison, and deep tokenized chunk inspection.
7. **Knowledge Search Agent**: Seamless bridging between internal pgvector embeddings and public internet knowledge.
8. **Data Analysis Agent**: Statistical calculations (mean, variance, CAGR), outlier detection, and data summaries.

### D. Advanced Conversational Chat
- Real-time Server-Sent Events (SSE) token streaming.
- **Stop Generation / Abort**: Cancel in-flight model streams instantly.
- **Regenerate Response**: Re-evaluate prompts with alternative cognitive reasoning paths.
- **Inline Message Editing**: Edit and resend any user message with automatic history branching.
- **Export Sessions**: One-click export to Markdown (`.md`) or JSON.
- **Instant UI Language Switcher**: Switch anytime between O'zbek (Lotin), Ўзбек (Кирилл), English, and Русский.

### C. Knowledge Base (RAG) & Document Intelligence
- Text, Markdown, CSV, and code file extraction and token chunking.
- Cosine similarity vector search with similarity score evaluation.
- Document grounding in chat answers with citations.

### D. Persistent Long-Term Memory Vault
- Automatic background extraction of user preferences and rules.
- Category filters (Preferences, Facts, Project, Rules, Summaries).
- Vector search across stored memories with relevance ranking.

### E. Coding Lab & Security Auditor
- Real sandboxed execution for JavaScript/TypeScript and mock runners for Python and SQL.
- Senior AI Security & Complexity Auditor analyzing Big-O time and space complexity, vulnerabilities, and optimized code refactoring.

### F. Voice Assistant
- Real-time speech-to-text via Web Speech API (`SpeechRecognition`).
- Text-to-speech voice synthesis with multilingual mapping (English, Uzbek, Russian).

---

## 5. Deployment & Execution

```bash
# Install dependencies
npm install

# Start full-stack server
npm run dev

# Production build
npm run build
npm start
```
