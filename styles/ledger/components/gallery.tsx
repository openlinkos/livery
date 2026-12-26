import type { ReactNode } from "react";
import { Link } from "./link";

export interface GalleryItem {
  to: string;
  name: string;
  /** One sentence that helps to choose. */
  what?: string;
  /** What it is for, or another fact by which one chooses. */
  note?: string;
  /** A picture or a drawing. All of a gallery show the same part of the same thing. */
  picture: ReactNode;
}

export interface GalleryProps {
  items: GalleryItem[];
  /** Small ones for parts, large ones for whole pages. */
  size?: "small" | "large";
}

/** Things that are chosen by how they look, side by side, each with its name and one sentence. */
export function Gallery({ items, size = "large" }: GalleryProps) {
  return (
    <ul className="ledger-gallery" data-size={size}>
      {items.map((item) => (
        <li key={item.to}>
          <Link to={item.to} className="ledger-gallery-item">
            <span className="ledger-gallery-picture">{item.picture}</span>
            <strong>{item.name}</strong>
            {item.what && <span>{item.what}</span>}
            {item.note && <small>{item.note}</small>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
