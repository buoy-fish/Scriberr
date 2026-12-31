import { describe, expect, it } from "vitest";
import { uploadAll } from "./uploadAll";

describe("uploadAll", () => {
	it("reports a failed upload instead of swallowing it", async () => {
		const seen: Array<[number, unknown]> = [];
		const boom = new TypeError("Failed to fetch");

		const result = await uploadAll(
			["a", "b"],
			async (item) => {
				if (item === "a") throw boom;
			},
			(index, error) => seen.push([index, error]),
		);

		expect(result).toEqual({ succeeded: 1, failed: 1 });
		expect(seen).toEqual([
			[0, boom],
			[1, undefined],
		]);
	});
});
