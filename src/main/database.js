const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../../database/polyocu.sqlite');
let db;

function initializeDatabase() {
    db = new Database(dbPath, { verbose: console.log }); // verbose for logging queries
    console.log('Connected to the SQLite database (better-sqlite3).');

    db.exec(`CREATE TABLE IF NOT EXISTS images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_path TEXT NOT NULL UNIQUE,
        description TEXT
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS image_tags (
        image_id INTEGER,
        tag_id INTEGER,
        PRIMARY KEY (image_id, tag_id),
        FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS root_directories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        path TEXT NOT NULL UNIQUE
    )`);
}

function runQuery(sql, params = []) {
    const stmt = db.prepare(sql);
    if (sql.trim().toUpperCase().startsWith('INSERT') || sql.trim().toUpperCase().startsWith('UPDATE') || sql.trim().toUpperCase().startsWith('DELETE')) {
        const info = stmt.run(params);
        return { id: info.lastInsertRowid, changes: info.changes };
    } else {
        // For SELECT, use allQuery
        throw new Error('Use allQuery or getQuery for SELECT statements.');
    }
}

function getQuery(sql, params = []) {
    const stmt = db.prepare(sql);
    return stmt.get(params);
}

function allQuery(sql, params = []) {
    const stmt = db.prepare(sql);
    return stmt.all(params);
}

function getImages() {
    const sql = `
        SELECT
            i.id, i.file_path, i.description,
            GROUP_CONCAT(t.name) AS tags
        FROM images i
        LEFT JOIN image_tags it ON i.id = it.image_id
        LEFT JOIN tags t ON it.tag_id = t.id
        GROUP BY i.id
        ORDER BY i.id DESC
    `;
    return allQuery(sql);
}

function addImage(filePath) {
    const sql = `INSERT OR IGNORE INTO images (file_path, description) VALUES (?, ?)`;
    try {
        const result = runQuery(sql, [filePath, '']);
        if (result.changes > 0) {
            console.log(`Database: Added image: ${filePath}, ID: ${result.id}`);
            return { success: true, id: result.id };
        } else {
            console.log(`Database: Image already exists: ${filePath}`);
            return { success: false, message: 'Image already exists' };
        }
    } catch (error) {
        console.error('Error adding image:', error.message);
        return { success: false, error: error.message };
    }
}

function updateImageDescription(id, description) {
    const sql = `UPDATE images SET description = ? WHERE id = ?`;
    return runQuery(sql, [description, id]);
}

function getTags() {
    const sql = `SELECT * FROM tags ORDER BY name ASC`;
    return allQuery(sql);
}

function addTag(tagName) {
    const sql = `INSERT OR IGNORE INTO tags (name) VALUES (?)`;
    try {
        const result = runQuery(sql, [tagName]);
        if (result.changes > 0) {
            console.log(`Database: Added tag: ${tagName}`);
            return { success: true, id: result.id };
        } else {
            const existingTag = getQuery(`SELECT id FROM tags WHERE name = ?`, [tagName]);
            return { success: false, message: 'Tag already exists', id: existingTag.id };
        }
    } catch (error) {
        console.error('Error adding tag:', error.message);
        return { success: false, error: error.message };
    }
}

function addImageTag(imageId, tagId) {
    const sql = `INSERT OR IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)`;
    try {
        const result = runQuery(sql, [imageId, tagId]);
        if (result.changes > 0) {
            console.log(`Database: Added tag ${tagId} to image ${imageId}`);
            return { success: true };
        } else {
            return { success: false, message: 'Image already has this tag' };
        }
    } catch (error) {
        console.error('Error adding image tag:', error.message);
        return { success: false, error: error.message };
    }
}

function removeImageTag(imageId, tagId) {
    const sql = `DELETE FROM image_tags WHERE image_id = ? AND tag_id = ?`;
    try {
        const result = runQuery(sql, [imageId, tagId]);
        if (result.changes > 0) {
            console.log(`Database: Removed tag ${tagId} from image ${imageId}`);
            return { success: true };
        } else {
            return { success: false, message: 'Image does not have this tag' };
        }
    } catch (error) {
        console.error('Error removing image tag:', error.message);
        return { success: false, error: error.message };
    }
}

function getTagsForImage(imageId) {
    const sql = `
        SELECT t.id, t.name
        FROM tags t
        JOIN image_tags it ON t.id = it.tag_id
        WHERE it.image_id = ?
        ORDER BY t.name ASC
    `;
    return allQuery(sql, [imageId]);
}

function getImagesByTag(tagId) {
    const sql = `
        SELECT
            i.id, i.file_path, i.description,
            GROUP_CONCAT(t.name) AS tags
        FROM images i
        JOIN image_tags it ON i.id = it.image_id
        JOIN tags t ON it.tag_id = t.id
        WHERE it.tag_id = ?
        GROUP BY i.id
        ORDER BY i.id DESC
    `;
    return allQuery(sql, [tagId]);
}

function getImageById(id) {
    const sql = `SELECT id, file_path, description FROM images WHERE id = ?`;
    return getQuery(sql, [id]);
}

function addRootDirectory(dirPath) {
    const sql = `INSERT OR IGNORE INTO root_directories (path) VALUES (?)`;
    try {
        const result = runQuery(sql, [dirPath]);
        if (result.changes > 0) {
            console.log(`Added root directory: ${dirPath}`);
            return { success: true, id: result.id };
        } else {
            console.log(`Root directory already exists: ${dirPath}`);
            return { success: false, message: 'Root directory already exists' };
        }
    } catch (error) {
        console.error('Error adding root directory:', error.message);
        return { success: false, error: error.message };
    }
}

function getRootDirectories() {
    const sql = `SELECT path FROM root_directories ORDER BY path ASC`;
    return allQuery(sql);
}

function clearRootDirectories() {
    const sql = `DELETE FROM root_directories`;
    try {
        const result = runQuery(sql);
        console.log(`Cleared ${result.changes} root directories.`);
        return { success: true, clearedCount: result.changes };
    } catch (error) {
        console.error('Error clearing root directories:', error.message);
        return { success: false, error: error.message };
    }
}

module.exports = {
    initializeDatabase,
    getImages,
    addImage,
    updateImageDescription,
    getTags,
    addTag,
    addImageTag,
    removeImageTag,
    getTagsForImage,
    getImagesByTag,
    getImageById,
    addRootDirectory,
    getRootDirectories,
    clearRootDirectories,
};