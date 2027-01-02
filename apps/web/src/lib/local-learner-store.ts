import type { LearnerId } from "./account-data";

export type NotebookCurriculumLink = {
  curriculum: string;
  stage: string;
  grade: string;
  subject: string;
  textbook: string;
  unit: string;
  lesson: string;
  sourcePages: string;
  pdfDocumentId?: string;
  pdfPageStart?: number;
  pdfPageEnd?: number;
};

export type LocalNotebook = {
  id: string;
  title: string;
  subject: string;
  meta: string;
  date: string;
  createdAt?: string;
  lastActivityAt?: string;
  template?: string;
  pageCount?: number;
  pageTitles?: Record<string, string>;
  folderId?: string | null;
  isFavorite?: boolean;
  bookmarkedPages?: number[];
  curriculumLink?: NotebookCurriculumLink;
};

export type LocalFolder = { id: string; title: string; color: string; createdAt: string; parentId?: string | null };

export type LocalStroke = {
  points: Array<{ x: number; y: number }>;
  color: string;
  width: number;
  erase?: boolean; layer?: number; blend?: boolean; pencil?: boolean;
};

export type LocalDrawingMap = Record<string, LocalStroke[]>;

export type LocalTextAnnotation = {
  id: string; type: "text"; x: number; y: number;
  text: string; fontSize: number; color: string;
  stylePreset?: "title" | "heading" | "body" | "caption"; lineHeight?: number; fontWeight?: 400 | 600 | 700;
};
export type LocalShapeAnnotation = {
  id: string; type: "shape"; shape: "rectangle" | "square" | "ellipse" | "circle" | "line" | "arrow" | "angle" | "arc" | "curve" | "triangle" | "diamond" | "pentagon" | "hexagon";
  x: number; y: number; width: number; height: number;
  color: string; strokeWidth: number; rotation?: number; controlPoints?: Array<{ x: number; y: number }>;
  showAngleMeasures?: boolean; showAngleMarks?: boolean; showSideMeasures?: boolean; showAreaMeasures?: boolean;
  measurementScale?: number; measurementUnit?: "mm" | "cm" | "m";
};
export type LocalImageAnnotation = {
  id: string; type: "image"; x: number; y: number; width: number; height: number;
  dataUrl: string; alt: string;
};
export type LocalAnnotation = { layer?: number } & ( LocalTextAnnotation | LocalShapeAnnotation | LocalImageAnnotation);

export type LocalAnnotationMap = Record<string, LocalAnnotation[]>;

export type NotebookProgress = {
  lastPage: number;
  visitedPages: number[];
  lastOpenedAt: string;
};

export type LocalLearnerWorkspace = {
  learnerId: LearnerId;
  notebooks: LocalNotebook[];
  folders: LocalFolder[];
  drawings: LocalDrawingMap;
  annotations: LocalAnnotationMap;
  progress: Record<string, NotebookProgress>;
  activeNotebookId: string;
  currentPage: number;
  updatedAt: string;
};

const LEARNER_ID_KEY = "rander.local-learner-id.v1";
const WORKSPACE_KEY = "rander.learner-workspace.v1";
const WORKSPACE_RECOVERY_KEY = "rander.learner-workspace.recovery.v1";
const WORKSPACE_BACKUP_KEY = "rander.learner-workspace.backup.v1";
const LEGACY_NOTEBOOKS_KEY = "rander-notebooks-v1";
const LEGACY_DRAWINGS_KEY = "rander-notes-drawings-v1";

function notifyWorkspaceChanged(): void {
  if (typeof window === "undefined") return;
  try { window.dispatchEvent(new Event("rander:workspace-changed")); } catch { /* Storage remains authoritative. */ }
}

function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Creates a device-local learner identifier; it is not an authenticated account. */
export function getOrCreateLocalLearnerId(): LearnerId {
  const existing = window.localStorage.getItem(LEARNER_ID_KEY);
  if (existing) return existing as LearnerId;
  const created = `local:${createId()}` as LearnerId;
  window.localStorage.setItem(LEARNER_ID_KEY, created);
  return created;
}

