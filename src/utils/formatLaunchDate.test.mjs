import assert from "node:assert/strict";
import { test } from "node:test";
import formatLaunchDate from "./formatLaunchDate.ts";

test("launch month is the same in every build timezone", () => {
    const original = process.env.TZ;
    try {
        for (const tz of ["America/Los_Angeles", "UTC", "Pacific/Auckland"]) {
            process.env.TZ = tz;
            assert.equal(formatLaunchDate(new Date("2023-06-01")), "Jun 2023", tz);
            assert.equal(formatLaunchDate(new Date("2023-12-31"), "long"), "December 2023", tz);
        }
    } finally {
        if (original === undefined) delete process.env.TZ;
        else process.env.TZ = original;
    }
});
