/** Server lecture statuses and processing steps, written for people. */

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface StatusInfo {
  label: string;
  tone: StatusTone;
  /** Show a spinner (work in progress). */
  spin?: boolean;
  /** Show an alert icon (needs attention). */
  alert?: boolean;
}

/** `null` = nothing worth a badge (the normal, finished state). */
export const LECTURE_STATUS: Record<string, StatusInfo | null> = {
  completed: null,
  processing: { label: "Processing", tone: "info", spin: true },
  uploading: { label: "Uploading", tone: "info", spin: true },
  failed: { label: "Failed", tone: "danger", alert: true },
  canceled: { label: "Canceled", tone: "neutral" },
};

/** A project made from a recording picked from ClearCloud that hasn't started (Claraity's pickedNotStarted, the limit's
 *  rule): nothing uploads for it, so it reads "Not started", neutral, without a spinner (the lead's W2b-10). */
const NOT_STARTED_BADGE: StatusInfo = { label: "Not started", tone: "neutral" };

export function lectureStatus(status: string | undefined | null, flags: { pickedNotStarted?: boolean } = {}): StatusInfo | null {
  if (!status) return null;
  if (status === "uploading" && flags.pickedNotStarted === true) return NOT_STARTED_BADGE;
  if (status in LECTURE_STATUS) return LECTURE_STATUS[status];
  return { label: humanize(status), tone: "neutral" };
}

/** "detectingSlides" / "extracting_frames" → "Detecting slides" / "Extracting frames". */
export function humanize(s: string): string {
  const words = s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : s;
}

const STEP_LABELS: Record<string, string> = {
  queued: "Waiting to start",
  starting: "Waiting to start",
  downloading: "Preparing your files",
  uploading: "Uploading",
  convertingSlides: "Converting PowerPoint to PDF",
  detectingROI: "Finding the slide area",
  detectingTransitions: "Finding slide changes",
  detectingSlides: "Finding slide changes",
  extractingDeck: "Building the slide deck from the recording",
  extractingAudio: "Extracting audio",
  processingPDF: "Reading the slide deck",
  extractingSlideFrames: "Capturing slides from the video",
  extracting_frames: "Capturing slides from the video",
  ocrSlideFrames: "Reading slide text",
  detectComplete: "Slides found",
  transcribing: "Transcribing the recording",
  aligningTranscript: "Matching speech to slides",
  aligning: "Matching speech to slides",
  rescuingVideoOnly: "Double-checking unmatched slides",
  generatingNotes: "Writing notes",
  notes: "Writing notes",
  generatingAnnotations: "Annotating slides",
  annotating: "Annotating slides",
  savingResults: "Finishing up",
  completed: "Done",
};

/** What a failed project's screen says of the failure (AB5): the lecture server's text only when it was written for
 *  people (errorKind "slides", its deck refusals), else a plain line, never an exception's names or paths. */
export function failureLine(error: string | null | undefined, errorKind: string | null | undefined): string | null {
  if (!error) return null;
  return errorKind === "slides" ? error : "Something went wrong while processing this Streamline project. Try again.";
}

/** A study guide stream's error as a person reads it: always the plain line, as failureLine does (AC5, AD1). The
 *  lecture server's words carry exception names and job ids; the message is kept for the call site's shape. */
export function studyguideErrorLine(_message: string | undefined): string {
  return "Something went wrong while writing the study guide. Please try again.";
}

/** The Regenerate menu's single sections: only when there are two or more, since a one-section guide's only section is
 *  the whole guide ("Regenerate entire guide…" covers it; AD2). */
export function sectionsToRegenerate<T>(sections: T[]): T[] {
  return sections.length > 1 ? sections : [];
}

/** A guide saved before 2s said a few things in the lecture server's own words. Given a section's name or the guide's
 *  markdown, the same text in today's words, and only those exact lines changed:
 *  - a fallback's one section "Full Lecture" is "Whole recording", and its "> Single-section monolith." quote goes (AE1);
 *  - an unnamed project's "# Untitled Lecture — Study Guide" is "# Untitled project — Study Guide" (AF1);
 *  - a slide picture or an illustration that couldn't be made is a plain line, without its reason (AF3). */
export function fallbackGuideWords(text: string): string {
  return text
    .replace(/^> Single-section monolith\.\n*/gm, "")
    .replace(/^(#+ )?Full Lecture$/gm, "$1Whole recording")
    .replace(/^# Untitled Lecture — Study Guide$/gm, "# Untitled project — Study Guide")
    .replace(/^> ⚠️ Slide \d+ unavailable — .*$/gm, "> This slide's picture isn't available.")
    .replace(/^> (?:🎨 Illustration unavailable \(image generation not configured\)|⚠️ Illustration unavailable): .*$/gm, "> This illustration isn't available.");
}

/** The .md download's pair blocks in today's words too (AG1). An sg-pair block keeps its tabs' markdown in its JSON,
 *  where fallbackGuideWords' line pass can't reach: each tab's content goes through it there, and every other field
 *  stays. A block with nothing to change, or whose JSON doesn't parse, stays byte for byte. */
export function pairTabWords(md: string): string {
  return md.replace(/^```sg-pair\n([\s\S]*?)\n```$/gm, (block, json: string) => {
    try {
      const data = JSON.parse(json) as { tabs?: { content?: unknown }[] } | null;
      let changed = false;
      for (const tab of Array.isArray(data?.tabs) ? data.tabs : []) {
        if (typeof tab?.content !== "string") continue;
        const words = fallbackGuideWords(tab.content);
        if (words !== tab.content) {
          tab.content = words;
          changed = true;
        }
      }
      return changed ? "```sg-pair\n" + JSON.stringify(data) + "\n```" : block;
    } catch {
      return block;
    }
  });
}

export function stepLabel(step: string | undefined | null): string {
  if (!step) return "Working";
  return STEP_LABELS[step] ?? humanize(step);
}

/** The viewer's words for such a project: it can't be started from here, nor from My Library. */
export const NOT_STARTED = {
  title: "This project wasn't started",
  // deleteLine's own words for a project that never finished: true whatever its deck was (W2c-3).
  line: "Delete it in My Library, then make it again. Its video stays in your ClearCloud files.",
};
