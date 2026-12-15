export type Project = {
  number: string
  title: string
  /** one-line hook, read like the translation's first line */
  hook: string
  description: string
  tag: string
  art: "odin" | "tekmerion" | "apkxdead" | "rigel"
  /** where on the Grand Line this one was found, and what kind of place it is */
  site: string
  terrain: string
  /** what the project actually does, in order (taken from the description) */
  flow: string[]
  stack: string[]
  link: string
}

/** "owner/name" from a GitHub clone URL, for display */
export const repoPath = (link: string) =>
  link.replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "")

export const projects: Project[] = [
  {
    number: "01",
    title: "ODIN",
    hook: "An incident archive with a long memory.",
    description:
      "Most investigations end as a closed ticket and a lesson nobody can find six months later. ODIN keeps them as institutional cyber-memory: reconstructed incidents, mapped to MITRE ATT&CK, comparable side by side, searchable with hybrid retrieval, and explained by an AI that shows its reasoning.",
    tag: "CYBERSEC",
    art: "odin",
    site: "OHARA",
    terrain: "Investigation archive",
    flow: [
      "Reconstruct the incident",
      "Map to MITRE ATT&CK",
      "Diff investigations",
      "Hybrid retrieval",
      "Explainable AI",
    ],
    stack: [
      "Rust",
      "Axum",
      "Next.js",
      "PostgreSQL",
      "Qdrant",
      "Neo4j",
      "Redis",
      "Ollama",
    ],
    link: "https://github.com/BL4CK-0PS/ODIN.git",
  },
  {
    number: "02",
    title: "TEKMERION",
    hook: "Evidence that can prove nobody touched it.",
    description:
      "A forensic verification pipeline built around one question: has this evidence been tampered with? It verifies faces, hunts for the image elsewhere, fingerprints every file, rolls the hashes into Merkle trees and anchors the root on Ethereum, so a change anywhere shows up everywhere.",
    tag: "FORENSICS",
    art: "tekmerion",
    site: "ENIES LOBBY",
    terrain: "Digital forensics",
    flow: [
      "Face verification",
      "Reverse-image discovery",
      "SHA-256 fingerprints",
      "Merkle tree",
      "Ethereum anchor",
    ],
    stack: [
      "Rust",
      "Python",
      "SCRFD",
      "ArcFace",
      "ONNX Runtime",
      "Solidity",
      "Ethereum Sepolia",
      "SHA-256",
      "Merkle Trees",
      "Ratatui",
    ],
    link: "https://github.com/Mr-IR0k-oo1/TEKMERION.git",
  },
  {
    number: "03",
    title: "APKxDEAD",
    hook: "Android malware, caught in a bottle.",
    description:
      "Hand it an APK and it gets taken apart without ever being run. Static analysis pulls out the security features, and a machine-learning model names the malware family it belongs to.",
    tag: "MALWARE AI",
    art: "apkxdead",
    site: "IMPEL DOWN",
    terrain: "Malware containment",
    flow: [
      "APK goes in",
      "Static analysis",
      "Feature extraction",
      "Family classification",
    ],
    stack: [
      "Python",
      "XGBoost",
      "Androguard",
      "APKTool",
      "scikit-learn",
      "pandas",
      "Node.js",
      "Git",
    ],
    link: "https://github.com/OREO-EXE/APKxDEAD.git",
  },
  {
    number: "04",
    title: "RIGEL",
    hook: "A course every contributor can follow.",
    description:
      "A contributor workflow that keeps code quality, reliability, security and consistency from drifting, no matter who’s committing. Six stops, always in this order, no shortcuts through the Calm Belt.",
    tag: "WORKFLOW",
    art: "rigel",
    site: "SABAODY",
    terrain: "Engineering workflow",
    flow: ["Understand", "Plan", "Implement", "Test", "Document", "Review"],
    stack: [
      "Documentation",
      "Architecture",
      "Coding Standards",
      "Error Handling",
      "Testing",
      "Security",
      "Code Review",
    ],
    link: "https://github.com/QuantrixStudio/Rigel-main.git",
  },
]

export type Territory = {
  title: string
  subtitle: string
  prop: "security" | "linux" | "robotics" | "ai" | "aerospace" | "experiments"
  /** the Grand Line island this territory is charted as */
  place: string
  /** what the island is famous for, in a line */
  lore: string
  /** what Nami says as the Sunny comes alongside */
  navi: string
}

