export interface InitiativeOption {
  id: string;
  title: string;
  description: string;
  efficiency: number;
  baseWeeks: number;
  baseCost: number;
}

export interface RoiScopeSnapshot {
  initiative: string;
  efficiency: number;
  baseWeeks: number;
  baseCost: number;
  hoursWeekly: number;
  hourlyRate: number;
  urgency: 'standard' | 'accelerated';
  annualSavings: number;
  fixedFee: number;
  paybackMonths: string;
  deliveryWeeks: number;
}

export interface CaseStudyItem {
  id: number;
  industry: string;
  headlineMetric: string;
  title: string;
  summary: string;
  deliveryBadge: string;
  outcome: string;
  architecture: string;
  stack: string[];
  timeline: string[];
  sparklinePoints: string;
}

export interface ProcessPhaseItem {
  phase: number;
  numberLabel: string;
  timing: string;
  title: string;
  description: string;
}

export const INITIATIVE_OPTIONS: InitiativeOption[] = [
  {
    id: 'saas-mvp',
    title: 'Custom SaaS / MVP',
    description: 'Zero-to-one revenue platform or investor-ready product.',
    efficiency: 0.62,
    baseWeeks: 8,
    baseCost: 42000,
  },
  {
    id: 'legacy-modernization',
    title: 'Legacy System Modernization',
    description: 'Re-architect slow monoliths into scalable cloud systems.',
    efficiency: 0.72,
    baseWeeks: 12,
    baseCost: 68000,
  },
  {
    id: 'enterprise-web',
    title: 'Enterprise Web Platform',
    description: 'High-throughput portals, ERPs, and multi-tenant apps.',
    efficiency: 0.68,
    baseWeeks: 14,
    baseCost: 85000,
  },
  {
    id: 'ai-automation',
    title: 'AI & Workflow Automation',
    description: 'Custom LLM pipelines, internal tooling, and ops automation.',
    efficiency: 0.78,
    baseWeeks: 6,
    baseCost: 36000,
  },
];

