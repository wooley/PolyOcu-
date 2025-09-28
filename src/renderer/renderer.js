console.log('renderer.js script started.');

const imageGrid = document.getElementById('image-grid');
const imageDetail = document.getElementById('image-detail');
const detailImage = document.getElementById('detail-image');
const detailDescription = document.getElementById('detail-description');
const detailTags = document.getElementById('detail-tags');
const saveDescriptionBtn = document.getElementById('save-description-btn');
const closeDetailBtn = document.getElementById('close-detail-btn');
const importTxtDescriptionBtn = document.getElementById('import-txt-description-btn');
const exportPhotoBtn = document.getElementById('export-photo-btn');
const prevImageBtn = document.getElementById('prev-image-btn');
const nextImageBtn = document.getElementById('next-image-btn');

const addFolderBtn = document.getElementById('add-folder-btn');
const refreshBtn = document.getElementById('refresh-btn');
const newTagInput = document.getElementById('new-tag-input');
const addTagBtn = document.getElementById('add-tag-btn');
const tagListDiv = document.getElementById('tag-list');

const settingsBtn = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const clearRootDirsBtn = document.getElementById('clear-root-dirs-btn');
const setExportDirBtn = document.getElementById('set-export-dir-btn');

const directoryTreeDiv = document.getElementById('directory-tree');

let currentImageId = null;
let allTags = [];
let rootFolders = new Set(); // To store unique root folders for directory tree
let currentImageList = []; // Store the list of images currently displayed in the grid
let currentImageIndex = -1; // Index of the currently viewed image in currentImageList

async function loadImages(directoryPath = null) {
    let images;
    if (directoryPath) {
        images = await window.api.getImagesInDirectory(directoryPath);
    } else {
        images = await window.api.getImages();
    }

    currentImageList = images; // Store the fetched images
    imageGrid.innerHTML = '';
    images.forEach(img => {
        const imgElement = document.createElement('img');
        imgElement.src = img.file_path;
        imgElement.alt = img.description;
        imgElement.dataset.id = img.id;
        imgElement.dataset.description = img.description;
        imgElement.dataset.tags = img.tags || '';
        imgElement.addEventListener('click', () => showImageDetail(img));
        imageGrid.appendChild(imgElement);
    });
}

async function showImageDetail(img) {
    currentImageId = img.id;
    currentImageIndex = currentImageList.findIndex(item => item.id === img.id);
    detailImage.src = img.file_path;
    detailDescription.value = img.description;
    detailTags.innerHTML = '';

    const imageTags = await window.api.getTagsForImage(img.id);
    const imageTagNames = new Set(imageTags.map(t => t.name));

    allTags.forEach(tag => {
        const tagSpan = document.createElement('span');
        tagSpan.textContent = tag.name;
        tagSpan.classList.add('tag');
        if (imageTagNames.has(tag.name)) {
            tagSpan.classList.add('active');
        }
        tagSpan.addEventListener('click', async () => {
            if (tagSpan.classList.contains('active')) {
                await window.api.removeImageTag(img.id, tag.id);
            } else {
                await window.api.addImageTag(img.id, tag.id);
            }
            tagSpan.classList.toggle('active');
            // Reload images to update tag display in grid if necessary
            loadImages();
        });
        detailTags.appendChild(tagSpan);
    });

    imageGrid.style.display = 'none';
    imageDetail.style.display = 'block';
}

async function loadTags() {
    allTags = await window.api.getTags();
    tagListDiv.innerHTML = '';
    allTags.forEach(tag => {
        const tagSpan = document.createElement('span');
        tagSpan.textContent = tag.name;
        tagSpan.classList.add('tag');
        tagListDiv.appendChild(tagSpan);
    });
}

function renderDirectoryTree(node, parentElement) {
    const item = document.createElement('div');
    item.classList.add('tree-item');
    item.dataset.path = node.path;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = node.name;
    nameSpan.classList.add('tree-name');
    if (node.type === 'directory') {
        nameSpan.classList.add('directory');
        nameSpan.addEventListener('click', () => {
            loadImages(node.path);
            // Toggle children visibility
            const childrenContainer = item.querySelector('.tree-children');
            if (childrenContainer) {
                childrenContainer.classList.toggle('hidden');
            }
        });
    } else {
        nameSpan.classList.add('file');
    }
    item.appendChild(nameSpan);

    if (node.children && node.children.length > 0) {
        const childrenContainer = document.createElement('div');
        childrenContainer.classList.add('tree-children');
        childrenContainer.classList.add('hidden'); // Start hidden
        node.children.forEach(child => renderDirectoryTree(child, childrenContainer));
        item.appendChild(childrenContainer);
    }
    parentElement.appendChild(item);
}

