import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  // Window controls
  minimize:    () => ipcRenderer.send("window:minimize"),
  maximize:    () => ipcRenderer.send("window:maximize"),
  close:       () => ipcRenderer.send("window:close"),
  isMaximized: () => ipcRenderer.invoke("window:is-maximized"),

  // Dialogs
  saveDialog: (opts) => ipcRenderer.invoke("dialog:save", opts),
  openDialog: (opts) => ipcRenderer.invoke("dialog:open", opts),

  // Shell
  openExternal: (url) => ipcRenderer.send("shell:open", url),

  // App info
  getVersion:  () => ipcRenderer.invoke("app:version"),
  getPlatform: () => ipcRenderer.invoke("app:platform"),

  // Deep links from LTD Hub Desktop
  onDeepLink: (cb) => {
    ipcRenderer.on("deep-link", cb);
    return () => ipcRenderer.removeListener("deep-link", cb);
  },
});
