<?php
/**
 * Runtime probes: what the active plugin does, not what its code looks like.
 *
 * Runs inside the throwaway Playground site after the plugin is active (runtime-probe.sh requests it).
 * Finds the plugin's own shortcodes, dynamic blocks and REST GET routes by the file their callback
 * lives in, so nothing is configured per plugin; a plugin without shortcodes has nothing to test.
 *
 *   runtime-notice         a PHP notice, warning or fatal error from the plugin's own files when a
 *                          shortcode, block or REST route gets no input or junk input
 *   runtime-leak           a logged-out visitor gets a draft, pending, private, scheduled, trashed or
 *                          password-protected post's title or content (a marker proves it)
 *   runtime-leak-possible  the visitor's output for such a post is the same as for the published post,
 *                          but no marker proves post data is in it (always a warning)
 *
 * Prints one line per finding, fields split by \x1f (unit separator): kind, rule, file, line, message. "info" lines explain what
 * was tested or why a case was inconclusive. Only findings in the plugin's own files are reported.
 */

$slug = isset($_GET['slug']) ? preg_replace('/[^A-Za-z0-9._-]/', '', $_GET['slug']) : '';
if ('' === $slug) {
	exit("usage: probe.php?slug=<plugin-folder>\n");
}
define('BPL_PROBE_SLUG', $slug);
require dirname(__DIR__, 2) . '/wp-load.php';

header('Content-Type: text/plain; charset=utf-8');

$GLOBALS['bpl_probe'] = [
	'dir'      => wp_normalize_path(WP_PLUGIN_DIR . '/' . $slug) . '/',
	'out'      => [],
	'seen'     => [],
	'step'     => 'start',
	'done'     => false,
	'notices'  => [],
];

function bpl_probe_rel($file)
{
	$file = wp_normalize_path((string) $file);
	$dir = $GLOBALS['bpl_probe']['dir'];
	return 0 === strpos($file, $dir) ? substr($file, strlen($dir)) : null;
}

function bpl_probe_out($kind, $rule, $file, $line, $msg, $key = null)
{
	$key = null === $key ? "$rule|$file|$line|$msg" : $key;
	if (isset($GLOBALS['bpl_probe']['seen'][$key])) {
		return;
	}
	$GLOBALS['bpl_probe']['seen'][$key] = true;
	$GLOBALS['bpl_probe']['out'][] = implode("\x1f", [$kind, $rule, $file, (int) $line, str_replace(["\x1f", "\n"], ' ', $msg)]);
}

function bpl_probe_flush()
{
	echo implode("\n", $GLOBALS['bpl_probe']['out']), "\n";
	$GLOBALS['bpl_probe']['out'] = [];
}

// Notices from the plugin's files are recorded and kept off the page, so they don't change the output
// the leak test compares. Notices from WordPress or other plugins are left to WordPress.
set_error_handler(function ($no, $str, $file, $line) {
	$rel = bpl_probe_rel($file);
	if (null === $rel) {
		return false;
	}
	$names = [E_WARNING => 'Warning', E_NOTICE => 'Notice', E_DEPRECATED => 'Deprecated', E_USER_WARNING => 'Warning', E_USER_NOTICE => 'Notice', E_USER_DEPRECATED => 'Deprecated', E_USER_ERROR => 'Error'];
	$type = isset($names[$no]) ? $names[$no] : 'Error';
	$GLOBALS['bpl_probe']['notices'][] = [$rel, $line, "$type: $str"];
	return true;
});

// A callback that calls exit or dies with a fatal error ends the request: report where it happened.
register_shutdown_function(function () {
	if ($GLOBALS['bpl_probe']['done']) {
		return;
	}
	while (ob_get_level() > 0) {
		ob_end_clean();
	}
	$err = error_get_last();
	$step = $GLOBALS['bpl_probe']['step'];
	if ($err && null !== ($rel = bpl_probe_rel($err['file']))) {
		bpl_probe_out('finding', 'runtime-notice', $rel, $err['line'], "Fatal error during $step: {$err['message']}");
	} else {
		bpl_probe_out('finding', 'runtime-notice', '', 0, "The request ended (exit, die or a fatal error elsewhere) during $step; later probes did not run");
	}
	bpl_probe_flush();
});

/** File and line of a callback, or null when it isn't the plugin's. */
function bpl_probe_where($cb)
{
	try {
		if ($cb instanceof Closure) {
			$r = new ReflectionFunction($cb);
			// A block.json "render" file: core wraps it in a closure that keeps the template path.
			$vars = $r->getStaticVariables();
			if (!empty($vars['template_path']) && null !== ($rel = bpl_probe_rel($vars['template_path']))) {
				return [$rel, 1];
			}
		} elseif (is_string($cb) && false !== strpos($cb, '::')) {
			$r = new ReflectionMethod($cb);
		} elseif (is_string($cb)) {
			$r = new ReflectionFunction($cb);
		} elseif (is_array($cb) && 2 === count($cb)) {
			$r = new ReflectionMethod($cb[0], $cb[1]);
		} elseif (is_object($cb) && method_exists($cb, '__invoke')) {
			$r = new ReflectionMethod($cb, '__invoke');
		} else {
			return null;
		}
		$rel = bpl_probe_rel($r->getFileName());
		return null === $rel ? null : [$rel, $r->getStartLine()];
	} catch (ReflectionException $e) {
		return null;
	}
}

