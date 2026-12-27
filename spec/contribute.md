# Contribute a style

1. **Begin with people and their work.** Write "Who it is for" and "Principles" of the rationale first. Then answer the eighteen questions of [How styles differ](difference.md) and compare the answers with every official style. When they are too close, begin again from another first task.
2. **Draw the pages without colour**: frame, list, object and form. Everything else follows from them.
3. **Create `styles/<name>/`** with the files that [What a style is](style.md) names. The name is one plain word that is not the name of a product.
4. **Write values, components and recipes together with the example.** Compose the example application in `styles/<name>/example/` from your recipes. Its content comes from `example/` at the root of the repository, which every style shares and no style changes. Show every component under `/parts` and alone under `/parts/<name>`, as [What a style is](style.md#the-example) says. Read [What people can do](capabilities.md) before you compose the first list, because the style needs a place for every required line. Write the entries of `capabilities` in `style.json`, and `example/driver.ts` for the tests.
5. **Add one line to `preview/src/styles.ts`**, and look at your style with `pnpm dev`.
6. **Take pictures** with `pnpm pictures --style <name>` and look at every one of them, at both widths, in light and dark. `pnpm pair <name> <other> --out <folder>` shows your style beside another one, as [How styles differ](difference.md#three-tests) asks.
7. **Write `RULES.md`** last, from the mistakes that you made and corrected on the way.
8. **Go through [Checks](checks.md)** and write the results into `AUDIT.md`. `pnpm test` runs what a script can judge, and `pnpm press` presses everything in the examples, which takes some minutes.

Fonts and other work of other people need a licence that allows them to be passed on, and `LICENSES.md` names it. Send the change as a pull request with four pictures: a list and an object, in light and in dark.
