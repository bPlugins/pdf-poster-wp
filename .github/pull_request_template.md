## What this changes

<!-- One or two lines: what changed and why. Link the issue, or the wp.org review email it answers. -->

## WordPress.org checks

The "WordPress.org checks" workflow runs on this pull request. A green run means no rule that a script can check found a problem. It does not mean the plugin meets every guideline: a person still has to read the diff for the items below. `G5` means guideline 5 of the [detailed plugin guidelines](https://developer.wordpress.org/plugins/wordpress-org/detailed-plugin-guidelines/).

- [ ] The workflow is green: build, rules, Plugin Check and clean install on every PHP version
- [ ] Every warning in the run has been read. Each one is fixed, or is a false positive with the reason in a `wporg-ci-ignore` comment
- [ ] If this fixes an issue from a wp.org review, it adds a `guard` line to `.github/wporg-extra.sh`

## Read the diff for

Tick each item, or write N/A after it when the diff doesn't touch that area.

- [ ] **Security:** each new AJAX action, REST route, form or admin page checks a capability and a nonce. One user can't read or change another user's data. The plugin never fetches a URL taken from a request.
- [ ] **Licences (G1, G2):** every new bundled library, font, icon or image has a GPL-compatible licence. The readme's third-party list names it with its exact version.
- [ ] **Removed code (G2):** code the review team asked us to remove has not come back. No remote flag or hidden option turns it back on.
- [ ] **No trialware (G5):** free code sets no artificial limits on counts, date ranges or sources. The free plugin collects no data that only Pro can show.
- [ ] **Upsells (G5, G9):** the Pro feature list names only Pro features. No wording suggests users must pay for a feature the free plugin already includes.
- [ ] **External services (G6):** each new remote call has a `**Service:**` entry in the readme that matches the code. The entry says who triggers the call, what is sent, and whether visitors' browsers contact the service.
- [ ] **Embeds (G7):** third-party scripts, fonts and iframes load only on pages that use them. They load after consent where the law requires it.
- [ ] **Own code (G9):** no code is copied from another plugin unless its licence allows it and the readme credits it.
- [ ] **Readme (Part 4):** every feature the readme describes is in the zip. Screenshots match their captions and the current UI.

## Release (only when this PR bumps the version)

- [ ] The version matches in the plugin header, the version constant and `Stable tag`. The changelog has an entry for it.
- [ ] After merging, push the tag `vX.Y.Z` and wait for its run to go green before you touch SVN
- [ ] SVN (G14, G15): `svn status` is clean, then `svn cp trunk tags/X.Y.Z`. The commit message describes the change ("update" or "fixes" is not enough). The committer's account uses two-factor authentication.
- [ ] After release, install the plugin from its WordPress.org page on a clean site with `WP_DEBUG` on
