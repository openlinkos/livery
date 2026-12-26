/** 64 characters that every system takes, so that each stands for six bits. */
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const kinds = [/[A-Z]/, /[a-z]/, /\d/, /[-_]/];

/** A new secret of 144 random bits, with a character of every kind that a rule may ask for. */
export function newSecret(length = 24): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    const secret = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
    if (kinds.every((kind) => kind.test(secret))) return secret;
  }
}
