const { ready, send } = require('./_n8n');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { message: 'Not allowed.' });
  send(res, 200, { awake: await ready(40000) });
};
