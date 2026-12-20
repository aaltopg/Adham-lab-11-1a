import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const tokens = readFileSync(new URL("../styles/visual-identity.css", import.meta.url), "utf8");
const entry = readFileSync(new URL("../main.tsx", import.meta.url), "utf8");

describe("ADHAM LAB visual identity tokens", () => {
  it.each([
    ["deep navy", "--al11-deep-navy", "#090B18"],
    ["obsidian", "--al11-obsidian", "#10172B"],
    ["ink", "--al11-ink", "#070B14"],
    ["outfit", "--al11-outfit", "#1A2A44"],
    ["purple", "--al11-purple", "#BA29E2"],
    ["cyan", "--al11-cyan", "#B0F9FF"],
    ["gold", "--al11-gold", "#FFC66B"],
    ["skin", "--al11-skin", "#F7C9A9"],
    ["metal", "--al11-metal", "#ADB4BB"],
    ["hair", "--al11-hair", "#1B181B"],
    ["white", "--al11-white", "#FFFFFF"],
  ])("defines the approved %s token", (_label, name, value) => {
    expect(tokens).toContain(`${name}: ${value};`);
  });

  it("provides local-first Lalezar and Cairo font stacks", () => {
    expect(tokens).toContain('"Lalezar", "Cairo"');
    expect(tokens).toContain('"Cairo", system-ui');
    expect(tokens).not.toContain("@import");
  });

  it("loads the visual identity stylesheet globally", () => {
    expect(entry).toContain('import "./styles/visual-identity.css";');
  });
});