export const CASE_STUDIES: CaseStudyItem[] = [
  {
    id: 0,
    industry: 'FINTECH LEDGER',
    headlineMetric: '+310% Checkout Throughput',
    title: 'Kestrel B2B Settlement Gateway',
    summary:
      'Re-engineered database indexing, distributed caching, and idempotent payment queues to sustain 4,800 TPS at peak with 99.99% uptime and zero dropped ledgers.',
    deliveryBadge: '9 Weeks · Fixed Scope',
    outcome: '+310% Checkout Throughput · 4,800 TPS Peak · 99.99% Uptime',
    architecture:
      'Eliminated lock contention in the core ledger using partitioned PostgreSQL 17 LTS tables, idempotent Kafka 3.9 LTS settlement queues, and edge-cached validation layers. Reduced p99 API latency from 1,420ms down to 68ms.',
    stack: [
      'Rust 1.85 LTS',
      'Node.js 22 LTS',
      'Kafka 3.9 LTS',
      'PostgreSQL 17 LTS',
      'Cloudflare Workers',
      'Datadog',
    ],
    timeline: [
      'WK 01: Bottleneck profiling, query plan audit & idempotency specification',
      'WK 02–06: Distributed queue architecture, ledger partitioning & retry engine',
      'WK 07–08: Chaos engineering, PCI-DSS hardening & synthetic 5,000 TPS stress tests',
      'WK 09: Phased canary rollout across enterprise merchants',
    ],
    sparklinePoints: 'M2 19 L14 16 L26 14 L38 8 L50 5 L62 2',
  },
  {
    id: 1,
    industry: 'LOGISTICS OPS',
    headlineMetric: '$420K/yr Ops & Cloud Savings',
    title: 'Vanguard Freight Dispatch Engine',
    summary:
      'Replaced a brittle 11-year-old legacy ERP with an event-driven microservices platform, cutting cloud spend by 54% and eliminating 190 hrs/wk of manual reconciliation.',
    deliveryBadge: '11 Weeks · Fixed Scope',
    outcome: '$420K/yr Infra & Ops Reduction · 54% Lower Cloud Spend',
    architecture:
      'Decomposed a monolithic Windows-hosted ERP into event-driven Node.js 22 LTS & Go 1.24 services backed by PostgreSQL 17 LTS with read replicas and Redis 7.4 LTS pub/sub. Automated carrier EDI ingestion eliminated 190 hours/week of manual back-office reconciliation.',
    stack: [
      'TypeScript 5.9',
      'Node.js 22 LTS',
      'Go 1.24',
      'PostgreSQL 17 LTS',
      'Redis 7.4 LTS',
      'Terraform 1.10',
      'React 19',
    ],
    timeline: [
      'WK 01–02: Legacy schema audit, EDI mapping & zero-downtime migration blueprint',
      'WK 03–07: Core dispatch engine, real-time route telemetry & automated billing',
      'WK 08–10: Shadow-mode parallel run, 3x load testing & SOC2 access controls',
      'WK 11: Cutover with zero downtime & full repository transfer to internal team',
    ],
    sparklinePoints: 'M2 18 L15 15 L28 11 L40 9 L52 4 L62 2',
  },
  {
    id: 2,
    industry: 'HEALTHCARE SAAS',
    headlineMetric: '7-Week MVP to $3.2M Seed',
    title: 'Meridian Clinical Audit Core',
    summary:
      'Architected a HIPAA-ready clinical intelligence platform from zero to production in 7 weeks, onboarding 14 enterprise clinics and closing an oversubscribed seed round.',
    deliveryBadge: '7 Weeks · Accelerated',
    outcome: '7-Week MVP Launch · 14 Enterprise Pilots · $3.2M Seed Raised',
    architecture:
      'Built a multi-tenant RAG document pipeline on Next.js 15 LTS and Python 3.12 LTS with strict tenant isolation, citation-level audit trails, and deterministic validation guardrails. Engineered to pass hospital IT security reviews on the first inspection.',
    stack: [
      'Next.js 15 LTS',
      'Python 3.12 LTS (FastAPI)',
      'pgvector 0.8',
      'AWS Bedrock',
      'Docker 27 LTS',
      'Playwright 1.50',
    ],
    timeline: [
      'WK 01: HIPAA-aligned architecture blueprint & clinical workflow design',
      'WK 02–05: Document ingestion pipeline, citation viewer & RBAC admin portal',
      'WK 06: Penetration testing, audit logging & automated E2E test suite',
      'WK 07: Production deployment & onboarding of first 14 clinic cohorts',
    ],
    sparklinePoints: 'M2 20 L16 17 L28 12 L42 7 L54 4 L62 2',
  },
];

export const PROCESS_PHASES: ProcessPhaseItem[] = [
  {
    phase: 1,
    numberLabel: '01',
    timing: 'WEEK 01',
    title: 'Technical Discovery & Architecture',
    description:
      'We map data schemas, system bottlenecks, and commercial KPIs into a fixed-price technical blueprint before coding starts.',
  },
  {
    phase: 2,
    numberLabel: '02',
    timing: 'WEEKS 02–N',
    title: 'Fixed-Fee Milestone Sprints',
    description:
      'Principal engineers ship production-grade code in weekly staging releases with automated CI/CD and direct GitHub visibility.',
  },
  {
    phase: 3,
    numberLabel: '03',
    timing: 'PRE-LAUNCH',
    title: 'Automated QA & Production Launch',
    description:
      '3x peak load testing, OWASP security hardening, observability instrumentation, and zero-downtime production cutover.',
  },
  {
    phase: 4,
    numberLabel: '04',
    timing: 'POST-LAUNCH',
    title: 'Full Handover & 60-Day Warranty',
    description:
      '100% repository & IP transfer, internal team handover documentation, and a 60-day contractual defect warranty.',
  },
];

export const MARQUEE_GUARANTEES: string[] = [
  'Fixed-Fee Milestones',
  '100% Source Code Ownership',
  '60-Day Post-Launch Warranty',
  '99.98% SLA Architecture',
  'Mutual NDA & IP Protected',
  'Principal-Only Engineers',
];

export function formatCurrency(num: number): string {
  const rounded = Math.round(num);
  return '$' + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
