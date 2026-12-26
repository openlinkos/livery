declare module "virtual:build" {
  export const build: import("./build.ts").Build;
}

/** See plugins/counts.ts. */
declare module "virtual:counts" {
  export const counts: import("./counts.ts").Counts;
}

/** The headings of the second level of a document, see plugins/documents.ts. */
declare module "*.md?parts" {
  const heads: readonly { readonly id: string; readonly en: string; readonly zh?: string }[];
  export default heads;
}
