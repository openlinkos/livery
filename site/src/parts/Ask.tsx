import { CopyButton } from "@openlinkos/livery";
import { copy, useWords } from "../words.ts";
import "./ask.css";

const words = copy({ copy: "Copy the prompt" }, { copy: "复制这段话" });

/** Words to hand to one's agent. They are read, so they wrap. */
export const Ask = ({ children }: { readonly children: string }) => (
  <div className="ask">
    <p>{children}</p>
    <CopyButton text={children} label={useWords(words).copy} emphasis="normal" />
  </div>
);
