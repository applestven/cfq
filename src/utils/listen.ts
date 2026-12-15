import type http from 'node:http';

export interface ListenResult {
  port: number;
  host: string;
}

/**
 * Listen on startPort; if EADDRINUSE, try startPort+1, +2, ... up to maxAttempts.
 */
export function listenWithPortFallback(
  server: http.Server,
  host: string,
  startPort: number,
  maxAttempts = 20,
): Promise<ListenResult> {
  return new Promise((resolve, reject) => {
    let port = startPort;
    let attempts = 0;

    const tryListen = () => {
      attempts += 1;
      const onError = (err: NodeJS.ErrnoException) => {
        server.off('listening', onListening);
        if (err.code === 'EADDRINUSE' && attempts < maxAttempts) {
          port += 1;
          tryListen();
          return;
        }
        reject(err);
      };

      const onListening = () => {
        server.off('error', onError);
        resolve({ port, host });
      };

      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(port, host);
    };

    tryListen();
  });
}
