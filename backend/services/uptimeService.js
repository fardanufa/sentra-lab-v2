const uptimeRepository = require('../repositories/uptimeRepository');

async function listUptime({ user, filters }) {
  const { rows, total } = await uptimeRepository.listChecks(filters, user);
  return {
    data: rows,
    latest: await uptimeRepository.latestByAsset(user),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      total_pages: Math.ceil(total / filters.limit) || 1,
    },
  };
}

module.exports = { listUptime };
