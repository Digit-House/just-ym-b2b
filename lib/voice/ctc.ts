const BLANK = 0;
const UNKNOWN = 1;

/** Turns the vocabulary file ({ token: id }) into a list indexed by id. */
export function tokensById(vocab: Record<string, number>): string[] {
  const tokens: string[] = [];
  for (const [token, id] of Object.entries(vocab)) tokens[id] = token;
  return tokens;
}

/** Greedy CTC: one id per audio frame; repeats are one token, blank and unknown give no text. */
export function decodeIds(ids: ArrayLike<number | bigint>, tokens: string[]): string {
  let previous = BLANK;
  let text = "";
  for (let i = 0; i < ids.length; i++) {
    const id = Number(ids[i]);
    if (id !== previous && id !== BLANK && id !== UNKNOWN) text += tokens[id] ?? "";
    previous = id;
  }
  return text;
}
