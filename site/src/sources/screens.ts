import { type Recipe, screens } from "@openlinkos/livery-example";

/** One screen for each of these recipes: the kinds of page that differ most between two styles. */
const showing: Recipe[] = ["overview", "list", "object", "form", "settings"];
export const screensToShow = showing.flatMap(
  (recipe) => screens.find((one) => one.recipe === recipe) ?? [],
);

/**
 * Small pictures stand together, and those that do are one file with a screen below the other: a browser has six
 * connections to the server, and twenty files would keep the application waiting behind them.
 */
export const sheets = {
  /** Every screen, to choose from on the page of a style. */
  screens: screens.map((one) => one.id),
  /** What a card shows below its large picture. */
  card: screensToShow.slice(1).map((one) => one.id),
};
