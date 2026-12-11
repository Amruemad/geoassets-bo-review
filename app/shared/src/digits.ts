// D-025: Arabic-Indic (U+0660 to U+0669) and Persian (U+06F0 to U+06F9) digits, and the Arabic
// decimal separator (U+066B), are converted to Western digits before any parsing or search.
const DIGIT_OR_SEPARATOR = /[٠-٩۰-۹٫]/g;

export function normalizeDigits(input: string): string {
  return input.replace(DIGIT_OR_SEPARATOR, (ch) => {
    const code = ch.charCodeAt(0);
    if (code === 0x066b) return '.';
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    return String(code - 0x06f0);
  });
}
