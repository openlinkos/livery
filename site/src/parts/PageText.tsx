import { CopyButton, IconButton } from "@openlinkos/livery";
import { lazy, Suspense, useState } from "react";
import { useLooks } from "../looks.ts";
import { copy, useWords } from "../words.ts";
import { Soon } from "./Soon.tsx";

const words = copy(
  { copy: "Copy page", more: "Other ways to read this page" },
  { copy: "复制本页", more: "用其他方式读这一页" },
);

const load = () => import("./PageMenu.tsx");
const PageMenu = lazy(load);

/** The page as text: to copy, to look at, or to give to an assistant. */
export function PageText() {
  const { path, view } = useLooks().place;
  const { copy, more } = useWords(words);
  const [isWanted, want] = useState(false);
  const file = `${path}.md?language=${view.language}`;
  const text = async () => {
    const answer = await fetch(file);
    if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
    return answer.text();
  };
  const button = <IconButton icon="more" label={more} onPress={() => want(true)} />;
  return (
    <div className="doc-tools">
      <CopyButton text={text} label={copy} emphasis="normal" />
      <Soon className="doc-more" load={load}>
        {isWanted ? (
          <Suspense fallback={button}>
            <PageMenu label={more} file={file} />
          </Suspense>
        ) : (
          button
        )}
      </Soon>
    </div>
  );
}
