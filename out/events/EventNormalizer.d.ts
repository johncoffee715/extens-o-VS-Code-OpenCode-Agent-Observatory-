import type { NormalizedAgentEvent } from "./EventTypes";
interface RawEvent {
    type: string;
    properties?: Record<string, unknown>;
    sessionID?: string;
    timestamp?: number;
}
export declare function normalizeEvent(raw: RawEvent, sessionId?: string): NormalizedAgentEvent | null;
export {};
//# sourceMappingURL=EventNormalizer.d.ts.map