import { pageSets, type Screen } from "@openlinkos/livery-pages/lazy";
import { Dressed } from "../frame/Dressed.tsx";
import { Frame } from "../frame/Frame.tsx";
import { nameOfScreen } from "../gallery/names.ts";
import { ScreenBar } from "../gallery/ScreenBar.tsx";
import { useLooks } from "../looks.ts";
import { isEmbedded } from "../place.ts";
import type { PageProps } from "../routes.ts";
import { programOf } from "../styles.ts";
import { useTitle } from "../title.ts";
import Lost from "./lost.tsx";

/** The set and the screen that an address such as `/pages/console/machines.failed` asks for. */
function find(path: string) {
  const [, , name, id] = path.split("/");
  const set = pageSets.find(({ manifest }) => manifest.name === name);
  const index = set?.manifest.screens.findIndex((one) => one.id === id) ?? -1;
  const screen = set?.manifest.screens[index];
  return set && screen && { set, screen, index };
}

export async function load(path: string): Promise<void> {
  const found = find(path);
  await found?.set.load(found.screen.id);
}

/** One screen and nothing else, as the product would show it. */
export default function ScreenPage({ id: path }: PageProps) {
  const { place, go } = useLooks();
  const found = find(path);
  useTitle(found ? nameOfScreen(found.screen, place.view.language).full : "");
  if (!found) {
    return (
      <Dressed navigate={go} style={programOf(place.view.style)}>
        <Frame route={{ name: "lost", id: "" }}>
          <Lost id="" />
        </Frame>
      </Dressed>
    );
  }
  const { set, screen, index } = found;
  const { Show, manifest } = set;
  const to = (one: Screen) => `/pages/${manifest.name}/${one.id}`;
  return (
    <Dressed
      style={programOf(place.view.style)}
      timeZone={manifest.timeZone}
      now={manifest.now}
      navigate={(href) => {
        if (href.startsWith("/pages/") || href.startsWith("/changes")) return go(href);
        const next = screenAt(manifest.screens, href);
        if (next) go(to(next));
      }}
    >
      {/* From page to page the frame of the product stays. A state of a page begins anew. */}
      <Show
        key={screen.usual ? "usual" : screen.id}
        screen={screen.id}
        locale={place.view.language}
      />
      {!isEmbedded && (
        <ScreenBar
          screens={manifest.screens}
          index={index}
          to={to}
          back={`/pages/${manifest.name}`}
        />
      )}
    </Dressed>
  );
}

/** The usual screen at an address of the product. For things of one kind there is one example. */
function screenAt(screens: readonly Screen[], href: string): Screen | undefined {
  const parts = (address: string) =>
    address
      .replace(/[?#].*/, "")
      .split("/")
      .slice(1);
  const wanted = parts(href);
  const near = screens.filter(({ route }) => {
    const found = parts(route);
    const named = (index: number) => found[index] === wanted[index];
    return found.length === wanted.length && named(0) && (found.length < 3 || named(2));
  });
  const exact = near.filter(({ route }) => parts(route).join() === wanted.join());
  return [...exact, ...near].find((screen) => screen.usual) ?? exact[0] ?? near[0];
}