export const territories: Territory[] = [
  {
    title: "SECURITY",
    subtitle: "What if every system could be understood?",
    prop: "security",
    place: "IMPEL DOWN",
    lore: "The sea prison built to be unbreakable. So, naturally, I’m curious.",
    navi: "Impel Down ahead. Nobody breaks in. Nobody breaks out. Don’t get ideas.",
  },
  {
    title: "LINUX",
    subtitle: "What if I understand the system from inside?",
    prop: "linux",
    place: "WATER 7",
    lore: "A city of shipwrights who build their own tools from scratch.",
    navi: "Water 7. Franky, you’re not buying another ship.",
  },
  {
    title: "ROBOTICS",
    subtitle: "What if software could move?",
    prop: "robotics",
    place: "EGGHEAD",
    lore: "The island of the future, staffed mostly by robots.",
    navi: "Egghead. The Log Pose is pointing at the future. Weird.",
  },
  {
    title: "AI",
    subtitle: "What if machines could reason?",
    prop: "ai",
    place: "OHARA",
    lore: "Scholars who believed every text deserved to be read.",
    navi: "Ohara. Robin, we can stay as long as you like.",
  },
  {
    title: "AEROSPACE",
    subtitle: "What if code could leave the ground?",
    prop: "aerospace",
    place: "SKYPIEA",
    lore: "Living proof that islands can leave the ground.",
    navi: "Skypiea. Yes, the island is up there. No, I don’t know how.",
  },
  {
    title: "EXPERIMENTS",
    subtitle: "What if the idea actually worked?",
    prop: "experiments",
    place: "PUNK HAZARD",
    lore: "Half fire, half ice, entirely laboratory.",
    navi: "Punk Hazard. Fire on the left, ice on the right. Keep your hands inside the ship.",
  },
]

// Same 23 tools as before, stowed as the ship's inventory
export const inventory: {
  compartment: string
  label: string
  note: string
  icon: "denden" | "hammer" | "swords" | "fruit"
  items: string[]
}[] = [
  {
    compartment: "DEN DEN MUSHI",
    label: "LANGUAGES",
    note: "how I talk to machines",
    icon: "denden",
    items: ["Python", "TypeScript", "Rust", "C/C++", "Bash"],
  },
  {
    compartment: "SHIPWRIGHT’S BENCH",
    label: "BUILD + SHIP",
    note: "what keeps the ship afloat",
    icon: "hammer",
    items: [
      "React",
      "React Native",
      "FastAPI",
      "Node.js",
      "PostgreSQL",
      "Docker",
      "Git",
      "Linux",
      "Figma",
    ],
  },
  {
    compartment: "SWORD RACK",
    label: "OFFENSIVE KIT",
    note: "more than three-sword style",
    icon: "swords",
    items: [
      "Burp Suite",
      "Nmap",
      "Wireshark",
      "Metasploit",
      "SQLMap",
      "Ghidra",
    ],
  },
  {
    compartment: "DEVIL FRUIT POWERS",
    label: "DISCIPLINES",
    note: "abilities, permanently acquired",
    icon: "fruit",
    items: ["Web Security", "Reverse Engineering", "OSINT"],
  },
]

/*
 * Contact details: the one place to edit them.
 *  - EMAIL is used by the email link and by the bottle's email-app fallback.
 *    (hello@oreo.exe is a placeholder: ".exe" is not a real domain, so mail
 *    to it cannot be delivered. Replace it with a real inbox.)
 *  - Set VITE_CONTACT_ENDPOINT (e.g. a Formspree or Web3Forms URL) to make
 *    the bottle actually deliver messages. Without it, the form hands the
 *    finished letter to the visitor's own email app instead.
 */
export const CONTACT_EMAIL = "hello@oreo.exe"
export const CONTACT_ENDPOINT: string | undefined =
  import.meta.env.VITE_CONTACT_ENDPOINT || undefined

export const contactLinks = [
  {
    label: "EMAIL",
    href: `mailto:${CONTACT_EMAIL}`,
    handle: CONTACT_EMAIL,
    external: false,
  },
  {
    label: "GITHUB",
    href: "https://github.com/OREO-EXE",
    handle: "OREO-EXE",
    external: true,
  },
  {
    label: "LINKEDIN",
    href: "https://linkedin.com/",
    handle: "add your profile",
    external: true,
  },
  {
    label: "INSTAGRAM",
    href: "https://instagram.com/",
    handle: "add your handle",
    external: true,
  },
]

export const navSections = [
  { id: "about", label: "ABOUT" },
  { id: "work", label: "PROJECTS" },
  { id: "experiments", label: "EXPERIMENTS" },
  { id: "stack", label: "TOOLBOX" },
  { id: "voyage", label: "EXPERIENCE" },
  { id: "contact", label: "CONTACT" },
]
