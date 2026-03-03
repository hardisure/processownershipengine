/**
 * LocalStorage Data Store
 * CRUD operations for all application data
 */

const STORAGE_PREFIX = 'orgengine_';

const KEYS = {
    PROCESSES: 'processes',
    ORG_STRUCTURE: 'orgStructure',
    OWNERSHIP: 'ownership',
    SCORING: 'scoring',
    WORKLOAD: 'workload',
    WEIGHTS: 'weights',
    SIMULATOR_STATE: 'simulatorState',
    SNAPSHOT: 'dashboardSnapshot'
};

/**
 * Save data to localStorage
 */
export function save(key, data) {
    try {
        localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
        return true;
    } catch (e) {
        console.error('Storage save error:', e);
        return false;
    }
}

/**
 * Load data from localStorage
 */
export function load(key) {
    try {
        const raw = localStorage.getItem(STORAGE_PREFIX + key);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        console.error('Storage load error:', e);
        return null;
    }
}

/**
 * Remove data from localStorage
 */
export function remove(key) {
    localStorage.removeItem(STORAGE_PREFIX + key);
}

/**
 * Export all data as a JSON object
 */
export function exportAll() {
    const data = {};
    Object.values(KEYS).forEach(key => {
        data[key] = load(key);
    });
    data._exportedAt = new Date().toISOString();
    data._version = '1.0';
    return data;
}

/**
 * Import data from JSON object
 */
export function importAll(data) {
    Object.values(KEYS).forEach(key => {
        if (data[key] !== undefined) {
            save(key, data[key]);
        }
    });
}

/**
 * Check if seed data exists
 */
export function hasData() {
    return load(KEYS.PROCESSES) !== null;
}

/**
 * Clear all app data
 */
export function clearAll() {
    Object.values(KEYS).forEach(key => {
        remove(key);
    });
}

/**
 * Download data as JSON file
 */
export function downloadJSON(data, filename = 'orgengine_export.json') {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

/**
 * Download CSV content
 */
export function downloadCSV(csvContent, filename = 'export.csv') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

export { KEYS };
