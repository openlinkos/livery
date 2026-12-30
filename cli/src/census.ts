/**
 * What runs inside a page and writes down what a person can follow, fill in, read and do there. `takeCensus` and
 * `readPage` are sent to the page as text, so they know nothing of this file around them, and they change nothing.
 */

export type FieldKind =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "password"
  | "number"
  | "day"
  | "choice"
  | "choices"
  | "yes-no"
  | "file";

export interface FieldSeen {
  label: string;
  kind: FieldKind;
  required: boolean;
  /** Finds it again in this page. */
  path: string;
  /** The form that it belongs to, by its place in `forms`, or -1. */
  form: number;
  /** The names of the boxes, when several of them are one field. */
  options?: string[];
}

export interface FormSeen {
  title: string;
  path: string;
  submit: { name: string; path: string } | null;
  /** The field that has the focus, or an empty text. */
  focus: string;
  /** It lies over the page. */
  over: boolean;
}

/** Something in a form of which any number of entries can be ticked: a table, a list of several, or boxes. */
export interface ListSeen {
  /** What is written over it, or its first entries. */
  name: string;
  /** The form that it belongs to, by its place in `forms`. */
  form: number;
  /** It is a table or a list, and none of its entries is a field of the form. */
  isApart: boolean;
  path: string;
  /** Those that tick everything at once stand last. */
  entries: { name: string; path: string; isOn: boolean; isOff: boolean }[];
}

export interface LinkSeen {
  /** The path with its query, or the whole address when it leads to another site. */
  to: string;
  name: string;
}

export interface CountSeen {
  label: string;
  value: number;
}

export interface RowSeen {
  to: string;
  /** Rows of one group stand under one head. */
  group: number;
  /** The words of its cells. */
  cells: string[];
}

export interface SortSeen {
  label: string;
  path: string;
  /** The column, counted from nought. */
  at: number;
}

export interface Census {
  links: LinkSeen[];
  fields: FieldSeen[];
  forms: FormSeen[];
  lists: ListSeen[];
  counts: CountSeen[];
  /** The rows of the longest list. */
  rows: RowSeen[];
  sorts: SortSeen[];
  /** Facts with a name: the columns of the longest list and the terms of a list of facts. */
  values: { label: string; values: string[] }[];
  /** The field that searches in the page. */
  search: string;
  /** What people can do here, see `canOn`, by the names of `spec/capabilities.json` and those in `content/uses.json`. */
  can: string[];
}

/** A form of the interface before: the button that sends it, and the labels of its fields. */
export interface KnownForm {
  button: string;
  labels: string[];
}

/**
 * `known` are the forms of the interface before. A form that has another button than its own in it, with the fields of
 * a known form beside that button, counts as two: as a whole, and this part of it once more.
 */
