# Scero, Enterprise Compliance & Operations OS (PRD)

## Original problem statement
Rebuild Scero (from the single-file prototype scero_proto.html) into a production-grade multi-tenant Compliance & Operations OS: Meta-style marketing site, JWT/RBAC/MFA auth, Scero superadmin console, policy engine with framework cross-walk, auditor evidence workflow, operational modules. Later additions: Gemini AI, Trust Center (from "Scero trust-center.html"), and a Business Resilience module (BCP & DR Plan, BIA, BCP & DR Tabletop Exercise).

## Stack
Next.js 15 (app router) + MongoDB (MONGO_URL), Tailwind, lucide. Gemini via `emergentintegrations` + EMERGENT_LLM_KEY, model in GEMINI_MODEL (gemini-3.8-flash).
- UI: app/page.js (marketing + OS), components/scero/* (Resilience, TrustAdmin, Copilot, ui), app/trust/[slug]/page.js (public Trust Center)
- API: app/api/[[...path]]/route.js + lib/scero/{ai,copilot,resilience,trust}.js

## Implemented
- v1-v2: auth, superadmin tenants/users, 17 modules, policy engine, auditor evidence flags, marketing site, contact form
- v3 (this session):
  - Scero Copilot: floating Gemini chat in the OS, grounded in live org data, with saved chat history per user
  - Business Resilience app: overview, BIA (impact 1-5 sliders, RTO/RPO/MTPD, auto tiers, warnings), BCP & DR plans (AI draft from BIA, section editor, "Improve with AI", approve and version bump, export), Tabletop exercises (AI-generated injects, guided run, 0-3 scoring, AI after-action report, corrective actions, report export)
  - Trust Center: admin app (publish, address, access requests approve/deny/revoke with 30 day portal links, visitor questions with AI suggest and publish to FAQ, commitments questionnaire, docs/certs/products/subprocessors/updates/FAQ editors, branding, AI questionnaire auto-answer); public page /trust/:slug with overview, compliance, products, documents (restricted docs gated), subprocessors, updates, FAQ, request access, private portal (?access=token), Ask AI
  - Dev heap raised to 2048MB (dev server was hitting OOM at 512MB)

## Backlog
- P1: Email delivery for Trust Center access links and question replies (currently copy the link manually)
- P1: Real 4K hero video (hero currently uses an animated canvas)
- P2: Logo upload for Trust Center branding, file uploads for Trust Center documents
- P2: Split page.js further into components
