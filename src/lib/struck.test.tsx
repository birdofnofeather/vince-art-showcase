import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { struck } from "./struck";

describe("struck", () => {
  it("returns plain text unchanged", () => {
    expect(struck("nothing to strike")).toBe("nothing to strike");
  });

  it("strikes only the marked spans and keeps the rest", () => {
    const { container } = render(<p>{struck("His brother Ted~~, his art agent,~~ is gone. ~~Carries it out~~")}</p>);
    const s = container.querySelectorAll("s");
    expect(s).toHaveLength(2);
    expect(s[0].textContent).toBe("no longer true: , his art agent,");
    expect(s[1].textContent).toBe("no longer true: Carries it out");
    expect(container.textContent).not.toContain("~~");
    expect(container.textContent).toContain("His brother Ted");
  });
});
