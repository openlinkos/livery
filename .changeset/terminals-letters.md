---
"@openlinkos/livery": patch
---

A recording in a `Terminal` of certain widths stayed empty: its letters went from one size to another and back in every frame, and were never drawn. They now have the size that fits, whatever is drawn at the moment.

On a Mac, letters in a `Terminal` that had not been on its first picture were bolder than the others. All of them are now drawn as the page asks for it.
