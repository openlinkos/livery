import type { Page } from "../model.ts";
import { ChecksView } from "./checks.tsx";
import { ChangesView, DocumentView, GuideView, LostView, VocabularyView } from "./documents.tsx";
import { GalleryView, HomeView } from "./home.tsx";
import { PartsView, PartView } from "./parts.tsx";
import { StyleView, ValuesView } from "./style.tsx";

/** Each kind of page with its view. */
export function PageView({ page }: { page: Page }) {
  switch (page.type) {
    case "home":
      return <HomeView {...page} />;
    case "gallery":
      return <GalleryView {...page} />;
    case "style":
      return <StyleView {...page} />;
    case "document":
      return <DocumentView {...page} />;
    case "values":
      return <ValuesView {...page} />;
    case "parts":
      return <PartsView {...page} />;
    case "part":
      return <PartView {...page} />;
    case "checks":
      return <ChecksView {...page} />;
    case "vocabulary":
      return <VocabularyView {...page} />;
    case "guide":
      return <GuideView {...page} />;
    case "changes":
      return <ChangesView {...page} />;
    case "lost":
      return <LostView {...page} />;
  }
}
