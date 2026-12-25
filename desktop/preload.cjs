const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("woodo", { pdf: (name) => ipcRenderer.invoke("pdf", name) });
