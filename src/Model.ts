export interface Irequest {
    headers: Record<string, string | string[] | undefined>;
    cookies: Record<string, string>;
    user?: Record<string, unknown>;
    body: {
        user?: Record<string, unknown>;
    };
}

export interface Iresponse {
    locals: Record<string, unknown>;
    status(code: number): Iresponse;
    send(data: Record<string, unknown>): Iresponse;
    cookie(name: string, value: string, options?: Record<string, unknown>): Iresponse;
}

export type TvalidatorBearer = (token: string) => Promise<string>;

export type TvalidatorBasic = (username: string, password: string) => Promise<string>;

export type Tmiddleware = (request: Irequest, response: Iresponse, next: (error?: Error) => void) => void;
