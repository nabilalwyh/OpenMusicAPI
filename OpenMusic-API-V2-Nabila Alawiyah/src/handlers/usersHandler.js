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

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const userId = await this._service.addUserService(
      username,
      fullname,
      password
    );

    const response = h.response({
      status: "success",
      message: "User berhasil terdaftar",
      data: {
        userId,
      },
    });

    response.code(201);
    return response;
  }

  async getUserByNameHandler(request) {
    const { searchQuery } = request.query;

    // Perbaikan: Mengganti service ke nama yang lebih sesuai,
    // asumsi getActiveUsersByNameService adalah nama yang benar
    const users = await this._service.getActiveUsersByNameService(searchQuery);

    return {
      status: "success",
      data: { users },
    };
  }
}

module.exports = UsersHandler;
