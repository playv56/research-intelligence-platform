/** True when the text contains Arabic letters, so it needs the right-to-left layout. */
export const isArabic = (text: unknown): boolean =>
  typeof text === "string" && /[\u0600-\u06FF]/.test(text);

/** Remove Markdown and LaTeX marks from text that is shown as plain text. */
export const cleanText = (text: unknown): string => {
  if (typeof text !== "string") return String(text ?? "");
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, "$1")
    .replace(/\\\(([\s\S]*?)\\\)/g, "$1")
    .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/\\text(?:bf|it)?\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 / $2")
    .replace(/\\approx/g, "≈")
    .replace(/\\times/g, "×")
    .replace(/\\pm/g, "±")
    .replace(/\\ge/g, "≥")
    .replace(/\\le/g, "≤")
    .replace(/\\neq/g, "≠")
    .replace(/\\(?:quad|qquad)/g, " ")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/\*\*\*([^*]+)\*\*\*/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/```[a-zA-Z0-9_-]*\n?/g, "")
    .replace(/```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^[-*+•⁃]\s+/gm, "")
    .replace(/[{}]/g, "")
    .trim();
};
