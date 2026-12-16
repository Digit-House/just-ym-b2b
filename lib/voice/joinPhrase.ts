const NO_SPACE_AFTER = /[\s\p{Ps}\p{Pi}]/u;

/** A pause in speech is a space, in Burmese too, except at the start, after whitespace or after an opening bracket. */
export function joinPhrase(before: string, phrase: string): string {
  const last = before.slice(-1);
  return last === "" || NO_SPACE_AFTER.test(last) ? phrase : ` ${phrase}`;
}
