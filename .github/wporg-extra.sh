# .github/wporg-extra.sh: this plugin's own rules for bpl-wporg-ci (bash, optional).
# Sourced after the shared checks. Available helpers:
#   report <error|warning> <rule-id> <message> <perl-regex> <git-pathspecs...>   (extra_source)
#   report <error|warning> <rule-id> <message> <grep -E regex> <file-globs...>   (extra_build)
#   guard <file> <perl-regex> <message>    error when a fix's code is gone from the file (extra_source)
#   annotate <error|warning> <file> <line> <message>
# Variables: SLUG, MAIN_FILE, TEXT_DOMAIN, OWN_PHP, JS_SRC; in extra_build also DIR (the build).

# Checks on the git checkout.
extra_source() {
	# Regression guards: one line per fixed bug, so it never comes back.
	# guard inc/Admin.php 'check_ajax_referer\(\s*.myp_save' "settings save lost its nonce check (1.2.1)"
	guard includes/rest/class-pdfp-ajaxcall.php "function get_permission\(\)\s*\{\s*return current_user_can\('manage_options'\)" "REST route lost its administrator-only permission callback (2.6.5, d90c8e9)"
	guard includes/rest/class-pdfp-ajaxcall.php "if \(!in_array\(\\\$requestModel, \\\$allowed_models, true\)\)" "REST route lost its model allowlist (2.5.3, f9e851c)"
	guard includes/rest/class-pdfp-ajaxcall.php "in_array\(\\\$requestMethod, \\\$allowed_methods, true\)" "REST route lost its method allowlist (2.5.3, f9e851c)"
	guard includes/model/class-pdfp-analytics.php "if \(\\\$post_id && !current_user_can\('edit_post', \\\$post_id\)\)" "analytics lost its edit_post check on saved documents (2.6.5, d90c8e9)"
	guard includes/base/class-pdfp-customcss.php "return current_user_can\('unfiltered_html'\)" "custom CSS no longer needs unfiltered_html (uncommitted, security/org-compliance)"

}

# Checks on the built plugin.
extra_build() {
	:
}
