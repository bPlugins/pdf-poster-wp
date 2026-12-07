// bpl-tools strings get the plugin's text domain while it builds (see ../bpl-tools/i18n/readme.md).
module.exports = {
	presets: ['@wordpress/babel-preset-default'],
	plugins: [['../bpl-tools/i18n/babel-plugin-text-domain', { domain: 'pdf-poster' }]]
};
