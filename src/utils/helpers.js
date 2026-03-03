/**
 * Utility helpers
 */

/**
 * Format number with optional decimals
 */
export function formatNumber(num, decimals = 1) {
    if (num === null || num === undefined) return '—';
    return Number(num).toFixed(decimals);
}

/**
 * Format percentage
 */
export function formatPercent(num) {
    if (num === null || num === undefined) return '—';
    return Number(num).toFixed(1) + '%';
}

/**
 * Clamp a value between min and max
 */
export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/**
 * Create an HTML element with properties
 */
export function el(tag, attrs = {}, children = []) {
    const elem = document.createElement(tag);
    Object.entries(attrs).forEach(([key, val]) => {
        if (key === 'className') elem.className = val;
        else if (key === 'innerHTML') elem.innerHTML = val;
        else if (key === 'textContent') elem.textContent = val;
        else if (key.startsWith('on')) elem.addEventListener(key.slice(2).toLowerCase(), val);
        else if (key === 'style' && typeof val === 'object') Object.assign(elem.style, val);
        else if (key === 'dataset' && typeof val === 'object') Object.assign(elem.dataset, val);
        else elem.setAttribute(key, val);
    });
    children.forEach(child => {
        if (typeof child === 'string') elem.appendChild(document.createTextNode(child));
        else if (child) elem.appendChild(child);
    });
    return elem;
}

/**
 * Debounce function
 */
export function debounce(fn, ms = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
}

/**
 * Simple pub/sub event bus
 */
export const EventBus = {
    _listeners: {},
    on(event, fn) {
        if (!this._listeners[event]) this._listeners[event] = [];
        this._listeners[event].push(fn);
    },
    off(event, fn) {
        if (!this._listeners[event]) return;
        this._listeners[event] = this._listeners[event].filter(f => f !== fn);
    },
    emit(event, data) {
        (this._listeners[event] || []).forEach(fn => fn(data));
    }
};

/**
 * Generate unique ID
 */
export function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * Get ACI color class
 */
export function getACIColor(aci) {
    if (aci > 25) return 'red';
    if (aci >= 20) return 'yellow';
    return 'green';
}

/**
 * Get Gini interpretation
 */
export function getGiniLabel(gini) {
    if (gini < 0.2) return { label: 'Highly Equal', color: 'green' };
    if (gini < 0.35) return { label: 'Moderate', color: 'yellow' };
    if (gini < 0.5) return { label: 'Unequal', color: 'orange' };
    return { label: 'Highly Unequal', color: 'red' };
}

/**
 * Convert data array to CSV string
 */
export function arrayToCSV(headers, rows) {
    const escape = str => `"${String(str).replace(/"/g, '""')}"`;
    const headerLine = headers.map(escape).join(',');
    const dataLines = rows.map(row => row.map(escape).join(','));
    return [headerLine, ...dataLines].join('\n');
}
