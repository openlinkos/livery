/** A token document that cannot be turned into CSS. The message names the token and the reason. */
export class TokenError extends Error {
  override name = "TokenError";
}
