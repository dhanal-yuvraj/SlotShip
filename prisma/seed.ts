import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  type AvailabilityStatus,
  type BuilderRole,
  type CommitmentMode,
  type LocationMode,
  type VouchBadge,
} from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL must be configured to seed.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (d: number, hourOffset = 0) => new Date(now - d * DAY + hourOffset * HOUR);
const daysFromNow = (d: number) => new Date(now + d * DAY);
const hoursFromNow = (h: number) => new Date(now + h * HOUR);
const randomPassword = () => randomBytes(9).toString("base64url");

type SeedProject = {
  title: string;
  description: string;
  techStack: string[];
  liveUrl?: string;
  repo?: string;
  rolePlayed: string;
};

type SeedBuilder = {
  key: string;
  name: string;
  username: string;
  headline: string;
  bio: string;
  college: string;
  city: string;
  primaryRole: BuilderRole;
  secondaryRoles: BuilderRole[];
  skills: string[];
  github?: string;
  portfolio?: string;
  linkedin?: string;
  availability: AvailabilityStatus;
  commitment: CommitmentMode | null;
  location: LocationMode;
  /** days until availability expires; negative = already expired (ghost account check) */
  expiresInDays: number | null;
  joinedDaysAgo: number;
  isVerified?: boolean;
  projects: SeedProject[];
};

