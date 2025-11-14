const autoBind = require("auto-bind");
const Joi = require("joi");
const ClientError = require("../exceptions/ClientError");

class CollaborationsHandler {
  constructor(service) {
    this._service = service;

    autoBind(this);
  }

  async addCollaboratorHandler(request, h) {
    const { userId: ownerId } = request.auth.credentials;
    const { playlistId, userId } = request.payload;

    const validationSchema = Joi.object({
      playlistId: Joi.string().required(),
      userId: Joi.string().required(),
    });

    const validation = validationSchema.validate({
      playlistId,
      userId,
    });

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    const collabId = await this._service.addCollaborator(
      ownerId,
      playlistId,
      userId
    );

    const response = h.response({
      status: "success",
      message: "Kolaborator berhasil ditambahkan",
      data: {
        collaborationId: collabId,
      },
    });

    response.code(201);
    return response;
  }

  async deleteCollaboratorHandler(request, h) {
    const { userId: ownerId } = request.auth.credentials;
    const { playlistId, userId } = request.payload;

    const validationSchema = Joi.object({
      playlistId: Joi.string().required(),
      userId: Joi.string().required(),
    });

    const validation = validationSchema.validate({
      playlistId,
      userId,
    });

    if (validation.error) {
      throw new ClientError(validation.error.message);
    }

    const collabId = await this._service.removeCollaborator(
      ownerId,
      playlistId,
      userId
    );

    if (!collabId) {
      const response = h.response({
        status: "fail",
        message: "Kolaborator gagal dihapus, Kolaborasi tidak ditemukan",
      });

      response.code(404);
      return response;
    }

    return {
      status: "success",
      message: "Kolaborator berhasil dihapus dari playlist",
    };
  }
}

module.exports = CollaborationsHandler;
