import { app, BrowserWindow, ipcMain, shell, dialog, Menu, session } from "electron";
import { join } from "path";

const isDev = !app.isPackaged;

let mainWindow   = null;
let pendingRoute = null; // route received before window was ready

// ── Deep link handler ─────────────────────────────────────────────────────────
function handleDeepLink(url) {
  try {
    const parsed = new URL(url);
    const host   = parsed.hostname; // e.g. "plan", "dashboard", "new-plan"
    const param  = parsed.pathname.replace(/^\//, ""); // e.g. "abc-123"

    let route = "/dashboard";
    if (host === "plan" && param)       route = `/plans/${param}`;
    else if (host === "new-plan")       route = "/new-plan";
    else if (host === "predictive")     route = "/predictive";
    else if (host === "ai-chat")        route = "/ai-chat";
    else if (host === "financial")      route = "/financial";
    else if (host === "market")         route = "/market";

    if (mainWindow?.webContents) {
      mainWindow.webContents.send("deep-link", route);
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    } else {
      pendingRoute = route; // deliver once window is ready
    }
  } catch (e) {
    console.error("[DeepLink] Failed to parse:", url, e);
  }
}

// ── macOS: open-url must be registered before app.whenReady ──────────────────
app.on("open-url", (event, url) => {
  event.preventDefault();
  handleDeepLink(url);
});

// ── Single-instance lock (also handles Windows/Linux deep links) ──────────────
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}

app.on("second-instance", (_event, commandLine) => {
  // Windows/Linux: URL is the last argument
  const deepLinkUrl = commandLine.find((arg) => arg.startsWith("bizplans://"));
  if (deepLinkUrl) handleDeepLink(deepLinkUrl);
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "hidden",
    frame: process.platform !== "win32",
    backgroundColor: "#07060f",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: join(__dirname, "../../resources/icon.png"),
  });

  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
    // Deliver any deep-link that arrived before the window was ready
    if (pendingRoute) {
      mainWindow.webContents.send("deep-link", pendingRoute);
      pendingRoute = null;
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  if (isDev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }

  // Remove default menu
  Menu.setApplicationMenu(null);
}

// ── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  // ── Register bizplans:// deep-link protocol ───────────────────────────────
  app.setAsDefaultProtocolClient("bizplans");

  // ── CSP: allow Supabase + OpenRouter connections ──────────────────────────
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [
          [
            "default-src 'self' 'unsafe-inline' 'unsafe-eval'",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
            "style-src 'self' 'unsafe-inline'",
            "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://openrouter.ai https://api.openai.com https://generativelanguage.googleapis.com",
            "img-src 'self' data: https: blob:",
            "font-src 'self' data:",
          ].join("; "),
        ],
      },
    });
  });

  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// ── IPC: window controls ──────────────────────────────────────────────────────
ipcMain.on("window:minimize", () => mainWindow?.minimize());
ipcMain.on("window:maximize", () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on("window:close", () => mainWindow?.close());
ipcMain.handle("window:is-maximized", () => mainWindow?.isMaximized() ?? false);

// ── IPC: dialog ───────────────────────────────────────────────────────────────
ipcMain.handle("dialog:save", async (_event, opts) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: opts.filename || "plano-de-negocios.json",
    filters: opts.filters || [{ name: "JSON", extensions: ["json"] }],
  });
  return result;
});

ipcMain.handle("dialog:open", async (_event, opts) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: opts.filters || [{ name: "JSON", extensions: ["json"] }],
  });
  return result;
});

// ── IPC: shell ────────────────────────────────────────────────────────────────
ipcMain.on("shell:open", (_event, url) => shell.openExternal(url));

// ── IPC: app info ─────────────────────────────────────────────────────────────
ipcMain.handle("app:version", () => app.getVersion());
ipcMain.handle("app:platform", () => process.platform);
