"use client";

import {
  type PageHeaderProps,
  pageHeader,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { report, useArrange } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { StatusBadge } from "../status-badge/StatusBadge.tsx";

export function PageHeader(props: PageHeaderProps) {
  const { title, description, icon, statusLabel, status, breadcrumb, actions, tabs, ref } =
    withDefaults(pageHeader, props);
  const arrange = useArrange(pageHeader);
  if (status !== "neutral" && !statusLabel) {
    report("PageHeader has a `status` without a `statusLabel`.");
  }
  const words = arrange("words", {
    title: <h1 {...partAttributes(pageHeader, "title")}>{title}</h1>,
    badge: statusLabel && (
      <span {...partAttributes(pageHeader, "badge")}>
        <StatusBadge status={status} label={statusLabel} />
      </span>
    ),
    description: description && (
      <div {...partAttributes(pageHeader, "description")}>{description}</div>
    ),
  });
  const head = arrange("head", {
    icon: icon && (
      <span {...partAttributes(pageHeader, "icon")}>
        <Icon name={icon} />
      </span>
    ),
    words: <div {...partAttributes(pageHeader, "words")}>{words}</div>,
    actions: actions && <div {...partAttributes(pageHeader, "actions")}>{actions}</div>,
  });
  return (
    <header {...rootAttributes(pageHeader, { status })} ref={ref}>
      {arrange("root", {
        breadcrumb: breadcrumb && (
          <div {...partAttributes(pageHeader, "breadcrumb")}>{breadcrumb}</div>
        ),
        head: <div {...partAttributes(pageHeader, "head")}>{head}</div>,
        tabs: tabs && <div {...partAttributes(pageHeader, "tabs")}>{tabs}</div>,
      })}
    </header>
  );
}
