/**
 * app/src/lib/turtle-commands.ts — turtle sentence translator and parser.
 *
 * The script source is line-numbered text; every line parses to one typed
 * command, or one error with its 1-based line number. The translator turns a
 * short English description into the same canonical command lines. No geometry
 * or SVG lives here.
 */

import { q, type Qa } from "./exact-rational.ts";

export const TURTLE_TABLE_VERSION = "turtle-tables/1";
export const TURTLE_SHALLOW_DEGREES = "15";
export const TURTLE_GENTLE_LABEL = "gentle (7-24-25, 16.26°)";

export type CompassName = "E" | "N" | "W" | "S";
export type TurnSide = "left" | "right";

export type HeadingInput = { kind: "named"; name: CompassName } | { kind: "degrees"; degrees: Qa };

export type TurnMode =
  | { kind: "to"; heading: HeadingInput }
  | { kind: "by"; degrees: Qa }
  | { kind: "gentle" };

export interface TurtleCommandBase {
  line: number;
  text: string;
}

export type TurtleCommand =
  | (TurtleCommandBase & { kind: "begin" })
  | (TurtleCommandBase & {
      kind: "forward";
      alias: "forward" | "straight" | "drop";
      length: Qa;
      heading?: HeadingInput;
    })
  | (TurtleCommandBase & {
      kind: "turn";
      side: TurnSide;
      mode: { kind: "to"; heading: HeadingInput } | { kind: "by"; degrees: Qa };
    })
  | (TurtleCommandBase & {
      kind: "arc";
      word: "arc" | "curve";
      side: TurnSide;
      turn: TurnMode;
      radius: Qa | null;
      onXAxis: boolean;
    })
  | (TurtleCommandBase & {
      kind: "gesture";
      gesture: "s" | "left" | "right";
      target: HeadingInput;
      radius: Qa;
    })
  | (TurtleCommandBase & {
      kind: "branch";
      side: TurnSide;
      angle: Qa;
      forward: Qa | null;
      radius: Qa | null;
    })
  | (TurtleCommandBase & {
      kind: "diverge";
      target: "both" | TurnSide;
      angle: Qa;
      forward: Qa | null;
      radius: Qa | null;
    })
  | (TurtleCommandBase & {
      kind: "fork";
      levels: number;
      angle: Qa;
      length: Qa;
      ratio: Qa;
    })
  | (TurtleCommandBase & {
      kind: "spiral";
      side: TurnSide;
      turns: number;
      radius: Qa;
      ratio: Qa;
    })
  | (TurtleCommandBase & { kind: "end" });

export interface TurtleLine {
  line: number;
  text: string;
  kind: string;
  resolved?: Record<string, unknown>;
}

export interface TurtleError {
  line: number;
  message: string;
}

export interface ParseResult {
  ok: boolean;
  lines: TurtleLine[];
  commands: TurtleCommand[];
  errors: TurtleError[];
}

const COMPASS: Record<string, CompassName> = { e: "E", n: "N", w: "W", s: "S" };

/** parse a rational number from text: integer, decimal, or n/d */
export function parseRational(text: string): Qa {
  const token = text.trim().replace(/°$/, "").replace(/^\+/, "");
  if (/^-?((\d+\.?\d*)|(\.\d+))(e[+-]?\d+)?$/i.test(token)) {
    const negative = token.startsWith("-");
    const body = negative ? token.slice(1) : token;
    const exponent = /e([+-]?\d+)$/i.exec(body);
    const exp = exponent ? Number(exponent[1]) : 0;
    const mantissa = exponent ? body.slice(0, exponent.index) : body;
    const [whole, frac = ""] = mantissa.split(".");
    const digits = `${whole || "0"}${frac}`.replace(/^0+(?!$)/, "");
    const power = exp - frac.length;
    if (power >= 0) {
      const value = BigInt(digits || "0") * 10n ** BigInt(power);
      return q(negative ? -value : value);
    }
    const value = BigInt(digits || "0");
    return q(negative ? -value : value, 10n ** BigInt(-power));
  }
  const fraction = /^(-?\d+)\/(\d+)$/.exec(token);
  if (fraction) return q(BigInt(fraction[1]), BigInt(fraction[2]));
  throw new Error(`cannot read number "${text}"`);
}

export function parseHeadingToken(token: string): HeadingInput {
  const clean = token.trim().replace(/°$/, "");
  const compass = COMPASS[clean.toLowerCase()];
  if (compass) return { kind: "named", name: compass };
  try {
    return { kind: "degrees", degrees: parseRational(clean) };
  } catch {
    throw new Error(`unknown heading "${token}"`);
  }
}

