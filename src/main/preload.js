const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    openDirectoryAndAddImages: () => ipcRenderer.invoke('open-directory-and-add-images'),
    getImages: () => ipcRenderer.invoke('get-images'),
    addImage: (filePath) => ipcRenderer.invoke('add-image', filePath),
    updateImageDescription: (id, description) => ipcRenderer.invoke('update-image-description', id, description),
    getTags: () => ipcRenderer.invoke('get-tags'),
    addTag: (tagName) => ipcRenderer.invoke('add-tag', tagName),
    addImageTag: (imageId, tagId) => ipcRenderer.invoke('add-image-tag', imageId, tagId),
    removeImageTag: (imageId, tagId) => ipcRenderer.invoke('remove-image-tag', imageId, tagId),
    getTagsForImage: (imageId) => ipcRenderer.invoke('get-tags-for-image', imageId),
    getImagesByTag: (tagId) => ipcRenderer.invoke('get-images-by-tag', tagId),
    importDescriptionFromTxt: (imageId) => ipcRenderer.invoke('import-description-from-txt', imageId),
    getDirectoryTree: (rootPath) => ipcRenderer.invoke('get-directory-tree', rootPath),
    getImagesInDirectory: (dirPath) => ipcRenderer.invoke('get-images-in-directory', dirPath),
    getRootDirectories: () => ipcRenderer.invoke('get-root-directories'),
    clearRootDirectories: () => ipcRenderer.invoke('clear-root-directories'),
    selectExportDirectory: () => ipcRenderer.invoke('select-export-directory'),
    getExportDirectory: () => ipcRenderer.invoke('get-export-directory'),
    exportImage: (imagePath) => ipcRenderer.invoke('export-image', imagePath),
});
