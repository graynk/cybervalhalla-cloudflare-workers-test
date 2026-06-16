import * as cheerio from 'cheerio';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

export const defaultHeaders = {
	'User-Agent': USER_AGENT,
};

export function sanitizeContent(html?: string | null): string {
	if (!html) return '';

	const $ = cheerio.load(html, undefined, false);

	$('.rsshub-quote, blockquote, .tgme_widget_message_author_name, .tgme_widget_message_forwarded_from').remove();

	$('a:empty').remove();

	return $.html()
		.trim()
		.replace(/^(?:\s*<br\s*\/?>\s*)+|(?:\s*<br\s*\/?>\s*)+$/gi, '');
}

export function extractYoutubeEmbed(content?: string | null) {
	if (!content) return null;

	const match = content.match(/https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/[^\s<"']+/i);

	return match
		? {
				type: 'youtube' as const,
				link: match[0],
			}
		: null;
}

export function parseUnixDate(value?: string | null): number {
	if (!value) {
		return 0;
	}

	const timestamp = new Date(value).getTime();

	return Number.isNaN(timestamp) ? 0 : Math.floor(timestamp / 1000);
}

export async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
	return fetch(url, {
		signal: AbortSignal.timeout(12000),
	});
}
