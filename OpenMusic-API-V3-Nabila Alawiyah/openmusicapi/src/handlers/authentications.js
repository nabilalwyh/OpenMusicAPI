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

    const validationResult = schema.validate({
      username,
      password,
    });

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const result = await this._service.authenticateUser(username, password);

    const response = h.response({
      status: "success",
      message: "Berhasil masuk",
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

    const validationResult = schema.validate({
      refreshToken,
    });

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }

    const accessToken = await this._service.generateNewAccessToken(
      refreshToken
    );

    if (!accessToken) {
      const response = h.response({
        status: "fail",
        message:
          "Tidak dapat memberi Access Token. Verifikasi Refresh Token gagal",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Access Token baru diberikan",
      data: {
        ...accessToken,
      },
    };
  }

  async logoutHandler(request, h) {
    const { refreshToken } = request.payload;

    const schema = Joi.object({
      refreshToken: Joi.string().required(),
    });

    const validationResult = schema.validate({
      refreshToken,
    });

    if (validationResult.error) {
      throw new ClientError(validationResult.error.message);
    }
    const deletedTokenId = await this._service.removeRefreshToken(refreshToken);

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