function preserveDamagedWorkspace(raw: string): void {
  try {
    // Keep the first recovery snapshot until the user explicitly exports or clears it.
    if (!window.localStorage.getItem(WORKSPACE_RECOVERY_KEY)) {
      window.localStorage.setItem(WORKSPACE_RECOVERY_KEY, raw);
    }
  } catch {
    // Storage may be full or unavailable. Never overwrite the original workspace here.
  }
}

export function getLocalWorkspaceRecovery(): string | null {
  try { return window.localStorage.getItem(WORKSPACE_RECOVERY_KEY); } catch { return null; }
}

/** Returns the previous committed workspace snapshot for user export/review. */
export function getLocalWorkspaceBackup(): string | null {
  try { return window.localStorage.getItem(WORKSPACE_BACKUP_KEY); } catch { return null; }
}

export function clearLocalWorkspaceRecovery(): void {
  window.localStorage.removeItem(WORKSPACE_RECOVERY_KEY);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

function isNotebookList(value: unknown): value is LocalNotebook[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item.id !== "string" || ids.has(item.id)) return false;
    ids.add(item.id);
    return typeof item.title === "string" && typeof item.subject === "string" &&
      typeof item.meta === "string" && typeof item.date === "string" &&
      (item.createdAt === undefined || (typeof item.createdAt === "string" && Number.isFinite(Date.parse(item.createdAt)))) &&
      (item.lastActivityAt === undefined || (typeof item.lastActivityAt === "string" && Number.isFinite(Date.parse(item.lastActivityAt)))) &&
      (item.pageCount === undefined || (Number.isInteger(item.pageCount) && item.pageCount >= 1 && item.pageCount <= 100_000)) &&
      (item.template === undefined || (typeof item.template === "string" && item.template.length > 0 && item.template.length <= 80)) &&
      (item.pageTitles === undefined || (isRecord(item.pageTitles) && Object.values(item.pageTitles).every((title) => typeof title === "string"))) &&
      (item.isFavorite === undefined || typeof item.isFavorite === "boolean") &&
      (item.bookmarkedPages === undefined || (Array.isArray(item.bookmarkedPages) && item.bookmarkedPages.every((page: number) => Number.isInteger(page) && page >= 1 && page <= (item.pageCount ?? 100_000)))) &&
      (item.curriculumLink === undefined || (isRecord(item.curriculumLink) &&
        ["curriculum", "stage", "grade", "subject", "textbook", "unit", "lesson", "sourcePages"].every((key) => typeof item.curriculumLink[key] === "string") &&
        (item.curriculumLink.pdfDocumentId === undefined || typeof item.curriculumLink.pdfDocumentId === "string") &&
        (item.curriculumLink.pdfPageStart === undefined || (Number.isInteger(item.curriculumLink.pdfPageStart) && Number(item.curriculumLink.pdfPageStart) >= 1)) &&
        (item.curriculumLink.pdfPageEnd === undefined || (Number.isInteger(item.curriculumLink.pdfPageEnd) && Number(item.curriculumLink.pdfPageEnd) >= 1)) &&
        (item.curriculumLink.pdfPageStart === undefined || item.curriculumLink.pdfPageEnd === undefined || Number(item.curriculumLink.pdfPageEnd) >= Number(item.curriculumLink.pdfPageStart))));
  });
}

