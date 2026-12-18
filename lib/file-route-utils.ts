import {
  getStoredTextEditDocumentPaths,
  getTextEditContent,
  isTextEditPathHidden,
} from "@/lib/file-storage";

export const HOME_DIR = "/home/matt";
export const PROJECTS_DIR = `${HOME_DIR}/Projects`;
const TEXT_FILE_EXTENSIONS = new Set(["txt", "md", "markdown", "json", "js", "jsx", "ts", "tsx", "css", "html", "xml", "yaml", "yml"]);

export const WELCOME_DOCUMENT = `# hi, i'm matt

i'm matt nabbe, an hbo-ict student at fontys university of applied sciences in the netherlands.
i build full-stack apps with java spring boot, next.js, react, postgresql, docker and github actions,
and i'm learning c and rust for systems and embedded work.

## things to try

- mattOS: my hobby x86_64 kernel in rust + c, running in your browser
- Dungeon Crawler: a procedural dungeon generator in rust feeding a godot roguelike
- Hyprland Inspector: a tauri debugger for the hyprland compositor
- CyberPet: a tauri desktop pet for hyprland

this desktop is kde plasma: the launcher sits in the bottom-left corner (alt+f1),
krunner searches everything (alt+f2), and dragging a window to a screen edge tiles it.

more on github: https://github.com/verdoxOP
`;

export type DocumentAppId = "textedit" | "preview";
export type LocalSampleFileKind = "text" | "preview";

export interface LocalFinderItem {
  name: string;
  type: "file" | "dir";
  path: string;
}

interface LocalSampleFile {
  assetUrl?: string;
  content?: string;
  directoryPath: string;
  kind: LocalSampleFileKind;
  path: string;
}

interface DocumentAppConfig {
  finderTargetPath: string;
  localFileKind: LocalSampleFileKind;
}

export const DOCUMENT_APP_CONFIGS: Record<DocumentAppId, DocumentAppConfig> = {
  textedit: {
    finderTargetPath: `${HOME_DIR}/Documents`,
    localFileKind: "text",
  },
  preview: {
    finderTargetPath: `${HOME_DIR}/Desktop`,
    localFileKind: "preview",
  },
};

const LOCAL_SAMPLE_FILES: LocalSampleFile[] = [
  {
    content: "hello world!",
    directoryPath: `${HOME_DIR}/Documents`,
    kind: "text",
    path: `${HOME_DIR}/Documents/hello.md`,
  },
  {
    content: WELCOME_DOCUMENT,
    directoryPath: `${HOME_DIR}/Desktop`,
    kind: "text",
    path: `${HOME_DIR}/Desktop/hello.md`,
  },
  {
    assetUrl: "/avatar.png",
    directoryPath: `${HOME_DIR}/Desktop`,
    kind: "preview",
    path: `${HOME_DIR}/Desktop/avatar.png`,
  },
];

const LOCAL_SAMPLE_FILE_MAP = Object.fromEntries(
  LOCAL_SAMPLE_FILES.map((file) => [file.path, file])
) as Record<string, LocalSampleFile>;

export const LOCAL_FINDER_FILES: Record<string, LocalFinderItem[]> = {
  [HOME_DIR]: [
    { name: "Desktop", type: "dir", path: `${HOME_DIR}/Desktop` },
    { name: "Documents", type: "dir", path: `${HOME_DIR}/Documents` },
    { name: "Downloads", type: "dir", path: `${HOME_DIR}/Downloads` },
    { name: "Projects", type: "dir", path: `${HOME_DIR}/Projects` },
  ],
  [`${HOME_DIR}/Desktop`]: LOCAL_SAMPLE_FILES.filter((file) => file.directoryPath === `${HOME_DIR}/Desktop`).map((file) => ({
    name: file.path.split("/").pop() ?? file.path,
    type: "file" as const,
    path: file.path,
  })),
  [`${HOME_DIR}/Documents`]: LOCAL_SAMPLE_FILES.filter((file) => file.directoryPath === `${HOME_DIR}/Documents`).map((file) => ({
    name: file.path.split("/").pop() ?? file.path,
    type: "file" as const,
    path: file.path,
  })),
  [`${HOME_DIR}/Downloads`]: [],
};

export function getDocumentAppFinderTarget(appId: DocumentAppId): string {
  return DOCUMENT_APP_CONFIGS[appId].finderTargetPath;
}

export function getDocumentAppPickerInstanceId(appId: DocumentAppId): string {
  return `finder-document-picker-${appId}`;
}

export function getLocalTextFileContent(filePath: string): string | null {
  const storedContent = getTextEditContent(filePath);
  if (storedContent !== undefined) return storedContent;
  if (isTextEditPathHidden(filePath)) return null;
  const file = LOCAL_SAMPLE_FILE_MAP[filePath];
  return file?.kind === "text" ? (file.content ?? null) : null;
}

const finderNameCollator = new Intl.Collator(undefined, { numeric: true });

export function getLocalFinderFiles(directoryPath: string): LocalFinderItem[] {
  const items = (LOCAL_FINDER_FILES[directoryPath] ?? []).filter(
    (item) => !isTextEditPathHidden(item.path)
  );
  const seenPaths = new Set(items.map((item) => item.path));

  for (const path of getStoredTextEditDocumentPaths()) {
    const separator = path.lastIndexOf("/");
    if (path.substring(0, separator) !== directoryPath || seenPaths.has(path)) continue;
    seenPaths.add(path);
    items.push({ name: path.slice(separator + 1) || path, type: "file", path });
  }

  return items.sort((a, b) => finderNameCollator.compare(a.name, b.name));
}

export function getAllLocalFinderFiles(): Record<string, LocalFinderItem[]> {
  return Object.fromEntries(
    Object.keys(LOCAL_FINDER_FILES).map((directoryPath) => [
      directoryPath,
      getLocalFinderFiles(directoryPath),
    ])
  );
}

export function getKnownTextEditDocumentPaths(): string[] {
  const staticTextPaths = LOCAL_SAMPLE_FILES
    .filter((file) => file.kind === "text" && !isTextEditPathHidden(file.path))
    .map((file) => file.path);
  return [...staticTextPaths, ...getStoredTextEditDocumentPaths()];
}

export function getLocalPreviewAssetUrl(filePath: string): string | null {
  const file = LOCAL_SAMPLE_FILE_MAP[filePath];
  return file?.kind === "preview" ? (file.assetUrl ?? null) : null;
}

export function isSupportedDocumentAppPath(appId: DocumentAppId, filePath: string): boolean {
  if (!filePath) return false;
  if (appId === "textedit" && filePath.startsWith(`${PROJECTS_DIR}/`)) return true;

  if (appId === "textedit") {
    if (getStoredTextEditDocumentPaths().includes(filePath)) return true;
    if (isTextEditPathHidden(filePath)) return false;
    const extension = filePath.split(".").pop()?.toLowerCase() ?? "";
    if (filePath.startsWith(`${HOME_DIR}/Documents/`) && TEXT_FILE_EXTENSIONS.has(extension)) {
      return true;
    }
  }

  const file = LOCAL_SAMPLE_FILE_MAP[filePath];
  return file?.kind === DOCUMENT_APP_CONFIGS[appId].localFileKind;
}

export function isSupportedTextEditPath(filePath: string): boolean {
  return isSupportedDocumentAppPath("textedit", filePath);
}
