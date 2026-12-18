# Versioning

Read this before writing a `CHANGELOG.md` entry, making a breaking change, deprecating something, bumping a version, applying the support policy, or deciding whether a platform feature may be used.

## Changelog

Every breaking change is recorded in `CHANGELOG.md` with the `- **Breaking: ...**` bullet prefix (see `agents/docs.md`) and named in the release's intro paragraph. A version containing `alpha`, `beta` or `rc` publishes to npm under the `next` tag instead of `latest`.

Only documented usage is public API. Dropping styling or behaviour for a pattern no doc page, template or example ever showed is not a breaking change and needs no changelog bullet.

The plugin's entry in `.claude-plugin/marketplace.json` carries the package version. `npm run build` syncs it from `package.json` (`npm run plugin-version:sync`), and `tests/plugin-manifest.test.js` fails when it is stale.

## Deprecations

A deprecation, used instead of a removal so a minor stays compatible, records the planned removal in three places: the doc sentence ("deprecated and will be removed in the next major version"), a `- **Deprecated: ...**` changelog bullet, and a code comment at the branch that still accepts the old value (`Deprecated in X.Y.Z: ... Remove this branch in the next major version.`, see `resolveColor` in `src/common/chart.js`).

## Support policy

The current major receives everything. The major before it receives guaranteed security fixes, and bug-fix backports only where the change is small enough to be worth it. It stays supported for as long as it remains the previous major, and for at least 12 months after its successor was released. Anything older receives nothing. The policy is published in `SECURITY.md` and `docs/versioning-and-support.md`, and those two plus `CONTRIBUTING.md` must agree.

## Browser support

As of November 2026, `:has()` is widely available and the library relies on it, while the Popover API becomes widely available only in mid 2027 and is not used. Tailwind CSS v4's core needs Chrome 111, Safari 16.4 and Firefox 128, and Firefox 128 stays the practical Firefox minimum until it passes the 2.5-year mark in January 2027. Use only what the standard guarantees, so other engines implementing it work too.