function parseTurnMode(tokens: string[]): TurnMode {
  if (!tokens.length) throw new Error("missing turn (to / by / gentle / shallow)");
  const first = tokens[0].toLowerCase();
  if (first === "gentle" || first === "shallow") {
    if (tokens.length > 1) throw new Error(`unexpected token after ${first}: ${tokens[1]}`);
    return { kind: "gentle" };
  }
  if (first === "to") {
    if (tokens.length !== 2) throw new Error("to needs one heading");
    return { kind: "to", heading: parseHeadingToken(tokens[1]) };
  }
  if (first === "by") {
    if (tokens.length !== 2) throw new Error("by needs one angle");
    const degrees = parseRational(tokens[1]);
    if (degrees.n <= 0n) throw new Error("turn angle must be positive");
    return { kind: "by", degrees };
  }
  throw new Error(`expected to, by, gentle or shallow; got "${tokens[0]}"`);
}

function parseLine(line: number, text: string): TurtleCommand {
  const tokens = text.split(/\s+/).filter(Boolean);
  const head = (tokens[0] || "").toLowerCase();

  if (head === "begin") {
    if (tokens.length !== 1) throw new Error("begin takes no arguments");
    return { kind: "begin", line, text };
  }
  if (head === "end") {
    if (tokens.length !== 1) throw new Error("end takes no arguments");
    return { kind: "end", line, text };
  }

  if (head === "forward" || head === "straight" || head === "drop") {
    if (tokens.length < 2 || tokens.length > 3) {
      throw new Error(`${head} needs a length and an optional heading`);
    }
    const length = parseRational(tokens[1]);
    if (length.n <= 0n) throw new Error("length must be positive");
    const heading = tokens[2] ? parseHeadingToken(tokens[2]) : undefined;
    return {
      kind: "forward",
      alias: head,
      length,
      heading,
      line,
      text,
    };
  }

  if (head === "turn") {
    if (tokens.length !== 4) throw new Error("turn needs left|right (to|by) value");
    const side = tokens[1].toLowerCase();
    if (side !== "left" && side !== "right")
      throw new Error(`side must be left or right, got "${tokens[1]}"`);
    const modeName = tokens[2].toLowerCase();
    const value = tokens[3];
    const mode =
      modeName === "to"
        ? ({ kind: "to", heading: parseHeadingToken(value) } as const)
        : modeName === "by"
          ? (() => {
              const degrees = parseRational(value);
              if (degrees.n <= 0n) throw new Error("turn angle must be positive");
              return { kind: "by", degrees } as const;
            })()
          : (() => {
              throw new Error(`turn mode must be to or by, got "${tokens[2]}"`);
            })();
    return { kind: "turn", side, mode, line, text };
  }

  if (head === "arc" || head === "curve") {
    if (tokens.length < 5) throw new Error(`${head} needs left|right, turn, and radius/on x-axis`);
    const side = tokens[1].toLowerCase();
    if (side !== "left" && side !== "right")
      throw new Error(`side must be left or right, got "${tokens[1]}"`);
    let index = 2;
    let modeTokens: string[] = [];
    const modeName = tokens[index].toLowerCase();
    if (modeName === "gentle" || modeName === "shallow") {
      modeTokens = [tokens[index]];
      index += 1;
    } else if (modeName === "to" || modeName === "by") {
      if (index + 1 >= tokens.length) throw new Error(`${modeName} needs a value`);
      modeTokens = [tokens[index], tokens[index + 1]];
      index += 2;
    } else {
      throw new Error(`arc needs to, by, gentle or shallow; got "${tokens[index]}"`);
    }
    const turn = parseTurnMode(modeTokens);
    let radius: Qa | null = null;
    let onXAxis = false;
    while (index < tokens.length) {
      const token = tokens[index].toLowerCase();
      if (token === "radius") {
        if (index + 1 >= tokens.length) throw new Error("radius needs a value");
        if (radius) throw new Error("radius given twice");
        radius = parseRational(tokens[index + 1]);
        if (radius.n <= 0n) throw new Error("radius must be positive");
        index += 2;
      } else if (token === "on" && tokens[index + 1]?.toLowerCase() === "x-axis") {
        onXAxis = true;
        index += 2;
      } else {
        throw new Error(`unexpected token "${tokens[index]}"`);
      }
    }
    if (onXAxis && radius) throw new Error("on x-axis solves the radius; do not give both");
    if (!onXAxis && !radius) throw new Error("arc needs radius or on x-axis");
    if (
      onXAxis &&
      !(
        turn.kind === "to" &&
        (turn.heading.kind === "named"
          ? turn.heading.name === "E"
          : turn.heading.degrees.n % (360n * turn.heading.degrees.d) === 0n)
      )
    ) {
      throw new Error("on x-axis must end at heading 0° E");
    }
    return {
      kind: "arc",
      word: head,
      side,
      turn,
      radius,
      onXAxis,
      line,
      text,
    };
  }

  if (head === "gentle") {
    if (tokens.length !== 6)
      throw new Error("gentle gesture needs: gentle s|left|right curve <heading> radius <r>");
    const gesture = tokens[1].toLowerCase();
    if (tokens[2].toLowerCase() !== "curve") throw new Error("gentle gesture needs the word curve");
    if (tokens[4].toLowerCase() !== "radius") throw new Error("gentle gesture needs radius <r>");
    if (gesture !== "s" && gesture !== "left" && gesture !== "right") {
      throw new Error("gentle gesture must be s, left or right");
    }
    const target = parseHeadingToken(tokens[3]);
    const radius = parseRational(tokens[5]);
    if (radius.n <= 0n) throw new Error("radius must be positive");
    return { kind: "gesture", gesture, target, radius, line, text };
  }

  const parsePositiveInt = (token: string, name: string, max: number): number => {
    if (!/^[0-9]+$/.test(token)) throw new Error(`${name} must be a positive integer`);
    const value = Number(token);
    if (!Number.isSafeInteger(value) || value < 1 || value > max) {
      throw new Error(`${name} must be between 1 and ${max}`);
    }
    return value;
  };
  const positive = (token: string, name: string): Qa => {
    const value = parseRational(token);
    if (value.n <= 0n) throw new Error(`${name} must be positive`);
    return value;
  };

  if (head === "branch" || head === "diverge") {
    if (tokens.length < 4) {
      throw new Error(`${head} needs <side> by <angle> and forward <length> and/or radius <r>`);
    }
    const targetToken = tokens[1].toLowerCase();
    let target: "both" | TurnSide;
    if (head === "branch") {
      if (targetToken !== "left" && targetToken !== "right") {
        throw new Error(`branch side must be left or right, got "${tokens[1]}"`);
      }
      target = targetToken;
    } else {
      if (targetToken !== "both" && targetToken !== "left" && targetToken !== "right") {
        throw new Error(`diverge target must be both, left or right, got "${tokens[1]}"`);
      }
      target = targetToken;
    }
    if (tokens[2].toLowerCase() !== "by") {
      throw new Error(`${head} needs the word by after its side`);
    }
    const angle = positive(tokens[3], "angle");
    let forward: Qa | null = null;
    let radius: Qa | null = null;
    for (let i = 4; i < tokens.length; i += 2) {
      if (i + 1 >= tokens.length) throw new Error(`${tokens[i]} needs a value`);
      const key = tokens[i].toLowerCase();
      const value = tokens[i + 1];
      if (key === "forward" || key === "length") {
        if (forward) throw new Error("forward given twice");
        forward = positive(value, "forward");
      } else if (key === "radius" || key === "arc" || key === "curve") {
        if (radius) throw new Error("radius given twice");
        radius = positive(value, "radius");
      } else {
        throw new Error(`unexpected token "${tokens[i]}"`);
      }
    }
    if (!forward && !radius) throw new Error(`${head} needs forward <length> and/or radius <r>`);
    if (head === "branch") {
      return { kind: "branch", side: target as TurnSide, angle, forward, radius, line, text };
    }
    return { kind: "diverge", target, angle, forward, radius, line, text };
  }

  if (head === "fork" || head === "bifurcate") {
    if (tokens.length !== 9) {
      throw new Error("fork needs: fork levels <n> angle <angle> length <l> ratio <r>");
    }
    const values: Record<string, string> = {};
    for (let i = 1; i < tokens.length; i += 2) {
      const key = tokens[i].toLowerCase();
      if (!["levels", "angle", "length", "ratio", "shrink"].includes(key)) {
        throw new Error(`unexpected token "${tokens[i]}"`);
      }
      if (values[key] || (key === "shrink" && values.ratio) || (key === "ratio" && values.shrink)) {
        throw new Error(`${tokens[i]} given twice`);
      }
      values[key] = tokens[i + 1];
    }
    const levelsToken = values.levels;
    const angleToken = values.angle;
    const lengthToken = values.length;
    const ratioToken = values.ratio ?? values.shrink;
    if (!levelsToken || !angleToken || !lengthToken || !ratioToken) {
      throw new Error("fork needs levels, angle, length and ratio");
    }
    return {
      kind: "fork",
      levels: parsePositiveInt(levelsToken, "levels", 6),
      angle: positive(angleToken, "angle"),
      length: positive(lengthToken, "length"),
      ratio: positive(ratioToken, "ratio"),
      line,
      text,
    };
  }

  if (head === "spiral") {
    if (tokens.length !== 8) {
      throw new Error("spiral needs: spiral left|right turns <n> radius <r> ratio <s>");
    }
    const side = tokens[1].toLowerCase();
    if (side !== "left" && side !== "right") {
      throw new Error(`spiral side must be left or right, got "${tokens[1]}"`);
    }
    const values: Record<string, string> = {};
    for (let i = 2; i < tokens.length; i += 2) {
      const key = tokens[i].toLowerCase();
      if (!["turns", "radius", "ratio", "shrink"].includes(key)) {
        throw new Error(`unexpected token "${tokens[i]}"`);
      }
      if (values[key] || (key === "shrink" && values.ratio) || (key === "ratio" && values.shrink)) {
        throw new Error(`${tokens[i]} given twice`);
      }
      values[key] = tokens[i + 1];
    }
    const turnsToken = values.turns;
    const radiusToken = values.radius;
    const ratioToken = values.ratio ?? values.shrink;
    if (!turnsToken || !radiusToken || !ratioToken) {
      throw new Error("spiral needs turns, radius and ratio");
    }
    return {
      kind: "spiral",
      side,
      turns: parsePositiveInt(turnsToken, "turns", 12),
      radius: positive(radiusToken, "radius"),
      ratio: positive(ratioToken, "ratio"),
      line,
      text,
    };
  }

  throw new Error(`unknown command "${tokens[0]}"`);
}

