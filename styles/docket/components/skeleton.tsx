export interface SkeletonProps {
  /** What is on its way: the name of a thing, a line under it, a large number, or a whole plane. */
  shape: "name" | "line" | "number" | "plane";
}

/** The shape of what is on its way, in the place where it will be. */
export function Skeleton({ shape }: SkeletonProps) {
  return <i className="docket-skeleton" data-shape={shape} aria-hidden />;
}
