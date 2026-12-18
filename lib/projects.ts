// Everything the site says about the work lives here, so the home index and
// the project pages never disagree.

export type DemoId = "mattos" | "dungeon";

export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  title: string;
  /** one line, shown in the index */
  summary: string;
  year: string;
  /** how it was made: alone, as a duo, with a team */
  context: string;
  stack: string[];
  /** paragraphs for the project page */
  overview: string[];
  /** what Matt did, as short statements */
  highlights: string[];
  links: ProjectLink[];
  /** shown when the source isn't public */
  sourceNote?: string;
  demo?: DemoId;
  featured: boolean;
}

const GITHUB = "https://github.com/verdoxOP";

export const PROJECTS: Project[] = [
  {
    slug: "mattos",
    title: "mattOS",
    summary: "A hobby x86_64 kernel in Rust and C that boots in your browser.",
    year: "2026",
    context: "Personal project",
    stack: ["Rust", "C", "x86_64", "QEMU", "WebAssembly"],
    overview: [
      "mattOS is a small operating system kernel written from scratch in Rust and C, with no standard library. It boots on x86_64 through multiboot2, sets up the processor and memory itself, and gives you a shell over the serial port.",
      "On this site it runs inside QEMU compiled to WebAssembly, so the demo below is the real kernel image booting on an emulated PC in your browser tab.",
    ],
    highlights: [
      "Switches to 64-bit long mode and identity-maps the first gigabyte of memory.",
      "Sets up the GDT with a TSS, so double faults run on their own stack instead of triple-faulting.",
      "Handles all 32 CPU exceptions and 16 hardware interrupts through its own IDT, with the 8259 PIC remapped.",
      "Drivers for the PIT timer, the RTC clock, a PS/2 keyboard and COM1 serial input.",
      "A physical frame allocator and a Rust heap, checked by a self-test at every boot.",
    ],
    links: [],
    sourceNote: "The source is private for now.",
    demo: "mattos",
    featured: true,
  },
  {
    slug: "procedural-dungeon",
    title: "Procedural dungeon generator",
    summary: "A seeded Rust generator that designs the levels of a Godot roguelike.",
    year: "2026",
    context: "School project, built as a duo in four weeks",
    stack: ["Rust", "Godot", "JSON"],
    overview: [
      "A 2D roguelike in the spirit of The Binding of Isaac and Enter the Gungeon, where every run gets a new dungeon. I built the generator in Rust; my teammate built the game in Godot, which reads the generator's output.",
      "It was my first Rust project. The point was to learn the language by designing the generation algorithm myself.",
    ],
    highlights: [
      "Generates room layouts from a seed, so the same seed always gives the same dungeon.",
      "Validates every layout before handing it over to the game.",
      "Exports dungeons as JSON, which keeps the generator and the game fully independent.",
      "The browser version below plays 500 dungeons generated ahead of time by the same Rust generator.",
    ],
    links: [{ label: "Source on GitHub", href: `${GITHUB}/procgen-dungeon` }],
    demo: "dungeon",
    featured: true,
  },
  {
    slug: "dualboard",
    title: "Dualboard",
    summary: "A real-time collaborative drawing board with a Spring Boot and Next.js stack.",
    year: "2026",
    context: "School project",
    stack: ["Java 21", "Spring Boot", "Next.js", "WebSockets", "PostgreSQL", "OAuth2", "GitHub Actions"],
    overview: [
      "Dualboard lets several people draw on the same board at the same time. Strokes travel over WebSockets, so everyone sees changes as they happen.",
      "Besides the application itself, the project was about delivering it properly: a CI pipeline with quality and security gates, and test and quality reports to go with it.",
    ],
    highlights: [
      "Spring Boot backend on Java 21 with real-time messaging over STOMP and SockJS.",
      "Next.js frontend, sign-in through OAuth2, data in PostgreSQL.",
      "GitHub Actions pipeline with SonarCloud analysis, OWASP ZAP security scans and Docker Compose.",
      "Usability tests, software quality reports and architecture documentation for the WebSocket design.",
    ],
    links: [],
    sourceNote: "The source is private (school project).",
    featured: true,
  },
  {
    slug: "cyberpet",
    title: "CyberPet",
    summary: "A desktop pet for Linux and Windows that reacts to what you are doing.",
    year: "2026",
    context: "Open source",
    stack: ["Rust", "Tauri 2", "TypeScript", "Win32", "Wayland"],
    overview: [
      "CyberPet is a small animated companion that lives on top of your desktop. It wanders around, falls asleep when you're away, gets busy when you type, dances when music plays and puts on a headset when you're in a voice call.",
      "It started on Linux with Hyprland and now also runs on Windows. Each platform reads its own system signals behind the same small interface, so the pet itself is shared.",
    ],
    highlights: [
      "One Tauri binary with a Rust backend and a framework-free TypeScript frontend.",
      "On Linux: evdev for typing, MPRIS for music, PipeWire for voice chat and gtk-layer-shell to move freely on Wayland.",
      "On Windows: Win32 for typing and fullscreen detection, the system media controls for music and the microphone-in-use list for voice chat.",
      "Hides itself when something goes fullscreen, and never records which keys you press.",
      "GitHub Actions builds the Windows installer and a portable exe for every release.",
    ],
    links: [
      { label: "Source on GitHub", href: `${GITHUB}/deskimon` },
      { label: "Download for Windows", href: `${GITHUB}/deskimon/releases/latest` },
    ],
    featured: true,
  },
  {
    slug: "hyprland-inspector",
    title: "Hyprland Inspector",
    summary: "A live debugging view of the Hyprland Wayland compositor.",
    year: "2026",
    context: "Open source",
    stack: ["Rust", "Tauri", "TypeScript"],
    overview: [
      "Hyprland Inspector shows what the Hyprland compositor is doing while it does it: every window and workspace, and the stream of events as windows open, close and move.",
    ],
    highlights: [
      "Reads Hyprland's IPC: hyprctl's JSON queries and the socket2 event stream.",
      "Lists windows with their workspace, position, size and floating or fullscreen state.",
      "Shows the active window and a live event log next to the inventory.",
    ],
    links: [{ label: "Source on GitHub", href: `${GITHUB}/hyprland-inspector` }],
    featured: false,
  },
  {
    slug: "climatechecker",
    title: "ClimateChecker",
    summary: "A map of temperature and air quality measurements in the Netherlands.",
    year: "2026",
    context: "Team project",
    stack: ["React", "MapLibre GL", "Spring Boot"],
    overview: [
      "ClimateChecker visualizes temperature and air quality data on an interactive map. I worked on both the data side and the frontend.",
    ],
    highlights: [
      "Added PM2.5 and PM10 measurements to the data pipeline.",
      "Built chart view toggles and fixed MapLibre map layers.",
      "Refactored the frontend's components.",
    ],
    links: [],
    featured: false,
  },
  {
    slug: "termfolio",
    title: "termfolio",
    summary: "A portfolio you open over SSH, rendered as a terminal interface.",
    year: "2026",
    context: "Personal project",
    stack: ["TypeScript", "React", "Ink", "Node.js", "Docker", "AWS"],
    overview: [
      "termfolio is a portfolio for the terminal: you connect with SSH and get an interactive interface instead of a web page. It's built with React rendered to the terminal through Ink.",
    ],
    highlights: [
      "Runs on my own AWS setup with Docker and webhook-based deployments.",
      "Being restructured from one large component into modular parts for the header, sidebar, content and footer.",
    ],
    links: [],
    sourceNote: "The source is private for now.",
    featured: false,
  },
];

