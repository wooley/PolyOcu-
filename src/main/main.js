const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { initializeDatabase, getImages, addImage, updateImageDescription, getTags, addTag, addImageTag, removeImageTag, getTagsForImage, getImagesByTag, getImageById, addRootDirectory, getRootDirectories, clearRootDirectories } = require('./database');

// Settings file path (using app.getPath('userData') for cross-platform persistence)
const settingsPath = path.join(app.getPath('userData'), 'settings.json');

// Settings functions
function readSettings() {
    if (fs.existsSync(settingsPath)) {
        try {
            return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        } catch (error) {
            console.error('Error reading settings file:', error);
            return {}; // Return empty settings on error
        }
    }
    return {};
}

function writeSettings(settings) {
    try {
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    } catch (error) {
        console.error('Error writing settings file:', error);
    }
}

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        autoHideMenuBar: true,
        menu: null,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    // Open the DevTools.
    // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
    initializeDatabase();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Helper to get image files from a directory (recursive)
async function getImageFilesInDirectory(dirPath) {
    let imageFiles = [];
    const files = await fs.promises.readdir(dirPath, { withFileTypes: true });
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];

    for (const file of files) {
        const fullPath = path.join(dirPath, file.name);
        if (file.isDirectory()) {
            imageFiles = imageFiles.concat(await getImageFilesInDirectory(fullPath));
        } else if (file.isFile()) {
            const ext = path.extname(file.name).toLowerCase();
            if (imageExtensions.includes(ext)) {
                imageFiles.push(fullPath);
            }
        }
    }
    return imageFiles;
}

// Helper to get directory structure
async function getDirectoryStructure(dirPath) {
    const structure = { name: path.basename(dirPath), path: dirPath, type: 'directory', children: [] };
    const files = await fs.promises.readdir(dirPath, { withFileTypes: true });

    for (const file of files) {
        const fullPath = path.join(dirPath, file.name);
        if (file.isDirectory()) {
            structure.children.push(await getDirectoryStructure(fullPath));
        } else if (file.isFile()) {
            const ext = path.extname(file.name).toLowerCase();
            const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
            if (imageExtensions.includes(ext)) {
                structure.children.push({ name: file.name, path: fullPath, type: 'file' });
            }
        }
    }
    return structure;
}


// IPC Handlers
ipcMain.handle('open-directory-and-add-images', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory']
    });

    if (canceled || filePaths.length === 0) {
        return { success: false, message: 'No directory selected' };
    }

    const selectedDirectory = filePaths[0];
    console.log('Selected directory:', selectedDirectory);

    try {
        const imageFiles = await getImageFilesInDirectory(selectedDirectory);
        let addedCount = 0;
        for (const filePath of imageFiles) {
            const result = await addImage(filePath);
            if (result.success) {
                addedCount++;
            }
        }
        if (addedCount > 0) {
            const addRootDirResult = await addRootDirectory(selectedDirectory);
            console.log('addRootDirectory result:', addRootDirResult);
        }
        return { success: true, addedCount: addedCount, rootPath: selectedDirectory };
    } catch (error) {
        console.error('Error processing directory:', error);
        return { success: false, message: error.message };
    }
});

ipcMain.handle('get-root-directories', async () => {
    return await getRootDirectories();
});

ipcMain.handle('select-export-directory', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory']
    });

    if (!canceled && filePaths.length > 0) {
        const settings = readSettings();
        settings.exportDirectory = filePaths[0];
        writeSettings(settings);
        return { success: true, path: filePaths[0] };
    }
    return { success: false };
});

ipcMain.handle('get-export-directory', async () => {
    const settings = readSettings();
    return settings.exportDirectory || null;
});

ipcMain.handle('export-image', async (event, imagePath) => {
    const settings = readSettings();
    const exportDir = settings.exportDirectory;

    if (!exportDir) {
        return { success: false, message: '请先在设置中设置导出目录！' };
    }

    if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir, { recursive: true });
    }

    const fileName = path.basename(imagePath);
    const destinationPath = path.join(exportDir, fileName);

    try {
        await fs.promises.copyFile(imagePath, destinationPath);
        return { success: true, message: `图片已导出到: ${destinationPath}` };
    } catch (error) {
        console.error('Error exporting image:', error);
        return { success: false, message: `导出失败: ${error.message}` };
    }
});

ipcMain.handle('clear-root-directories', async () => {
    return await clearRootDirectories();
});

ipcMain.handle('get-images', async () => {
    return await getImages();
});

ipcMain.handle('add-image', async (event, filePath) => {
    return await addImage(filePath);
});

ipcMain.handle('update-image-description', async (event, id, description) => {
    return await updateImageDescription(id, description);
});

ipcMain.handle('get-tags', async () => {
    return await getTags();
});

ipcMain.handle('add-tag', async (event, tagName) => {
    return await addTag(tagName);
});

ipcMain.handle('add-image-tag', async (event, imageId, tagId) => {
    return await addImageTag(imageId, tagId);
});

ipcMain.handle('remove-image-tag', async (event, imageId, tagId) => {
    return await removeImageTag(imageId, tagId);
});

ipcMain.handle('get-tags-for-image', async (event, imageId) => {
    return await getTagsForImage(imageId);
});

ipcMain.handle('get-images-by-tag', async (event, tagId) => {
    return await getImagesByTag(tagId);
});

ipcMain.handle('get-directory-tree', async (event, rootPath) => {
    try {
        return await getDirectoryStructure(rootPath);
    } catch (error) {
        console.error('Error getting directory tree:', error);
        return null;
    }
});

ipcMain.handle('get-images-in-directory', async (event, dirPath) => {
    try {
        const images = await getImages(); // Get all images from DB
        const filteredImages = images.filter(img => img.file_path.startsWith(dirPath));
        return filteredImages;
    } catch (error) {
        console.error('Error getting images in directory:', error);
        return [];
    }
});

ipcMain.handle('import-description-from-txt', async (event, imageId) => {
    try {
        const image = (await getImageById(imageId))[0];
        if (!image) {
            return { success: false, message: 'Image not found' };
        }

        const imagePath = image.file_path;
        const txtPath = imagePath.substring(0, imagePath.lastIndexOf('.')) + '.txt';

        if (fs.existsSync(txtPath)) {
            const description = await fs.promises.readFile(txtPath, 'utf8');
            await updateImageDescription(imageId, description.trim());
            return { success: true, description: description.trim() };
        } else {
            return { success: false, message: 'TXT file not found for this image' };
        }
    } catch (error) {
        console.error('Error importing description from TXT:', error);
        return { success: false, message: error.message };
    }
});