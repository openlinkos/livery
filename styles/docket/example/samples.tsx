import { text } from "@openlinkos/livery-example";
import { TestTubeIcon } from "@phosphor-icons/react";
import { Button } from "../components/button";
import { ListPage } from "../recipes/list-page";
import { Nothing } from "../recipes/states";

export function Samples() {
  return (
    <ListPage title={text.samples.title} answers={<Button kind="main">{text.samples.add}</Button>}>
      <Nothing icon={TestTubeIcon} title={text.samples.empty}>
        {text.samples.emptyWhat}
      </Nothing>
    </ListPage>
  );
}
