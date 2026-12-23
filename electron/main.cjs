const { app, BrowserWindow, dialog } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 960, minWidth: 900, minHeight: 650,
    backgroundColor: "#0c0d10",
    title: "Bulk Logo Studio",
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, "..", "www", "index.html"));
}

function configureUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("error", error => console.error("Auto update error:", error));
  autoUpdater.on("update-available", info => {
    console.log("Bulk Logo Studio update available:", info.version);
  });
  autoUpdater.on("update-downloaded", info => {
    dialog.showMessageBox({
      type: "info",
      title: "تحديث جاهز",
      message: "تم تنزيل تحديث Bulk Logo Studio (" + info.version + ").",
      detail: "سيتم تثبيت التحديث وإعادة تشغيل البرنامج عند إغلاقه.",
      buttons: ["حسنًا"]
    });
  });
  setTimeout(() => autoUpdater.checkForUpdates().catch(error => {
    console.error("Could not check for updates:", error);
  }), 5000);
}

app.whenReady().then(() => {
  app.setAppUserModelId("com.abdomaki.bulklogostudio");
  createWindow();
  configureUpdates();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
