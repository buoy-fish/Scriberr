/**
 * Notice when a reverse proxy in front of the app (Cloudflare Access,
 * oauth2-proxy, Authelia...) has signed the browser out.
 *
 * Such a proxy answers API calls with a redirect to its login page on another
 * origin. fetch follows it, CORS blocks it, and the caller only sees
 * "TypeError: Failed to fetch", the same as being offline. To tell the two
 * apart, a failed same-origin call is followed by one probe that does not
 * follow redirects: an opaque redirect means the proxy wants a login.
 */
type GuardOptions = {
	/** A cheap same-origin GET that never redirects by itself. */
	probeUrl: string;
	onSignedOut: () => void;
	onReachable: () => void;
};

export function guardFetch(
	fetchImpl: typeof fetch,
	{ probeUrl, onSignedOut, onReachable }: GuardOptions,
): typeof fetch {
	return async (input, init) => {
		// The app calls its own API with relative URLs; leave anything else alone.
		if (typeof input !== "string" || !input.startsWith("/")) {
			return fetchImpl(input, init);
		}
		try {
			const res = await fetchImpl(input, init);
			onReachable();
			return res;
		} catch (error) {
			if (error instanceof TypeError && (await isLoginRedirect())) {
				onSignedOut();
			}
			throw error;
		}
	};

	async function isLoginRedirect(): Promise<boolean> {
		try {
			const probe = await fetchImpl(probeUrl, {
				redirect: "manual",
				cache: "no-store",
			});
			return probe.type === "opaqueredirect";
		} catch {
			return false; // offline or server down: not a sign-out
		}
	}
}