/** parse a line-numbered turtle script; comments use # */
export function parseTurtleScript(script: string): ParseResult {
  const lines = script.replace(/\r\n/g, "\n").split("\n");
  const commands: TurtleCommand[] = [];
  const outLines: TurtleLine[] = [];
  const errors: TurtleError[] = [];
  lines.forEach((raw, index) => {
    const line = index + 1;
    const withoutComment = raw.replace(/#.*$/, "").trim();
    if (!withoutComment) return;
    try {
      const command = parseLine(line, withoutComment);
      commands.push(command);
      outLines.push({ line, text: withoutComment, kind: command.kind });
    } catch (error) {
      errors.push({ line, message: (error as Error).message });
    }
  });
  if (!commands.some((command) => command.kind === "begin")) {
    errors.push({ line: 1, message: "missing begin" });
  }
  if (!commands.some((command) => command.kind === "end")) {
    errors.push({ line: 0, message: "missing end" });
  }
  return { ok: errors.length === 0, lines: outLines, commands, errors };
}

/** deterministic translator from a short English sentence to turtle code */
export function translateTurtleSentence(sentence: string): {
  ok: boolean;
  script: string;
  lines: string[];
  errors: string[];
  tableVersion: string;
} {
  const tableVersion = TURTLE_TABLE_VERSION;
  const normalized = sentence.replace(/\r\n/g, "\n").trim();
  const rawPhrases = normalized
    .split(/(?:\n|;|,|\.(?=\s|$)|\/)/)
    .map((part) => part.trim())
    .filter(Boolean);
  const output: string[] = [];
  const errors: string[] = [];
  const num = "([0-9]+(?:\\.[0-9]+)?(?:/[0-9]+)?)";
  const dir = "(N|S|E|W)";

  const parseChunk = (chunk: string): boolean => {
    const text = chunk.toLowerCase().replace(/\s+/g, " ").trim();
    if (!text) return true;
    if (text === "begin") {
      output.push("begin");
      return true;
    }
    if (text === "end") {
      output.push("end");
      return true;
    }
    let match = new RegExp(`^forward\\s+${num}\\s*(?:units?\\s+)?${dir}$`, "i").exec(text);
    if (match) {
      output.push(`forward ${match[1]} ${match[2].toUpperCase()}`);
      return true;
    }
    match = new RegExp(`^arc\\s+up\\s+to\\s+${num}\\s*(?:degrees?|°)\\s+${num}\\s+units?$`, "i").exec(text);
    if (match) {
      output.push(`arc left to ${match[1]}° radius ${match[2]}`);
      return true;
    }
    match = new RegExp(
      `^(?:continue\\s+)?shallow\\s+curve\\s+(left|right)\\s+${num}\\s+units?(?:\\s+for\\s+s\\s+curve)?$`,
      "i",
    ).exec(text);
    if (match) {
      output.push(`curve ${match[1].toLowerCase()} by ${TURTLE_SHALLOW_DEGREES}° radius ${match[2]}`);
      return true;
    }
    match = new RegExp(`^(?:continue\\s+)?${num}\\s+units?\\s+shallow\\s+curve\\s+(left|right)$`, "i").exec(
      text,
    );
    if (match) {
      output.push(`curve ${match[2].toLowerCase()} by ${TURTLE_SHALLOW_DEGREES}° radius ${match[1]}`);
      return true;
    }
    match = new RegExp(
      `^(?:continue\\s+)?shallow\\s+curve\\s+to\\s+around\\s+${num}\\s*(?:degrees?|°)\\s+(left|right)\\s+${num}\\s+units?$`,
      "i",
    ).exec(text);
    if (match) {
      output.push(`curve ${match[2].toLowerCase()} to ${match[1]}° radius ${match[3]}`);
      return true;
    }
    match = new RegExp(
      `^arc\\s+(left|right)\\s+to\\s+${num}\\s*(?:degrees?|°)\\s+${num}\\s+units?$`,
      "i",
    ).exec(text);
    if (match) {
      output.push(`arc ${match[1].toLowerCase()} to ${match[2]}° radius ${match[3]}`);
      return true;
    }
    match = new RegExp(`^sharp\\s+drop\\s+${dir}\\s+${num}\\s+units?$`, "i").exec(text);
    if (match) {
      output.push(`turn right to ${match[1].toUpperCase()}`);
      output.push(`forward ${match[2]}`);
      return true;
    }
    match = new RegExp(`^end\\s+with\\s+(left|right)\\s+arc\\s+to\\s+${num}\\s*(?:degrees?|°)$`, "i").exec(
      text,
    );
    if (match) {
      output.push(`arc ${match[1].toLowerCase()} to ${match[2]}° on x-axis`);
      output.push("end");
      return true;
    }
    return false;
  };

  for (const chunk of rawPhrases) {
    if (!parseChunk(chunk)) {
      // allow a phrase like "begin/forward ..." to have split into begin and forward
      errors.push(`cannot translate phrase: ${chunk}`);
    }
  }
  if (!output.includes("begin")) output.unshift("begin");
  if (!output.includes("end")) output.push("end");
  if (errors.length) {
    return { ok: false, script: "", lines: output, errors, tableVersion };
  }
  return { ok: true, script: output.join("\n"), lines: output, errors: [], tableVersion };
}

/** scale lengths and radii in a script by an integer factor (for the lattice ×5 button) */
export function scaleTurtleScript(script: string, factor: number): string {
  if (!Number.isInteger(factor) || factor <= 0) throw new Error("scale factor must be a positive integer");
  return script
    .split("\n")
    .map((line) => {
      const commentAt = line.indexOf("#");
      const body = commentAt >= 0 ? line.slice(0, commentAt) : line;
      const comment = commentAt >= 0 ? line.slice(commentAt) : "";
      const trimmed = body.trim();
      if (!trimmed) return line;
      const scaled = trimmed
        .replace(
          /\b(forward|straight|drop)\s+([0-9]+(?:\.[0-9]+)?(?:\/[0-9]+)?)/i,
          (_, word: string, value: string) => `${word} ${parseRational(value).n * BigInt(factor)}`,
        )
        .replace(
          /\b(radius)\s+([0-9]+(?:\.[0-9]+)?(?:\/[0-9]+)?)/i,
          (_, word: string, value: string) => `${word} ${parseRational(value).n * BigInt(factor)}`,
        )
        .replace(
          /\b(length)\s+([0-9]+(?:\.[0-9]+)?(?:\/[0-9]+)?)/i,
          (_, word: string, value: string) => `${word} ${parseRational(value).n * BigInt(factor)}`,
        );
      return comment ? `${scaled} ${comment}` : scaled;
    })
    .join("\n");
}

/** the operator's worked S-curve example, on the 5 / 10 / 20 preset lattice */
export const TURTLE_EXAMPLE_SCRIPT = [
  "begin",
  "forward 5 E",
  "arc left to 80° radius 5",
  "curve left by 15° radius 10",
  "curve right by 15° radius 10",
  "arc right to 0° radius 10",
  "turn right to S",
  "forward 5",
  "curve left to 280° radius 20",
  "arc left to 0° on x-axis",
  "end",
].join("\n");

export const TURTLE_EXAMPLE_SENTENCE =
  "begin/forward 5 units E, arc up to 80 degrees 5 units, continue shallow curve left 10 units for s curve, continue 10 units shallow curve right, arc right to 0 degrees 10 units, sharp drop S 5 units, continue shallow curve to around 280 degrees left 20 units, end with left arc to 0 degrees";