export function getProject(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}

export const FEATURED_PROJECTS = PROJECTS.filter((project) => project.featured);
export const OTHER_PROJECTS = PROJECTS.filter((project) => !project.featured);

// Real boot output of the mattOS build that runs on this site. The kernel
// writes its log in Dutch, like its devlogs.
export const MATTOS_BOOT_LOG = [
  "long mode aan, eerste 1 GiB identity mapped",
  "multiboot2 info ingelezen",
  "gdt + tss geladen (double fault op ist1)",
  "idt geladen (32 exceptions, 16 irqs)",
  "8259 pic omgezet naar vectors 32-47",
  "pit timer op 100 hz",
  "rtc-klok en statusbalk bovenin",
  "ps/2 toetsenbord",
  "serial invoer op com1",
  "interrupts aan",
  "frame allocator: 126 MiB vrij onder 1 GiB",
  "rust heap: 4 MiB op 0x165000",
  "heap zelftest (vec met 100 items)",
];

export const PROFILE = {
  name: "Matt Nabbe",
  githubUrl: GITHUB,
  githubHandle: "verdoxOP",
  school: "Fontys University of Applied Sciences",
  programme: "HBO-ICT",
  city: "Tilburg",
  startedStudying: "2024",
  internshipFrom: "February 2027",
} as const;
