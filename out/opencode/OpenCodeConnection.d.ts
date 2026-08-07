import type { StateStore } from "../state/StateStore";
export declare class OpenCodeConnection {
    private client;
    private eventSource;
    private store;
    private logFn;
    private batcher;
    private reconnectTimer;
    private reconnectDelay;
    private maxReconnectDelay;
    private disposed;
    private url;
    private debug;
    constructor(store: StateStore, logFn: (msg: string) => void, getConfig: () => {
        url: string;
        debug: boolean;
    });
    get isConnected(): boolean;
    connect(): Promise<void>;
    disconnect(): void;
    reconnect(): Promise<void>;
    private scheduleReconnect;
    private loadSessions;
    private startSSE;
    private stopSSE;
    private handleEvent;
    abortSession(sessionId: string): Promise<void>;
    selectSession(sessionId: string): Promise<void>;
    private log;
    dispose(): void;
}
//# sourceMappingURL=OpenCodeConnection.d.ts.map