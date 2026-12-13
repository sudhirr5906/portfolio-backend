import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Admin } from "../models/Admin.model.js";
import { Experience } from "../models/Experience.model.js";
import { Profile } from "../models/Profile.model.js";
import { Project } from "../models/Project.model.js";
import { Service } from "../models/Service.model.js";
import { SiteSettings } from "../models/SiteSettings.model.js";
import { Skill } from "../models/Skill.model.js";
import { Testimonial } from "../models/Testimonial.model.js";

const seedAdmin = async () => {
  const exists = await Admin.findOne({ email: env.SEED_ADMIN_EMAIL });
  if (exists) {
    console.log(`Admin already exists: ${env.SEED_ADMIN_EMAIL}`);
    return;
  }

  await Admin.create({
    name: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL,
    password: env.SEED_ADMIN_PASSWORD,
    role: "admin",
  });
  console.log(`Seeded initial admin: ${env.SEED_ADMIN_EMAIL}`);
};

const seedDemoData = async () => {
  if (!(await Profile.exists({}))) {
    await Profile.create({
      fullName: "Alex Mercer",
      headline: "Full Stack Developer | MERN Stack & Next.js Architect",
      rotatingTitles: [
        "Full Stack Developer",
        "MERN Stack Engineer",
        "Next.js Architect",
        "API & Systems Designer",
      ],
      shortBio:
        "I design and build high-performance, scalable web applications and SaaS platforms with Next.js, TypeScript, Node.js, and MongoDB.",
      aboutTitle: "Engineering resilient products with clarity and craft",
      aboutDescription:
        "With over 6 years of full-stack engineering experience, I partner with startups and product teams to architect end-to-end web applications—from database modeling and secure REST APIs to accessible, fast-loading React and Next.js interfaces.",
      developmentApproach:
        "I prioritize clean modular architecture, strict type safety, measurable Core Web Vitals, and pragmatic security defaults.",
      technicalInterests: [
        "Distributed Systems",
        "Web Performance",
        "Developer Experience",
        "Cloud-Native Architecture",
      ],
      careerObjectives:
        "Leading technical architecture for ambitious SaaS products and helping teams ship reliable software faster.",
      email: "alex@mercerdev.io",
      location: "San Francisco, CA (Remote Worldwide)",
      availabilityStatus: "available",
      availabilityText: "Available for select freelance & full-time roles",
      stats: {
        yearsOfExperience: 6,
        projectsCompleted: 38,
        technologiesCount: 24,
        happyClients: 22,
      },
      socialLinks: {
        github: "https://github.com",
        linkedin: "https://linkedin.com",
        twitter: "https://x.com",
        website: "https://mercerdev.io",
      },
      seo: {
        title: "Alex Mercer | Full Stack Developer",
        description:
          "Portfolio of Alex Mercer — Full Stack, MERN, and Next.js Developer.",
        keywords: [
          "Full Stack Developer",
          "Next.js",
          "MERN Stack",
          "Node.js",
          "TypeScript",
        ],
      },
    });
    console.log("Seeded demo Profile");
  }

  if (!(await SiteSettings.exists({}))) {
    await SiteSettings.create({
      siteTitle: "Alex Mercer — Full Stack Developer",
      siteDescription:
        "Production-grade web applications, APIs, and SaaS platforms.",
      defaultTheme: "dark",
      footerText:
        "Crafting fast, accessible, and scalable web software.",
      copyrightText: "Alex Mercer. All rights reserved.",
      availabilityStatus: "available",
      contactEmail: "alex@mercerdev.io",
      location: "San Francisco, CA",
      socialLinks: {
        github: "https://github.com",
        linkedin: "https://linkedin.com",
        twitter: "https://x.com",
      },
      seo: {
        metaTitle: "Alex Mercer | Full Stack Developer Portfolio",
        metaDescription:
          "Explore projects, skills, and engineering case studies by Alex Mercer.",
      },
    });
    console.log("Seeded demo SiteSettings");
  }

  if (!(await Skill.exists({}))) {
    await Skill.insertMany([
      { name: "HTML5", category: "frontend", icon: "code", displayOrder: 1 },
      { name: "CSS3", category: "frontend", icon: "palette", displayOrder: 2 },
      { name: "JavaScript", category: "frontend", icon: "terminal", displayOrder: 3 },
      { name: "TypeScript", category: "frontend", icon: "file-code", displayOrder: 4 },
      { name: "React.js", category: "frontend", icon: "atom", displayOrder: 5 },
      { name: "Next.js", category: "frontend", icon: "layers", displayOrder: 6 },
      { name: "Tailwind CSS", category: "frontend", icon: "wind", displayOrder: 7 },
      { name: "Node.js", category: "backend", icon: "server", displayOrder: 1 },
      { name: "Express.js", category: "backend", icon: "workflow", displayOrder: 2 },
      { name: "REST APIs", category: "backend", icon: "network", displayOrder: 3 },
      { name: "Authentication", category: "backend", icon: "shield-check", displayOrder: 4 },
      { name: "JWT", category: "backend", icon: "key-round", displayOrder: 5 },
      { name: "MongoDB", category: "database", icon: "database", displayOrder: 1 },
      { name: "Mongoose", category: "database", icon: "boxes", displayOrder: 2 },
      { name: "PostgreSQL", category: "database", icon: "hard-drive", displayOrder: 3 },
      { name: "Git", category: "tools", icon: "git-branch", displayOrder: 1 },
      { name: "GitHub", category: "tools", icon: "github", displayOrder: 2 },
      { name: "Postman", category: "tools", icon: "send", displayOrder: 3 },
      { name: "VS Code", category: "tools", icon: "code-2", displayOrder: 4 },
    ]);
    console.log("Seeded demo Skills");
  }

  if (!(await Project.exists({}))) {
    await Project.insertMany([
      {
        title: "PulseOps — Real-Time SaaS Analytics Platform",
        slug: "pulseops-realtime-saas-analytics",
        shortDescription:
          "Multi-tenant SaaS observability and product analytics dashboard built with Next.js, Express, and MongoDB.",
        overview:
          "PulseOps enables engineering and product teams to track live user funnels, API latency, and feature adoption in a unified workspace.",
        detailedDescription:
          "Designed from the ground up with role-based access control, event ingestion pipelines, and server-rendered analytics views that load in under 400ms.",
        objectives: [
          "Handle 50k+ daily analytics events with low-latency aggregation",
          "Provide isolated multi-tenant workspaces with RBAC",
          "Deliver instant filtering across custom date ranges",
        ],
        problemStatement:
          "Existing analytics tools were either too expensive for early-stage startups or required heavy client bundles that slowed down dashboards.",
        solution:
          "Built a lightweight Next.js App Router frontend backed by indexed MongoDB aggregation pipelines and cursor-paginated REST endpoints.",
        features: [
          "Multi-tenant workspace & team permissions",
          "Interactive funnel & retention charts",
          "Webhook alerting & API key management",
        ],
        challenges: [
          "Preventing slow full-collection scans on large event logs",
        ],
        solutionsImplemented: [
          "Introduced compound TTL and tenant-timestamp indexes plus pre-aggregated daily rollups",
        ],
        results: [
          "Reduced dashboard p95 query latency by 72%",
          "Adopted by 140+ beta engineering teams",
        ],
        category: "nextjs",
        technologies: [
          "Next.js",
          "TypeScript",
          "Tailwind CSS",
          "Node.js",
          "Express.js",
          "MongoDB",
        ],
        liveUrl: "https://example.com/pulseops",
        githubUrl: "https://github.com",
        featured: true,
        status: "published",
        displayOrder: 1,
      },
      {
        title: "LedgerFlow — B2B Invoicing & Treasury Portal",
        slug: "ledgerflow-b2b-invoicing-portal",
        shortDescription:
          "Full-stack MERN financial workflow platform with automated invoice generation, audit logs, and client portals.",
        overview:
          "LedgerFlow streamlines recurring billing, milestone tracking, and payment reconciliation for digital agencies.",
        detailedDescription:
          "Features strict server-side validation, PDF invoice exports, and an independent admin console for finance teams.",
        objectives: [
          "Automate recurring client billing cycles",
          "Maintain an immutable audit trail for all invoice state changes",
        ],
        problemStatement:
          "Agencies relied on fragmented spreadsheets and manual PDFs, leading to delayed payments and reconciliation errors.",
        solution:
          "Engineered a unified MERN application with state-machine invoice transitions and role-scoped client access.",
        features: [
          "Automated recurring invoice schedules",
          "Client portal with payment status tracking",
          "CSV & PDF financial exports",
        ],
        challenges: [
          "Ensuring idempotent status transitions under concurrent webhook retries",
        ],
        solutionsImplemented: [
          "Implemented optimistic concurrency checks and idempotency keys on payment endpoints",
        ],
        results: [
          "Cut average invoice turnaround time by 60%",
        ],
        category: "mern",
        technologies: [
          "React.js",
          "Node.js",
          "Express.js",
          "MongoDB",
          "JWT",
          "Tailwind CSS",
        ],
        liveUrl: "https://example.com/ledgerflow",
        githubUrl: "https://github.com",
        featured: true,
        status: "published",
        displayOrder: 2,
      },
      {
        title: "VaultGate — Zero-Trust API Gateway & Auth Service",
        slug: "vaultgate-api-gateway-auth",
        shortDescription:
          "High-throughput Express.js authentication and rate-limiting microservice with rotating refresh tokens.",
        overview:
          "A standalone authentication and API security layer supporting HTTP-only cookie sessions, token rotation, and granular rate limiting.",
        detailedDescription:
          "Built for microservice architectures requiring centralized JWT issuance, reuse detection, and strict CORS/CSRF enforcement.",
        objectives: [
          "Eliminate token theft risks via HTTP-only cookies and refresh token rotation",
          "Provide consistent JSON API contracts across all downstream services",
        ],
        problemStatement:
          "Teams were duplicating fragile auth middleware across multiple Node.js services.",
        solution:
          "Packaged a hardened Express.js auth service with Zod validation, bcrypt hashing, and automated integration tests.",
        features: [
          "Rotating refresh tokens with reuse detection",
          "Per-route sliding window rate limiting",
          "Structured 3-key JSON response contract",
        ],
        challenges: [
          "Supporting cross-domain cookie authentication across independent frontend and admin origins",
        ],
        solutionsImplemented: [
          "Configured environment-aware SameSite/Secure cookie policies and Origin/Referer CSRF checks",
        ],
        results: [
          "Zero auth regressions across 12 production deployments",
        ],
        category: "backend",
        technologies: ["Node.js", "Express.js", "MongoDB", "JWT", "Zod"],
        liveUrl: "https://example.com/vaultgate",
        githubUrl: "https://github.com",
        featured: true,
        status: "published",
        displayOrder: 3,
      },
    ]);
    console.log("Seeded demo Projects");
  }

  if (!(await Experience.exists({}))) {
    await Experience.insertMany([
      {
        companyName: "Northstar Cloud Systems",
        position: "Senior Full Stack Engineer",
        employmentType: "full-time",
        startDate: new Date("2023-03-01"),
        isCurrent: true,
        location: "Remote",
        companyUrl: "https://example.com",
        responsibilities: [
          "Architected multi-tenant Next.js & Node.js applications serving 50k+ monthly active users.",
          "Designed MongoDB indexing and caching strategies that reduced API p95 latency by 65%.",
          "Mentored 4 junior developers through code reviews and system design sessions.",
        ],
        technologies: ["Next.js", "TypeScript", "Node.js", "Express.js", "MongoDB"],
        displayOrder: 1,
      },
      {
        companyName: "Veloce Digital Studio",
        position: "Full Stack MERN Developer",
        employmentType: "full-time",
        startDate: new Date("2020-06-01"),
        endDate: new Date("2023-02-01"),
        isCurrent: false,
        location: "Austin, TX",
        companyUrl: "https://example.com",
        responsibilities: [
          "Delivered 15+ custom client web platforms, admin dashboards, and REST APIs.",
          "Implemented secure JWT cookie authentication, Cloudinary media pipelines, and automated CI checks.",
        ],
        technologies: ["React.js", "Node.js", "Express.js", "MongoDB", "Tailwind CSS"],
        displayOrder: 2,
      },
    ]);
    console.log("Seeded demo Experiences");
  }

  if (!(await Service.exists({}))) {
    await Service.insertMany([
      {
        title: "Full Stack Web Development",
        slug: "full-stack-web-development",
        icon: "layers",
        description:
          "End-to-end web applications engineered from database schema to responsive UI with clean, maintainable architecture.",
        benefits: [
          "Scalable MVC + Service Layer backend",
          "Type-safe Next.js & TypeScript frontend",
          "Production security & SEO best practices",
        ],
        ctaText: "Start a Project",
        displayOrder: 1,
        isEnabled: true,
      },
      {
        title: "Next.js & React Architecture",
        slug: "nextjs-react-architecture",
        icon: "zap",
        description:
          "High-speed, SEO-optimized Server Component applications with smooth micro-interactions and top Core Web Vitals.",
        benefits: [
          "App Router & ISR/SSR optimization",
          "Accessible, mobile-first design systems",
          "Minimal client-side JavaScript footprint",
        ],
        ctaText: "Discuss Frontend",
        displayOrder: 2,
        isEnabled: true,
      },
      {
        title: "REST API & Admin Dashboards",
        slug: "rest-api-admin-dashboards",
        icon: "server",
        description:
          "Secure Express.js APIs and custom CMS/admin dashboards that let your team manage content without touching code.",
        benefits: [
          "HTTP-only JWT cookie authentication",
          "Strict request validation & rate limiting",
          "Cloud media uploads & role-based workflows",
        ],
        ctaText: "Build Your API",
        displayOrder: 3,
        isEnabled: true,
      },
    ]);
    console.log("Seeded demo Services");
  }

  if (!(await Testimonial.exists({}))) {
    await Testimonial.insertMany([
      {
        clientName: "Elena Vance",
        clientDesignation: "VP of Product",
        companyName: "FinPulse Labs",
        review:
          "Alex transformed our legacy dashboard into a fast, intuitive Next.js platform ahead of schedule. His API architecture and attention to detail saved us months of tech debt.",
        rating: 5,
        isApproved: true,
        isPublished: true,
        displayOrder: 1,
      },
      {
        clientName: "Marcus Chen",
        clientDesignation: "Founder",
        companyName: "ScaleGrid IO",
        review:
          "Rarely do you find an engineer who excels equally at database design, backend security, and refined UI craft. Highly recommended for any serious web product.",
        rating: 5,
        isApproved: true,
        isPublished: true,
        displayOrder: 2,
      },
    ]);
    console.log("Seeded demo Testimonials");
  }
};

const run = async () => {
  try {
    await connectDB();
    await seedAdmin();
    if (process.argv.includes("--demo")) {
      await seedDemoData();
    }
    console.log("Database seed completed successfully.");
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

run();
