// [Oultra29] Shim deklarasi minimal Node untuk typecheck offline SI-PANTAU KONSTRUKSI
declare module 'node:http' {
  export interface IncomingMessage {
    method?: string;
    url?: string;
    headers: Record<string, string | string[] | undefined>;
  }

  export interface ServerResponse {
    setHeader(name: string, value: string): void;
    writeHead(statusCode: number): void;
    end(chunk?: string): void;
  }

  export interface Server {
    listen(port: number, host: string, callback?: () => void): void;
  }

  export function createServer(
    listener: (req: IncomingMessage, res: ServerResponse) => void
  ): Server;

  const http: { createServer: typeof createServer };
  export default http;
}

declare const process: {
  env: Record<string, string | undefined>;
};