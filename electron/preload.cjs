const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("bulkLogoDesktop", {
  saveFolder: (folderName, files) =>
    ipcRenderer.invoke("bulk-logo:save-folder", { folderName, files })
});
