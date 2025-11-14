const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class UsersHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async addUserHandler(request, h) {
    const { username, fullname, password } = request.payload;

    const schema = Joi.object({
      username: Joi.string().required(),
      fullname: Joi.string().required(),
      password: Joi.string().required(),
    });

    const validationResult = schema.validate({
      username,
      fullname,
      password,
    });

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const userId = await this._service.createUser(username, fullname, password);

    const response = h.response({
      status: "success",
      message: "User terdaftar",
      data: {
        userId,
      },
    });

    response.code(201);
    return response;
  }

  async getUserByNameHandler(request) {
    const { searchQuery } = request.query;
    const users = await this._service.searchUsersByName(searchQuery);

    return {
      status: "success",
      data: { users },
    };
  }
}

module.exports = UsersHandler;