/** Keep valid pages when one damaged drawing is found instead of discarding the whole notebook. */
function sanitizeDrawingMap(value: unknown): LocalDrawingMap {
  if (!isRecord(value)) return {};
  const next: LocalDrawingMap = {};
  for (const [key, strokes] of Object.entries(value)) {
    if (!Array.isArray(strokes)) continue;
    const valid = strokes.filter((stroke): stroke is LocalStroke =>
      isRecord(stroke) && typeof stroke.color === "string" && stroke.color.length <= 100 &&
      isFiniteNumber(stroke.width) && stroke.width > 0 && stroke.width <= 100 &&
      (stroke.erase === undefined || typeof stroke.erase === "boolean") &&
      Array.isArray(stroke.points) && stroke.points.length <= 20000 &&
      stroke.points.every((point) => isRecord(point) && isFiniteNumber(point.x) && isFiniteNumber(point.y) &&
        Math.abs(point.x) <= 100000 && Math.abs(point.y) <= 100000)
    );
    if (valid.length) next[key] = valid;
  }
  return next;
}

const validAnnotation = (item: unknown): item is LocalAnnotation => {
  if (!isRecord(item) || typeof item.id !== "string" || !item.id ||
      !isFiniteNumber(item.x) || !isFiniteNumber(item.y) ||
      Math.abs(item.x) > 100000 || Math.abs(item.y) > 100000) return false;
  if (item.type === "text") return typeof item.text === "string" && item.text.length <= 20000 &&
    isFiniteNumber(item.fontSize) && item.fontSize >= 1 && item.fontSize <= 200 &&
    typeof item.color === "string" && item.color.length <= 100 &&
    (item.stylePreset === undefined || ["title", "heading", "body", "caption"].includes(String(item.stylePreset))) &&
    (item.lineHeight === undefined || (isFiniteNumber(item.lineHeight) && item.lineHeight >= 1 && item.lineHeight <= 2.5)) &&
    (item.fontWeight === undefined || (isFiniteNumber(item.fontWeight) && [400, 600, 700].includes(item.fontWeight)));
  if (item.type === "image") return typeof item.dataUrl === "string" &&
    item.dataUrl.length <= 12_000_000 && typeof item.alt === "string" && item.alt.length <= 1000 &&
    isFiniteNumber(item.width) && item.width > 0 && isFiniteNumber(item.height) && item.height > 0;
  if (item.type !== "shape") return false;
  const shapes = ["rectangle", "square", "ellipse", "circle", "line", "arrow", "angle", "arc", "curve", "triangle", "diamond", "pentagon", "hexagon"];
  return shapes.includes(String(item.shape)) && isFiniteNumber(item.width) && isFiniteNumber(item.height) &&
    item.width >= 0 && item.height >= 0 && item.width <= 100000 && item.height <= 100000 &&
    typeof item.color === "string" && item.color.length <= 100 &&
    isFiniteNumber(item.strokeWidth) && item.strokeWidth > 0 && item.strokeWidth <= 100 &&
    (item.rotation === undefined || isFiniteNumber(item.rotation)) &&
    (item.controlPoints === undefined || (Array.isArray(item.controlPoints) && item.controlPoints.length <= 100 &&
      item.controlPoints.every((point) => isRecord(point) && isFiniteNumber(point.x) && isFiniteNumber(point.y))));
};

function sanitizeAnnotationMap(value: unknown): LocalAnnotationMap {
  if (!isRecord(value)) return {};
  const next: LocalAnnotationMap = {};
  for (const [key, items] of Object.entries(value)) {
    if (!Array.isArray(items)) continue;
    const valid = items.filter(validAnnotation);
    if (valid.length) next[key] = valid;
  }
  return next;
}

function sanitizeProgress(value: unknown): Record<string, NotebookProgress> {
  if (!isRecord(value)) return {};
  const next: Record<string, NotebookProgress> = {};
  for (const [key, item] of Object.entries(value)) {
    if (!isRecord(item) || !Number.isInteger(item.lastPage) || Number(item.lastPage) < 1 ||
        !Array.isArray(item.visitedPages) ||
        !item.visitedPages.every((page) => Number.isInteger(page) && Number(page) >= 1 && Number(page) <= 100_000) ||
        typeof item.lastOpenedAt !== "string") continue;
    next[key] = {
      lastPage: Number(item.lastPage),
      visitedPages: Array.from(new Set(item.visitedPages as number[])).sort((a, b) => a - b),
      lastOpenedAt: item.lastOpenedAt,
    };
  }
  return next;
}

