#!/usr/bin/env perl
# Iframes that load a fixed remote page: the author's demo, video or ad pages, which wp.org reviewers flag
# (Guideline 7). An iframe whose src comes from a variable shows the user's own content (a document or
# media viewer) and is not reported; a fixed host with a variable part (a viewer service) is left to the
# outside-host rules, which check the readme's External Services section.
#
#   perl iframes.pl <files...>    prints file<TAB>line<TAB>url per hit
# "wporg-ci-ignore iframe: <reason>" on the line or the line above accepts a hit.
use strict;
use warnings;

my $open = qr/<iframe\b|createElement\(\s*["']iframe["']|jsxs?\)?\(\s*["']iframe["']/;
# A remote address: with a scheme or //, or a bare domain written without one (example.netlify.app/page).
my $host = qr/(?:https?:)?\/\/[^"'`\s]*?|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|app|dev|co|info|xyz|site|me|page|online|cloud)(?:[\/?#][^"'`\s]*?)?/i;
my $src  = qr/\bsrc\s*[:=]\s*\{?\s*(["'`])($host)\1/;
my $ign  = qr/wporg-ci-ignore\s+[\w,\s-]*\biframe\b[\w,\s-]*:\s*\S/;

for my $file (@ARGV) {
	open(my $fh, '<', $file) or next;
	local $/;
	my $code = <$fh>;
	close $fh;
	next unless defined $code && $code =~ $open;
	my @lines = split /\n/, $code, -1;
	while ($code =~ /$open/g) {
		my $at = $-[0];
		# Look at this tag only: up to the end of the element, or the next iframe.
		my $window = substr($code, $at, 600);
		$window =~ s/(?<!=)>.*//s if $window =~ /^<iframe/;
		next unless $window =~ $src;
		my $url = $2;
		next if $url =~ /\$\{|<\?|\{\{/;    # built from a value: the user's content or a service
		my $line = (substr($code, 0, $at) =~ tr/\n//) + 1;
		my $here = $lines[$line - 1] // '';
		my $prev = $line > 1 ? $lines[$line - 2] : '';
		next if $here =~ m{^\s*(//|#(?!\[)|\*|/\*)};    # a commented-out line is not code
		next if $here =~ $ign || $prev =~ $ign;
		print "$file\t$line\t$url\n";
	}
}
