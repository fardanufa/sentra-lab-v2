const ingestService = require('../services/ingestService');
const HttpError = require('../utils/httpError');
const {
  validateIngestBatch,
  hashAgentToken,
} = require('../validators/ingestValidator');

async function ingest(req, res, next) {
  try {
    const rawToken = req.get('X-Agent-Token') || '';
    if (!rawToken) {
      throw new HttpError(401, 'Token agen wajib disertakan', 'AGENT_TOKEN_REQUIRED');
    }
    const batch = validateIngestBatch(req.body);
    const tokenHash = hashAgentToken(rawToken);
    const result = await ingestService.ingestBatch({ token: tokenHash, batch });
    return res.status(200).json({ batch_id: batch.batch_id, ...result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { ingest };
