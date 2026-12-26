import { type Copy, copy } from "../words.ts";

/** What stands in the menu and in the footer of every site of the family. See README.md. */
export interface Entry {
  readonly label: string;
  readonly href: string;
}

interface Family {
  readonly menu: string;
  readonly home: Entry;
  readonly projects: { readonly title: string; readonly entries: readonly Entry[] };
  readonly services: { readonly title: string; readonly entries: readonly Entry[] };
  readonly company: { readonly title: string; readonly entries: readonly Entry[] };
  readonly resources: { readonly title: string; readonly entries: readonly Entry[] };
  readonly by: string;
  readonly privacy: Entry;
}

const projects = (path: string): readonly Entry[] => [
  { label: "LinkOS Mirrors", href: "https://github.com/openlinkos/registry-mirrors" },
  { label: "Origin", href: `https://origin.openlinkos.com/${path}` },
  { label: "Beacon", href: `https://beacon.openlinkos.com/${path}` },
  { label: "Livery", href: "https://livery.openlinkos.com/" },
];

export const family: Copy<Family> = copy<Family>(
  {
    menu: "LinkOS",
    home: { label: "LinkOS home", href: "https://linkos.io/" },
    projects: { title: "Open-source projects", entries: projects("") },
    services: {
      title: "Free public services",
      entries: [
        { label: "LinkOS Mirrors", href: "https://linkos.org/mirrors" },
        { label: "LinkOS Status", href: "https://status.linkos.io/" },
        { label: "All services", href: "https://linkos.org/" },
      ],
    },
    company: {
      title: "LinkOS",
      entries: [
        { label: "About", href: "https://linkos.io/about" },
        { label: "News", href: "https://linkos.io/news" },
        { label: "Trust & security", href: "https://linkos.io/trust" },
      ],
    },
    resources: {
      title: "Resources",
      entries: [
        { label: "GitHub", href: "https://github.com/openlinkos" },
        { label: "Brand guidelines", href: "https://openlinkos.com/brand" },
        { label: "Design system", href: "https://github.com/openlinkos/design" },
      ],
    },
    by: "A project of LinkOS",
    privacy: { label: "Privacy", href: "https://linkos.io/privacy" },
  },
  {
    menu: "LinkOS",
    home: { label: "LinkOS 主页", href: "https://linkos.io/zh/" },
    projects: { title: "开源项目", entries: projects("zh/") },
    services: {
      title: "公共服务",
      entries: [
        { label: "LinkOS Mirrors", href: "https://linkos.org/zh/mirrors" },
        { label: "LinkOS Status", href: "https://status.linkos.io/" },
        { label: "全部服务", href: "https://linkos.org/zh/" },
      ],
    },
    company: {
      title: "LinkOS",
      entries: [
        { label: "关于", href: "https://linkos.io/zh/about" },
        { label: "动态", href: "https://linkos.io/zh/news" },
        { label: "信任与安全", href: "https://linkos.io/zh/trust" },
      ],
    },
    resources: {
      title: "资源",
      entries: [
        { label: "GitHub", href: "https://github.com/openlinkos" },
        { label: "品牌规范", href: "https://openlinkos.com/zh/brand" },
        { label: "设计系统", href: "https://github.com/openlinkos/design" },
      ],
    },
    by: "LinkOS 的项目",
    privacy: { label: "隐私说明", href: "https://linkos.io/zh/privacy" },
  },
);
