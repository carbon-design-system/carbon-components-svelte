/**
 * Whether `text` has an Arabic, Hebrew or other right-to-left letter. In a
 * right-to-left page, such a text reads from the right even when it starts
 * with a Latin word, such as "API". A text with none reads from the left.
 */
export function hasRtlLetters(text: string): boolean;
