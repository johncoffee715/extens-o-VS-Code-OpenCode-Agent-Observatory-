"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redactSecrets = redactSecrets;
exports.redactObject = redactObject;
exports.clearRedactCache = clearRedactCache;
const SECRET_PATTERNS = [
    /(?:api[_-]?key|apikey)\s*[=:]\s*['"]?([^\s'"<>]{8,})/gi,
    /(?:bearer|token)\s+[A-Za-z0-9\-._~+/]+=*/gi,
    /(?:password|passwd|pwd)\s*[=:]\s*['"]?([^\s'"<>]{4,})/gi,
    /(?:secret|secret_key)\s*[=:]\s*['"]?([^\s'"<>]{8,})/gi,
    /(?:private[_-]?key)\s*[=:]\s*['"]?([^\s'"<>]{8,})/gi,
    /(?:sk-[a-zA-Z0-9]{20,})/g,
    /(?:ghp_[a-zA-Z0-9]{36})/g,
    /(?:xoxb-[a-zA-Z0-9\-]+)/g,
];
const KEY_PATTERN = /key|secret|token|password|credential/i;
const REDACTED = "[REDACTED]";
let redactCache = new Map();
const CACHE_MAX = 500;
function redactSecrets(text) {
    if (text.length > 10000)
        return text;
    const cached = redactCache.get(text);
    if (cached !== undefined)
        return cached;
    let result = text;
    for (const pattern of SECRET_PATTERNS) {
        pattern.lastIndex = 0;
        result = result.replace(pattern, REDACTED);
    }
    if (redactCache.size > CACHE_MAX)
        redactCache.clear();
    redactCache.set(text, result);
    return result;
}
function redactObject(obj) {
    if (typeof obj === "string")
        return redactSecrets(obj);
    if (Array.isArray(obj))
        return obj.map(redactObject);
    if (obj && typeof obj === "object") {
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            if (KEY_PATTERN.test(key) && typeof value === "string") {
                result[key] = REDACTED;
            }
            else {
                result[key] = redactObject(value);
            }
        }
        return result;
    }
    return obj;
}
function clearRedactCache() {
    redactCache.clear();
}
//# sourceMappingURL=Redactor.js.map