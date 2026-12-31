const db = require('../utils/db');
const HttpError = require('../utils/httpError');
const repository = require('../repositories/ownershipRepository');
const assetRepository = require('../repositories/assetRepository');
const auditService = require('./auditService');

async function listOwnership({ user, filters }) {
  const { rows, total } = await repository.list(filters, user);
  return {
    data: rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      total_pages: Math.ceil(total / filters.limit) || 1,
    },
  };
}

async function createOwnership({ user, data, req }) {
  const asset = await assetRepository.findById(data.asset_id);
  if (!asset) throw new HttpError(404, 'Aset tidak ditemukan', 'ASSET_NOT_FOUND');
  if (user.role !== 'admin' && Number(asset.unit_id) !== Number(user.unit_id)) {
    await auditService.recordAccessDenied({
      req, entity: 'ownership_request', entityId: asset.id,
      reason: `cross_unit_claim:${asset.unit_id}`,
    });
    throw new HttpError(403, 'Akses ditolak untuk aset unit lain', 'FORBIDDEN_UNIT');
  }
  return db.withTransaction(async (client) => {
    const created = await repository.create({
      asset_id: data.asset_id,
      requester_id: user.id,
      action: data.action,
      reason: data.reason,
    }, client);
    await auditService.recordAudit({
      actorId: user.id,
      action: 'ownership.requested',
      entity: 'ownership_request',
      entityId: String(created.id),
      detail: { asset_id: created.asset_id, action: created.action },
      client,
    });
    return created;
  });
}

async function reviewOwnership({ user, id, data, req }) {
  return db.withTransaction(async (client) => {
    const existing = await repository.findById(id, client);
    if (!existing) throw new HttpError(404, 'Pengajuan tidak ditemukan', 'OWNERSHIP_NOT_FOUND');
    if (existing.status !== 'pending') {
      throw new HttpError(409, 'Pengajuan sudah diproses', 'OWNERSHIP_ALREADY_REVIEWED');
    }
    const updated = await repository.review(id, {
      status: data.status,
      reviewerId: user.id,
      reviewNote: data.review_note,
    }, client);

    if (data.status === 'approved') {
      const picUserId = updated.action === 'claim' ? updated.requester_id : null;
      await assetRepository.updateAsset(updated.asset_id, { pic_user_id: picUserId }, client);
    }

    await auditService.recordAudit({
      actorId: user.id,
      action: `ownership.${data.status}`,
      entity: 'ownership_request',
      entityId: String(updated.id),
      detail: { asset_id: updated.asset_id, action: updated.action, status: updated.status },
      client,
    });
    return updated;
  });
}

module.exports = { listOwnership, createOwnership, reviewOwnership };
