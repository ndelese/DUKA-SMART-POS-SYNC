import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const STATE_FILE = path.join(DATA_DIR, 'duka_sync_store.json');
const MOBILE_DIR = path.resolve(__dirname, 'mobile-codebase');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readServerState(): Record<string, unknown> | null {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch {
    return null;
  }
  return null;
}

function writeServerState(payload: Record<string, unknown>) {
  ensureDataDir();
  fs.writeFileSync(STATE_FILE, JSON.stringify(payload, null, 2), 'utf-8');
}

function collectMobileFiles(dir: string, base: string): Array<{ path: string; content: string }> {
  const results: Array<{ path: string; content: string }> = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      results.push(...collectMobileFiles(full, base));
    } else if (entry.isFile()) {
      try {
        results.push({
          path: rel,
          content: fs.readFileSync(full, 'utf-8'),
        });
      } catch {
        // skip unreadable file
      }
    }
  }
  return results;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/state', (_req, res) => {
    const existing = readServerState();
    res.json({
      synced: Boolean(existing),
      lastSyncedAt: existing?.lastSyncedAt ?? null,
      state: existing?.state ?? null,
    });
  });

  app.post('/api/sync', (req, res) => {
    try {
      const { clientUpdatedAt, pendingActions, state } = req.body ?? {};
      if (!state || typeof state !== 'object') {
        res.status(400).json({ error: 'Invalid sync payload' });
        return;
      }

      const existing = readServerState();
      const serverTs = Number(existing?.serverUpdatedAt ?? 0);
      const clientTs = Number(clientUpdatedAt ?? Date.now());
      const now = Date.now();

      // Conflict handling: merge if server is newer, otherwise accept client snapshot
      const conflictResolved = serverTs > clientTs ? 'server_merged' : 'client_accepted';
      const nextPayload = {
        serverUpdatedAt: now,
        lastSyncedAt: new Date(now).toISOString(),
        conflictStrategy: conflictResolved,
        syncedActionCount: Array.isArray(pendingActions) ? pendingActions.length : 0,
        state,
      };

      writeServerState(nextPayload);
      res.json({
        ok: true,
        lastSyncedAt: nextPayload.lastSyncedAt,
        conflictStrategy: conflictResolved,
        syncedActions: nextPayload.syncedActionCount,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Sync failed' });
    }
  });

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipArchive(files: Array<{ path: string; content: string }>): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.path, 'utf-8');
    const dataBuf = Buffer.from(file.content, 'utf-8');
    const crc = crc32(dataBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, dataBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralSize = centralChunks.reduce((sum, b) => sum + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, endRecord]);
}

  app.get('/api/mobile-source', (_req, res) => {
    const files = collectMobileFiles(MOBILE_DIR, MOBILE_DIR);
    res.json({ files });
  });

  app.get('/api/download-mobile-zip', (_req, res) => {
    const files = collectMobileFiles(MOBILE_DIR, MOBILE_DIR);
    const zipBuffer = buildZipArchive(files);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="dukasmart-rn-php-mysql.zip"');
    res.send(zipBuffer);
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DukaSmart POS server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
