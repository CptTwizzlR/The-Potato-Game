// Endast Vites lokala devserver. Ingen spelstatus lagras eller laddas upp.
export default function coopDevRelay() {
  const rooms = new Map();
  return { name: 'potato-coop-dev-relay', apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = /^\/__potato_coop\/([a-f0-9]{48})$/.exec(req.url);
        if (!path) return next();
        if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
          res.writeHead(403).end(); return;
        }
        const id = path[1];
        if (req.method === 'GET') {
          if (!rooms.has(id)) rooms.set(id, new Set());
          const listeners = rooms.get(id); listeners.add(res);
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'Connection': 'keep-alive' });
          res.write(': open\n\n');
          const hb = setInterval(() => res.write(': keep-alive\n\n'), 15000);
          res.on('close', () => { clearInterval(hb); listeners.delete(res); if (!listeners.size) rooms.delete(id); });
        } else if (req.method === 'POST') {
          let body = '', tooBig = false;
          req.setEncoding('utf8');
          req.on('data', (b) => {
            if (tooBig) return;
            if (body.length + b.length > 96000) { tooBig = true; res.writeHead(413).end(); return; }
            body += b;
          });
          req.on('end', () => {
            if (tooBig) return;
            try {
              const data = JSON.stringify(JSON.parse(body));
              for (const listener of rooms.get(id) || []) listener.write('data: ' + data + '\n\n');
              res.writeHead(204).end();
            } catch (_) { res.writeHead(400).end(); }
          });
        } else res.writeHead(405).end();
      });
    },
  };
}
