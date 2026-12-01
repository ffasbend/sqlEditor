// src/classes/Logger.ts
// Console logger with switchable levels (settings drawer); the levels are kept in
// localStorage under "loggerLevels" (see utils/storage.js for the safe access).
import { readItem, writeItem } from "../utils/storage";

export type LogLevel = "success" | "error" | "info" | "debug";

export const LOG_LEVEL_META: Record<
  LogLevel,
  {
    icon: string;
    label: string;
    description: string;
  }
> = {
  success: {
    icon: "✅", // 🟢
    label: "Successful queries",
    description: "Logs only successfully executed queries.",
  },
  error: {
    icon: "❌", // 🔴
    label: "Errors",
    description: "Logs queries that fail or produce errors (useful with live updates).",
  },
  info: {
    icon: "ℹ️", // 🟡
    label: "Info",
    description: "Logs general execution info and warnings.",
  },
  debug: {
    icon: "🐞",
    label: "Full debug",
    description: "Logs detailed debug information, including intermediate steps.",
  },
};

/** Levels used when nothing (valid) is stored: only successful queries are logged. */
const DEFAULT_LEVELS: Record<LogLevel, boolean> = {
  success: true,
  error: false,
  info: false,
  debug: false,
};

export class Logger {
  private static readonly STORAGE_KEY = "loggerLevels";

  private levels: Record<LogLevel, boolean>;
  private readonly colors: Record<LogLevel, string> = {
    success: "color: black; font-weight: normal",
    error: "color: red; font-weight: normal",
    info: "color: gray; font-weight: normal",
    debug: "color: gray; font-weight: normal",
  };

  /**
   * Creates the logger with the levels stored in localStorage. Missing, broken or
   * unreadable stored levels (blocked storage) fall back to the defaults, so the
   * app still starts.
   */
  constructor() {
    this.levels = { ...DEFAULT_LEVELS };
    try {
      const saved = JSON.parse(readItem(Logger.STORAGE_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        // take only known levels with a boolean value
        for (const level of Object.keys(DEFAULT_LEVELS) as LogLevel[]) {
          if (typeof saved[level] === "boolean") this.levels[level] = saved[level];
        }
      }
    } catch {
      // broken JSON: keep the defaults
    }
  }

  /** Stores the levels in localStorage; a failure (blocked storage) is ignored. */
  private saveLevels() {
    writeItem(Logger.STORAGE_KEY, JSON.stringify(this.levels));
  }

  private log(level: LogLevel, args: unknown[]): void {
    if (!this.levels[level]) return;

    const firstArg = args[0];

    const labelArg: string | number | null =
      typeof firstArg === "string" || typeof firstArg === "number"
        ? firstArg
        : null;

    const restArgs = labelArg !== null ? args.slice(1) : args;

    const meta = LOG_LEVEL_META[level];

    const label = `%c${meta.icon} [${level.toUpperCase()}]${
      labelArg !== null ? " " + labelArg : ""
    }`;
    const style = this.colors[level];
    
    const hasObject = restArgs.some((a) => typeof a === "object" && a !== null);

    if (restArgs.length > 0) {
      console.groupCollapsed(label, style);
      restArgs.forEach((arg) => console.log(arg));
      console.groupEnd();
    } else {
      console.log(label, style, ...restArgs);
    }
  }
 
  /* ===== Public API ===== */

  setLevel(level: LogLevel, enabled: boolean) {
    this.levels[level] = enabled;
    this.saveLevels();
  }

  getLevels(): Record<LogLevel, boolean> {
    return { ...this.levels };
  }

  debug(...args: any[]) {
    this.log("debug", args);
  }

  info(...args: any[]) {
    this.log("info", args);
  }

  success(...args: any[]) {
    this.log("success", args);
  }

  error(...args: any[]) {
    this.log("error", args);
  }
}
