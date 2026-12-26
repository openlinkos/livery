import { parseSync } from "vite";
import type { Property } from "../model.ts";
import { files, read } from "./repository.ts";

interface Node {
  type: string;
  start: number;
  end: number;
  // biome-ignore lint/suspicious/noExplicitAny: The shape of a node depends on its type.
  [key: string]: any;
}

/** The words of a comment that stands directly before a place in the source. */
function remarkBefore(source: string, at: number): string | undefined {
  const found = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*(?:readonly\s+)?$/.exec(source.slice(0, at));
  return (
    found?.[1]
      ?.replace(/^\s*\* ?/gm, "")
      .replace(/\s+/g, " ")
      .trim() || undefined
  );
}

function program(file: string) {
  const source = read(file);
  const { program } = parseSync(file, source);
  return { source, body: program.body as unknown as Node[] };
}

/** The properties of an interface, a type or the type of a parameter, with those that it takes over from others in the file. */
function propertiesOf(type: Node | undefined, body: Node[], source: string): Property[] {
  if (!type) return [];
  const named = (name: string): Node | undefined => {
    for (const one of body) {
      const it = one.type === "ExportNamedDeclaration" ? (one.declaration as Node | null) : one;
      if (it?.id?.name === name && /^TS(Interface|TypeAlias)Declaration$/.test(it.type)) return it;
    }
    return undefined;
  };
  switch (type.type) {
    case "TSTypeReference":
      return propertiesOf(named(type.typeName?.name), body, source);
    case "TSTypeAliasDeclaration":
      return propertiesOf(type.typeAnnotation, body, source);
    case "TSIntersectionType":
      return type.types.flatMap((one: Node) => propertiesOf(one, body, source));
    case "TSInterfaceDeclaration":
      return [
        ...(type.extends ?? []).flatMap((one: Node) => {
          const inFile = named(one.expression?.name);
          return inFile ? propertiesOf(inFile, body, source) : [];
        }),
        ...propertiesOf(type.body, body, source),
      ];
    case "TSInterfaceBody":
    case "TSTypeLiteral":
      return ((type.type === "TSInterfaceBody" ? type.body : type.members) as Node[])
        .filter((one) => /^TS(Property|Method)Signature$/.test(one.type))
        .map((one) => {
          const what = remarkBefore(source, one.start);
          return {
            name: String(one.key?.name ?? one.key?.value),
            type: one.typeAnnotation
              ? source
                  .slice(
                    one.typeAnnotation.typeAnnotation.start,
                    one.typeAnnotation.typeAnnotation.end,
                  )
                  .replace(/\/\*[\s\S]*?\*\//g, "")
                  .replace(/\s+/g, " ")
              : "() => void",
            optional: Boolean(one.optional),
            ...(what && { what }),
          };
        });
    default:
      return [];
  }
}

/** What the source of a component says about it: `components/state.tsx#State`. */
export function partAt(folder: string, place: string) {
  const [path = "", name = ""] = place.split("#");
  const file = `${folder}/${path}`;
  const { source, body } = program(file);
  for (const statement of body) {
    const one = statement.declaration as Node | null;
    if (statement.type !== "ExportNamedDeclaration" || !one) continue;
    const work =
      one.type === "FunctionDeclaration" && one.id?.name === name
        ? one
        : one.type === "VariableDeclaration"
          ? (one.declarations as Node[]).find((it) => it.id?.name === name)?.init
          : undefined;
    if (!work) continue;
    const parameter = work.params?.[0] as Node | undefined;
    const properties = propertiesOf(parameter?.typeAnnotation?.typeAnnotation, body, source);
    return {
      file,
      path,
      name,
      source,
      remark: remarkBefore(source, statement.start),
      /** A function such as `toast` takes values one after the other and not properties. */
      takes: properties.length > 0 || !work.params?.length ? "properties" : "values",
      properties:
        properties.length > 0
          ? [...new Map(properties.map((one) => [one.name, one])).values()]
          : ((work.params ?? []) as Node[]).map((one) => ({
              name: String(one.name ?? one.left?.name ?? "options"),
              type: one.typeAnnotation
                ? source
                    .slice(
                      one.typeAnnotation.typeAnnotation.start,
                      one.typeAnnotation.typeAnnotation.end,
                    )
                    .replace(/\s+/g, " ")
                : "",
              optional: Boolean(one.optional) || one.type === "AssignmentPattern",
            })),
    };
  }
  return { file, path, name, source, remark: undefined, takes: "properties", properties: [] };
}

/** The files of a style in which a name is used, without the one that it comes from. */
export function usersOf(folder: string, name: string, own: string): string[] {
  return files(`${folder}/{components,recipes,example}/*.tsx`)
    .filter((file) => file !== own && !file.endsWith("/example/parts.tsx"))
    .filter((file) => new RegExp(`import [^;]*\\b${name}\\b[^;]*from`).test(read(file)))
    .map((file) => file.slice(folder.length + 1));
}
