const db = require('../utils/db');
const HttpError = require('../utils/httpError');
const ingestRepository = require('../repositories/ingestRepository');

async function ingestBatch({ token, batch }) {
  if (!token) {
    throw new HttpError(401, 'Token agen wajib disertakan', 'AGENT_TOKEN_REQUIRED');
  }

  const agent = await ingestRepository.findAgentByTokenHash(token);
  if (!agent) {
    throw new HttpError(401, 'Token agen tidak valid', 'INVALID_AGENT_TOKEN');
  }

  const counts = { accepted: 0, duplicates: 0, rejected: [] };

  await db.withTransaction(async (client) => {
    await ingestRepository.updateAgentLastSeen(agent.id, client);

    for (let index = 0; index < batch.events.length; index += 1) {
      const result = await ingestRepository.insertLogEvent({
        agentId: agent.id,
        event: batch.events[index],
      }, client);

      if (result.status === 'accepted') counts.accepted += 1;
      else if (result.status === 'duplicate') counts.duplicates += 1;
      else counts.rejected.push({ index, reason: result.reason });
    }
  });

  return counts;
}

module.exports = { ingestBatch };
