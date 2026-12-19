import { nextSendAttemptAt } from "../next-send-attempt-at";

const now = new Date("2026-01-01T10:00:00Z");
const minutesLater = (d: Date | null) =>
  d === null ? null : (d.getTime() - now.getTime()) / 60_000;

describe("nextSendAttemptAt", () => {
  it("doubles the wait after each failed try", () => {
    expect([1, 2, 3, 4].map((a) => minutesLater(nextSendAttemptAt(a, 5, now))))
      .toEqual([5, 10, 20, 40]);
  });

  it("stops once the attempts are spent", () => {
    expect(nextSendAttemptAt(5, 5, now)).toBeNull();
    expect(nextSendAttemptAt(6, 5, now)).toBeNull();
  });
});
