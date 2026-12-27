# Vocabulary

These names mean the same in every style. An agent finds the part it needs by its name, and finds the part that takes its place in another style by the same name. `style.json` says which file of the style holds each of them.

A style may name its files, its classes and its custom properties as it likes.

## Recipes

| Name | What it is |
| --- | --- |
| `frame` | What stays around every page: the navigation, the search, the account |
| `overview` | The first page: how things are going and what needs somebody |
| `list` | Many objects of one kind, to be found, compared and acted on |
| `object` | One object: what it is, how it stands, what happened to it |
| `single` | A page about the only thing of its kind, such as the weather |
| `form` | What is filled in to add or change an object |
| `settings` | Choices that stay, saved together |
| `sign-in` | The door of the application |
| `public` | A page for people who do not use the application |
| `empty` | Nothing is there yet |
| `no-match` | A search or a filter leaves nothing |
| `loading` | The content is on its way |
| `error` | The content could not be loaded |

## Components

### What is pressed

| Name | What it is |
| --- | --- |
| `link` | Goes to another address |
| `button` | Does something. Its kinds are main, plain, quiet and danger |
| `icon-button` | A button with an icon and no visible word. It has a name and shows it when it is pointed at |
| `menu` | A list of actions that a button opens |
| `segmented-control` | One of a few views or values, all of them in sight |
| `tabs` | Parts of one page that take turns in one place |
| `back-link` | From an object to its list |
| `turn` | From an object to the next one of its list, and to the one before |
| `copy` | Copies a code or an address |
| `command-palette` | Reaches every page, object and command by typing |

### What is filled in

| Name | What it is |
| --- | --- |
| `field` | A control with its name, its help and what is wrong with it |
| `text-field` | One line of text |
| `text-area` | Several lines of text |
| `number-field` | A number with its unit |
| `password-field` | A secret that can be shown |
| `code-field` | A short code from a message, one place for each digit |
| `date-field` | A day |
| `file-field` | Files, chosen or dropped |
| `search` | Text that narrows what is on the page |
| `select` | One of up to about fifteen values |
| `combobox` | One of many values, found by typing |
| `checkbox` | Yes or no, sent with a form, or a row that is ticked |
| `radio-group` | One of a few, each with room for an explanation |
| `switch` | On or off |
| `slider` | A value on a scale, where the place on it matters more than the exact number |

### What is read

| Name | What it is |
| --- | --- |
| `table` | Records in rows, with the same facts in columns |
| `bulk-bar` | What can be done with the ticked rows |
| `pagination` | Goes through a list that is sent in parts |
| `mark` | A small picture that says of what kind a thing is |
| `person` | A person or a program, by a picture and a name |
| `people` | Several persons in little room |
| `state` | How a thing stands: well, needs care, wrong, under way, or none of these |
| `tag` | A word that a person gave to a thing |
| `counts` | How many things are in each state |
| `figures` | Numbers of one object, side by side |
| `meter` | An amount out of a whole, with its limit |
| `progress` | How far something has come |
| `line-chart` | A value over time |
| `bar-chart` | Amounts for each stretch of time |
| `facts` | Names and values of one object |
| `timeline` | What happened, in order |
| `steps` | The way of one thing from its first step to its last: what is done, where it stands, what is to come |

### What holds and what comes over

| Name | What it is |
| --- | --- |
| `panel` | A part of a page about one question |
| `disclosure` | A part that is closed until it is asked for |
| `popover` | A small surface that a button opens beside itself |
| `tooltip` | The name of something that has no visible word |
| `dialog` | A surface over the page that has to be answered or closed |
| `confirm` | The question before something is lost |
| `toast` | Says that something was done, and leaves |
| `callout` | Something to know about the page it stands on |
| `empty-state` | Says that nothing is here, and why |
| `skeleton` | The shape of what is on its way |
| `kbd` | A key |

## States

| Name | It says | Examples |
| --- | --- | --- |
| `success` | It is well | running, enough, open |
| `warning` | It needs care soon | slow, low, due today |
| `danger` | It is wrong now | stopped, failed, late, none left |
| `info` | It is under way | sending, in the air |
| `neutral` | None of these holds | paused, planned, done |

A state is always said in a word as well. Its colour alone never says it.

## Values

| Name | Its job |
| --- | --- |
| `ground` | Behind everything |
| `page` | The surface that is read |
| `raised` | A surface that lies over the page |
| `on-raised` | What is read on it, in a style whose raised surfaces have an ink of their own |
| `text` | What is read first |
| `text-with` | What goes with it |
| `text-naming` | Names of fields, columns and numbers |
| `text-waiting` | What waits to be used, such as a placeholder |
| `line` | Between parts |
| `line-between-rows` | Between things of one kind |
| `line-strong` | An edge that has to be seen |
| `field-edge` | Around a field |
| `hover` | Under the pointer |
| `well` | A surface set into the page |
| `action` | The main action |
| `on-action` | The words on it |
| `link` | A link in a text |
| `chosen` | What is chosen |
| `on-chosen` | The words on it |
| `focus` | The ring around what has the focus |
| `success` | The words of this state |
| `warning` | The words of this state |
| `danger` | The words of this state |
| `info` | The words of this state |
| `success-mark` | The sign of this state |
| `warning-mark` | The sign of this state |
| `danger-mark` | The sign of this state |
| `info-mark` | The sign of this state |
| `neutral-mark` | The sign of this state |
| `on-mark` | The words on the sign of a state, in a style whose sign is a surface with the word on it |
| `data-1` | The first line of a chart |
| `data-2` | The second |
| `data-3` | The third |
| `data-4` | The fourth |
| `data-5` | The fifth |
| `data-6` | The sixth |
| `font-text` | What is read |
| `font-code` | What is read letter by letter |
| `size-note` | The smallest text |
| `size-body` | Most of the text |
| `size-title` | The title of a page |
| `radius-control` | Corners of what is pressed and filled in |
| `radius-surface` | Corners of parts of a page |
| `radius-floating` | Corners of what lies over the page |
| `height-control` | A button |
| `height-field` | A field in a form |
| `height-row` | A row of a list |
| `shadow-floating` | Under a menu |
| `shadow-dialog` | Under a dialog |
| `time-answer` | Until something answers a press |
| `time-open` | Until something has opened |
| `time-move` | Until something is in its new place |
| `ease` | The curve of most movements |