const builders: SeedBuilder[] = [
  {
    key: "aarav",
    name: "Aarav Reddy",
    username: "aarav-reddy",
    headline: "Full-stack · ships Next.js + Postgres MVPs in a weekend",
    bio: "Final-year CSE at IIIT Hyderabad. Two hackathon wins, one production app with 3k users. I like owning the API and the deploy.",
    college: "IIIT Hyderabad",
    city: "Hyderabad",
    primaryRole: "FULL_STACK",
    secondaryRoles: ["BACKEND"],
    skills: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Tailwind"],
    github: "aarav-reddy",
    portfolio: "https://aarav.dev",
    availability: "AVAILABLE_NOW",
    commitment: "WEEKEND_HACKATHON",
    location: "HYBRID",
    expiresInDays: 11,
    joinedDaysAgo: 13,
    isVerified: true,
    projects: [
      {
        title: "CampusCart",
        description: "Buy/sell marketplace for hostel students with UPI deep links.",
        techStack: ["Next.js", "PostgreSQL", "Prisma"],
        liveUrl: "https://campuscart.example.com",
        repo: "campuscart",
        rolePlayed: "Lead dev",
      },
      {
        title: "RailQ",
        description: "Predicts IRCTC waitlist confirmation odds from historical PNR data.",
        techStack: ["Python", "FastAPI", "React"],
        repo: "railq",
        rolePlayed: "Backend + model",
      },
    ],
  },
  {
    key: "ananya",
    name: "Ananya Iyer",
    username: "ananya-iyer",
    headline: "AI/ML · vision models for agriculture",
    bio: "Dual degree at IIT Madras. I fine-tune small vision models and wrap them in FastAPI so the frontend team isn't blocked.",
    college: "IIT Madras",
    city: "Chennai",
    primaryRole: "AI_ML",
    secondaryRoles: ["BACKEND"],
    skills: ["Python", "PyTorch", "FastAPI", "OpenCV", "LangChain"],
    github: "ananya-iyer",
    linkedin: "https://linkedin.com/in/ananya-iyer-demo",
    availability: "OPEN_TO_OFFERS",
    commitment: "SIDE_PROJECT",
    location: "ONLINE",
    expiresInDays: 9,
    joinedDaysAgo: 13,
    isVerified: true,
    projects: [
      {
        title: "KrishiSense",
        description: "Leaf-photo crop disease detection that runs on a ₹8k Android phone.",
        techStack: ["PyTorch", "OpenCV", "Flutter"],
        liveUrl: "https://krishisense.example.com",
        repo: "krishisense",
        rolePlayed: "ML lead",
      },
    ],
  },
  {
    key: "rohan",
    name: "Rohan Mehta",
    username: "rohan-mehta",
    headline: "Backend · Go services, queues, and boring reliable infra",
    bio: "BITS Hyderabad. I debug the thing at 3am so the demo works at 9am.",
    college: "BITS Pilani, Hyderabad",
    city: "Hyderabad",
    primaryRole: "BACKEND",
    secondaryRoles: ["FULL_STACK"],
    skills: ["Go", "Node.js", "PostgreSQL", "Redis", "Docker"],
    github: "rohan-mehta",
    availability: "AVAILABLE_NOW",
    commitment: "WEEKEND_HACKATHON",
    location: "IN_PERSON",
    expiresInDays: 13,
    joinedDaysAgo: 12,
    projects: [
      {
        title: "MessMeter",
        description: "Real-time mess crowd and menu ratings for 4 hostels.",
        techStack: ["Go", "Redis", "React"],
        liveUrl: "https://messmeter.example.com",
        repo: "messmeter",
        rolePlayed: "Backend",
      },
      {
        title: "QueueLite",
        description: "Tiny Redis-backed job queue with a dashboard, 400 GitHub stars.",
        techStack: ["Go", "Redis"],
        repo: "queuelite",
        rolePlayed: "Author",
      },
    ],
  },
  {
    key: "sneha",
    name: "Sneha Kulkarni",
    username: "sneha-kulkarni",
    headline: "UI/UX · design systems that devs can actually build",
    bio: "COEP Pune. I hand off Figma files with real tokens and component specs, not just pretty frames.",
    college: "COEP Technological University",
    city: "Pune",
    primaryRole: "UI_UX",
    secondaryRoles: ["FRONTEND"],
    skills: ["Figma", "Framer", "React", "Tailwind"],
    portfolio: "https://sneha.design",
    availability: "AVAILABLE_NOW",
    commitment: "WEEKEND_HACKATHON",
    location: "ONLINE",
    expiresInDays: 6,
    joinedDaysAgo: 11,
    isVerified: true,
    projects: [
      {
        title: "Swasthya Queue UI",
        description: "OPD token flow for government hospitals, tested with 20 patients.",
        techStack: ["Figma", "React"],
        liveUrl: "https://swasthya.example.com",
        rolePlayed: "Product designer",
      },
    ],
  },
  {
    key: "karthik",
    name: "Karthik Nair",
    username: "karthik-nair",
    headline: "Mobile · Flutter apps with offline-first sync",
    bio: "NIT Warangal. Built three Flutter apps on the Play Store. Happy to own the whole mobile client.",
    college: "NIT Warangal",
    city: "Warangal",
    primaryRole: "MOBILE",
    secondaryRoles: ["FRONTEND"],
    skills: ["Flutter", "Dart", "Firebase", "Kotlin"],
    github: "karthik-nair",
    availability: "OPEN_TO_OFFERS",
    commitment: "SIDE_PROJECT",
    location: "ONLINE",
    expiresInDays: 12,
    joinedDaysAgo: 10,
    projects: [
      {
        title: "BusBuddy",
        description: "Live TSRTC bus ETA app built from crowd-sourced GPS pings.",
        techStack: ["Flutter", "Firebase"],
        liveUrl: "https://busbuddy.example.com",
        repo: "busbuddy",
        rolePlayed: "Solo dev",
      },
    ],
  },
  {
    key: "priya",
    name: "Priya Sharma",
    username: "priya-sharma",
    headline: "Pitch/Product · turns a demo into a 3-minute story",
    bio: "DTU. Pitched at 6 national hackathons, 3 podiums. I write the deck, the script, and the judging-criteria checklist.",
    college: "Delhi Technological University",
    city: "Delhi",
    primaryRole: "PITCH_PRODUCT",
    secondaryRoles: ["UI_UX"],
    skills: ["Product Strategy", "User Research", "Figma", "Pitch Decks"],
    linkedin: "https://linkedin.com/in/priya-sharma-demo",
    availability: "AVAILABLE_NOW",
    commitment: "WEEKEND_HACKATHON",
    location: "HYBRID",
    expiresInDays: 4,
    joinedDaysAgo: 9,
    projects: [
      {
        title: "NyayaLens pitch",
        description: "Pitch deck and demo script for an AI legal-summary tool (SIH finalist).",
        techStack: ["Figma", "Pitch Decks"],
        rolePlayed: "Pitch lead",
      },
    ],
  },
  {
    key: "vikram",
    name: "Vikram Singh",
    username: "vikram-singh",
    headline: "Smart contracts · Solidity + Foundry, audited twice",
    bio: "Manipal. I write the contracts and the tests that keep judges from finding the reentrancy bug.",
    college: "Manipal Institute of Technology",
    city: "Bengaluru",
    primaryRole: "BACKEND",
    secondaryRoles: ["AI_ML"],
    skills: ["Solidity", "Foundry", "Node.js", "ethers.js"],
    github: "vikram-singh",
    availability: "OPEN_TO_OFFERS",
    commitment: "WEEKEND_HACKATHON",
    location: "IN_PERSON",
    expiresInDays: 8,
    joinedDaysAgo: 8,
    projects: [
      {
        title: "ChitFund.sol",
        description: "On-chain rotating savings group with Chainlink VRF draws.",
        techStack: ["Solidity", "Foundry", "Next.js"],
        repo: "chitfund-sol",
        rolePlayed: "Contracts",
      },
    ],
  },
  {
    key: "meera",
    name: "Meera Pillai",
    username: "meera-pillai",
    headline: "Frontend · React, motion, and accessible components",
    bio: "PES University. Open-source contributor to two React UI libraries. I care about keyboard nav and 60fps.",
    college: "PES University",
    city: "Bengaluru",
    primaryRole: "FRONTEND",
    secondaryRoles: ["UI_UX"],
    skills: ["React", "TypeScript", "Three.js", "CSS"],
    github: "meera-pillai",
    portfolio: "https://meera.codes",
    availability: "AVAILABLE_NOW",
    commitment: "OPEN_SOURCE",
    location: "ONLINE",
    expiresInDays: 14,
    joinedDaysAgo: 7,
    isVerified: true,
    projects: [
      {
        title: "Kolam.js",
        description: "Generative kolam patterns in Three.js, featured on a design newsletter.",
        techStack: ["Three.js", "TypeScript"],
        liveUrl: "https://kolam.example.com",
        repo: "kolam-js",
        rolePlayed: "Author",
      },
      {
        title: "a11y-checklist",
        description: "Accessibility checklist CLI for React projects.",
        techStack: ["TypeScript", "Node.js"],
        repo: "a11y-checklist",
        rolePlayed: "Maintainer",
      },
    ],
  },
  {
    key: "arjun",
    name: "Arjun Rao",
    username: "arjun-rao",
    headline: "Full-stack · MERN, React Native, hackathon captain",
    bio: "JNTUH. Captained 5 hackathon teams. Currently heads-down on internship work.",
    college: "JNTU Hyderabad",
    city: "Hyderabad",
    primaryRole: "FULL_STACK",
    secondaryRoles: ["MOBILE"],
    skills: ["React", "Node.js", "MongoDB", "Express", "React Native"],
    github: "arjun-rao",
    availability: "BUSY",
    commitment: null,
    location: "IN_PERSON",
    expiresInDays: null,
    joinedDaysAgo: 6,
    projects: [
      {
        title: "Swasthya Queue",
        description: "OPD token booking for government hospitals with SMS fallback.",
        techStack: ["React", "Node.js", "MongoDB"],
        liveUrl: "https://swasthya.example.com",
        repo: "swasthya-queue",
        rolePlayed: "Team lead",
      },
    ],
  },
  {
    key: "ishita",
    name: "Ishita Banerjee",
    username: "ishita-banerjee",
    headline: "AI/ML · NLP for Indian languages",
    bio: "Jadavpur University. Working on summarisation for Bengali and Hindi legal text.",
    college: "Jadavpur University",
    city: "Kolkata",
    primaryRole: "AI_ML",
    secondaryRoles: ["PITCH_PRODUCT"],
    skills: ["Python", "scikit-learn", "pandas", "TensorFlow"],
    github: "ishita-banerjee",
    availability: "OPEN_TO_OFFERS",
    commitment: "SIDE_PROJECT",
    location: "ONLINE",
    expiresInDays: -2, // expired — hidden from the directory until she refreshes
    joinedDaysAgo: 5,
    projects: [
      {
        title: "NyayaLens",
        description: "Summarises Indian court judgments into 5 plain-language bullets.",
        techStack: ["Python", "LangChain", "FastAPI"],
        repo: "nyayalens",
        rolePlayed: "ML lead",
      },
    ],
  },
  {
    key: "sid",
    name: "Siddharth Joshi",
    username: "sid-joshi",
    headline: "Indie dev · Next.js + Supabase SaaS, open to contributors",
    bio: "Independent developer in Ahmedabad running two small SaaS tools. I mentor first-time OSS contributors.",
    college: "Independent developer",
    city: "Ahmedabad",
    primaryRole: "FULL_STACK",
    secondaryRoles: ["BACKEND"],
    skills: ["Next.js", "Supabase", "TypeScript", "Tailwind"],
    github: "sid-joshi",
    portfolio: "https://sidjoshi.in",
    availability: "AVAILABLE_NOW",
    commitment: "OPEN_SOURCE",
    location: "ONLINE",
    expiresInDays: 10,
    joinedDaysAgo: 3,
    projects: [
      {
        title: "InvoiceKaro",
        description: "GST-ready invoices for freelancers, 600 paying users.",
        techStack: ["Next.js", "Supabase"],
        liveUrl: "https://invoicekaro.example.com",
        rolePlayed: "Founder",
      },
      {
        title: "OpenAttendance",
        description: "Open-source QR attendance for colleges, MIT licensed.",
        techStack: ["Next.js", "PostgreSQL"],
        repo: "openattendance",
        rolePlayed: "Maintainer",
      },
    ],
  },
  {
    key: "nikhil",
    name: "Nikhil Varma",
    username: "nikhil-varma",
    headline: "Frontend · Vue and React, fast UI builder",
    bio: "CBIT Hyderabad. I can turn a Figma file into a responsive page in an afternoon.",
    college: "CBIT Hyderabad",
    city: "Hyderabad",
    primaryRole: "FRONTEND",
    secondaryRoles: ["MOBILE"],
    skills: ["Vue", "React", "JavaScript", "Firebase"],
    github: "nikhil-varma",
    availability: "AVAILABLE_NOW",
    commitment: "SIDE_PROJECT",
    location: "IN_PERSON",
    expiresInDays: 13,
    joinedDaysAgo: 1,
    projects: [
      {
        title: "Hostel Hub",
        description: "Room swaps, laundry slots and complaints for CBIT hostels.",
        techStack: ["Vue", "Firebase"],
        liveUrl: "https://hostelhub.example.com",
        repo: "hostel-hub",
        rolePlayed: "Frontend",
      },
    ],
  },
];

