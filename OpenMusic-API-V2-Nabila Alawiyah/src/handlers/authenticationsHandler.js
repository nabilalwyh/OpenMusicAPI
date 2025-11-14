const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class AuthenticationsHandler {
  constructor(service) {
    this._service = service;
    autoBind(this);
  }

  async loginHandler(request, h) {
    const { username, password } = request.payload;

    const schema = Joi.object({
      username: Joi.string().required(),
      password: Joi.string().required(),
    });

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const result = await this._service.loginService(username, password);

    const response = h.response({
      status: "success",
      message: "Authentication berhasil",
      data: {
        ...result,
      },
    });

    response.code(201);
    return response;
  }

  async getNewAccessTokenHandler(request, h) {
    const { refreshToken } = request.payload;

    const schema = Joi.object({
      refreshToken: Joi.string().required(),
    });

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const result = await this._service.getNewAccessTokenService(refreshToken);

    if (!result) {
      const response = h.response({
        status: "fail",
        message: "Refresh Token tidak valid atau tidak ditemukan",
      });

      response.code(400);
      return response;
    }

    return {
      status: "success",
      message: "Access Token baru berhasil diberikan",
      data: {
        ...result,
      },
    };
  }

  async logoutHandler(request, h) {
    const { refreshToken } = request.payload;

    const schema = Joi.object({
      refreshToken: Joi.string().required(),
    });

    const validationResult = schema.validate(request.payload);

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const deletedTokenId = await this._service.deleteRefreshTokenService(
      refreshToken
    );

    if (!deletedTokenId) {
      const response = h.response({
        status: "fail",
        message: "Refresh Token gagal dihapus. Refresh Token tidak ditemukan",
      });

      response.code(400);
      return response;
    }

    return {
      status: "success",
      message: "Refresh Token berhasil dihapus",
    };
  }
}

module.exports = AuthenticationsHandler;