/** Runs $fn as the given user with output captured; notices from the plugin become findings. */
function bpl_probe_run($step, $user, $fn)
{
	$GLOBALS['bpl_probe']['step'] = $step;
	$GLOBALS['bpl_probe']['notices'] = [];
	wp_set_current_user($user);
	$level = ob_get_level();
	ob_start();
	$ret = '';
	try {
		$ret = $fn();
	} catch (Throwable $e) {
		$rel = bpl_probe_rel($e->getFile());
		if (null !== $rel) {
			$GLOBALS['bpl_probe']['notices'][] = [$rel, $e->getLine(), get_class($e) . ': ' . $e->getMessage()];
		}
	}
	$echoed = '';
	while (ob_get_level() > $level) {
		$echoed = ob_get_clean() . $echoed;
	}
	foreach ($GLOBALS['bpl_probe']['notices'] as $n) {
		bpl_probe_out('finding', 'runtime-notice', $n[0], $n[1], "{$n[2]} ($step)", "notice|{$n[0]}|{$n[1]}|{$n[2]}");
	}
	wp_set_current_user(0);
	return $echoed . (is_string($ret) ? $ret : '');
}

/** Output with what changes between renders removed: numbers (ids, nonces, times) and whitespace. */
function bpl_probe_norm($html)
{
	$html = preg_replace('/[0-9a-f]{10}/i', '#', $html);
	return trim(preg_replace(['/\d+/', '/\s+/'], ['#', ' '], $html));
}

$admin = get_users(['role' => 'administrator', 'number' => 1, 'fields' => 'ID']);
$admin = $admin ? (int) $admin[0] : 1;

// ---------------------------------------------------------------- what the plugin registered
$targets = [];   // [kind, name, file, line, render($attrs)]

global $shortcode_tags;
foreach ($shortcode_tags as $tag => $cb) {
	$where = bpl_probe_where($cb);
	if (!$where) {
		continue;
	}
	$targets[] = ['shortcode', $tag, $where[0], $where[1], function ($attrs) use ($tag) {
		$a = '';
		foreach ($attrs as $k => $v) {
			$a .= sprintf(' %s="%s"', $k, esc_attr($v));
		}
		return do_shortcode("[$tag$a]");
	}, ['id', 'post_id', 'post', 'doc', 'document']];
}

foreach (WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $type) {
	if (empty($type->render_callback) || !($where = bpl_probe_where($type->render_callback))) {
		continue;
	}
	// A block takes a post through a number attribute (postId, selectedPostId, documentId...).
	$id_attrs = [];
	foreach ((array) $type->attributes as $attr => $schema) {
		$t = isset($schema['type']) ? (array) $schema['type'] : [];
		if (array_intersect($t, ['integer', 'number']) && preg_match('/id$/i', $attr)) {
			$id_attrs[] = $attr;
		}
	}
	$targets[] = ['block', $name, $where[0], $where[1], function ($attrs) use ($name) {
		return render_block(['blockName' => $name, 'attrs' => $attrs, 'innerBlocks' => [], 'innerHTML' => '', 'innerContent' => []]);
	}, $id_attrs];
}

$routes = [];
foreach (rest_get_server()->get_routes() as $route => $handlers) {
	foreach ($handlers as $h) {
		if (empty($h['methods']['GET']) || !($where = bpl_probe_where($h['callback']))) {
			continue;
		}
		$routes[] = [preg_replace('/\(\?P<\w+>[^)]*\)/', '1', $route), $where];
	}
}

$counts = ['shortcode' => 0, 'block' => 0];
foreach ($targets as $t) {
	$counts[$t[0]]++;
}
bpl_probe_out('info', '', '', 0, sprintf('found %d shortcode(s), %d dynamic block(s), %d REST GET route(s)', $counts['shortcode'], $counts['block'], count($routes)));

// ---------------------------------------------------------------- 1. notices on no input and junk input
foreach ($targets as $t) {
	list($kind, $name, , , $render) = $t;
	foreach ([0 => 'visitor', $admin => 'administrator'] as $user => $who) {
		bpl_probe_run("$kind $name with no attributes, as $who", $user, function () use ($render) {
			return $render([]);
		});
		bpl_probe_run("$kind $name with junk attributes, as $who", $user, function () use ($render, $kind) {
			return 'block' === $kind ? $render(['id' => 'x"><b>', 'postId' => -1]) : $render(['id' => 'abc', 'post_id' => '-1', 'x' => '"><b>']);
		});
	}
}
foreach ($routes as $r) {
	foreach ([0 => 'visitor', $admin => 'administrator'] as $user => $who) {
		bpl_probe_run("REST GET {$r[0]} as $who", $user, function () use ($r) {
			rest_do_request(new WP_REST_Request('GET', $r[0]));
			return '';
		});
	}
}

