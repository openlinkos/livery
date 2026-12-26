/**
 * What to write instead. It stands in the message of the compiler: Type 'string' is not assignable
 * to type 'Write<"onPress">'.
 */
export interface Write<Instead extends string> {
  readonly instead: Instead;
}

/**
 * Props that people and models bring along from other libraries. No component has them unless its
 * definition says so. They are here so that the error says what to write.
 */
export interface Habits {
  /** @deprecated */
  readonly className?: Write<"nothing: the style decides the look, Stack, Inline and Grid the distances">;
  /** @deprecated */
  readonly style?: Write<"nothing: the style decides the look, Stack, Inline and Grid the distances">;
  /** @deprecated */
  readonly size?: Write<"nothing: the style has one size, and `density` of LiveryProvider changes all">;
  /** @deprecated */
  readonly variant?: Write<"`emphasis` for how loud it is, `intent` for what it does">;
  /** @deprecated */
  readonly color?: Write<"`intent` for what it does, or `status` for how it is">;
  /** @deprecated */
  readonly loading?: Write<"`busy`">;
  /** @deprecated */
  readonly isLoading?: Write<"`busy`">;
  /** @deprecated */
  readonly isDisabled?: Write<"`disabled`">;
  /** @deprecated */
  readonly checked?: Write<"`value`">;
  /** @deprecated */
  readonly defaultChecked?: Write<"`defaultValue`">;
  /** @deprecated */
  readonly isOpen?: Write<"`open`">;
  /** @deprecated */
  readonly options?: Write<"`items`, each with an `id` and a `label`">;
  /** @deprecated */
  readonly data?: Write<"`rows` of a Table, `series` of a chart, or `items`">;
  /** @deprecated */
  readonly onClick?: Write<"`onPress`">;
  /** @deprecated */
  readonly onChange?: Write<"`onValueChange`, which gets the value and not the event">;
  /** @deprecated */
  readonly onCheckedChange?: Write<"`onValueChange`">;
  /** @deprecated */
  readonly onSelect?: Write<"`onPress` of an entry, or `onValueChange`">;
  /** @deprecated */
  readonly onClose?: Write<"`onOpenChange`">;
  /** @deprecated */
  readonly onDismiss?: Write<"`onRemove`, or `onOpenChange`">;
  /** @deprecated */
  readonly type?: Write<"`submit`, on the button that sends the form">;
  /** @deprecated */
  readonly to?: Write<"`href`">;
  /** @deprecated */
  readonly asChild?: Write<"`href` for a link, or give the button to `trigger` of what it opens">;
  /** @deprecated */
  readonly as?: Write<"`href` for a link, or give the button to `trigger` of what it opens">;
  /** @deprecated */
  readonly render?: Write<"`href` for a link, or give the button to `trigger` of what it opens">;
  /** @deprecated */
  readonly startIcon?: Write<"`icon`">;
  /** @deprecated */
  readonly leftIcon?: Write<"`icon`">;
  /** @deprecated */
  readonly rightIcon?: Write<"`icon`, which stands before the words">;
  /** @deprecated */
  readonly endIcon?: Write<"`icon`, which stands before the words">;
  /** @deprecated */
  readonly suffix?: Write<"`unit`">;
  /** @deprecated */
  readonly prefix?: Write<"`unit`, or `help` of the Field around it">;
  /** @deprecated */
  readonly helperText?: Write<"`help` of the Field around it">;
  /** @deprecated */
  readonly autoFocus?: Write<"nothing: a Dialog gives the focus to its first field">;
  /** @deprecated */
  readonly tabIndex?: Write<"nothing: the component knows how the keyboard reaches it">;
  /** @deprecated */
  readonly fullWidth?: Write<"nothing: what it stands in decides how wide it is">;
  /** @deprecated */
  readonly tooltip?: Write<"a Tooltip around it, or the `label` of an IconButton">;
  /** @deprecated */
  readonly title?: Write<"a Tooltip around it, or the `label` of an IconButton">;
  /** @deprecated */
  readonly id?: Write<"nothing: a Field connects its label, and tests find things by role and name">;
  /** @deprecated */
  readonly role?: Write<"another component: each has the role of what it is">;
  /** @deprecated */
  readonly children?: Write<"its words in a prop, such as `label`: it has no content">;
  // TypeScript lets any attribute with a hyphen pass in JSX, where it would silently do nothing. So
  // the usual ones have to be named. A pattern such as `data-${string}` does not catch them.
  /** @deprecated */
  readonly "aria-label"?: Write<"`label`, or a Field around it: the words that are seen are the name">;
  /** @deprecated */
  readonly "aria-labelledby"?: Write<"`label`, or a Field around it">;
  /** @deprecated */
  readonly "aria-describedby"?: Write<"`help` of the Field around it, or `description`">;
  /** @deprecated */
  readonly "aria-hidden"?: Write<"nothing: the component hides what is only there to be seen">;
  /** @deprecated */
  readonly "data-testid"?: Write<"nothing: tests find things by role and name, as people do">;
  /** @deprecated */
  readonly "data-test-id"?: Write<"nothing: tests find things by role and name, as people do">;
  /** @deprecated */
  readonly "data-test"?: Write<"nothing: tests find things by role and name, as people do">;
  /** @deprecated */
  readonly "data-cy"?: Write<"nothing: tests find things by role and name, as people do">;
  /** @deprecated */
  readonly "data-qa"?: Write<"nothing: tests find things by role and name, as people do">;
}