/** Reads the learner workspace and migrates the previous device-wide keys once. */
export function loadLocalLearnerWorkspace(
  initialNotebooks: LocalNotebook[],
): LocalLearnerWorkspace {
  const learnerId = getOrCreateLocalLearnerId();
  const raw = window.localStorage.getItem(WORKSPACE_KEY);
  if (raw) {
    let parsed: unknown;
    let parsedSuccessfully = false;
    try {
      parsed = JSON.parse(raw);
      parsedSuccessfully = true;
    } catch {
      preserveDamagedWorkspace(raw);
    }
    if (parsedSuccessfully && isRecord(parsed)) {
      const value = parsed;
      // Older local snapshots predate folders, annotations, progress and updatedAt.
      // Add defaults only for absent fields; malformed present fields must go to recovery.
      const candidate = {
        learnerId: value.learnerId,
        notebooks: value.notebooks,
        folders: value.folders === undefined ? [] : value.folders,
        drawings: value.drawings,
        annotations: value.annotations === undefined ? {} : value.annotations,
        progress: value.progress === undefined ? {} : value.progress,
        activeNotebookId: value.activeNotebookId,
        currentPage: value.currentPage === undefined ? 1 : value.currentPage,
        updatedAt: value.updatedAt === undefined ? new Date().toISOString() : value.updatedAt,
      };
      if (isValidWorkspaceSnapshot(candidate, learnerId)) {
        // Remove only untouched legacy demo notebooks; keep any notebook that contains user work.
        const legacyDemoIds = new Set(["english", "math", "arabic"]);
        const hasSavedWork = (notebook: LocalNotebook) =>
          Object.keys(candidate.drawings).some((key) => key.startsWith(`${notebook.id}:page:`) && candidate.drawings[key]?.length) ||
          Object.keys(candidate.annotations).some((key) => key.startsWith(`${notebook.id}:page:`) && candidate.annotations[key]?.length) ||
          (notebook.pageCount ?? 1) > 1 ||
          Object.keys(notebook.pageTitles ?? {}).length > 0 ||
          Boolean(notebook.isFavorite || notebook.curriculumLink || notebook.bookmarkedPages?.length) ||
          (notebook.id === "english" && notebook.title !== "Unit 1 · My day") ||
          (notebook.id === "math" && notebook.title !== "Linear equations") ||
          (notebook.id === "arabic" && notebook.title !== "Subject and predicate");
        const notebooks = candidate.notebooks.filter((notebook) =>
          !legacyDemoIds.has(notebook.id) || hasSavedWork(notebook)
        );
        const activeNotebookId = notebooks.some((notebook) => notebook.id === candidate.activeNotebookId)
          ? candidate.activeNotebookId
          : notebooks[0]?.id ?? "";
        if (notebooks.length === candidate.notebooks.length && activeNotebookId === candidate.activeNotebookId) return candidate;
        // Links to a removed notebook would make every later save fail validation.
        const kept = new Set(notebooks.map((notebook) => notebook.id));
        const progress = Object.fromEntries(Object.entries(candidate.progress as Record<string, NotebookProgress>).filter(([id]) => kept.has(id)));
        const currentPage = activeNotebookId === candidate.activeNotebookId ? candidate.currentPage : 1;
        return { ...candidate, notebooks, progress, activeNotebookId, currentPage };
      }
    }
    if (parsedSuccessfully) preserveDamagedWorkspace(raw);
  }

  let notebooks = initialNotebooks;
  let drawings: LocalDrawingMap = {};
  try {
    const legacyDrawings: unknown = JSON.parse(window.localStorage.getItem(LEGACY_DRAWINGS_KEY) ?? "null");
    drawings = sanitizeDrawingMap(legacyDrawings);
  } catch { /* Keep an empty drawing map. */ }
  try {
    const legacyNotebooks: unknown = JSON.parse(window.localStorage.getItem(LEGACY_NOTEBOOKS_KEY) ?? "null");
    if (isNotebookList(legacyNotebooks)) notebooks = legacyNotebooks;
  } catch { /* Keep the supplied starter notebooks. */ }

  // Do not resurrect untouched demo notebooks from the pre-library storage keys.
  // If a learner drew or annotated on one, retain it so existing work is never discarded.
  const legacyDemoIds = new Set(["english", "math", "arabic"]);
  notebooks = notebooks.filter((notebook) => {
    if (!legacyDemoIds.has(notebook.id)) return true;
    return Object.keys(drawings).some((key) =>
      key.startsWith(`${notebook.id}:page:`) && (drawings[key]?.length ?? 0) > 0
    );
  });

  // There are no folders on this path, so a folder link would block every save.
  notebooks = notebooks.map((notebook) => (notebook.folderId ? { ...notebook, folderId: null } : notebook));

  return {
    learnerId,
    notebooks,
    folders: [],
    drawings,
    annotations: {},
    progress: {},
    activeNotebookId: notebooks[0]?.id ?? "",
    currentPage: 1,
    updatedAt: new Date().toISOString(),
  };
}