export function takeCensus(known: KnownForm[]): Census {
  const isShown = (one: Element) =>
    one.checkVisibility({ visibilityProperty: true, opacityProperty: false }) &&
    !one.closest("[aria-hidden=true], [inert]");
  const trim = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();
  /** The words of each part of it with a space between, as "Late 2" for a word and a number side by side. */
  const wordsOf = (one: Element | null | undefined): string => {
    const parts: string[] = [];
    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) parts.push(node.nodeValue ?? "");
      else if (!(node instanceof Element) || node.matches("style, script, [aria-hidden=true]"))
        return;
      else node.childNodes.forEach(walk);
    };
    one?.childNodes.forEach(walk);
    return trim(parts.join(" "));
  };
  const pathOf = (one: Element) => {
    const parts: string[] = [];
    for (
      let up: Element | null = one;
      up && up !== document.documentElement;
      up = up.parentElement
    ) {
      const same = [...(up.parentElement?.children ?? [])].filter(
        (it) => it.tagName === up?.tagName,
      );
      parts.unshift(`${up.tagName.toLowerCase()}:nth-of-type(${same.indexOf(up) + 1})`);
    }
    return parts.join(" > ");
  };
  const byIds = (one: Element, name: string) =>
    (one.getAttribute(name) ?? "")
      .split(" ")
      .map((id) => document.getElementById(id))
      // A button for a day is named by its label and by itself, that is by the day.
      .filter(
        (it): it is HTMLElement =>
          it !== null && it !== one && !(one.matches("button") && one.contains(it)),
      );
  /** The name that was given to a group or a dialog. What it is labelled by comes first, as in every browser. */
  const nameOf = (one: Element): string =>
    trim(
      byIds(one, "aria-labelledby").map(wordsOf).join(" ") ||
        one.getAttribute("aria-label") ||
        wordsOf(one.querySelector(":scope > legend")),
    );
  /** The label of a field without what is filled in, or the name of anything else. */
  const labelOf = (one: Element): string => {
    const labels = [...((one as HTMLInputElement).labels ?? [])];
    const said =
      nameOf(one) ||
      // A label that holds the list says its name and then every entry.
      labels
        .map((it) => trim(wordsOf(it).replace(one.matches("select") ? wordsOf(one) : "", "")))
        .find(Boolean) ||
      (one.matches("input, select, textarea") ? one.getAttribute("placeholder") : wordsOf(one)) ||
      one.getAttribute("name") ||
      one.getAttribute("title") ||
      "";
    return trim(said).replace(/\s*(\*|\(required\)|（必填）)$/i, "");
  };
  const all = (selector: string, within: ParentNode = document) =>
    [...within.querySelectorAll<HTMLElement>(selector)].filter(isShown);

  const wholePage = document.querySelector("main, [role=main]") ?? document.body;
  // The browser keeps everybody out of what lies under such a dialog, and no attribute says so. A list there belongs
  // to the page of the list.
  const modal = [...document.querySelectorAll<HTMLElement>("dialog:modal")].at(-1);
  const main = modal ?? wholePage;
  const isUnder = (one: Element) =>
    modal !== undefined && !modal.contains(one) && !one.contains(modal);
  const here = `${location.pathname}${location.search}`;

  // ---------------------------------------------------------------- links

  const links = all("a[href]").flatMap((one): LinkSeen[] => {
    const to = new URL((one as HTMLAnchorElement).href);
    if (!/^https?:$/.test(to.protocol)) return [{ to: to.href, name: labelOf(one) }];
    if (to.origin !== location.origin) return [{ to: to.href, name: labelOf(one) }];
    if (to.hash && `${to.pathname}${to.search}` === here) return [];
    return [{ to: `${to.pathname}${to.search}`, name: labelOf(one) }];
  });

  // ---------------------------------------------------------------- lists

  const linkIn = (row: Element) =>
    [...row.querySelectorAll<HTMLAnchorElement>("a[href]")].find(
      (one) => new URL(one.href).pathname !== location.pathname || one.closest("li"),
    );
  const isRow = (one: Element) =>
    one.matches("tbody tr, [role=row]")
      ? !one.querySelector("th[scope=col], [role=columnheader]")
      : true;
  const rowElements = all("tbody tr, [role=row], li", main).filter(
    (one) => isRow(one) && linkIn(one) && !one.querySelector("tr, [role=row], li"),
  );
  const listOf = (row: Element) =>
    row.closest("table, [role=table], [role=grid]") ?? row.parentElement ?? row;
  const lists = new Map<Element, HTMLElement[]>();
  for (const row of rowElements) {
    const list = listOf(row);
    lists.set(list, [...(lists.get(list) ?? []), row]);
  }
  const [longest, inLongest = []] =
    [...lists].sort(([, one], [, other]) => other.length - one.length)[0] ?? [];
  const groupsOf = (rows: HTMLElement[]) => [
    ...new Set(rows.map((row) => row.closest("tbody, [role=rowgroup], ul, ol") ?? row)),
  ];
  const groups = groupsOf(inLongest);
  const rows = inLongest.map(
    (row): RowSeen => ({
      to: new URL(linkIn(row)?.href ?? location.href).pathname,
      group: groups.indexOf(row.closest("tbody, [role=rowgroup], ul, ol") ?? row),
      cells: [
        ...row.querySelectorAll("td, th, [role=cell], [role=rowheader], [role=gridcell]"),
      ].map((one) => wordsOf(one).slice(0, 40)),
    }),
  );
  const inList = longest ? all("tbody tr, [role=row], li", longest).filter(isRow) : [];
  const bodyRows = [...new Set([...all("tbody tr", main).filter(isRow), ...inList])];

  const sorts = all("th, [role=columnheader]", longest ?? main).flatMap((head): SortSeen[] => {
    const button = head.matches("[aria-sort]:not(:has(button, a))")
      ? head
      : head.querySelector<HTMLElement>("button, a, [role=button]");
    if (!button || button.closest("tbody th[scope=row], [role=rowheader]") || !isShown(button))
      return [];
    if (button.closest("tbody")) return [];
    const at = [...(head.parentElement?.children ?? [])].indexOf(head);
    return [{ label: labelOf(button), path: pathOf(button), at }];
  });

  // ---------------------------------------------------------------- fields and forms

  const values: Census["values"] = [];
  all("th, [role=columnheader]", longest ?? main).forEach((head) => {
    const at = [...(head.parentElement?.children ?? [])].indexOf(head);
    const label = labelOf(head);
    const own = rows.flatMap(({ cells }) => cells[at] || []).slice(0, 5);
    if (label && head.closest("thead, [role=row]") && own.length > 0)
      values.push({ label, values: own });
  });
  for (const term of all("dt", main)) {
    const value = wordsOf(term.nextElementSibling).slice(0, 60);
    if (value) values.push({ label: labelOf(term), values: [value] });
  }

  const inRow = (one: Element) => bodyRows.some((row) => row.contains(one));
  // A form that takes no part in the layout is not seen itself, and what is in it is.
  const formElements = [...document.querySelectorAll<HTMLElement>("form")].filter(
    (one) =>
      !isUnder(one) &&
      !one.closest("[role=search], [aria-hidden=true], [inert]") &&
      // A tick that a style draws itself stands for a box of the browser that nobody sees.
      all(
        "input, select, textarea, button, [role=radio], [role=checkbox], [role=switch], [role=combobox], [role=slider], [contenteditable=true]",
        one,
      ).length > 0,
  );
  // What is ticked can have any name, such as that of a record that is called "Search".
  const isSearch = (one: Element) =>
    one.matches("[type=search], [role=searchbox]") ||
    Boolean(one.closest("[role=search], search")) ||
    (one.matches("input:not([role=combobox], [type=checkbox], [type=radio])") &&
      /^(search|find|filter|suchen|搜索|查找|筛选)/i.test(labelOf(one)));
  const kindOf = (one: Element): FieldKind => {
    if (one.matches("[role=switch], [type=checkbox], [role=checkbox]")) return "yes-no";
    if (one.matches("[type=file]")) return "file";
    if (one.matches("select, [role=combobox]")) return "choice";
    if (one.matches("[type=date], [type=datetime-local], [type=month], [type=week]")) return "day";
    if (one.matches("button")) return "day";
    if (
      one.matches(
        "[type=number], [type=range], [role=spinbutton], [role=slider], [inputmode=numeric], [inputmode=decimal]",
      ) ||
      /number/i.test(one.getAttribute("aria-roledescription") ?? "")
    )
      return "number";
    const type = one.getAttribute("type") ?? "";
    return (["email", "tel", "url", "password"] as const).find((it) => it === type) ?? "text";
  };
  const isRequired = (one: Element) =>
    one.matches("[required], [aria-required=true]") ||
    Boolean(one.closest("[role=radiogroup][aria-required=true]")) ||
    // A button that opens a calendar or a list of files cannot say it. The input that stands in the form for it does.
    (one.matches("button, [type=file]") &&
      Boolean(one.parentElement?.querySelector(":scope > input[aria-hidden=true][required]")));

  /** The nearest thing around a field that has a name of its own. What is around its whole form names the form. */
  const groupOf = (one: Element): Element | null => {
    const group = one.parentElement?.closest("[role=radiogroup], fieldset, [role=group]") ?? null;
    if (group?.querySelector("form")?.contains(one)) return null;
    return !group || nameOf(group) ? group : groupOf(group);
  };
  const candidates = [
    ...document.querySelectorAll<HTMLElement>(
      "input:not([type=hidden], [type=submit], [type=button], [type=reset], [type=image]), select, textarea, [contenteditable=true], [role=combobox], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=spinbutton], button[aria-pressed], button[aria-haspopup=dialog]",
    ),
  ].filter(
    (one) =>
      !isUnder(one) && (isShown(one) || (one.matches("[type=file]") && !one.closest("[inert]"))),
  );
  const sends =
    /^(save|send|submit|create|add|enter|sign in|log in|continue|next|update|confirm|register|publish|apply|保存|提交|发送|创建|新建|添加|登录|注册|确定|确认|下一步)/i;
  /** The same without what can be a step inside of a form, such as "Add a row". */
  const keeps = /^(save|send|submit|update|publish|apply|保存|提交|发送|发布|应用)/i;
  const isKnown = (one: Element) => known.some((it) => it.button === labelOf(one));
  /** A choice is often a button too. It sends nothing, although its name can begin with "Sign in" or "Next". */
  const isChoice = (one: Element) => one.matches("[role=combobox]");
  /** The place in which somebody looks for a page or a command: a dialog with its list, and nothing to fill in or send. */
  const isPalette = (one: Element) => {
    if (one.closest("[cmdk-root]")) return true;
    const dialog = one.closest("[role=dialog], dialog");
    const list = document.getElementById(one.getAttribute("aria-controls") ?? "");
    return (
      one.matches("[role=combobox]") &&
      dialog !== null &&
      list?.matches("[role=listbox]") === true &&
      dialog.contains(list) &&
      !candidates.some((it) => it !== one && dialog.contains(it)) &&
      !all("button", dialog).some((it) => isKnown(it) || sends.test(labelOf(it)))
    );
  };
  const fields: FieldSeen[] = [];
  const taken = new Set<Element>();
  const add = (one: Element, kind: FieldKind, label: string, options?: string[]) => {
    if (!label || taken.has(one)) return;
    taken.add(one);
    fields.push({
      label,
      kind,
      required: isRequired(one),
      path: pathOf(one),
      form: formElements.findIndex((form) => form.contains(one)),
      ...(options && { options }),
    });
  };
  const formOf = (one: Element) => formElements.find((form) => form.contains(one));
  /** What is chosen or written in a row of a form belongs to the form, such as what a member of a group may do. */
  const isOfForm = (one: Element) =>
    one.matches("select, [role=combobox], textarea, input:not([type=checkbox], [type=radio])") &&
    bodyRows.some((row) => row.contains(one) && formOf(one)?.contains(row));
  /**
   * An amount and its unit can have one label, and so can the beginning and the end of a time. What was written on
   * each of them tells them apart, although the browser does not say it when the field has a label.
   */
  const tellingOf = (one: Element) => {
    const label = labelOf(one);
    const own = trim(one.getAttribute("aria-label") ?? "");
    const isAgain = () =>
      candidates.some((it) => it !== one && formOf(it) === formOf(one) && labelOf(it) === label);
    return own && own !== label && isAgain() ? own : label;
  };
  for (const one of candidates) {
    if ((inRow(one) && !isOfForm(one)) || one.closest("thead") || isSearch(one)) continue;
    if (isPalette(one)) continue;
    const group = groupOf(one);
    if (one.matches("[type=radio], [role=radio], button[aria-pressed]")) {
      // A pressed button outside of a form is a filter or a switch of the page.
      if (group && (one.matches("[type=radio], [role=radio]") || one.closest("form")))
        add(group, "choice", nameOf(group));
      continue;
    }
    if (one.matches("button[aria-haspopup=dialog]")) {
      // A button with a label that is not its own words is a field, such as one for a day.
      if ((one as HTMLButtonElement).labels?.length || byIds(one, "aria-labelledby").length > 0)
        add(one, "day", labelOf(one));
      continue;
    }
    if (one.matches("[type=checkbox], [role=checkbox]") && group) {
      const many = group.querySelectorAll(
        "[type=checkbox]:not([aria-hidden=true]), [role=checkbox]",
      );
      if (many.length > 2) {
        add(group, "choices", nameOf(group), [...many].map(labelOf).filter(Boolean).slice(0, 50));
        continue;
      }
    }
    // A chart that says its values one by one is a slider too. It has nothing that a form could send.
    if (
      one.matches("[role=slider], [type=range]") &&
      (!one.matches("input") || one.parentElement?.querySelector("svg, canvas")) &&
      !one.closest("form")
    )
      continue;
    add(one, kindOf(one), tellingOf(one));
  }

  const focused = document.activeElement;
  const fieldAt = (one: Element | null) => {
    const at = one && fields.findIndex(({ path }) => document.querySelector(path)?.contains(one));
    return typeof at === "number" ? fields[at]?.label : undefined;
  };
  const search = all("input, [role=searchbox]", main).find(
    (one) => isSearch(one) && !one.closest("[role=dialog], form:not([role=search]), [cmdk-root]"),
  );
  // Some applications have fields and a button that sends them, and no form around them.
  const dialog = all("[role=dialog], [role=alertdialog], dialog").at(-1);
  /** What can be ticked in it, also when a style draws the tick and hides the box of the browser. */
  const boxesIn = (one: Element) =>
    [
      ...one.querySelectorAll<HTMLElement>(
        "[type=checkbox]:not([role=switch]), [role=checkbox]:not([type=checkbox])",
      ),
    ].filter(
      (it) =>
        !it.closest("[aria-hidden=true], [inert], thead, [role=columnheader]") &&
        (isShown(it) || [...((it as HTMLInputElement).labels ?? [])].some(isShown)),
    );
  // What a press has put into the page is the same as what another interface lays over it. Without a button that
  // sends it, it is only one more part of the form that it stands in.
  const panel = window.__livery?.opened() as HTMLElement | undefined;
  const isWhole =
    panel && all("button", panel).some((one) => isKnown(one) || sends.test(labelOf(one)));
  const opened = dialog ?? (isWhole ? panel : undefined);
  const isOpened = ({ path }: FieldSeen) => opened?.contains(document.querySelector(path)) === true;
  /** Takes the fields without a form as those of this part. */
  const asForm = (one: HTMLElement, has: (field: FieldSeen) => boolean) => {
    formElements.push(one);
    for (const field of fields)
      if (field.form < 0 && has(field)) field.form = formElements.length - 1;
  };
  if (formElements.length === 0 && !search && fields.some((one) => !isOpened(one)))
    asForm(wholePage as HTMLElement, (one) => !isOpened(one));
  // A dialog can ask for a yes, and has no field then.
  if (opened && !opened.querySelector("form") && !opened.closest("form"))
    if (
      dialog ||
      fields.some(isOpened) ||
      // Rows that lead somewhere are a list of the page, and what is ticked there belongs to no form.
      boxesIn(opened).some((one) => inRow(one) && !opened.querySelector("tr a[href], li a[href]"))
    )
      asForm(opened, isOpened);
  /** The heading that stands nearest before a form, such as that of a panel in a page with a title of its own. */
  const headOf = (form: Element, around: ParentNode) => {
    for (let up = form.parentElement; up && around.contains(up); up = up.parentElement) {
      const before = all("h1, h2, h3", up).filter(
        (one) => one.compareDocumentPosition(form) === Node.DOCUMENT_POSITION_FOLLOWING,
      );
      const [first] = before.sort((one, other) => one.tagName.localeCompare(other.tagName));
      if (first) return wordsOf(before.filter((one) => one.tagName === first.tagName).at(-1));
    }
    return "";
  };
  const buttonsIn = (form: HTMLElement) => {
    const isOfAnother = (one: Element) =>
      formElements.some((it) => it !== form && form.contains(it) && it.contains(one));
    return [
      ...form.querySelectorAll<HTMLButtonElement>("button, input[type=submit]"),
      ...(form.id ? document.querySelectorAll<HTMLButtonElement>(`button[form="${form.id}"]`) : []),
    ].filter((one) => isShown(one) && !isOfAnother(one) && !isChoice(one));
  };
  const forms = formElements.map((form): FormSeen => {
    const over = form.closest("[role=dialog], [role=alertdialog], dialog");
    const inForm = buttonsIn(form);
    // A form can have a button that sends it with a script of its own, and none that the browser knows as such.
    const own = form.matches("form") ? inForm.filter((one) => one.type === "submit") : [];
    const isOnly = form.matches("form") && own.length === 0 && formElements.length === 1;
    // It can also stand below the form, where a style has a place for what is done on a page.
    const beside = (isOnly ? all("button", over ?? document) : []).filter(
      (one) =>
        !inForm.includes(one as HTMLButtonElement) && !isChoice(one) && !one.closest("nav, form"),
    );
    const saysSo = (all: HTMLElement[]) =>
      all.filter((one) => (form.matches("form") ? keeps : sends).test(labelOf(one)));
    const submit =
      own.length > 0
        ? (own.filter(isKnown).at(-1) ?? own.at(-1))
        : (saysSo([...beside, ...inForm])
            .filter(isKnown)
            .at(-1) ??
          inForm.filter(isKnown).at(-1) ??
          saysSo(inForm).at(-1) ??
          saysSo(beside).at(-1));
    const around = over ?? form.closest("section, main") ?? document;
    // Some styles put into the page what others lay over it.
    const named = over ?? form.parentElement?.closest("[role=group]");
    return {
      title:
        (named && nameOf(named)) ||
        wordsOf(form.querySelector("h1")) ||
        (form.matches("form") && nameOf(form)) ||
        (form === opened && wordsOf(form.querySelector("h2, h3, legend"))) ||
        headOf(form, around) ||
        wordsOf(around.querySelector("h1")) ||
        wordsOf(form.querySelector("h2, h3, legend")) ||
        wordsOf(around.querySelector("h2")) ||
        document.title,
      path: pathOf(form),
      submit: submit ? { name: labelOf(submit), path: pathOf(submit) } : null,
      focus: fieldAt(form.contains(focused) ? focused : null) ?? "",
      over: Boolean(over),
    };
  });
  /** The smallest part of a form around a button that has most of the fields of a known form, without its own button. */
  const partOf = (button: Element, form: HTMLElement, own: FieldSeen[], sent: Element | null) => {
    const has = (part: Element) =>
      own.filter(({ path }) => part.contains(document.querySelector(path)));
    for (let up = button.parentElement; up && up !== form; up = up.parentElement) {
      if (sent && up.contains(sent)) return undefined;
      const labels = has(up).map((one) => one.label);
      const isSame = (one: KnownForm) =>
        one.button === labelOf(button) &&
        one.labels.filter((it) => labels.includes(it)).length * 2 > one.labels.length;
      if (known.some(isSame)) return { path: pathOf(up), fields: has(up) };
    }
    return undefined;
  };
  for (const [at, form] of formElements.entries()) {
    const whole = forms[at];
    if (!whole?.submit) continue;
    const sent = document.querySelector(whole.submit.path);
    const own = fields.filter((one) => one.form === at);
    for (const button of buttonsIn(form)) {
      const part = button !== sent && isKnown(button) && partOf(button, form, own, sent);
      if (!part) continue;
      fields.push(...part.fields.map((one) => ({ ...one, form: forms.length })));
      const submit = { name: labelOf(button), path: pathOf(button) };
      forms.push({ ...whole, path: part.path, submit });
    }
  }

  // ---------------------------------------------------------------- what can be ticked in a form

  const isOn = (one: Element) =>
    one.matches(":checked, [aria-checked=true], [aria-checked=mixed], [aria-selected=true]");
  const isOff = (one: Element) =>
    one.matches(":disabled, [aria-disabled=true], [data-disabled]") ||
    Boolean(one.closest("fieldset:disabled"));
  const isEverything = (name: string) =>
    /^((select|tick|take|choose|check|mark) )?(all|everything|every)\b|^全/i.test(name);
  const aTable = "table, [role=table], [role=grid], [role=treegrid]";
  /** The boxes of each list, by what is around them. A box alone is a field and no list. */
  const boxLists = (form: HTMLElement) => {
    const boxes = boxesIn(form).filter((one) => formOf(one) === form);
    // A field to search in a list belongs to the list.
    const others = candidates.filter(
      (one) => form.contains(one) && !boxes.includes(one) && !isSearch(one),
    );
    const found = new Map<Element, HTMLElement[]>();
    const isBefore = (one: Element, other: Element) =>
      Boolean(one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
    const heads = [...form.querySelectorAll("legend, h1, h2, h3, h4, h5, h6")].filter(
      (one) => isShown(one) && !one.closest("li, tr, label"),
    );
    /** A heading after some of the boxes begins another list. */
    const hasTwo = (one: Element) =>
      heads.some(
        (head) =>
          one.contains(head) && boxes.some((box) => one.contains(box) && isBefore(box, head)),
      );
    /** The last one of those that have nothing around them but the form, and the first of its list. */
    let loose: { first: Element; last: Element } | undefined;
    for (const box of boxes) {
      const table = box.closest(aTable);
      let around: Element = table && form.contains(table) && table !== form ? table : box;
      let isNamed = around !== box;
      for (let up = around.parentElement; up && up !== form; up = up.parentElement) {
        if (others.some((one) => up?.contains(one)) || hasTwo(up)) break;
        if (isNamed && around.matches(aTable)) break;
        const many = boxes.filter((one) => up?.contains(one)).length;
        // Two groups with a name each are two lists, whatever is around both of them.
        const isGroup = Boolean(nameOf(up));
        if (many > 1 && (isGroup || !isNamed)) [around, isNamed] = [up, isGroup];
      }
      if (around === box) {
        // They stand right in the form. One after the other they are a list, until another field comes between them.
        const { first, last } = loose ?? {};
        const isNext =
          last && ![...others, ...heads].some((one) => isBefore(last, one) && isBefore(one, box));
        while (around.parentElement && around.parentElement !== form)
          if ([...others, ...heads].some((one) => around.parentElement?.contains(one))) break;
          else around = around.parentElement;
        if (isNext && first) around = first;
        loose = { first: around, last: box };
      }
      found.set(around, [...(found.get(around) ?? []), box]);
    }
    return { found, others };
  };
  /** What is written over a list. The number of what is ticked in it often stands behind that. */
  const overList = (list: Element, form: Element, others: Element[]) => {
    const without = (words: string) => words.replace(/[\s:：]*[(（]\s*\d+\s*[)）]$/, "");
    // A longer text explains the list and is not its name.
    const said = (one: Element | null | undefined) => {
      const words = without(wordsOf(one));
      return words.length > 60 ? "" : words;
    };
    for (let up: Element | null = list; up && up !== form; up = up.parentElement) {
      if (up !== list && others.some((one) => up?.contains(one))) break;
      const head = [...up.querySelectorAll("caption, legend, h1, h2, h3, h4, h5, h6")].find(
        (one) => isShown(one) && !one.closest("li, tr, label"),
      );
      const before = up.previousElementSibling;
      const isWords =
        before &&
        isShown(before) &&
        !before.matches("button, a, :has(button, a)") &&
        !candidates.some((one) => before.contains(one));
      const name = without(nameOf(up)) || said(head) || (isWords && said(before));
      if (name) return name;
    }
    return "";
  };
  const ticked: ListSeen[] = [];
  const asFields = fields.map(({ path }) => document.querySelector(path));
  for (const [at, form] of formElements.entries()) {
    const { found, others } = boxLists(form);
    // On a page without a form, rows that lead somewhere are a list of the page.
    const isOfPage = (one: Element) => form === wholePage && one.querySelector("a[href]") !== null;
    const addList = (one: Element, all: HTMLElement[], own: string, isApart: boolean) => {
      const entries = all.slice(0, 200).map((it) => ({
        name: labelOf(it),
        path: pathOf(it),
        isOn: isOn(it),
        isOff: isOff(it),
      }));
      const names = entries.map((it) => it.name).filter(Boolean);
      const name =
        own ||
        names.slice(0, 2).join(", ") + (names.length > 2 ? ` and ${names.length - 2} more` : "");
      entries.sort((it, other) => Number(isEverything(it.name)) - Number(isEverything(other.name)));
      ticked.push({ name, form: at, isApart, path: pathOf(one), entries });
    };
    for (const [one, all] of found) {
      const isTable = one.matches(aTable);
      if (isOfPage(one) || (all.length < 2 && !isTable)) continue;
      const isApart = all.every((it) => !asFields.some((one) => one?.contains(it)));
      addList(one, all, overList(one, form, others), isApart);
    }
    for (const one of all("[role=listbox][aria-multiselectable=true], select[multiple]", form)) {
      // The list that a field opens belongs to that field.
      const isOfField =
        one.id && document.querySelector(`[role=combobox][aria-controls="${one.id}"]`);
      if (formOf(one) !== form || isOfField) continue;
      const isSelect = one.matches("select");
      const name = isSelect ? labelOf(one) : nameOf(one) || overList(one, form, others);
      addList(
        one,
        [...one.querySelectorAll<HTMLElement>("option, [role=option]")],
        name,
        !isSelect,
      );
    }
  }
  for (const [at, whole] of forms.entries()) {
    if (at < formElements.length) continue;
    const part = document.querySelector(whole.path);
    const own = ticked.filter((one) => part?.contains(document.querySelector(one.path)));
    ticked.push(...own.map((one) => ({ ...one, form: at })));
  }

  // ---------------------------------------------------------------- counts

  const counts: CountSeen[] = [];
  /** A number that rolls to the next one keeps its digits to itself, and says the number to a screen reader. */
  const valueIn = (one: Element) =>
    [...one.querySelectorAll("*")]
      .filter((it) => it.shadowRoot)
      .map(
        (it) =>
          it.getAttribute("aria-label") ??
          (it as unknown as { _internals?: ElementInternals })._internals?.ariaLabel ??
          "",
      )
      .find((words) => /^\d+$/.test(words.trim()));
  /** The word and the number, in whatever order they stand. */
  const countIn = (one: Element): { label?: string; value?: string } => {
    const texts = [...one.querySelectorAll("*"), one]
      .flatMap((it) => [...it.childNodes])
      .filter((it) => it.nodeType === Node.TEXT_NODE)
      .map((it) => trim(it.nodeValue));
    // The number in "web-1" belongs to the name.
    if (texts.some((it) => /[^\s\d(（:：·]\d+$/.test(it))) return {};
    const said = wordsOf(one);
    // A link with nothing but a number has its word before it.
    if (/^\d{1,6}$/.test(said)) {
      let word = one.closest("dd")?.previousElementSibling;
      while (word?.matches("dd")) word = word.previousElementSibling;
      return word?.matches("dt") ? { label: wordsOf(word), value: said } : {};
    }
    // First the number, in an element of its own. "24 hours" in one text is a period.
    const first = one.matches("button, [role=tab], [role=option]")
      ? /^(\d{1,6}) ([^\d]*\p{L}[^\d]*)$/u.exec(said)
      : null;
    if (first && [...one.querySelectorAll("*")].some((it) => trim(it.textContent) === first[1]))
      return { label: trim(first[2]), value: first[1] };
    const words = /\d[)）]?$/.test(said) ? said : `${said} ${valueIn(one) ?? ""}`;
    const [, label, value] =
      /^([^\d]*\p{L}[^\d]*?)[\s:：·(（]*(\d{1,6})\s*[)）]?$/u.exec(trim(words)) ?? [];
    return { label, value };
  };
  for (const one of all(
    "a[href], button, [role=tab], [role=option], h2, h3, h4, th[scope=rowgroup], [role=rowheader], summary, dt",
  )) {
    if (isUnder(one)) continue;
    // A number in a row or in a ranking belongs to a record.
    if ((one.closest("li, td") && inRow(one)) || one.closest(":is(main, [role=main]) :is(ol, li)"))
      continue;
    if (one.closest("table") && !one.matches("th, button")) continue;
    const { label, value } = countIn(one);
    if (!label || !value || label.length > 40) continue;
    // What ends in an arrow or in a dash is a change or a name.
    if (/[^\p{L}\p{M})\]）」]$/u.test(label)) continue;
    if (!counts.some((it) => it.label === label)) counts.push({ label, value: Number(value) });
  }

  // ---------------------------------------------------------------- what people can do

  const can = new Set<string>();
  const isPlainButton = (one: Element) =>
    one.matches("button, [role=button]") &&
    !one.matches("[role=checkbox], [role=switch], [aria-expanded]:not([aria-haspopup=menu])") &&
    !one.closest("th, [role=columnheader], [role=rowheader]") &&
    !one.querySelector("a[href]");
  const having = (selector: string, test: (one: Element) => boolean = () => true) =>
    bodyRows.filter((row) => all(selector, row).some(test)).length;
  if (search) can.add("list.search");
  if (sorts.length > 0) can.add("list.sort");
  if (having("[role=checkbox], input[type=checkbox]") > 1) can.add("list.tick");
  if (groups.length > 1) can.add("list.group");
  if (having("button, [role=button]", isPlainButton) > 0)
    can.add(location.pathname === "/" ? "overview.act" : "list.row-act");
  if (having("[aria-expanded]:not([aria-haspopup]), summary") > 0) can.add("list.unfold");
  const nav = [...document.querySelectorAll("nav, aside, header")].filter(
    (one) => !modal && !main.contains(one),
  );
  if (
    nav.some(
      (one) => all("[aria-expanded]:not([aria-haspopup]):not([role=combobox])", one).length > 0,
    )
  )
    can.add("frame.fold");
  if (
    all("a[href], button", main).some((one) => /^(next|previous)\b|^[上下]一/i.test(labelOf(one)))
  )
    can.add("object.next");
  // A menu lies beside the page in some interfaces, and its entries need not be buttons.
  if (
    all("button, [role=menuitem]").some(
      (one) =>
        /^copy\b|^复制/i.test(labelOf(one)) && !isUnder(one) && !nav.some((it) => it.contains(one)),
    )
  )
    can.add("object.copy");
  /** Records of the same kind that can be seen while one is open. One that lies under it cannot. */
  const parentOf = (path: string) => path.replace(/\/[^/]*$/, "");
  const beside = all("a[href]").filter((one) => {
    const to = new URL((one as HTMLAnchorElement).href).pathname;
    if (to === location.pathname || parentOf(to) !== parentOf(location.pathname)) return false;
    const { left, top, width, height } = one.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return hit !== null && (one.contains(hit) || hit.contains(one));
  });
  if (beside.length > 2 && !document.querySelector("form, [role=dialog]")) can.add("list.beside");

  return {
    links,
    fields,
    forms,
    lists: ticked,
    counts,
    rows,
    sorts,
    values,
    search: search ? pathOf(search) : "",
    can: [...can].sort(),
  };
}

