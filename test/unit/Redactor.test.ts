import { describe, it, expect } from "vitest"
import { redactSecrets } from "../../src/security/Redactor"

describe("Redactor", () => {
  it("redacts API keys", () => {
    expect(redactSecrets("api_key=sk-abc123def456ghi789")).toContain("[REDACTED]")
  })

  it("redacts Bearer tokens", () => {
    expect(redactSecrets("Authorization: Bearer abc123def456")).toContain("[REDACTED]")
  })

  it("redacts password= patterns", () => {
    expect(redactSecrets("password=supersecret123")).toContain("[REDACTED]")
  })

  it("redacts secret= patterns", () => {
    expect(redactSecrets("secret=mysecretkey12345678")).toContain("[REDACTED]")
  })

  it("redacts OpenAI sk- keys", () => {
    expect(redactSecrets("using sk-abcdefghijklmnopqrstuvwxyz123456")).toContain("[REDACTED]")
  })

  it("does not redact normal text", () => {
    const normal = "This is a normal sentence about API documentation."
    expect(redactSecrets(normal)).toBe(normal)
  })
})