function isValidFolderList(value: unknown): value is LocalFolder[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((folder) => isRecord(folder) &&
    typeof folder.id === "string" && folder.id.length > 0 && !ids.has(folder.id) &&
    typeof folder.title === "string" && typeof folder.color === "string" &&
    typeof folder.createdAt === "string" &&
    (folder.parentId === undefined || folder.parentId === null || typeof folder.parentId === "string") &&
    Boolean(ids.add(folder.id)));
}

function isValidDrawingMap(value: unknown): value is LocalDrawingMap {
  if (!isRecord(value)) return false;
  return Object.values(value).every((strokes) => Array.isArray(strokes) &&
    strokes.every((stroke) => sanitizeDrawingMap({ page: [stroke] }).page?.length === 1));
}

function isValidAnnotationMap(value: unknown): value is LocalAnnotationMap {
  if (!isRecord(value)) return false;
  return Object.values(value).every((items) => Array.isArray(items) && items.every(validAnnotation));
}

function isValidProgressMap(value: unknown): value is Record<string, NotebookProgress> {
  if (!isRecord(value)) return false;
  return Object.keys(sanitizeProgress(value)).length === Object.keys(value).length;
}

function isValidWorkspaceSnapshot(value: unknown, learnerId: string): value is LocalLearnerWorkspace {
  if (!isRecord(value) || value.learnerId !== learnerId || !isNotebookList(value.notebooks) ||
      !isValidFolderList(value.folders) || !isValidDrawingMap(value.drawings) ||
      !isValidAnnotationMap(value.annotations) || !isValidProgressMap(value.progress) ||
      !Number.isInteger(value.currentPage) || Number(value.currentPage) < 1 ||
      typeof value.activeNotebookId !== "string" || typeof value.updatedAt !== "string" ||
      !Number.isFinite(Date.parse(value.updatedAt))) return false;
  const notebookById = new Map(value.notebooks.map((notebook) => [notebook.id, notebook]));
  const folderIds = new Set(value.folders.map((folder) => folder.id));
  if (value.notebooks.length > 0 && !notebookById.has(value.activeNotebookId)) return false;
  if (value.folders.some((folder) => folder.parentId && !folderIds.has(folder.parentId))) return false;
  if (value.notebooks.some((notebook) => notebook.folderId && !folderIds.has(notebook.folderId))) return false;
  const parentById = new Map(value.folders.map((folder) => [folder.id, folder.parentId ?? null]));
  for (const folder of value.folders) {
    const visited = new Set<string>();
    let cursor: string | null | undefined = folder.id;
    while (cursor) {
      if (visited.has(cursor)) return false;
      visited.add(cursor);
      cursor = parentById.get(cursor);
    }
  }
  for (const [notebookId, progress] of Object.entries(value.progress)) {
    const notebook = notebookById.get(notebookId);
    if (!notebook || (notebook.pageCount !== undefined &&
        (progress.lastPage > notebook.pageCount || progress.visitedPages.some((page) => page > notebook.pageCount!)))) return false;
  }
  const activeNotebook = notebookById.get(value.activeNotebookId);
  if (activeNotebook?.pageCount !== undefined && Number(value.currentPage) > activeNotebook.pageCount) return false;
  return true;
}

