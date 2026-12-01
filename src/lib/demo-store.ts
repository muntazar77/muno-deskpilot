import fs from "node:fs";
import path from "node:path";
import { createInitialDemoState, DemoDatabaseState } from "@/lib/demo-data";

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "demo-store.json");

declare global {
  var __deskpilotDemoStore: DemoDatabaseState | undefined;
}

export function readDemoStore(): DemoDatabaseState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as DemoDatabaseState;
      if (parsed && Array.isArray(parsed.tickets) && Array.isArray(parsed.profiles)) {
        globalThis.__deskpilotDemoStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to in-memory state if disk read fails
  }

  if (!globalThis.__deskpilotDemoStore) {
    globalThis.__deskpilotDemoStore = createInitialDemoState();
    writeDemoStore(globalThis.__deskpilotDemoStore);
  }

  return globalThis.__deskpilotDemoStore;
}

export function writeDemoStore(state: DemoDatabaseState): void {
  globalThis.__deskpilotDemoStore = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf-8");
  } catch {
    // Ignore write errors in read-only serverless environments (state remains in globalThis)
  }
}

export function resetDemoStore(): DemoDatabaseState {
  const fresh = createInitialDemoState();
  writeDemoStore(fresh);
  return fresh;
}
