# Code quality

ESLint limits the size and the complexity of the code, and checks the accessibility of the templates:

| Rule                                        | Limit                                       |
| ------------------------------------------- | ------------------------------------------- |
| `complexity`                                | 15 paths in a function                      |
| `max-lines-per-function`                    | 80 lines, without blank lines and comments  |
| `max-lines`                                 | 500 lines, without blank lines and comments |
| `prefer-on-push-component-change-detection` | no component with the `Eager` strategy      |
| accessibility rules of `angular-eslint`     | all enabled                                 |

The tests, stories and fixtures are only checked for the last two.

## Existing violations

The code which already broke these rules is listed in `eslint-suppressions.json`. This file is a list of what remains to be done, not a place to hide new problems: **do not add anything to it**. When ESLint reports a violation in a file listed there, it shows all the ones of this file, including the older ones.

When you fix an existing violation, ESLint fails with this message:

> There are suppressions left that do not occur anymore.

Remove them from the list and commit the result:

```shell
npx nx lint feature-search --prune-suppressions   # one project
npm run lint:prune                                # all of them
```

If two branches change this file and conflict, keep both changes and run `npm run lint:prune`.