// ---------------------------------------------------------------- 2. post status and password leaks
$types = array_values(array_unique(array_merge(get_post_types(['_builtin' => false]), ['post', 'page'])));
$types = array_values(array_filter($types, function ($t) {
	return !in_array($t, ['wp_block', 'wp_template', 'wp_template_part', 'wp_navigation', 'wp_global_styles', 'wp_font_family', 'wp_font_face'], true);
}));
// Each state gets its own new post, never rendered as published first: a plugin that caches a post's
// output for the request can't make a hidden post look leaked.
$future = gmdate('Y-m-d H:i:s', time() + YEAR_IN_SECONDS);
$states = [
	'draft'              => ['post_status' => 'draft'],
	'pending'            => ['post_status' => 'pending'],
	'private'            => ['post_status' => 'private'],
	'scheduled'          => ['post_status' => 'future', 'post_date' => $future, 'post_date_gmt' => $future],
	'password-protected' => ['post_status' => 'publish', 'post_password' => 'probe-secret'],
	'trashed'            => ['post_status' => 'publish'],
];
$missing = 987654321;
$n = 0;
$make = function ($type, $fields) use ($admin, &$n) {
	$marker = 'bplprobe' . (++$n) . 'x' . wp_generate_password(8, false);
	$id = wp_insert_post(array_merge(['post_type' => $type, 'post_author' => $admin, 'post_title' => "$marker title", 'post_content' => "<p>$marker content</p>", 'post_excerpt' => "$marker excerpt"], $fields));
	return ($id && !is_wp_error($id)) ? [(int) $id, $marker] : [0, ''];
};

foreach ($targets as $t) {
	list($kind, $name, $file, $line, $render, $attr_names) = $t;
	$tested = false;
	foreach ($attr_names as $attr) {
		foreach ($types as $type) {
			list($id, $marker) = $make($type, ['post_status' => 'publish']);
			if (!$id) {
				continue;
			}
			$label = "$kind $name $attr=<$type>";
			$none = bpl_probe_run("$label (no such post), as visitor", 0, function () use ($render, $attr, $missing) {
				return $render([$attr => $missing]);
			});
			$public = bpl_probe_run("$label (published), as visitor", 0, function () use ($render, $attr, $id) {
				return $render([$attr => $id]);
			});
			wp_delete_post($id, true);
			// The output doesn't depend on this post: not the attribute or post type this target reads.
			if (bpl_probe_norm($public) === bpl_probe_norm($none)) {
				continue;
			}
			$tested = true;
			$marked = false !== strpos($public, $marker);
			$leaked = [];
			$same = [];
			foreach ($states as $state => $fields) {
				list($hid, $hmarker) = $make($type, $fields);
				if (!$hid) {
					continue;
				}
				if ('trashed' === $state) {
					wp_trash_post($hid);
				}
				$hidden = bpl_probe_run("$label ($state), as visitor", 0, function () use ($render, $attr, $hid) {
					return $render([$attr => $hid]);
				});
				wp_delete_post($hid, true);
				if (false !== strpos($hidden, $hmarker)) {
					$leaked[] = $state;
				} elseif ('' !== trim($hidden) && bpl_probe_norm(str_replace($hmarker, $marker, $hidden)) === bpl_probe_norm($public)) {
					$same[] = $state;
				}
			}
			if ($leaked) {
				bpl_probe_out('finding', 'runtime-leak', $file, $line, "A logged-out visitor sees the title or content of a " . implode(', ', $leaked) . " $type through the $kind $name ($attr=\"<id>\"): check get_post_status(), current_user_can('read_post', \$id) and post_password_required()");
			}
			if ($same) {
				bpl_probe_out('finding', 'runtime-leak-possible', $file, $line, "The $kind $name ($attr=\"<id>\") renders a " . implode(', ', $same) . " $type for a logged-out visitor exactly as when it is published; " . ($marked ? 'no title or content leaked, but check what else it prints' : 'it shows no title or content, so check whether the output carries the post\'s data (settings, file URLs)'));
			}
			break 2;  // one attribute and post type this target reads is enough
		}
	}
	if (!$tested && $attr_names) {
		bpl_probe_out('info', '', $file, $line, "$kind $name: takes no post ID (its output did not change with one), so it was not tested for leaks (attributes tried: " . implode(', ', $attr_names) . ')');
	}
}

$GLOBALS['bpl_probe']['done'] = true;
bpl_probe_out('info', '', '', 0, 'probes finished');
bpl_probe_flush();
