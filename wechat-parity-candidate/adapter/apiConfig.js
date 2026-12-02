// This compatibility candidate never ships the Web development credential.
// Server transport is not configured yet; the existing strict request path fails visibly.
export const API_PROVIDERS = [];
export function getApiConfig() { return { apiKey: '', baseUrl: '', model: '' }; }
export function hasValidApiKey() { return false; }
export function saveApiConfig() { return false; }
