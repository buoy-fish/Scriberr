import { useEffect } from "react";
import { useAuthStore } from "@/features/auth/store/authStore";

export const SESSION_PROBE_URL = "/api/v1/auth/registration-status";

/**
 * Shown when a login proxy in front of the app has signed the browser out.
 * Signing in happens in a new tab on purpose: reloading this one would throw
 * away whatever is only in memory, such as a recording not yet uploaded.
 */
export function SessionExpiredBanner() {
	const signedOut = useAuthStore((s) => s.gatewaySignedOut);

	// Coming back from the sign-in tab: one call through the guarded fetch
	// clears the flag if the session is good again.
	useEffect(() => {
		if (!signedOut) return;
		const recheck = () => {
			fetch(SESSION_PROBE_URL).catch(() => {});
		};
		window.addEventListener("focus", recheck);
		return () => window.removeEventListener("focus", recheck);
	}, [signedOut]);

	if (!signedOut) return null;

	return (
		<div
			role="alert"
			className="fixed inset-x-0 top-0 z-[100] bg-red-600 px-4 py-2 text-center text-sm font-medium text-white shadow-lg"
		>
			Your sign-in has expired, so nothing can be saved or uploaded.{" "}
			<a href="/" target="_blank" rel="noopener" className="underline">
				Sign in again in a new tab
			</a>
			, then come back here. Don&apos;t reload this page if you have unsaved
			work.
		</div>
	);
}
