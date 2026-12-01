// src/classes/Logger.ts
// Console logger with switchable levels (settings drawer); the levels are kept in
// localStorage under "loggerLevels" (see utils/storage.ts for the safe access).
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

  /**
   * Writes a message to the console if its level is on: a coloured label with the
   * level icon, and the other values in a collapsed group.
   * @param level - The level of the message.
   * @param args - A text or number as label, then any values.
   */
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

    if (restArgs.length > 0) {
      console.groupCollapsed(label, style);
      restArgs.forEach((arg) => console.log(arg));
      console.groupEnd();
    } else {
      console.log(label, style, ...restArgs);
    }
  }
 
  /* ===== Public API ===== */

  /**
   * Switches a log level on or off and stores the levels.
   * @param level - The level.
   * @param enabled - True to log messages of this level.
   */
  setLevel(level: LogLevel, enabled: boolean) {
    this.levels[level] = enabled;
    this.saveLevels();
  }

  /** @returns A copy of the current levels (on/off per level). */
  getLevels(): Record<LogLevel, boolean> {
    return { ...this.levels };
  }

  /**
   * Logs detailed debug information (only if the level is on).
   * @param args - A text or number as label, then any values (shown in a collapsed group).
   */
  debug(...args: unknown[]) {
    this.log("debug", args);
  }

  /**
   * Logs general information (only if the level is on).
   * @param args - A text or number as label, then any values (shown in a collapsed group).
   */
  info(...args: unknown[]) {
    this.log("info", args);
  }

  /**
   * Logs a successfully executed query (only if the level is on).
   * @param args - A text or number as label, then any values (shown in a collapsed group).
   */
  success(...args: unknown[]) {
    this.log("success", args);
  }

  /**
   * Logs a failed query or another error (only if the level is on).
   * @param args - A text or number as label, then any values (shown in a collapsed group).
   */
  error(...args: unknown[]) {
    this.log("error", args);
  }
}
