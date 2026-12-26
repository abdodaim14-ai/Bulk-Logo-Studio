const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const fs = require("node:fs/promises");
const { autoUpdater } = require("electron-updater");
const path = require("path");

ipcMain.handle("bulk-logo:save-folder", async (_event, payload) => {
  const folderName = String(payload?.folderName || "Bulk-Logo-Studio-Images")
    .replace(/[\\/:*?"<>|]/g, "-").replace(/[. ]+$/g, "").slice(0, 80) || "Bulk-Logo-Studio-Images";
  const files = Array.isArray(payload?.files) ? payload.files : [];
  if (!files.length) throw new Error("No images to save.");
  const picked = await dialog.showOpenDialog({
    title: "اختار المكان اللي هيتحفظ فيه مجلد الصور",
    properties: ["openDirectory", "createDirectory"]
  });
  if (picked.canceled || !picked.filePaths?.[0]) return { canceled: true };
  const root = path.join(picked.filePaths[0], folderName);
  await fs.mkdir(root, { recursive: true });
  let savedCount = 0;
  for (const file of files) {
    const parts = String(file.path || file.name || "image.png").replace(/\\/g, "/")
      .split("/").filter(part => part && part !== "." && part !== "..")
      .map(part => part.replace(/[\\:*?"<>|]/g, "_"));
    if (!parts.length) continue;
    const destination = path.resolve(root, ...parts);
    if (!destination.startsWith(root + path.sep)) continue;
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, Buffer.from(file.data));
    savedCount++;
  }
  return { canceled: false, savedCount, folderName };
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 960, minWidth: 900, minHeight: 650,
    backgroundColor: "#0c0d10",
    title: "Bulk Logo Studio",
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, "preload.cjs") }
  });
  win.loadFile(path.join(__dirname, "..", "www", "index.html"));
}

function configureUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.autoRunAppAfterInstall = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.on("error", error => console.error("Auto update error:", error));
  autoUpdater.on("update-available", info => {
    console.log("Bulk Logo Studio update available:", info.version);
  });
  autoUpdater.on("update-not-available", info => {
    console.log("Bulk Logo Studio is up to date:", info.version);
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
  const check = () => autoUpdater.checkForUpdates().catch(error => {
    console.error("Could not check for updates:", error);
  });
  setTimeout(check, 10000);
  setInterval(check, 4 * 60 * 60 * 1000);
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
