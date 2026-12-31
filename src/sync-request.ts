import { GalleryError } from './library';
import { localOrigin } from './project-icon';

export type SyncProject = { id: string; name: string; directory: string };
export type SyncRequest = { projects: SyncProject[]; sessionId?: string; hostOrigin?: string };

/**
 * Validate the panel's /sync body. The host origin is only a hint: the service never fetches
 * a client-supplied origin unless it is this machine's loopback. Any other origin (LAN address,
 * foreign host, credentials, path) is dropped, so sync still succeeds and only the
 * host-dependent extras (Chats classification, project icons) stay off.
 */
export function parseSyncRequest(text: string): SyncRequest {
  let body: any;
  try { body = JSON.parse(text); } catch { throw new GalleryError(400, 'Requête invalide.'); }
  if (!body || !Array.isArray(body.projects) || body.projects.length > 200 || body.projects.some((p: any) => !p || ['id', 'name', 'directory'].some(k => typeof p[k] !== 'string' || p[k].length > 2048)) || body.sessionId && !/^ses_[a-zA-Z0-9_-]+$/.test(body.sessionId) || body.hostOrigin !== undefined && typeof body.hostOrigin !== 'string') throw new GalleryError(400, 'Projets, session ou hôte invalides.');
  const hostOrigin = typeof body.hostOrigin === 'string' && localOrigin(body.hostOrigin) ? body.hostOrigin : undefined;
  return { projects: body.projects.map(({ id, name, directory }: SyncProject) => ({ id, name, directory })), sessionId: body.sessionId, hostOrigin };
}