/**
 * What people can do, on the page of a record or on another one. The page itself does not know which it is, because
 * an application can stand below a base: beside a list there are other pages in the menu, and not other records.
 */
export function canOn(can: string[], isObject: boolean): string[] {
  const ofRecords = ["list.beside", "object.next"];
  return can
    .filter((one) => isObject || !ofRecords.includes(one))
    .map((one) => (isObject && one === "list.sort" ? "object.parts-sort" : one))
    .sort();
}

export interface Read {
  /** Every piece of text that can be seen. */
  words: string[];
  /**
   * What can be seen and is no text: signs, pictures, charts and the colours of things. A text for those who listen
   * is here too, because it often says what such a sign or a chart shows.
   */
  looks: string[];
  /** Where each of these stands: the elements around it, by their numbers. */
  wordsAt: string[];
  looksAt: string[];
}

/**
 * What can be read and seen on a page, piece by piece. A comparison of two takes the pieces as a set. `isWhole` is
 * with the page that lies under an open dialog.
 */
export function readPage(isWhole: boolean): Read {
  const words: string[] = [];
  const looks: string[] = [];
  const wordsAt: string[] = [];
  const looksAt: string[] = [];
  const places = new Map<Element, string>([[document.body, ""]]);
  const placeOf = (one: Element): string => {
    const known = places.get(one);
    if (known !== undefined) return known;
    const { parentElement } = one;
    if (!parentElement) return "";
    const around = placeOf(parentElement);
    [...parentElement.children].forEach((it, at) => {
      places.set(it, `${around}/${at}`);
    });
    return places.get(one) ?? "";
  };
  const add = (one: Element, kind: "words" | "looks", piece: string) => {
    if (!piece) return;
    (kind === "words" ? words : looks).push(piece);
    (kind === "words" ? wordsAt : looksAt).push(placeOf(one));
  };
  const isSmall = (one: Element) => {
    const { width, height } = one.getBoundingClientRect();
    return width <= 2 || height <= 2;
  };
  // What lies under an open dialog is still drawn, and it belongs to another page.
  const under = [...document.querySelectorAll("[aria-hidden=true], [inert]")].filter((one) =>
    one.matches("main, :has(main)"),
  );
  const modal = [...document.querySelectorAll("dialog:modal")].at(-1);
  const isUnder = (one: Element) =>
    under.some((it) => it.contains(one)) ||
    (modal !== undefined && !modal.contains(one) && !one.contains(modal));
  /** Texts for those who listen stand in something that is too small to be seen. */
  let clipped: Element | undefined;
  const textsOf = (one: Element) =>
    [...one.childNodes]
      .filter((it) => it.nodeType === Node.TEXT_NODE)
      .map((it) => (it.nodeValue ?? "").replace(/\s+/g, " ").trim())
      .filter(Boolean);
  const hear = (one: Element) => {
    for (const text of textsOf(one)) add(one, "looks", `heard ${text}`);
  };
  for (const one of document.querySelectorAll<HTMLElement>("body *")) {
    if (!isWhole && isUnder(one)) continue;
    if (
      one.matches("script, style, noscript, svg *, option") ||
      one.closest("nextjs-portal, vite-error-overlay")
    )
      continue;
    if (!one.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    if (clipped?.contains(one)) {
      hear(one);
      continue;
    }
    if (one.matches("[type=checkbox], [type=radio]"))
      add(one, "looks", (one as HTMLInputElement).checked ? "ticked" : "not ticked");
    const { backgroundColor, color, clip, clipPath, overflow } = getComputedStyle(one);
    // The older way to clip gives the four sides. A table is as large as its cells whatever width it is given.
    const [top = 0, right = 0, bottom = 0, left = 0] = (clip.match(/-?[\d.]+(?=px)/g) ?? []).map(
      Number,
    );
    const isClipped =
      /inset\((50|100)%/.test(clipPath) ||
      (/^rect\((\S+px,? ?){4}\)$/.test(clip) && (right - left <= 2 || bottom - top <= 2));
    if (isClipped || (isSmall(one) && overflow !== "visible")) clipped = one;
    if (isClipped || isSmall(one)) {
      hear(one);
      continue;
    }
    let own = false;
    for (const text of textsOf(one)) {
      own = true;
      add(one, "words", text);
    }
    if (one.matches("input, textarea, select")) {
      const field = one as HTMLInputElement;
      const value = one instanceof HTMLSelectElement ? one.selectedOptions[0]?.text : field.value;
      if (value && !/^(checkbox|radio|file|password)$/.test(field.type)) add(one, "words", value);
    }
    if (one.shadowRoot) {
      const said =
        one.getAttribute("aria-label") ??
        (one as unknown as { _internals?: ElementInternals })._internals?.ariaLabel;
      if (said) add(one, "words", said);
    }
    if (one instanceof SVGElement) {
      const drawn = one.innerHTML.replace(/\s(id|aria-[\w-]+)="[^"]*"/g, "");
      add(one, "looks", `svg ${color} ${drawn}`);
      for (const text of one.querySelectorAll("text"))
        add(one, "words", (text.textContent ?? "").trim());
      continue;
    }
    if (one instanceof HTMLImageElement) add(one, "looks", `img ${one.currentSrc}`);
    const kinds = ["data-tone", "data-kind", "data-state", "data-hue"].map((it) =>
      one.getAttribute(it),
    );
    const isMark = !own && one.children.length === 0;
    add(
      one,
      "looks",
      `${one.className} ${kinds.join(" ")} ${backgroundColor} ${color}${isMark ? ` ${one.getAttribute("style") ?? ""}` : ""}`,
    );
  }
  return { words, looks, wordsAt, looksAt };
}
