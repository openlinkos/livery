export interface Change {
  readonly sha: string;
  readonly at: string;
  readonly subject: string;
}

/** Which version of the repository the site was built from. */
export interface Build {
  /** The first seven signs of the commit. */
  readonly sha: string;
  /** When it was committed. */
  readonly at: string;
  /** There are changes that no commit has. Only on somebody's own computer. */
  readonly isDirty: boolean;
  /** The version that was deployed before, and what has changed since. */
  readonly previous?: string;
  readonly changes?: readonly Change[];
}
