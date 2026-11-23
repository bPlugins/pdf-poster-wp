<?php

namespace PDFPro\Admin;

use PDFPro\Helper\PDFP_Functions as Utils;
use PDFPro\Base\PDFP_EnqueueAssets as Assets;

if (!defined('ABSPATH')) {
	exit;
}

if (!class_exists('PDFPro\Admin\PDFP_Templates')) {
	class PDFP_Templates {
		const POST_TYPE = 'pdfposter';
		const NONCE = 'pdfp_templates';
		const PREVIEW_VAR = 'pdfp_template_preview';
		const PREVIEW_NONCE = 'pdfp_template_preview';
		const SKIP_ON_NEW_META = 'pdfp_templates_skip_on_new';
		const BUNDLE = 'assets/templates/templates.json';

		public function register() {
			add_action('template_redirect', array($this, 'maybe_render_preview'));

			if (!is_admin()) {
				return;
			}
			add_action('admin_enqueue_scripts', array($this, 'enqueue'));
			add_action('admin_footer', array($this, 'render_modal'));
			add_action('wp_ajax_pdfp_templates_list', array($this, 'ajax_list'));
			add_action('wp_ajax_pdfp_templates_import', array($this, 'ajax_import'));
			add_action('wp_ajax_pdfp_templates_warm', array($this, 'ajax_warm'));
			add_action('wp_ajax_pdfp_templates_skip_on_new', array($this, 'ajax_skip_on_new'));
		}

		public static function enabled() {
			return (bool) apply_filters('pdfp_templates_enabled', true) && PDFP_SettingsTransfer::can_create() && file_exists(PDFPRO_PATH . self::BUNDLE);
		}

		private static function is_premium() {
			return function_exists('pdfp_fs') && pdfp_fs()->can_use_premium_code();
		}

		/** The PDF Poster screens the popup is offered on: the list, Add New and Edit. */
		private function on_our_screen() {
			$screen = function_exists('get_current_screen') ? get_current_screen() : null;
			if (!$screen || self::POST_TYPE !== $screen->post_type) {
				return false;
			}
			return in_array($screen->base, array('edit', 'post'), true);
		}

		/** The "Templates" button. */
		public static function button($class = '', $label = '') {
			if (!self::enabled()) {
				return '';
			}
			$label = $label ? $label : __('Templates', 'pdf-poster');
			return sprintf(
				'<button type="button" class="%s" data-pdfp-templates aria-haspopup="dialog" aria-controls="pdfp-templates">'
					. '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>'
					. '<span>%s</span></button>',
				esc_attr($class ? $class : 'pdfp-templates-btn'),
				esc_html($label)
			);
		}

		public function enqueue() {
			if (!self::enabled() || !$this->on_our_screen()) {
				return;
			}
			$css = 'assets/admin/css/templates.css';
			$js = 'assets/admin/js/templates.js';
			wp_enqueue_style('pdfp-templates', PDFPRO_PLUGIN_DIR . $css, array(), PDFPRO_VER . '.' . (int) @filemtime(PDFPRO_PATH . $css));
			wp_enqueue_script('pdfp-templates', PDFPRO_PLUGIN_DIR . $js, array(), PDFPRO_VER . '.' . (int) @filemtime(PDFPRO_PATH . $js), true);
			wp_localize_script('pdfp-templates', 'pdfpTemplates', array(
				'ajaxUrl' => admin_url('admin-ajax.php'),
				'nonce' => wp_create_nonce(self::NONCE),
				'isPremium' => self::is_premium(),
				'adobeReady' => self::adobe_ready(),
				'newUrl' => admin_url('post-new.php?post_type=' . self::POST_TYPE . '&pdfp_scratch=1'),
				'openOnNew' => '1' !== get_user_meta(get_current_user_id(), self::SKIP_ON_NEW_META, true),
				'adobeSettingsUrl' => admin_url('edit.php?post_type=' . self::POST_TYPE . '&page=fpdf-settings#tab=cloud-api'),
				'pricingUrl' => Utils::pricing_url(),
				'demoUrl' => self::demo_url(),
				'previewUrl' => add_query_arg(array(self::PREVIEW_VAR => 1, '_wpnonce' => wp_create_nonce(self::PREVIEW_NONCE)), home_url('/')),
				'i18n' => array(
					'loading' => __('Loading templates…', 'pdf-poster'),
					'loadFailed' => __('The templates could not be loaded. Please reload the page and try again.', 'pdf-poster'),
					'retry' => __('Try again', 'pdf-poster'),
					'freeOnly' => __('Free only', 'pdf-poster'),
					'styles' => __('%d styles', 'pdf-poster'),
					'back' => __('All templates', 'pdf-poster'),
					'import' => __('Import', 'pdf-poster'),
					'importing' => __('Importing…', 'pdf-poster'),
					'preview' => __('Preview', 'pdf-poster'),
					'newTab' => __('(opens in a new tab)', 'pdf-poster'),
					'pro' => __('Pro', 'pdf-poster'),
					'free' => __('Free', 'pdf-poster'),
					'unlock' => __('Get Pro', 'pdf-poster'),
					'noResults' => __('No templates match your search.', 'pdf-poster'),
					'results' => __('%d templates found', 'pdf-poster'),
					'importFailed' => __('This template could not be imported. Please try again.', 'pdf-poster'),
					'previewOf' => __('Preview: %s', 'pdf-poster'),
					'previewNote' => __('This is how the template looks with its sample PDF. After importing, replace the PDF with your own.', 'pdf-poster'),
					'importThis' => __('Import this template', 'pdf-poster'),
					'backToResults' => __('Back to results', 'pdf-poster'),
					'stylesLabel' => __('Styles', 'pdf-poster'),
					'forYou' => __('For you', 'pdf-poster'),
					'backPlain' => __('Back', 'pdf-poster'),
					'bestPicks' => __('Best picks', 'pdf-poster'),
					'bestPicksSub' => __('One of each way to show a PDF. Click any of them to see it live.', 'pdf-poster'),
					'scratchTitle' => __('Start from scratch', 'pdf-poster'),
					'scratchSub' => __('A blank PDF, set up your way', 'pdf-poster'),
					'adobeNote' => __('Uses Adobe’s viewer, which needs a free Adobe key for your website.', 'pdf-poster'),
					'adobeAdd' => __('Add your Adobe key', 'pdf-poster'),
					'screenSize' => __('Screen size', 'pdf-poster'),
					'desktop' => __('Desktop', 'pdf-poster'),
					'tablet' => __('Tablet', 'pdf-poster'),
					'mobile' => __('Mobile', 'pdf-poster'),
					'closePreview' => __('Close preview', 'pdf-poster'),
					'proNote' => __('A Pro template. See it live on our website, then upgrade to import it.', 'pdf-poster'),
					'proDemo' => __('See the live demo', 'pdf-poster'),
					'proPricing' => __('See pricing', 'pdf-poster'),
				),
			));
		}

		public function render_modal() {
			if (!self::enabled() || !$this->on_our_screen()) {
				return;
			}
			?>
			<div class="pdfp-tpl" id="pdfp-templates" hidden>
				<div class="pdfp-tpl__backdrop" data-pdfp-tpl-close></div>
				<div class="pdfp-tpl__dialog" role="dialog" aria-modal="true" aria-labelledby="pdfp-tpl-title">
					<div class="pdfp-tpl__head">
						<div class="pdfp-tpl__heading">
							<h2 class="pdfp-tpl__title" id="pdfp-tpl-title"><?php esc_html_e('Create a new PDF', 'pdf-poster'); ?></h2>
							<p class="pdfp-tpl__sub"><?php esc_html_e('Start from scratch, or pick a ready-made design: it opens as a new PDF with a sample document you can replace with your own.', 'pdf-poster'); ?></p>
						</div>
						<button type="button" class="pdfp-tpl__close" data-pdfp-tpl-close aria-label="<?php esc_attr_e('Close', 'pdf-poster'); ?>">
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
						</button>
					</div>
					<div class="pdfp-tpl__tools">
						<div class="pdfp-tpl__search">
							<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
							<label class="screen-reader-text" for="pdfp-tpl-q"><?php esc_html_e('Search templates', 'pdf-poster'); ?></label>
							<input type="search" id="pdfp-tpl-q" class="pdfp-tpl__q" placeholder="<?php esc_attr_e('Search: menu, brochure, flipbook, watermark…', 'pdf-poster'); ?>" autocomplete="off">
						</div>
						<label class="pdfp-tpl__free"><input type="checkbox" class="pdfp-tpl__freeonly"> <span></span></label>
					</div>
					<div class="pdfp-tpl__main">
						<nav class="pdfp-tpl__side" aria-labelledby="pdfp-tpl-cats-label">
							<p class="pdfp-tpl__sidelabel" id="pdfp-tpl-cats-label"><?php esc_html_e('Categories', 'pdf-poster'); ?></p>
							<div class="pdfp-tpl__cats" role="group" aria-labelledby="pdfp-tpl-cats-label"></div>
							<label class="pdfp-tpl__skip">
								<input type="checkbox" class="pdfp-tpl__skipnew">
								<span>
									<?php
									/* translators: %s: the "Add New PDF" button's name, in bold */
									printf(esc_html__('Don’t show this when I click %s', 'pdf-poster'), '<strong>' . esc_html__('Add New PDF', 'pdf-poster') . '</strong>');
									?>
								</span>
							</label>
						</nav>
						<div class="pdfp-tpl__body" tabindex="-1">
							<p class="pdfp-tpl__status" role="status" aria-live="polite"></p>
							<div class="pdfp-tpl__view"></div>
						</div>
					</div>
				</div>
			</div>
			<?php
		}

		private static function allowed() {
			return check_ajax_referer(self::NONCE, 'nonce', false) && self::enabled();
		}

		/** Load the bundled templates once per request. */
		private static function bundle() {
			static $bundle = null;
			if (null !== $bundle) {
				return $bundle;
			}
			$bundle = array('categories' => array(), 'templates' => array());

			$raw = @file_get_contents(PDFPRO_PATH . self::BUNDLE); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local plugin file
			if (!is_string($raw) || '' === $raw) {
				return $bundle;
			}
			$data = json_decode($raw, true);
			if (!is_array($data) || 'pdf-poster-templates' !== ($data['format'] ?? '') || !is_array($data['templates'] ?? null)) {
				return $bundle;
			}

			$built_host = rtrim((string) ($data['host'] ?? ''), '/');
			$host = rtrim((string) apply_filters('pdfp_templates_host', $built_host), '/');
			if ('' !== $built_host && $host !== $built_host) {
				$data = json_decode(str_replace($built_host, $host, $raw), true);
			}

			$bundle = array(
				'host' => '' !== $host ? $host : $built_host,
				'categories' => array_values(array_filter((array) ($data['categories'] ?? array()), 'is_string')),
				'templates' => (array) $data['templates'],
			);
			return $bundle;
		}

		private static function find($id) {
			foreach (self::bundle()['templates'] as $t) {
				if (is_array($t) && ($t['id'] ?? '') === $id) {
					return $t;
				}
			}
			return null;
		}

		/** The catalog for the popup: everything but the designs, thumbnails as URLs. */
		public function ajax_list() {
			if (!self::allowed()) {
				wp_send_json_error(array('message' => __('You are not allowed to do this.', 'pdf-poster')), 403);
			}

			$bundle = self::bundle();
			$list = array();
			foreach ($bundle['templates'] as $t) {
				if (!is_array($t) || empty($t['id'])) {
					continue;
				}
				$thumb = (string) ($t['thumb'] ?? '');
				$list[] = array(
					'id' => (string) $t['id'],
					'title' => (string) ($t['title'] ?? ''),
					'type' => (string) ($t['type'] ?? ''),
					'typeName' => (string) ($t['typeName'] ?? ''),
					'category' => (string) ($t['category'] ?? ''),
					'style' => (string) ($t['style'] ?? ''),
					'styleName' => (string) ($t['styleName'] ?? ''),
					'group' => (string) ($t['group'] ?? ''),
					'desc' => (string) ($t['desc'] ?? ''),
					'plan' => 'pro' === ($t['plan'] ?? '') ? 'pro' : 'free',
					'adobe' => 'adobe' === ($t['design']['settings']['viewer'] ?? ''),
					'thumb' => preg_match('#^https?://#i', $thumb) ? esc_url_raw($thumb) : '',
					'terms' => (string) ($t['terms'] ?? ''),
				);
			}
			if (!$list) {
				wp_send_json_error(array('message' => __('The templates could not be loaded. Please reload the page and try again.', 'pdf-poster')), 500);
			}

			wp_send_json_success(array(
				'count' => count($list),
				'categories' => $bundle['categories'],
				'templates' => $list,
			));
		}

		/** Is $url a file on the template site? */
		private static function is_template_file($url) {
			$host = wp_parse_url((string) (self::bundle()['host'] ?? ''), PHP_URL_HOST);
			return is_string($url) && '' !== $url && $host && wp_parse_url($url, PHP_URL_HOST) === $host;
		}

		/** The settings with every template-site image swapped for a Media Library copy. */
		private static function own_images(array $settings) {
			if (!current_user_can('upload_files')) {
				return $settings;
			}
			foreach (array('watermark_image', 'popup_image') as $key) {
				if (!isset($settings[$key])) {
					continue;
				}
				$value = $settings[$key];
				$url = is_array($value) ? (string) ($value['url'] ?? '') : (string) $value;
				if (!self::is_template_file($url)) {
					continue;
				}
				$copy = self::media_copy($url);
				if (!$copy) {
					continue;
				}
				$settings[$key] = is_array($value)
					? array_merge($value, array('url' => $copy['url'], 'id' => $copy['id']))
					: $copy['url'];
			}
			return $settings;
		}

		/** A Media Library copy of a template image: {id, url}, or null. */
		private static function media_copy($url) {
			$found = get_posts(array(
				'post_type' => 'attachment',
				'post_status' => 'inherit',
				'numberposts' => 1,
				'fields' => 'ids',
				'meta_key' => '_pdfp_template_image', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- import only
				'meta_value' => $url, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value -- import only
			));
			if ($found) {
				$existing = wp_get_attachment_url((int) $found[0]);
				if ($existing) {
					return array('id' => (int) $found[0], 'url' => $existing);
				}
			}

			require_once ABSPATH . 'wp-admin/includes/file.php';
			require_once ABSPATH . 'wp-admin/includes/media.php';
			require_once ABSPATH . 'wp-admin/includes/image.php';

			$tmp = download_url($url, 30);
			if (is_wp_error($tmp)) {
				return null;
			}
			$name = sanitize_file_name(wp_basename((string) wp_parse_url($url, PHP_URL_PATH)));
			$file = array('name' => $name, 'tmp_name' => $tmp);
			$id = media_handle_sideload($file, 0);
			if (is_wp_error($id)) {
				wp_delete_file($tmp);
				return null;
			}
			update_post_meta($id, '_pdfp_template_image', $url);
			$copy = wp_get_attachment_url($id);
			return $copy ? array('id' => (int) $id, 'url' => $copy) : null;
		}

		/** Copy a template-site logo locally for the preview watermark. */
		private static function preview_image($url) {
			if (!self::is_template_file($url)) {
				return '';
			}
			$types = array('image/png' => 'png', 'image/jpeg' => 'jpg', 'image/gif' => 'gif', 'image/webp' => 'webp');
			$uploads = wp_get_upload_dir();
			$dir = trailingslashit($uploads['basedir']) . 'pdfp-remote/template-images';
			$base = trailingslashit($uploads['baseurl']) . 'pdfp-remote/template-images/';
			$name = md5($url);

			foreach ($types as $ext) {
				$path = "$dir/$name.$ext";
				if (file_exists($path) && (time() - filemtime($path)) < 12 * HOUR_IN_SECONDS) {
					return $base . "$name.$ext";
				}
			}
			if (get_transient('pdfp_tpl_img_fail_' . $name)) {
				return '';
			}

			$response = wp_safe_remote_get($url, array('timeout' => 10, 'limit_response_size' => 300 * KB_IN_BYTES));
			$type = strtolower(trim(explode(';', (string) wp_remote_retrieve_header($response, 'content-type'))[0]));
			$body = is_wp_error($response) ? '' : (string) wp_remote_retrieve_body($response);
			if (is_wp_error($response) || 200 !== (int) wp_remote_retrieve_response_code($response) || !isset($types[$type]) || '' === $body || strlen($body) >= 300 * KB_IN_BYTES || !wp_mkdir_p($dir)) {
				set_transient('pdfp_tpl_img_fail_' . $name, 1, 10 * MINUTE_IN_SECONDS);
				return '';
			}
			$path = "$dir/$name." . $types[$type];
			if (false === file_put_contents($path, $body)) { // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- cache file
				return '';
			}
			return $base . "$name." . $types[$type];
		}

		/** Has this site added its Adobe PDF Embed key (Settings → Cloud API)? */
		private static function adobe_ready() {
			$option = get_option('fpdf_option', array());
			return is_array($option) && '' !== trim((string) ($option['adobe_client_key'] ?? ''));
		}

		/** The preview of an Adobe template on a site with no Adobe key: its cover, and how to add one. */
		private static function adobe_key_card(array $design, $title) {
			$cover = self::preview_image((string) ($design['cover'] ?? ''));
			$settings_url = admin_url('edit.php?post_type=' . self::POST_TYPE . '&page=fpdf-settings#tab=cloud-api');
			$adobe_url = 'https://acrobatservices.adobe.com/dc-integration-creation-app-cdn/main.html?api=pdf-embed-api';
			ob_start();
			?>
			<div class="pdfp-template-adobe">
				<?php if ('' !== $cover) { ?>
					<img class="pdfp-template-adobe__cover" src="<?php echo esc_url($cover); ?>" alt="<?php echo esc_attr($title); ?>">
				<?php } ?>
				<div class="pdfp-template-adobe__text">
					<p class="pdfp-template-adobe__title"><?php esc_html_e('This template uses Adobe’s PDF viewer', 'pdf-poster'); ?></p>
					<p><?php esc_html_e('Adobe’s viewer needs a free Adobe key for your website. Add it once in Settings and every Adobe template works. You can import this template now and add the key later.', 'pdf-poster'); ?></p>
					<p class="pdfp-template-adobe__actions">
						<a class="pdfp-template-adobe__btn" href="<?php echo esc_url($adobe_url); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Get a free Adobe key', 'pdf-poster'); ?></a>
						<a class="pdfp-template-adobe__link" href="<?php echo esc_url($settings_url); ?>" target="_blank" rel="noopener"><?php esc_html_e('Add it in Settings → Cloud API', 'pdf-poster'); ?></a>
					</p>
				</div>
			</div>
			<?php
			return (string) ob_get_clean();
		}

		/** Where the "See the live demo" link of a Pro template goes. */
		private static function demo_url() {
			return (string) apply_filters('pdfp_templates_demo_url', 'https://bplugins.com/products/pdf-poster/#demos');
		}

		/** The preview of a Pro template on the free plugin: its cover, a live demo and pricing. */
		private static function pro_card(array $design, $title) {
			$cover = self::preview_image((string) ($design['cover'] ?? ''));
			ob_start();
			?>
			<div class="pdfp-template-adobe pdfp-template-pro">
				<?php if ('' !== $cover) { ?>
					<img class="pdfp-template-adobe__cover" src="<?php echo esc_url($cover); ?>" alt="<?php echo esc_attr($title); ?>">
				<?php } ?>
				<div class="pdfp-template-adobe__text">
					<p class="pdfp-template-adobe__eyebrow"><?php esc_html_e('Pro template', 'pdf-poster'); ?></p>
					<p class="pdfp-template-adobe__title"><?php esc_html_e('This design is part of PDF Poster Pro', 'pdf-poster'); ?></p>
					<p><?php esc_html_e('See it working on our website first. Upgrade to Pro to import it here, along with every other Pro template.', 'pdf-poster'); ?></p>
					<p class="pdfp-template-adobe__actions">
						<a class="pdfp-template-adobe__btn" href="<?php echo esc_url(self::demo_url()); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('See the live demo', 'pdf-poster'); ?></a>
						<a class="pdfp-template-adobe__link" href="<?php echo esc_url(Utils::pricing_url()); ?>" target="_blank" rel="noopener"><?php esc_html_e('See pricing', 'pdf-poster'); ?></a>
					</p>
				</div>
			</div>
			<?php
			return (string) ob_get_clean();
		}

		/** This site's copy of a template's sample PDF ('' when it has none and cannot make one). */
		private static function local_copy($source) {
			return class_exists('PDFPro\Rest\PDFP_RemoteProxy') ? (string) \PDFPro\Rest\PDFP_RemoteProxy::copy_url($source) : '';
		}

		/** Pre-fetch a template's sample PDF on hover so the preview is ready. */
		public function ajax_skip_on_new() {
			if (!self::allowed()) {
				wp_send_json_error(null, 403);
			}
			$skip = !empty($_POST['skip']) && '0' !== $_POST['skip']; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- a flag
			if ($skip) {
				update_user_meta(get_current_user_id(), self::SKIP_ON_NEW_META, '1');
			} else {
				delete_user_meta(get_current_user_id(), self::SKIP_ON_NEW_META);
			}
			wp_send_json_success(array('skip' => $skip));
		}

		public function ajax_warm() {
			if (!self::allowed()) {
				wp_send_json_error(null, 403);
			}
			$id = isset($_POST['id']) ? sanitize_text_field(wp_unslash($_POST['id'])) : '';
			$template = self::find($id);
			$source = is_array($template['design'] ?? null) ? (string) ($template['design']['source'] ?? '') : '';
			wp_send_json_success(array('ready' => '' !== $source && '' !== self::local_copy($source)));
		}

		public function ajax_import() {
			if (!self::allowed()) {
				wp_send_json_error(array('message' => __('You are not allowed to do this.', 'pdf-poster')), 403);
			}

			$id = isset($_POST['id']) ? sanitize_text_field(wp_unslash($_POST['id'])) : '';
			$template = self::find($id);
			if (!$template || !is_array($template['design'] ?? null)) {
				wp_send_json_error(array('message' => __('That template is no longer available.', 'pdf-poster')), 404);
			}
			if ('pro' === ($template['plan'] ?? '') && !self::is_premium()) {
				wp_send_json_error(array('message' => __('This template needs PDF Poster Pro.', 'pdf-poster'), 'pro' => true), 403);
			}

			$design = $template['design'];
			$transfer = new PDFP_SettingsTransfer();
			$result = $transfer->apply(array(
				'format' => PDFP_SettingsTransfer::FORMAT,
				'title' => (string) ($design['title'] ?? $template['title'] ?? ''),
				'source' => (string) ($design['source'] ?? ''),
				'settings' => self::own_images((array) ($design['settings'] ?? array())),
			), 0, true);
			if (is_wp_error($result)) {
				wp_send_json_error(array('message' => $result->get_error_message()));
			}

			wp_send_json_success($result);
		}

		/** Render the template preview frame with the real viewer. */
		public function maybe_render_preview() {
			// phpcs:disable WordPress.Security.NonceVerification.Recommended -- verified below.
			if (empty($_GET[self::PREVIEW_VAR])) {
				return;
			}
			$id = isset($_GET['id']) ? sanitize_text_field(wp_unslash($_GET['id'])) : '';
			$fit = isset($_GET['fit']) ? absint($_GET['fit']) : 0;
			$nonce = isset($_GET['_wpnonce']) ? sanitize_text_field(wp_unslash($_GET['_wpnonce'])) : '';
			// phpcs:enable

			$template = self::find($id);
			if (!wp_verify_nonce($nonce, self::PREVIEW_NONCE) || !self::enabled() || !$template || !is_array($template['design'] ?? null)) {
				status_header(403);
				nocache_headers();
				wp_die(esc_html__('This preview is not available. Reload the page and try again.', 'pdf-poster'), '', array('response' => 403));
			}

			$design = $template['design'];
			$settings = (array) ($design['settings'] ?? array());
			if (!empty($design['source'])) {
				$settings['source'] = (string) $design['source'];
				$copy = self::local_copy($settings['source']);
				if ('' !== $copy) {
					$settings['source'] = $copy;
				}
			}
			if ($fit >= 200) {
				$defaults = array('height' => 1122, 'height_tablet' => 700, 'height_mobile' => 500);
				foreach ($defaults as $key => $default_height) {
					$h = isset($settings[$key]) && is_array($settings[$key]) ? $settings[$key] : array('height' => $default_height, 'unit' => 'px');
					if ('px' === ($h['unit'] ?? 'px') && (int) ($h['height'] ?? 0) > $fit) {
						$settings[$key] = array('height' => $fit, 'unit' => 'px');
					}
				}
			}
			if (!empty($settings['watermark_image'])) {
				$wm = $settings['watermark_image'];
				$local = self::preview_image(is_array($wm) ? (string) ($wm['url'] ?? '') : (string) $wm);
				if ('' !== $local) {
					$settings['watermark_image'] = $local;
				}
			}
			if (!empty($settings['watermark_audience'])) {
				$settings['watermark_audience'] = 'everyone';
			}

			$meta = function ($key, $default = null, $is_boolean = false) use ($settings) {
				if (isset($settings[$key])) {
					return $is_boolean ? '1' === $settings[$key] : $settings[$key];
				}
				return $default;
			};
			$cover = self::preview_image((string) ($design['cover'] ?? ''));
			if ('' !== $cover) {
				add_filter('pdfp_block_cover', function ($found) use ($cover) {
					return $found ? $found : array('src' => $cover);
				});
			}

			$block = Utils::pdfp_block_from_meta($meta, 0, (string) ($design['title'] ?? ''));
			$block['attrs']['trackingEnabled'] = false;

			Assets::enqueue_viewer_assets();
			$is_locked = 'pro' === ($template['plan'] ?? '') && !self::is_premium();
			if ($is_locked) {
				$html = self::pro_card($design, (string) ($template['title'] ?? ''));
			} elseif ('adobe' === ($settings['viewer'] ?? '') && !self::adobe_ready()) {
				$html = self::adobe_key_card($design, (string) ($template['title'] ?? ''));
			} else {
				$html = render_block($block);
			}

			show_admin_bar(false);
			add_filter('show_admin_bar', '__return_false');
			nocache_headers();
			header('Content-Type: text/html; charset=' . get_option('blog_charset'));
			header('X-Robots-Tag: noindex, nofollow');
			?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo('charset'); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta name="robots" content="noindex,nofollow">
	<?php wp_head(); ?>
	<style>
		html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
		html, body { overflow-x: hidden !important; }
		html { margin-top: 0 !important; }
		/* Centred in the frame: a template that is only a button or a cover sits in the
		   middle, not at the top; a full viewer fills the height as before. */
		.pdfp-template-preview { box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; min-height: 100vh; padding: 24px; max-width: 100%; }
		.pdfp-template-preview > * { flex: none; width: 100%; }
		/* A cover picture that cannot load: a clean stand-in instead of a broken image. */
		.pdfp-template-nocover { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; width: 150px; height: 200px; padding: 12px; box-sizing: border-box; border: 1px solid #d8dde6; background: #f7f8fb; color: #3b4352; font: 600 13px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; text-align: center; cursor: pointer; vertical-align: middle; }
		.pdfp-template-nocover svg { color: #1d5bd8; }
		.pdfp-template-adobe { display: flex; align-items: center; justify-content: center; gap: 32px; flex-wrap: wrap; max-width: 760px; margin: 0 auto; font: 14px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #3b4352; }
		.pdfp-template-adobe__cover { display: block; width: 220px; max-width: 60vw; height: auto; border: 1px solid #d8dde6; box-shadow: 0 10px 30px rgba(16, 24, 40, .12); }
		.pdfp-template-adobe__text { flex: 1 1 280px; max-width: 420px; }
		.pdfp-template-adobe__text p { margin: 0 0 12px; }
		.pdfp-template-adobe__eyebrow { display: inline-block; margin-bottom: 10px !important; padding: 2px 8px; background: #1d5bd8; color: #fff; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
		.pdfp-template-adobe__title { font-size: 18px; font-weight: 700; color: #141a26; }
		.pdfp-template-adobe__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin-top: 18px !important; }
		.pdfp-template-adobe__btn { display: inline-flex; align-items: center; height: 38px; padding: 0 18px; background: #1d5bd8; color: #fff !important; font-weight: 700; text-decoration: none; }
		.pdfp-template-adobe__btn:hover { background: #174bb4; }
		.pdfp-template-adobe__link { color: #1d5bd8 !important; font-weight: 600; }
	</style>
</head>
<body class="pdfp-template-preview-document">
	<div class="pdfp-template-preview">
		<?php echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- block markup, escaped in render.php. ?>
	</div>
	<?php wp_footer(); ?>
	<script>
	(function () {
		// Swap a cover picture that fails to load for a stand-in the visitor can still click.
		function standIn(img) {
			if (img.getAttribute('data-pdfp-nocover')) return;
			img.setAttribute('data-pdfp-nocover', '1');
			var box = document.createElement('span');
			box.className = 'pdfp-template-nocover';
			box.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M14 2H6a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7z"/><path d="M14 2v5h5M9 13h6M9 17h6"/></svg>';
			box.appendChild(document.createTextNode(img.alt || 'PDF'));
			img.style.display = 'none';
			img.parentNode.insertBefore(box, img);
			box.addEventListener('click', function () { img.click(); });
		}
		function check(img) {
			if (img.getAttribute('data-pdfp-checked')) return;
			img.setAttribute('data-pdfp-checked', '1');
			if (img.complete && !img.naturalWidth && img.getAttribute('src')) standIn(img);
			else img.addEventListener('error', function () { standIn(img); });
		}
		function scan() {
			Array.prototype.forEach.call(document.querySelectorAll('.pdfp-template-preview img'), check);
		}
		scan();
		window.addEventListener('load', scan);
		new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
	})();
	(function () {
		// Fit the frame it is shown in, with no scrollbar and no reload: anything taller
		// than the frame (buttons above the viewer, a slow PDF settling) is shrunk to fit.
		var root = document.documentElement;
		var box = document.querySelector('.pdfp-template-preview');
		var parentWin = window.parent !== window ? window.parent : null;
		var settleMs = 1500, loadedAt = 0, timer = null, zoom = 1, naturalOver = 0;

		function over() { return root.scrollHeight - window.innerHeight; }
		// Never reloads: whatever still does not fit is shrunk to fit at once. The
		// popup is told how much that was, so the next preview asks for less height.
		function squeeze() {
			if (!box) return;
			var natural = root.scrollHeight / zoom;
			naturalOver = Math.round(natural - window.innerHeight);
			if (naturalOver <= 0) {
				if (zoom !== 1) { zoom = 1; box.style.zoom = ''; }
				return;
			}
			root.style.overflowY = 'hidden';
			if (naturalOver <= 16) return;
			var next = Math.max(0.5, Math.floor((window.innerHeight / natural) * 1000) / 1000);
			if (Math.abs(next - zoom) > 0.002) { zoom = next; box.style.zoom = zoom; }
		}
		function tell() {
			if (parentWin) parentWin.postMessage({ pdfpTpl: 'fit', over: naturalOver, final: true }, '*');
		}
		window.addEventListener('load', function () {
			loadedAt = Date.now();
			squeeze();
			setTimeout(squeeze, 250);
			setTimeout(function () { squeeze(); tell(); }, settleMs);
		});
		if (window.ResizeObserver && box) {
			new ResizeObserver(function () {
				clearTimeout(timer);
				timer = setTimeout(squeeze, 120);
			}).observe(box);
		}

		// Escape: an open lightbox closes first, then the popup steps back.
		document.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape' || document.fullscreenElement) return;
			var lightbox = document.querySelector('.pdfp_fullscreen_opened');
			if (lightbox) lightbox.classList.remove('pdfp_fullscreen_opened');
			else if (parentWin) parentWin.postMessage({ pdfpTpl: 'escape' }, '*');
		});
	})();
	</script>
</body>
</html>
			<?php
			exit;
		}
	}
}