/** Restores the previous snapshot only after validating it and preserving the current one. */
export function restoreLocalWorkspaceBackup(): void {
  const backup = window.localStorage.getItem(WORKSPACE_BACKUP_KEY);
  if (!backup) throw new Error("لا توجد نسخة أمان سابقة لاستعادتها.");
  const learnerId = getOrCreateLocalLearnerId();
  let parsed: unknown;
  try { parsed = JSON.parse(backup); } catch {
    throw new Error("نسخة الأمان تالفة؛ لم يتم تغيير مساحة الدراسة الحالية.");
  }
  if (!isValidWorkspaceSnapshot(parsed, learnerId)) {
    throw new Error("نسخة الأمان غير صالحة أو تخص حساباً محلياً آخر؛ لم يتم تغيير مساحة الدراسة الحالية.");
  }
  const current = window.localStorage.getItem(WORKSPACE_KEY);
  if (current !== null) {
    try { window.localStorage.setItem(WORKSPACE_BACKUP_KEY, current); } catch {
      throw new Error("تعذر حفظ النسخة الحالية قبل الاستعادة؛ لم يتم تغيير مساحة الدراسة.");
    }
  }
  try { window.localStorage.setItem(WORKSPACE_KEY, backup); } catch {
    throw new Error("تعذرت الاستعادة بسبب حدّ التخزين؛ بقيت مساحة الدراسة الحالية دون تغيير.");
  }
}

/**
 * Saves locally before any future sync. The previous committed snapshot is
 * written first; if that safety copy cannot be stored, the current workspace
 * is left untouched rather than risking an unrecoverable overwrite.
 */
export function saveLocalLearnerWorkspace(
  workspace: Omit<LocalLearnerWorkspace, "updatedAt" | "annotations" | "folders"> & { annotations?: LocalAnnotationMap; folders?: LocalFolder[] },
): void {
  const snapshot: LocalLearnerWorkspace = {
    ...workspace,
    annotations: workspace.annotations ?? {},
    folders: workspace.folders ?? [],
    updatedAt: new Date().toISOString(),
  };

  if (typeof snapshot.learnerId !== "string" || !snapshot.learnerId.startsWith("local:") ||
      !isValidWorkspaceSnapshot(snapshot, snapshot.learnerId)) {
    throw new Error("لم تُحفظ مساحة الدراسة: توجد بيانات غير صالحة أو روابط غير متطابقة. لم يتم استبدال النسخة الحالية.");
  }

  const serialized = JSON.stringify(snapshot);
  const previous = window.localStorage.getItem(WORKSPACE_KEY);
  if (previous !== null) {
    try {
      window.localStorage.setItem(WORKSPACE_BACKUP_KEY, previous);
    } catch {
      throw new Error("تعذر إنشاء نسخة الأمان بسبب مساحة التخزين. لم يتم استبدال بياناتك الحالية؛ صدّر نسخة من دفترك أو حرّر مساحة ثم أعد المحاولة.");
    }
  }

  try {
    window.localStorage.setItem(WORKSPACE_KEY, serialized);
  } catch {
    throw new Error("تعذر حفظ مساحة الدراسة بسبب حدّ التخزين. بقيت النسخة السابقة ونسخة الأمان دون استبدال؛ صدّر بياناتك أو حرّر مساحة ثم أعد المحاولة.");
  }
  notifyWorkspaceChanged();
}
