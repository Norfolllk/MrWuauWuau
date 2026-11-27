# Husky

Los hooks viven en `.husky/` y deben activarse con `npx husky install`.

- `pre-commit` -> `npm run check`
- `pre-push`   -> `npm test`
- `commit-msg` -> valida prefijo convencional (feat, fix, docs, chore, refactor, test)
