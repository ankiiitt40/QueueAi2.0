export function validateText(content) {
  const parts = Array.isArray(content) ? content : [content];
  return parts.length > 0 && parts.length <= 25 && parts.every(text =>
    typeof text === 'string' && text.trim() && [...text].length <= 280);
}

export async function submit(parts, send) {
  if (!Array.isArray(parts) || !validateText(parts)) return { status: 'failed', lastError: 'INVALID_CONTENT' };
  const externalIds = [];
  for (const text of parts) {
    try {
      const response = await send(text, externalIds.at(-1));
      if (!externalIds.length && [400, 401, 402, 403, 422, 429].includes(response.status)) {
        const errorMap = {
          401: 'REAUTHORIZE_X',
          402: 'X_API_CREDITS_REQUIRED',
          403: 'X_PERMISSION_DENIED',
          429: 'X_RATE_LIMITED',
        };
        return {
          status: response.status === 401 ? 'requires_reauth' : 'failed',
          lastError: errorMap[response.status] || ('X_HTTP_' + response.status),
        };
      }
      const id = response.ok && (await response.json()).data?.id;
      if (typeof id !== 'string' || !/^\d+$/.test(id)) throw Error();
      externalIds.push(id);
    } catch {
      return { status: 'unknown_outcome', externalIds, lastError: 'CONFIRMATION_MISSING' };
    }
  }
  return { status: 'posted', externalIds };
}
