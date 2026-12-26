import { Button } from "@openlinkos/livery";
import type { PageProps } from "../routes.ts";
import { useTitle } from "../title.ts";
import { copy, useWords } from "../words.ts";

const words = copy(
  {
    title: "This page does not exist",
    description:
      "The address may be mistyped, or the page has another name now. Search finds everything by its name.",
    home: "Go to the first page",
  },
  {
    title: "没有这个页面",
    description: "地址可能打错了，也可能页面换了名字。用搜索可以按名字找到所有内容。",
    home: "回到首页",
  },
);

/** For an address that leads nowhere. */
export default function LostPage(_: PageProps) {
  const { title, description, home } = useWords(words);
  useTitle(title);
  return (
    <section className="band lost">
      <h1 className="page-title">{title}</h1>
      <p className="lead">{description}</p>
      <Button intent="primary" href="/">
        {home}
      </Button>
    </section>
  );
}
