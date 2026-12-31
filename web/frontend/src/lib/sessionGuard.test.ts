import { describe, expect, it, vi } from "vitest";
import { guardFetch } from "./sessionGuard";

const PROBE = "/api/v1/auth/registration-status";

function setup(fetchImpl: typeof fetch) {
	const onSignedOut = vi.fn();
	const onReachable = vi.fn();
	const guarded = guardFetch(fetchImpl, {
		probeUrl: PROBE,
		onSignedOut,
		onReachable,
	});
	return { guarded, onSignedOut, onReachable };
}

describe("guardFetch", () => {
	it("flags a gateway sign-out when a failed call's probe is a login redirect", async () => {
		const failure = new TypeError("Failed to fetch");
		const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
			// A reverse proxy's login redirect: following it dies on CORS,
			// not following it yields an opaque redirect.
			if (init?.redirect === "manual") {
				return { type: "opaqueredirect" } as Response;
			}
			throw failure;
		}) as unknown as typeof fetch;
		const { guarded, onSignedOut, onReachable } = setup(fetchImpl);

		await expect(guarded("/api/v1/profiles/")).rejects.toBe(failure);

		expect(fetchImpl).toHaveBeenLastCalledWith(PROBE, {
			redirect: "manual",
			cache: "no-store",
		});
		expect(onSignedOut).toHaveBeenCalledTimes(1);
		expect(onReachable).not.toHaveBeenCalled();
	});

	it("does not flag a sign-out when the network is simply down", async () => {
		const failure = new TypeError("Failed to fetch");
		const fetchImpl = vi.fn(async () => {
			throw failure;
		}) as unknown as typeof fetch;
		const { guarded, onSignedOut } = setup(fetchImpl);

		await expect(guarded("/api/v1/profiles/")).rejects.toBe(failure);

		expect(onSignedOut).not.toHaveBeenCalled();
	});

	it("reports the API reachable again once a call gets any response", async () => {
		const res = { status: 401 } as Response;
		const fetchImpl = vi.fn(async () => res) as unknown as typeof fetch;
		const { guarded, onSignedOut, onReachable } = setup(fetchImpl);

		await expect(guarded("/api/v1/profiles/")).resolves.toBe(res);

		expect(onReachable).toHaveBeenCalledTimes(1);
		expect(onSignedOut).not.toHaveBeenCalled();
	});

	it("leaves cross-origin calls and aborted calls alone", async () => {
		const aborted = new DOMException("aborted", "AbortError");
		const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
			if (input === "/api/v1/slow") throw aborted;
			return {} as Response;
		}) as unknown as typeof fetch;
		const { guarded, onSignedOut, onReachable } = setup(fetchImpl);

		await guarded("https://example.com/x");
		await expect(guarded("/api/v1/slow")).rejects.toBe(aborted);

		expect(fetchImpl).toHaveBeenCalledTimes(2); // no probe
		expect(onSignedOut).not.toHaveBeenCalled();
		expect(onReachable).not.toHaveBeenCalled();
	});
});
