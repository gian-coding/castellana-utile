#!/usr/bin/env python3
"""Local preview. Binds to loopback only; serves the project without dependencies."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import errno
import threading
import webbrowser

ROOT=Path(__file__).resolve().parents[1]

class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'}
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','strict-origin-when-cross-origin')
        super().end_headers()

def main():
    parser=argparse.ArgumentParser(description='Anteprima locale di Castellana Utile')
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--no-browser',action='store_true')
    args=parser.parse_args()
    server=None
    for port in range(args.port,args.port+10):
        try:
            server=ThreadingHTTPServer(('127.0.0.1',port),partial(Handler,directory=str(ROOT)))
            break
        except OSError as error:
            if error.errno == errno.EADDRINUSE:
                continue
            raise SystemExit(f'Impossibile avviare il server locale: {error}. Consenti le connessioni locali al processo Python.') from error
    if server is None:
        raise SystemExit('Nessuna porta disponibile. Scegli una porta con --port 9000.')
    url=f'http://127.0.0.1:{server.server_port}/'
    print(f'Castellana Utile: {url}\nPremi Ctrl+C per fermare il server.',flush=True)
    if not args.no_browser:
        threading.Timer(.5,lambda:webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nAnteprima chiusa.')
    finally:
        server.server_close()

if __name__=='__main__':main()
