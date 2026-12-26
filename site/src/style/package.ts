// The few things of the packages of the styles that the site says about them. Each is read alone, so
// that the page does not bring the drawings of all icons with it.
const versions = import.meta.glob<string>("../../../styles/*/package.json", {
  import: "version",
  eager: true,
});
type Fonts = Readonly<Record<"sans" | "mono", { readonly family: string }>>;
const fonts = import.meta.glob<Fonts>("../../../styles/*/manifest.json", {
  import: "fonts",
  eager: true,
});

export function aboutPackage(name: string) {
  const { sans, mono } = fonts[`../../../styles/${name}/manifest.json`] ?? {};
  return {
    version: versions[`../../../styles/${name}/package.json`] ?? "0.0.0",
    sans: sans?.family,
    mono: mono?.family,
  };
}
