const db = require('../utils/db');

async function findAgentByTokenHash(tokenHash, client) {
  const executor = client || db;
  const result = await executor.query(
    'SELECT id, vm_name, token_hash FROM agents WHERE token_hash = $1 LIMIT 1',
    [tokenHash]
  );
  return result.rows[0] || null;
}

async function insertLogEvent({ agentId, event }, client) {
  const result = await client.query(
    `
      SELECT a.id AS asset_id
      FROM assets a
      JOIN asset_agents aa ON aa.asset_id = a.id
      WHERE aa.agent_id = $1 AND a.hostname = $2
      LIMIT 1
    `,
    [agentId, event.hostname]
  );
  if (!result.rows[0]) {
    return { status: 'rejected', reason: 'hostname_not_mapped_to_agent' };
  }

  const insert = await client.query(
    `
      INSERT INTO log_events (
        event_id, asset_id, agent_id, event_at, source, payload, data_origin
      )
      VALUES ($1, $2, $3, $4, $5, $6::jsonb, 'OBSERVED_LAB')
      ON CONFLICT (event_id) DO NOTHING
      RETURNING id
    `,
    [
      event.event_id,
      result.rows[0].asset_id,
      agentId,
      event.timestamp,
      event.source || 'nginx-access',
      JSON.stringify(event),
    ]
  );

  if (!insert.rows[0]) {
    return { status: 'duplicate' };
  }
  return { status: 'accepted', id: insert.rows[0].id };
}

async function updateAgentLastSeen(agentId, client) {
  await client.query(
    'UPDATE agents SET last_seen = now() WHERE id = $1',
    [agentId]
  );
}

module.exports = {
  findAgentByTokenHash,
  insertLogEvent,
  updateAgentLastSeen,
};
