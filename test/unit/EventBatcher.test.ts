import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { EventBatcher } from "../../src/events/EventBatcher"
import type { NormalizedAgentEvent } from "../../src/events/EventTypes"

function makeEvent(type: string, overrides?: Partial<NormalizedAgentEvent>): NormalizedAgentEvent {
  return {
    id: `evt_${Date.now()}_${Math.random()}`,
    timestamp: Date.now(),
    type: type as any,
    source: "opencode",
    title: type,
    ...overrides,
  }
}

describe("EventBatcher", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("batches multiple events into a single flush", () => {
    const flush = vi.fn()
    const batcher = new EventBatcher(flush)

    batcher.push(makeEvent("TOOL_STARTED"))
    batcher.push(makeEvent("TOOL_FINISHED"))
    batcher.push(makeEvent("FILE_EDITED"))

    batcher.flush()
    expect(flush).toHaveBeenCalledTimes(1)
    expect(flush).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ type: "TOOL_STARTED" }),
      expect.objectContaining({ type: "TOOL_FINISHED" }),
      expect.objectContaining({ type: "FILE_EDITED" }),
    ]))
  })

  it("coalesces rapid events of the same type", () => {
    const flush = vi.fn()
    const batcher = new EventBatcher(flush)

    const now = Date.now()
    batcher.push(makeEvent("MESSAGE_PART_UPDATED", { timestamp: now }))
    batcher.push(makeEvent("MESSAGE_PART_UPDATED", { timestamp: now + 10 }))
    batcher.push(makeEvent("MESSAGE_PART_UPDATED", { timestamp: now + 20 }))

    batcher.flush()
    expect(flush).toHaveBeenCalledTimes(1)
    expect(flush).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ type: "MESSAGE_PART_UPDATED" }),
    ]))
    expect(flush.mock.calls[0][0]).toHaveLength(1)
  })

  it("does not coalesce events of different types", () => {
    const flush = vi.fn()
    const batcher = new EventBatcher(flush)

    batcher.push(makeEvent("TOOL_STARTED"))
    batcher.push(makeEvent("FILE_EDITED"))

    batcher.flush()
    expect(flush).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ type: "TOOL_STARTED" }),
      expect.objectContaining({ type: "FILE_EDITED" }),
    ]))
    expect(flush.mock.calls[0][0]).toHaveLength(2)
  })

  it("drops events when buffer is full", () => {
    const flush = vi.fn()
    const batcher = new EventBatcher(flush)

    for (let i = 0; i < 150; i++) {
      batcher.push(makeEvent("TOOL_STARTED", { timestamp: Date.now() + i * 100 }))
    }

    const metrics = batcher.getMetrics()
    expect(metrics.buffered).toBeLessThanOrEqual(100)
    expect(metrics.dropped).toBeGreaterThan(0)
  })

  it("tracks metrics correctly", () => {
    const batcher = new EventBatcher(() => {})

    batcher.push(makeEvent("TOOL_STARTED"))
    batcher.push(makeEvent("FILE_EDITED"))

    const metrics = batcher.getMetrics()
    expect(metrics.received).toBe(2)
    expect(metrics.dropped).toBe(0)
    expect(metrics.buffered).toBe(2)
  })

  it("dispose clears buffer", () => {
    const batcher = new EventBatcher(() => {})
    batcher.push(makeEvent("TOOL_STARTED"))
    batcher.dispose()
    expect(batcher.getMetrics().buffered).toBe(0)
  })
})
