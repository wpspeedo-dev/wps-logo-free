const COMMON_SLICE_KEY = '__common';

const cloneFieldMap = (value) => {
    if (typeof value === 'undefined') return value;
    return JSON.parse(JSON.stringify(value));
};

const getSliceKey = (field = {}) => {
    if (field && typeof field.tab === 'string' && field.tab.length) {
        return field.tab;
    }
    return COMMON_SLICE_KEY;
};

export const inflateFieldSlices = (flatFields = {}) => {
    const next = {};
    Object.entries(flatFields).forEach(([fieldKey, field]) => {
        const sliceKey = getSliceKey(field);
        if (!next[sliceKey]) next[sliceKey] = {};
        next[sliceKey][fieldKey] = field;
    });
    return next;
};

export const deflateFieldSlices = (slices = {}) => {
    const merged = {};
    Object.values(slices).forEach((sliceFields) => {
        if (!sliceFields) return;
        Object.entries(sliceFields).forEach(([fieldKey, field]) => {
            merged[fieldKey] = field;
        });
    });
    return merged;
};

export const normalizeFieldsForEditor = (fields = {}) => {
    const next = cloneFieldMap(fields || {});
    Object.keys(next).forEach((fieldKey) => {
        const field = next[fieldKey];
        if (!field || field.type === 'section') return;
        if (!('value' in field) && 'default' in field) {
            next[fieldKey].value = cloneFieldMap(field.default);
        }
    });
    return next;
};

export { COMMON_SLICE_KEY };
