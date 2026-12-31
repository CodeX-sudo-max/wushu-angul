import { createHttpError } from '../../middleware/roleGuards.js';
import { cleanString } from '../../middleware/validate.js';
import { deleteUploadedAsset, uploadFile } from '../../services/storageService.js';

export function createUploadsService({ store, auditService }) {
  return {
    async upload({ body, actor, req }) {
      const fileName = cleanString(body?.fileName, { maxLength: 120 });
      const mimeType = cleanString(body?.mimeType, { maxLength: 80 });
      const kind = ['image', 'document', 'any'].includes(body?.kind) ? body.kind : 'any';
      const dataBase64 = String(body?.dataBase64 || '');

      if (!fileName || !mimeType || !dataBase64) {
        throw createHttpError(400, 'fileName, mimeType, and dataBase64 are required.');
      }

      const settings = await store.getSettings();
      const cleanedB64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanedB64, 'base64');

      const uploaded = await uploadFile({
        originalName: fileName,
        mimeType,
        buffer,
        kind,
        maxUploadMb: settings.maxUploadMb || 5,
      });

      await auditService.record({
        req,
        actor,
        action: 'media.upload',
        resourceType: 'file',
        resourceId: uploaded.fileId,
        summary: `Uploaded ${fileName} (${mimeType}) via ${uploaded.provider}`,
        after: uploaded,
      });

      return uploaded;
    },

    async remove({ body, actor, req }) {
      const url = cleanString(body?.url, { maxLength: 500 });
      const publicId = cleanString(body?.publicId, { maxLength: 200 });
      const resourceType = body?.resourceType === 'raw' ? 'raw' : 'image';
      const result = await deleteUploadedAsset({ url, publicId, resourceType });

      await auditService.record({
        req,
        actor,
        action: 'media.delete_asset',
        resourceType: 'file',
        resourceId: publicId || url,
        summary: `Removed uploaded asset (${result.provider})`,
      });

      return result;
    },
  };
}
