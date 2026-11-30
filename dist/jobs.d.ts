import { type Logger } from './logger.js';
type Handler<T> = (data: T) => Promise<void>;
interface JobDef {
    handler: Handler<any>;
    retryLimit: number;
    retryDelay: number;
    expireInSeconds: number;
}
export interface Schedule {
    name: string;
    cron: string;
    data?: object;
}
export declare function createJobs(opts: {
    databaseUrl: string;
    enabled?: boolean;
    schema?: string;
    tz?: string;
    logger?: Logger;
}): {
    defineJob: <T extends object = object>(name: string, handler: Handler<T>, o?: Partial<Omit<JobDef, "handler">>) => void;
    enqueue: <T extends object>(name: string, data: T, o?: {
        singletonKey?: string;
        startAfter?: Date;
    }) => Promise<void>;
    start: (schedules?: Schedule[]) => Promise<void>;
    stop: () => Promise<void>;
    running: () => boolean;
    names: () => string[];
};
export type Jobs = ReturnType<typeof createJobs>;
export {};
