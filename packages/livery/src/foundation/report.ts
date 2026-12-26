// Bundlers replace it. There is no other use of Node's globals in this package.
declare const process: { readonly env: { readonly NODE_ENV?: string } };

export const inDevelopment = process.env.NODE_ENV !== "production";

/** Tells the person who writes the project what the types cannot. Says nothing in production. */
export function report(mistake: string): void {
  if (inDevelopment) console.error(mistake);
}
