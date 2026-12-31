const db = require('../utils/db');
const HttpError = require('../utils/httpError');
const assetRepository = require('../repositories/assetRepository');
const auditService = require('./auditService');

function mapPgError(err) {
  if (err && err.code === '23505') {
    return new HttpError(409, 'ID aset atau hostname sudah terdaftar', 'DUPLICATE_ASSET');
  }
  if (err && err.code === '23503') {
    return new HttpError(400, 'Unit atau PIC yang dipilih tidak ditemukan', 'INVALID_REFERENCE');
  }
  if (err && err.code === '22P02') {
    return new HttpError(400, 'Format data tidak valid', 'INVALID_INPUT');
  }
  return err;
}

function computeChanges(before, after, keys) {
  const diff = {};
  for (const key of keys) {
    if (before[key] !== after[key]) {
      diff[key] = { before: before[key], after: after[key] };
    }
  }
  return diff;
}

async function listAssets({ user, filters, req }) {
  const effectiveFilters = { ...filters };

  if (user.role !== 'admin') {
    if (filters.unit_id !== undefined && filters.unit_id !== user.unit_id) {
      await auditService.recordAccessDenied({
        req,
        entity: 'asset',
        entityId: null,
        reason: `cross_unit_list:${filters.unit_id}`,
      });
      throw new HttpError(403, 'Akses ditolak untuk aset unit lain', 'FORBIDDEN_UNIT');
    }
    effectiveFilters.unit_id = user.unit_id;
  }

  const { rows, total } = await assetRepository.listAssets(effectiveFilters);
  return {
    data: rows,
    pagination: {
      page: effectiveFilters.page,
      limit: effectiveFilters.limit,
      total,
      total_pages: Math.ceil(total / effectiveFilters.limit) || 1,
    },
  };
}

async function getAssetById({ user, id, req }) {
  const asset = await assetRepository.findById(id);
  if (!asset) {
    throw new HttpError(404, 'Aset tidak ditemukan', 'ASSET_NOT_FOUND');
  }

  if (user.role !== 'admin' && Number(asset.unit_id) !== Number(user.unit_id)) {
    await auditService.recordAccessDenied({
      req,
      entity: 'asset',
      entityId: asset.id,
      reason: `cross_unit_read:${asset.unit_id}`,
    });
    throw new HttpError(403, 'Akses ditolak untuk aset unit lain', 'FORBIDDEN_UNIT');
  }

  const history = await auditService.getEntityHistory('asset', asset.id);
  return { data: asset, history };
}

async function createAsset({ user, data }) {
  try {
    return await db.withTransaction(async (client) => {
      const id = data.id || (await assetRepository.generateNextId(client));
      const asset = await assetRepository.createAsset({ ...data, id }, client);

      await auditService.recordAudit({
        actorId: user.id,
        action: 'asset.created',
        entity: 'asset',
        entityId: asset.id,
        detail: {
          name: asset.name,
          hostname: asset.hostname,
          unit_id: asset.unit_id,
          criticality: asset.criticality,
          data_origin: asset.data_origin,
        },
        client,
      });

      return asset;
    });
  } catch (err) {
    throw mapPgError(err);
  }
}

async function updateAsset({ user, id, updates, req }) {
  const existing = await assetRepository.findById(id);
  if (!existing) {
    throw new HttpError(404, 'Aset tidak ditemukan', 'ASSET_NOT_FOUND');
  }

  if (user.role !== 'admin' && Number(existing.unit_id) !== Number(user.unit_id)) {
    await auditService.recordAccessDenied({
      req,
      entity: 'asset',
      entityId: existing.id,
      reason: `cross_unit_update:${existing.unit_id}`,
    });
    throw new HttpError(403, 'Akses ditolak untuk aset unit lain', 'FORBIDDEN_UNIT');
  }

  const touchesGovernance = Object.prototype.hasOwnProperty.call(updates, 'unit_id')
    || Object.prototype.hasOwnProperty.call(updates, 'pic_user_id')
    || Object.prototype.hasOwnProperty.call(updates, 'data_origin');

  if (user.role !== 'admin' && touchesGovernance) {
    await auditService.recordAccessDenied({
      req,
      entity: 'asset',
      entityId: existing.id,
      reason: 'pic_governance_field_denied',
    });
    throw new HttpError(403, 'PIC tidak diizinkan mengubah unit, pemilik, atau asal data aset', 'FORBIDDEN_FIELD');
  }

  try {
    return await db.withTransaction(async (client) => {
      const updated = await assetRepository.updateAsset(id, updates, client);
      const changes = computeChanges(existing, updated, Object.keys(updates));

      await auditService.recordAudit({
        actorId: user.id,
        action: 'asset.updated',
        entity: 'asset',
        entityId: updated.id,
        detail: { changes },
        client,
      });

      return updated;
    });
  } catch (err) {
    throw mapPgError(err);
  }
}

async function deleteAsset({ user, id }) {
  return db.withTransaction(async (client) => {
    const existing = await assetRepository.findById(id, client);
    if (!existing) {
      throw new HttpError(404, 'Aset tidak ditemukan', 'ASSET_NOT_FOUND');
    }

    await assetRepository.deleteAsset(id, client);
    await auditService.recordAudit({
      actorId: user.id,
      action: 'asset.deleted',
      entity: 'asset',
      entityId: existing.id,
      detail: {
        name: existing.name,
        hostname: existing.hostname,
        unit_id: existing.unit_id,
        criticality: existing.criticality,
      },
      client,
    });

    return { id: existing.id };
  });
}

module.exports = {
  listAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
};