async function loadDirectoryTree() {
    directoryTreeDiv.innerHTML = '';
    const storedRootDirs = await window.api.getRootDirectories();
    storedRootDirs.forEach(dir => rootFolders.add(dir.path));
    console.log('Root folders after loading from DB:', Array.from(rootFolders));

    for (const rootPath of Array.from(rootFolders)) {
        const tree = await window.api.getDirectoryTree(rootPath);
        if (tree) {
            renderDirectoryTree(tree, directoryTreeDiv);
        }
    }
}

saveDescriptionBtn.addEventListener('click', async () => {
    if (currentImageId) {
        await window.api.updateImageDescription(currentImageId, detailDescription.value);
        alert('描述已保存！');
        loadImages(); // Refresh grid to show updated description
    }
});

closeDetailBtn.addEventListener('click', () => {
    imageDetail.style.display = 'none';
    imageGrid.style.display = 'grid';
    currentImageId = null;
});

importTxtDescriptionBtn.addEventListener('click', async () => {
    if (currentImageId) {
        const result = await window.api.importDescriptionFromTxt(currentImageId);
        if (result.success) {
            detailDescription.value = result.description;
            alert('描述已从TXT文件导入！');
            loadImages();
        } else {
            alert(`导入描述失败: ${result.message}`);
        }
    }
});

exportPhotoBtn.addEventListener('click', async () => {
    if (currentImageId) {
        const image = currentImageList.find(img => img.id === currentImageId); // Use currentImageList
        if (image) {
            const result = await window.api.exportImage(image.file_path);
            if (result.success) {
                alert(result.message);
            } else {
                alert(`导出失败: ${result.message}`);
            }
        }
    }
});

prevImageBtn.addEventListener('click', () => {
    if (currentImageIndex > 0) {
        showImageDetail(currentImageList[currentImageIndex - 1]);
    }
});

nextImageBtn.addEventListener('click', () => {
    if (currentImageIndex < currentImageList.length - 1) {
        showImageDetail(currentImageList[currentImageIndex + 1]);
    }
});

addFolderBtn.addEventListener('click', async () => {
    const result = await window.api.openDirectoryAndAddImages();
    if (result.success) {
        alert(`成功添加了 ${result.addedCount} 张图片！`);
        loadImages();
        loadDirectoryTree(); // Refresh directory tree after adding new folder
    } else {
        alert(`添加图片失败: ${result.message}`);
    }
});

refreshBtn.addEventListener('click', () => {
    loadImages();
    loadDirectoryTree(); // Also refresh tree on refresh
});

addTagBtn.addEventListener('click', async () => {
    const tagName = newTagInput.value.trim();
    if (tagName) {
        await window.api.addTag(tagName);
        newTagInput.value = '';
        loadTags();
        alert('标签已添加！');
    }
});

settingsBtn.addEventListener('click', () => {
    console.log('Settings button clicked!'); // Debug log
    console.log('Settings panel element:', settingsPanel); // Debug log
    settingsPanel.style.display = 'block';
});

closeSettingsBtn.addEventListener('click', () => {
    settingsPanel.style.display = 'none';
});

clearRootDirsBtn.addEventListener('click', async () => {
    const confirmClear = confirm('确定要清除所有已添加的目录吗？这将不会删除图片文件，但会清空目录树和所有图片数据！');
    if (confirmClear) {
        await window.api.clearRootDirectories();
        rootFolders.clear(); // Clear local set
        loadImages(); // Reload images (will be empty if no root folders)
        loadDirectoryTree(); // Reload directory tree (will be empty)
        alert('已清除所有已添加的目录！');
    }
});

setExportDirBtn.addEventListener('click', async () => {
    const result = await window.api.selectExportDirectory();
    if (result.success) {
        alert(`导出目录已设置为: ${result.path}`);
    } else {
        alert('未选择导出目录。');
    }
});

// Initial load
loadImages();
loadTags();
loadDirectoryTree();