async function reset() {
  // Order matters for FK constraints.
  await prisma.peerVouch.deleteMany();
  await prisma.teamTask.deleteMany();
  await prisma.teamMessage.deleteMany();
  await prisma.matchRequest.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.teamSlot.deleteMany();
  await prisma.team.deleteMany();
  await prisma.project.deleteMany();
  await prisma.eventLobby.deleteMany();
  await prisma.account.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PROD_SEED !== "true") {
    throw new Error("Refusing to wipe and seed a production database. Set ALLOW_PROD_SEED=true to override.");
  }

  console.log("Resetting product tables…");
  await reset();

  // ── Admin ────────────────────────────────────────────────────────────────
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@slotship.local").toLowerCase();
  const adminPasswordFromEnv = process.env.ADMIN_PASSWORD;
  const adminPassword = adminPasswordFromEnv || randomPassword();
  await prisma.user.create({
    data: {
      email: adminEmail,
      name: "SlotShip Admin",
      username: "admin",
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "ADMIN",
      isVerified: true,
      headline: "Platform operations",
      city: "Hyderabad",
      createdAt: daysAgo(14),
    },
  });

  // ── Builders ─────────────────────────────────────────────────────────────
  const demoPassword = randomPassword();
  const demoHash = await bcrypt.hash(demoPassword, 12);
  const users: Record<string, { id: string; name: string }> = {};
  const projectIds: Record<string, string> = {};

  for (const b of builders) {
    const created = await prisma.user.create({
      data: {
        name: b.name,
        username: b.username,
        email: `${b.username.replace(/-/g, ".")}@example.com`,
        passwordHash: demoHash,
        headline: b.headline,
        bio: b.bio,
        college: b.college,
        city: b.city,
        primaryRole: b.primaryRole,
        secondaryRoles: b.secondaryRoles,
        skills: b.skills,
        githubUsername: b.github ?? null,
        githubUrl: b.github ? `https://github.com/${b.github}` : null,
        portfolioUrl: b.portfolio ?? null,
        linkedinUrl: b.linkedin ?? null,
        availabilityStatus: b.availability,
        commitmentMode: b.commitment,
        locationPreference: b.location,
        availabilityExpiresAt: b.expiresInDays === null ? null : daysFromNow(b.expiresInDays),
        isVerified: b.isVerified ?? false,
        createdAt: daysAgo(b.joinedDaysAgo, 3 + (b.username.length % 8)),
      },
    });
    users[b.key] = { id: created.id, name: b.name };

    for (const p of b.projects) {
      const proj = await prisma.project.create({
        data: {
          userId: created.id,
          title: p.title,
          description: p.description,
          techStack: p.techStack,
          liveUrl: p.liveUrl ?? null,
          repoUrl: p.repo && b.github ? `https://github.com/${b.github}/${p.repo}` : null,
          rolePlayed: p.rolePlayed,
          source: p.repo && b.github ? "GITHUB" : "MANUAL",
          createdAt: daysAgo(b.joinedDaysAgo),
        },
      });
      projectIds[`${b.key}:${p.title}`] = proj.id;
    }
  }
  const u = (key: string) => {
    const found = users[key];
    if (!found) throw new Error(`Unknown seed user ${key}`);
    return found.id;
  };
  const firstProject = (key: string) =>
    Object.entries(projectIds).find(([k]) => k.startsWith(`${key}:`))?.[1] ?? null;

  // ── Lobbies ──────────────────────────────────────────────────────────────
  const sih = await prisma.eventLobby.create({
    data: {
      name: "Smart India Hackathon 2026",
      slug: "sih-2026",
      description:
        "Government problem statements, 36-hour grand finale. Teams of 6 with at least one woman member. Find the AI, backend and pitch people your team is missing.",
      eventDate: daysFromNow(12),
      mode: "HYBRID",
      location: "Nodal centres across India",
      websiteUrl: "https://sih.gov.in",
      isFeatured: true,
      createdAt: daysAgo(14),
      builders: { connect: [{ id: u("meera") }, { id: u("sneha") }, { id: u("nikhil") }] },
    },
  });
  const eth = await prisma.eventLobby.create({
    data: {
      name: "ETHIndia Builders",
      slug: "ethindia-builders",
      description:
        "Web3 hackathon in Bengaluru. Contract devs looking for frontend and design, and the other way round.",
      eventDate: daysFromNow(20),
      mode: "IN_PERSON",
      location: "Bengaluru",
      websiteUrl: "https://ethindia.co",
      isFeatured: true,
      createdAt: daysAgo(13),
      builders: { connect: [{ id: u("meera") }, { id: u("sid") }] },
    },
  });
  const campus = await prisma.eventLobby.create({
    data: {
      name: "Campus Build Weekend",
      slug: "campus-build-weekend",
      description: "A 48-hour build sprint across Hyderabad colleges. Ship something real by Sunday 6pm.",
      eventDate: daysFromNow(5),
      mode: "IN_PERSON",
      location: "T-Hub, Hyderabad",
      isFeatured: false,
      createdAt: daysAgo(12),
      builders: { connect: [{ id: u("karthik") }, { id: u("priya") }] },
    },
  });
  const indie = await prisma.eventLobby.create({
    data: {
      name: "Indie Web & SaaS Contributors",
      slug: "indie-web-saas",
      description:
        "Ongoing lobby for open-source projects and small SaaS products that need regular contributors, 5-10 hours a week.",
      eventDate: null,
      mode: "ONLINE",
      isFeatured: false,
      createdAt: daysAgo(11),
      builders: { connect: [{ id: u("sid") }, { id: u("meera") }] },
    },
  });

  // ── Teams ────────────────────────────────────────────────────────────────
  type SlotSeed = {
    role: BuilderRole;
    title: string;
    skills: string[];
    filledBy?: string; // builder key
    filledDaysAgo?: number;
  };
  type TeamSeed = {
    name: string;
    description: string;
    type: "HACKATHON" | "SIDE_PROJECT";
    leader: string;
    lobbyId?: string;
    locationMode: "ONLINE" | "CITY" | "SAME_COLLEGE";
    city?: string;
    college?: string;
    techStack: string[];
    deadline?: Date;
    createdDaysAgo: number;
    isFeatured?: boolean;
    status?: "RECRUITING" | "FULL" | "COMPLETED";
    slots: SlotSeed[];
  };

  const teamSeeds: TeamSeed[] = [
    {
      name: "Kisan Kavach",
      description:
        "Crop disease detection + mandi price alerts over WhatsApp for SIH problem statement AG-14. Model works; we need the web dashboard and a clean farmer-facing flow.",
      type: "HACKATHON",
      leader: "ananya",
      lobbyId: sih.id,
      locationMode: "ONLINE",
      techStack: ["Python", "FastAPI", "Next.js", "PostgreSQL"],
      deadline: daysFromNow(12),
      createdDaysAgo: 12,
      isFeatured: true,
      slots: [
        { role: "AI_ML", title: "AI / Python", skills: ["PyTorch", "FastAPI"], filledBy: "ananya", filledDaysAgo: 12 },
        { role: "BACKEND", title: "Backend", skills: ["Go", "PostgreSQL"], filledBy: "rohan", filledDaysAgo: 9 },
        { role: "FRONTEND", title: "React / Next.js", skills: ["Next.js", "Tailwind"] },
        { role: "UI_UX", title: "UI/UX", skills: ["Figma"] },
      ],
    },
    {
      name: "MetroPulse",
      description:
        "Live crowd levels for Hyderabad Metro stations using ticketing + Wi-Fi pings. Building at Campus Build Weekend; need someone to own the Flutter app.",
      type: "HACKATHON",
      leader: "aarav",
      lobbyId: campus.id,
      locationMode: "CITY",
      city: "Hyderabad",
      techStack: ["Next.js", "Flutter", "PostgreSQL"],
      deadline: daysFromNow(5),
      createdDaysAgo: 10,
      slots: [
        { role: "FULL_STACK", title: "Full-Stack", skills: ["Next.js"], filledBy: "aarav", filledDaysAgo: 10 },
        { role: "FRONTEND", title: "Frontend", skills: ["React"], filledBy: "nikhil", filledDaysAgo: 1 },
        { role: "MOBILE", title: "Flutter Mobile", skills: ["Flutter", "Dart"] },
        { role: "PITCH_PRODUCT", title: "Pitch / Product", skills: ["Pitch Decks"] },
      ],
    },
    {
      name: "ChainReceipts",
      description:
        "Tamper-proof GST receipts as soulbound tokens for small shops. Contracts are done and tested — we need a frontend that a kirana owner can use.",
      type: "HACKATHON",
      leader: "vikram",
      lobbyId: eth.id,
      locationMode: "CITY",
      city: "Bengaluru",
      techStack: ["Solidity", "Foundry", "Next.js", "ethers.js"],
      deadline: daysFromNow(20),
      createdDaysAgo: 8,
      slots: [
        { role: "BACKEND", title: "Solidity / Contracts", skills: ["Solidity", "Foundry"], filledBy: "vikram", filledDaysAgo: 8 },
        { role: "FRONTEND", title: "React / ethers.js", skills: ["React", "ethers.js"] },
        { role: "UI_UX", title: "UI/UX", skills: ["Figma"] },
      ],
    },
    {
      name: "OpenAttendance",
      description:
        "MIT-licensed QR attendance for colleges. 3 colleges piloting. Looking for steady contributors for the mobile scanner and the reporting API.",
      type: "SIDE_PROJECT",
      leader: "sid",
      lobbyId: indie.id,
      locationMode: "ONLINE",
      techStack: ["Next.js", "PostgreSQL", "Flutter"],
      createdDaysAgo: 7,
      isFeatured: true,
      slots: [
        { role: "FULL_STACK", title: "Maintainer", skills: ["Next.js"], filledBy: "sid", filledDaysAgo: 7 },
        { role: "FRONTEND", title: "React Frontend", skills: ["React", "TypeScript"], filledBy: "meera", filledDaysAgo: 4 },
        { role: "MOBILE", title: "Flutter Scanner App", skills: ["Flutter"] },
        { role: "BACKEND", title: "Reports API", skills: ["Node.js", "PostgreSQL"] },
      ],
    },
    {
      name: "NyayaLens",
      description:
        "Plain-language summaries of Indian court judgments in Hindi and Bengali. SIH entry under the Ministry of Law track. Model + pitch covered.",
      type: "HACKATHON",
      leader: "ishita",
      lobbyId: sih.id,
      locationMode: "ONLINE",
      techStack: ["Python", "LangChain", "FastAPI", "React"],
      deadline: daysFromNow(12),
      createdDaysAgo: 5,
      slots: [
        { role: "AI_ML", title: "NLP / LLMs", skills: ["LangChain"], filledBy: "ishita", filledDaysAgo: 5 },
        { role: "PITCH_PRODUCT", title: "Pitch / Product", skills: ["Pitch Decks"], filledBy: "priya", filledDaysAgo: 3 },
        { role: "BACKEND", title: "FastAPI Backend", skills: ["FastAPI", "PostgreSQL"] },
        { role: "FRONTEND", title: "React Frontend", skills: ["React"] },
      ],
    },
    {
      name: "Hostel Hub CBIT",
      description:
        "Room swaps, laundry slots and complaint tracking for CBIT hostels. CBIT students only so we can test in person.",
      type: "SIDE_PROJECT",
      leader: "nikhil",
      locationMode: "SAME_COLLEGE",
      college: "CBIT Hyderabad",
      city: "Hyderabad",
      techStack: ["Vue", "Firebase"],
      createdDaysAgo: 4,
      slots: [
        { role: "FRONTEND", title: "Frontend", skills: ["Vue"], filledBy: "nikhil", filledDaysAgo: 4 },
        { role: "BACKEND", title: "Firebase Backend", skills: ["Firebase"] },
        { role: "UI_UX", title: "UI/UX", skills: ["Figma"] },
      ],
    },
    {
      name: "Swasthya Queue",
      description: "OPD token booking with SMS fallback. Shipped at Campus Build Weekend (spring edition).",
      type: "HACKATHON",
      leader: "arjun",
      lobbyId: campus.id,
      locationMode: "CITY",
      city: "Hyderabad",
      techStack: ["React", "Node.js", "MongoDB", "Flutter"],
      createdDaysAgo: 11,
      status: "COMPLETED",
      slots: [
        { role: "FULL_STACK", title: "Full-Stack", skills: ["React", "Node.js"], filledBy: "arjun", filledDaysAgo: 11 },
        { role: "UI_UX", title: "UI/UX", skills: ["Figma"], filledBy: "sneha", filledDaysAgo: 10 },
        { role: "BACKEND", title: "Backend", skills: ["Node.js"], filledBy: "rohan", filledDaysAgo: 8 },
        { role: "MOBILE", title: "Mobile", skills: ["Flutter"], filledBy: "karthik", filledDaysAgo: 6 },
      ],
    },
    {
      name: "Portfolio Kit",
      description: "Open-source portfolio templates for students with one-click deploy. Core team is full for this sprint.",
      type: "SIDE_PROJECT",
      leader: "meera",
      lobbyId: indie.id,
      locationMode: "ONLINE",
      techStack: ["Next.js", "Tailwind", "TypeScript"],
      createdDaysAgo: 2,
      status: "FULL",
      slots: [
        { role: "FRONTEND", title: "Frontend", skills: ["Next.js"], filledBy: "meera", filledDaysAgo: 2 },
        { role: "UI_UX", title: "Template Design", skills: ["Figma"], filledBy: "sneha", filledDaysAgo: 1 },
        { role: "BACKEND", title: "Deploy Pipeline", skills: ["Next.js"], filledBy: "sid", filledDaysAgo: 0 },
      ],
    },
  ];

  const teams: Record<string, { id: string; slots: Record<string, string> }> = {};

  for (const t of teamSeeds) {
    const team = await prisma.team.create({
      data: {
        name: t.name,
        description: t.description,
        type: t.type,
        status: t.status ?? "RECRUITING",
        leaderId: u(t.leader),
        lobbyId: t.lobbyId ?? null,
        locationMode: t.locationMode,
        city: t.city ?? null,
        college: t.college ?? null,
        techStack: t.techStack,
        deadline: t.deadline ?? null,
        isFeatured: t.isFeatured ?? false,
        completedAt: t.status === "COMPLETED" ? daysAgo(3) : null,
        createdAt: daysAgo(t.createdDaysAgo, 2),
      },
    });
    const slotMap: Record<string, string> = {};
    for (const [i, s] of t.slots.entries()) {
      const slot = await prisma.teamSlot.create({
        data: {
          teamId: team.id,
          role: s.role,
          roleTitle: s.title,
          requiredSkills: s.skills,
          status: s.filledBy ? "FILLED" : "OPEN",
          filledByUserId: s.filledBy ? u(s.filledBy) : null,
          filledAt: s.filledBy ? daysAgo(s.filledDaysAgo ?? t.createdDaysAgo, 5) : null,
          position: i,
          createdAt: daysAgo(t.createdDaysAgo, 2),
        },
      });
      slotMap[s.title] = slot.id;
      if (s.filledBy) {
        await prisma.teamMember.create({
          data: {
            teamId: team.id,
            userId: u(s.filledBy),
            roleTitle: s.title,
            joinedAt: daysAgo(s.filledDaysAgo ?? t.createdDaysAgo, 5),
          },
        });
      }
    }
    teams[t.name] = { id: team.id, slots: slotMap };
  }
  const slot = (team: string, title: string) => {
    const id = teams[team]?.slots[title];
    if (!id) throw new Error(`Unknown slot ${team} / ${title}`);
    return id;
  };

  // ── Match requests ───────────────────────────────────────────────────────
  await prisma.matchRequest.createMany({
    data: [
      // Accepted history (explains filled slots)
      {
        type: "USER_APPLICATION",
        slotId: slot("Kisan Kavach", "Backend"),
        userId: u("rohan"),
        senderId: u("rohan"),
        pitchMessage: "Built MessMeter's Go backend, can have the FastAPI-to-Postgres bridge up on day one.",
        pinnedProjectId: firstProject("rohan"),
        status: "ACCEPTED",
        respondedAt: daysAgo(9),
        createdAt: daysAgo(10),
      },
      {
        type: "TEAM_INVITE",
        slotId: slot("NyayaLens", "Pitch / Product"),
        userId: u("priya"),
        senderId: u("ishita"),
        pitchMessage: "You pitched our deck last year — want to take it to the finale this time?",
        status: "ACCEPTED",
        expiresAt: daysAgo(3, 20),
        respondedAt: daysAgo(3),
        createdAt: daysAgo(4),
      },
      // Pending applications
      {
        type: "USER_APPLICATION",
        slotId: slot("Kisan Kavach", "React / Next.js"),
        userId: u("meera"),
        senderId: u("meera"),
        pitchMessage:
          "I build accessible React dashboards and can ship the farmer flow in Hindi + Telugu. Kolam.js shows my Three.js side too.",
        pinnedProjectId: firstProject("meera"),
        status: "PENDING",
        createdAt: daysAgo(1, 4),
      },
      {
        type: "USER_APPLICATION",
        slotId: slot("Kisan Kavach", "UI/UX"),
        userId: u("sneha"),
        senderId: u("sneha"),
        pitchMessage: "I designed Swasthya Queue for low-literacy users — same constraints as farmers on WhatsApp.",
        pinnedProjectId: firstProject("sneha"),
        status: "PENDING",
        createdAt: daysAgo(0, -6),
      },
      {
        type: "USER_APPLICATION",
        slotId: slot("MetroPulse", "Flutter Mobile"),
        userId: u("karthik"),
        senderId: u("karthik"),
        pitchMessage: "BusBuddy already does live transit ETAs in Flutter. Happy to reuse the map layer.",
        pinnedProjectId: firstProject("karthik"),
        status: "PENDING",
        createdAt: daysAgo(0, -10),
      },
      {
        type: "USER_APPLICATION",
        slotId: slot("NyayaLens", "FastAPI Backend"),
        userId: u("arjun"),
        senderId: u("arjun"),
        pitchMessage: "Can take the API if the timeline works around my internship.",
        status: "DECLINED",
        respondedAt: daysAgo(2),
        createdAt: daysAgo(3),
      },
      // Invites
      {
        type: "TEAM_INVITE",
        slotId: slot("OpenAttendance", "Flutter Scanner App"),
        userId: u("karthik"),
        senderId: u("sid"),
        pitchMessage: "Your offline-first Flutter work is exactly what the scanner needs. 5 hrs/wk, async.",
        status: "PENDING",
        expiresAt: hoursFromNow(20),
        createdAt: hoursFromNow(-4),
      },
      {
        type: "TEAM_INVITE",
        slotId: slot("MetroPulse", "Pitch / Product"),
        userId: u("priya"),
        senderId: u("aarav"),
        pitchMessage: "We have the data and the demo. Need someone who can make judges care in 3 minutes.",
        status: "PENDING",
        expiresAt: hoursFromNow(6),
        createdAt: hoursFromNow(-18),
      },
      {
        type: "TEAM_INVITE",
        slotId: slot("ChainReceipts", "React / ethers.js"),
        userId: u("meera"),
        senderId: u("vikram"),
        pitchMessage: "Contracts are tested, need a clean wallet flow. In Bengaluru for the event?",
        status: "EXPIRED",
        expiresAt: daysAgo(1),
        createdAt: daysAgo(2),
      },
      {
        type: "TEAM_INVITE",
        slotId: slot("Hostel Hub CBIT", "Firebase Backend"),
        userId: u("rohan"),
        senderId: u("nikhil"),
        pitchMessage: "Hey, would you help with Firebase rules?",
        status: "DECLINED",
        expiresAt: daysAgo(1),
        respondedAt: daysAgo(2),
        createdAt: daysAgo(2, -3),
      },
    ],
  });

  // ── Chat + checklist ─────────────────────────────────────────────────────
  const kk = teams["Kisan Kavach"]!.id;
  const sq = teams["Swasthya Queue"]!.id;
  const oa = teams["OpenAttendance"]!.id;
  await prisma.teamMessage.createMany({
    data: [
      { teamId: kk, kind: "SYSTEM", body: "Rohan Mehta joined as Backend.", createdAt: daysAgo(9) },
      { teamId: kk, userId: u("ananya"), body: "Welcome Rohan! Model weights are in the shared drive.", createdAt: daysAgo(9, 1) },
      { teamId: kk, userId: u("rohan"), body: "Got them. I'll stub /predict and /prices tonight.", createdAt: daysAgo(9, 2) },
      { teamId: kk, userId: u("ananya"), body: "Two applications in for frontend + design, reviewing tomorrow.", createdAt: daysAgo(0, -3) },
      { teamId: sq, kind: "SYSTEM", body: "Team marked as completed. Leave peer vouches for each other!", createdAt: daysAgo(3) },
      { teamId: sq, userId: u("arjun"), body: "We shipped. Thank you all — vouching now.", createdAt: daysAgo(3, 1) },
      { teamId: sq, userId: u("sneha"), body: "Best 48 hours. Rohan saved the SMS gateway at 4am.", createdAt: daysAgo(3, 2) },
      { teamId: oa, kind: "SYSTEM", body: "Meera Pillai joined as React Frontend.", createdAt: daysAgo(4) },
      { teamId: oa, userId: u("sid"), body: "Meera, the issues tagged good-first-ui are yours if you want them.", createdAt: daysAgo(4, 1) },
    ],
  });
  await prisma.teamTask.createMany({
    data: [
      { teamId: kk, title: "Finalise problem statement AG-14 abstract", isDone: true, createdById: u("ananya") },
      { teamId: kk, title: "Deploy /predict endpoint", isDone: true, createdById: u("rohan") },
      { teamId: kk, title: "Farmer onboarding flow (Hindi + Telugu)", isDone: false, createdById: u("ananya") },
      { teamId: kk, title: "Record 2-minute demo video", isDone: false, createdById: u("ananya") },
      { teamId: sq, title: "SMS fallback via gateway", isDone: true, createdById: u("arjun") },
      { teamId: sq, title: "Pitch deck v3", isDone: true, createdById: u("sneha") },
      { teamId: oa, title: "Write CONTRIBUTING.md", isDone: true, createdById: u("sid") },
      { teamId: oa, title: "Scanner app: offline queue", isDone: false, createdById: u("sid") },
    ],
  });

  // ── Peer vouches (completed team) ────────────────────────────────────────
  const vouches: Array<[string, string, VouchBadge]> = [
    ["arjun", "sneha", "STRONG_DESIGN_EYE"],
    ["arjun", "rohan", "CLUTCH_DEBUGGER"],
    ["arjun", "karthik", "FAST_COMMUNICATOR"],
    ["sneha", "arjun", "ACTUALLY_SHIPPED"],
    ["sneha", "rohan", "CLUTCH_DEBUGGER"],
    ["rohan", "karthik", "ACTUALLY_SHIPPED"],
    ["rohan", "arjun", "FAST_COMMUNICATOR"],
    ["karthik", "rohan", "ACTUALLY_SHIPPED"],
    ["karthik", "sneha", "STRONG_DESIGN_EYE"],
  ];
  await prisma.peerVouch.createMany({
    data: vouches.map(([from, to, badgeType]) => ({
      fromUserId: u(from),
      toUserId: u(to),
      teamId: sq,
      badgeType,
      createdAt: daysAgo(2),
    })),
  });

  // ── Ship scores: completed teams + projects with a live URL ──────────────
  const everyone = await prisma.user.findMany({ select: { id: true } });
  for (const { id } of everyone) {
    const [completed, shipped] = await Promise.all([
      prisma.teamMember.count({ where: { userId: id, team: { status: "COMPLETED" } } }),
      prisma.project.count({ where: { userId: id, liveUrl: { not: null } } }),
    ]);
    await prisma.user.update({ where: { id }, data: { shipScore: completed + shipped } });
  }

  console.log("\nSeed complete.");
  console.log("────────────────────────────────────────────");
  console.log(`Admin login:  ${adminEmail}`);
  console.log(
    adminPasswordFromEnv ? "Admin password: (from ADMIN_PASSWORD)" : `Admin password: ${adminPassword}   (random — set ADMIN_PASSWORD to choose one)`,
  );
  console.log(`Demo builders (12): e.g. aarav.reddy@example.com, ananya.iyer@example.com`);
  console.log(`Demo builder password (all 12, random per seed run): ${demoPassword}`);
  console.log("────────────────────────────────────────────\n");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
