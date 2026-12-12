function sendData(res, data, statusCode = 200) {
  return res.status(statusCode).json({ data });
}

function sendPaginated(res, data, meta) {
  return res.status(200).json({ data, meta });
}

function sendNoContent(res) {
  return res.status(204).send();
}

module.exports = {
  sendData,
  sendPaginated,
  sendNoContent,
};
