/** How much there is. `plugins/counts.ts` counts it when the site is built, so nobody has to. */
export interface Counts {
  /** Of the console: its screens, the pages that they are states of, and the files with its code. */
  readonly screens: number;
  readonly pages: number;
  readonly files: number;
  readonly components: number;
  /** In which something moves. */
  readonly moments: number;
  /** Of tokens, which a style gives a value. */
  readonly roles: number;
}
