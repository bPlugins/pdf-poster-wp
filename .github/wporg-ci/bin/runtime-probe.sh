#!/usr/bin/env bash
# Runtime probes: run the active plugin's shortcodes, dynamic blocks and REST GET routes on a throwaway
# WordPress and report what they do (clean-install/probe.php):
#   runtime-notice         a PHP notice, warning or fatal error from the plugin's files on no or junk input
#   runtime-leak           a logged-out visitor gets a non-public post's title or content (proven by a marker)
#   runtime-leak-possible  a non-public post renders for a visitor exactly as when published (always a warning)
#
#   runtime-probe.sh --config <plugin-repo>/.github/wporg-ci.conf <built-dir> [php-version]
#       starts its own Playground with the plugin active (local runs, self-test)
#   runtime-probe.sh --config <conf> --url <site-url> --out <dir mounted at wp-content/ci-out> <built-dir>
#       uses a running site where the plugin is active (clean-install.sh does this)
#
# RUNTIME_PROBES in the config: warn (default: every finding is a warning while the probes are new),
# error (runtime-notice and runtime-leak fail the run), off.

set -uo pipefail
. "$(dirname "$0")/lib.sh"
summary_wrap "$0" "$@"

CONF=""
URL=""
OUT=""
ARGS=()
while [ $# -gt 0 ]; do
	case "$1" in
		--config) CONF="$2"; shift 2 ;;
		--url) URL="$2"; shift 2 ;;
		--out) OUT="$2"; shift 2 ;;
		*) ARGS+=("$1"); shift ;;
	esac
done
[ "${#ARGS[@]}" -ge 1 ] && [ -n "$CONF" ] || { echo "usage: runtime-probe.sh --config <wporg-ci.conf> [--url <url> --out <dir>] <built-dir> [php]" >&2; exit 2; }
PLUGIN_DIR="$(cd "${ARGS[0]}" && pwd)"
PHP="${ARGS[1]:-8.3}"
case "$CONF" in /*) ;; *) CONF="$PWD/$CONF" ;; esac
load_config "$CONF" "$PLUGIN_DIR"

section "Runtime probes (shortcodes, dynamic blocks and REST routes run on a fresh WordPress; RUNTIME_PROBES=$RUNTIME_PROBES)"
case "$RUNTIME_PROBES" in
	off) echo "   skipped: RUNTIME_PROBES=off"; exit 0 ;;
	warn|error) ;;
	*) echo "RUNTIME_PROBES must be warn, error or off (got '$RUNTIME_PROBES')" >&2; exit 2 ;;
esac

SERVER=""
if [ -z "$URL" ]; then
	PORT="${WPORG_PORT:-9410}"
	OUT="${WPORG_OUT:-$CI_ROOT/clean-install/probe-out}"
	rm -rf "$OUT" && mkdir -p "$OUT"
	BIN="$CI_ROOT/node_modules/.bin"
	[ -x "$BIN/wp-playground-cli" ] || { echo "Run npm ci in $CI_ROOT first" >&2; exit 2; }
	node -e '
const fs = require("fs");
const [, out, php, main] = process.argv;
const code = `<?php require "/wordpress/wp-load.php"; require_once ABSPATH . "wp-admin/includes/plugin.php";
$r = activate_plugin(${JSON.stringify(main)});
file_put_contents("/wordpress/wp-content/ci-out/seed.txt", (is_wp_error($r) ? "error=" . $r->get_error_message() : "active=1") . "\\nphp=" . PHP_VERSION . "\\n");`;
fs.writeFileSync(out + "/blueprint.json", JSON.stringify({
	preferredVersions: { php, wp: "latest" },
	steps: [
		{ step: "defineWpConfigConsts", consts: { WP_DEBUG: true, WP_DEBUG_LOG: "/wordpress/wp-content/ci-out/debug.log", WP_DEBUG_DISPLAY: false } },
		{ step: "runPHP", code },
	],
}, null, 2));
' "$OUT" "$PHP" "$SLUG/$MAIN_FILE"
	"$BIN/wp-playground-cli" server --php="$PHP" --wp=latest --port="$PORT" \
		--mount="$PLUGIN_DIR:/wordpress/wp-content/plugins/$SLUG" \
		--mount="$OUT:/wordpress/wp-content/ci-out" \
		--blueprint="$OUT/blueprint.json" --verbosity=quiet > "$OUT/server.log" 2>&1 &
	SERVER=$!
	trap 'kill $SERVER 2>/dev/null || true' EXIT
	URL="http://127.0.0.1:$PORT"
	for _ in $(seq 1 120); do
		if [ -f "$OUT/seed.txt" ] && curl -s -o /dev/null "$URL/wp-login.php"; then break; fi
		kill -0 "$SERVER" 2>/dev/null || { cat "$OUT/server.log"; exit 1; }
		sleep 2
	done
	[ -f "$OUT/seed.txt" ] || { echo "Playground did not start"; cat "$OUT/server.log"; exit 1; }
	if grep -q '^error=' "$OUT/seed.txt"; then
		annotate error "$MAIN_FILE" 1 "The plugin did not activate: $(sed -n 's/^error=//p' "$OUT/seed.txt") [runtime-notice]"
		finish runtime-probe
		exit 1
	fi
	echo "   running on $(grep '^php=' "$OUT/seed.txt")"
fi
[ -n "$OUT" ] && [ -d "$OUT" ] || { echo "--out must be the folder mounted at wp-content/ci-out" >&2; exit 2; }

cp "$CI_ROOT/clean-install/probe.php" "$OUT/probe.php"
curl -s --max-time 600 "$URL/wp-content/ci-out/probe.php?slug=$SLUG" > "$OUT/probe.txt"
rm -f "$OUT/probe.php"

level_for() { # rule -> annotation level
	if [ "$RUNTIME_PROBES" = error ] && { [ "$1" = runtime-notice ] || [ "$1" = runtime-leak ]; }; then echo error; else echo warning; fi
}
found=0
while IFS=$'\x1f' read -r kind rule file line msg; do
	case "$kind" in
		finding)
			found=1
			rule_off "$rule" && continue
			annotate "$(level_for "$rule")" "${file:-$MAIN_FILE}" "${line:-1}" "$msg [$rule]"
			;;
		info)
			[ "$msg" = "probes finished" ] || echo "   ${file:+$file:$line: }$msg"
			;;
	esac
done < "$OUT/probe.txt"
grep -q $'^info\x1f\x1f\x1f0\x1fprobes finished' "$OUT/probe.txt" || [ "$found" = 1 ] || {
	annotate warning "$MAIN_FILE" 1 "The runtime probes did not finish (see $OUT/probe.txt): $(head -c 300 "$OUT/probe.txt" | tr '\n' ' ') [runtime-probe]"
}
finish runtime-probe
