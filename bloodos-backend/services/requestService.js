const Request = require("../models/Request");

const createRequest = async (
  data
) => {
  const request =
    await Request.create(data);

  return request;
};

module.exports = {
  createRequest
};